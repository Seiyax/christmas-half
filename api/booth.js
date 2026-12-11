import {
  generateBoothId,
  isValidBoothId,
  MAX_BODY_BYTES,
  MAX_FRAME_BYTES,
  validatePostPayload,
} from './_lib/validate.js';
import { createStorageAdapter, isRecordExpired } from './_lib/storage.js';
import { getClientIp, RateLimiter } from './_lib/ratelimit.js';

const DEFAULT_TTL_HOURS = 24 * 7; // 7 days for unfinished booths
const DEFAULT_COMPLETED_TTL_HOURS = 24; // 24 hours once both halves are done
const SWEEP_INTERVAL_MS = 10 * 60_000;

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(body);
}

async function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  // Vercel may already parse req.body for application/json
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      const approxLen = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (approxLen > maxBytes) {
        return { ok: false, status: 413, error: 'Request payload is too large.' };
      }
      return { ok: true, data: req.body };
    }
    if (typeof req.body === 'string' || Buffer.isBuffer(req.body)) {
      const len = Buffer.byteLength(req.body, 'utf8');
      if (len > maxBytes) {
        return { ok: false, status: 413, error: 'Request payload is too large.' };
      }
      try {
        return { ok: true, data: JSON.parse(req.body.toString('utf8')) };
      } catch {
        return { ok: false, status: 400, error: 'Malformed JSON body.' };
      }
    }
  }

  const contentLength = Number(req.headers?.['content-length'] || 0);
  if (contentLength > maxBytes) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      return { ok: false, status: 413, error: 'Request payload is too large.' };
    }
    chunks.push(buf);
  }
  if (total === 0) {
    return { ok: false, status: 400, error: 'Request body is empty.' };
  }
  try {
    return { ok: true, data: JSON.parse(Buffer.concat(chunks).toString('utf8')) };
  } catch {
    return { ok: false, status: 400, error: 'Malformed JSON body.' };
  }
}

function parseQuery(req) {
  if (req.query && typeof req.query === 'object') {
    return req.query;
  }
  const url = new URL(req.url || '/', 'http://localhost');
  return Object.fromEntries(url.searchParams.entries());
}

/**
 * Factory so unit tests and the local dev server can pass custom storage/limiter/clock.
 */
export function createBoothHandler({
  storage = createStorageAdapter(process.env),
  limiter = new RateLimiter({
    postLimit: Number(process.env.RATE_LIMIT_MAX_POST || 25),
    getLimit: Number(process.env.RATE_LIMIT_MAX_GET || 180),
  }),
  ttlHours = Number(process.env.BOOTH_TTL_HOURS || DEFAULT_TTL_HOURS),
  completedTtlHours = Number(process.env.COMPLETED_TTL_HOURS || DEFAULT_COMPLETED_TTL_HOURS),
  nowFn = () => Date.now(),
} = {}) {
  const ttlMs = Math.max(1, ttlHours) * 3600_000;
  const completedTtlMs = Math.max(1, completedTtlHours) * 3600_000;
  let lastSweep = 0;

  function maybeSweep(now) {
    if (!storage || typeof storage.sweepExpired !== 'function') return;
    if (now - lastSweep < SWEEP_INTERVAL_MS) return;
    lastSweep = now;
    // Run asynchronously without blocking the user response
    Promise.resolve().then(() => storage.sweepExpired(now)).catch(() => {});
  }

  return async function boothHandler(req, res) {
    const method = (req.method || 'GET').toUpperCase();
    const now = nowFn();
    const ip = getClientIp(req);

    if (method === 'OPTIONS') {
      res.statusCode = 204;
      res.setHeader('Allow', 'GET, POST, OPTIONS');
      res.end();
      return;
    }

    if (method !== 'GET' && method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, POST' });
      return;
    }

    const query = parseQuery(req);

    // Health / capability probe (exempt from strict POST limit)
    if (method === 'GET' && query.ping === '1') {
      sendJson(res, 200, {
        ok: true,
        blob: Boolean(storage && storage.ready),
        adapter: storage ? storage.name : 'none',
        limits: {
          maxFrameBytes: MAX_FRAME_BYTES,
          maxBodyBytes: MAX_BODY_BYTES,
          ttlHours,
          completedTtlHours,
        },
      });
      return;
    }

    const rate = limiter.check(ip, method === 'POST' ? 'post' : 'get', now);
    if (!rate.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many requests — pause a moment and try again.' },
        { 'Retry-After': String(rate.retryAfterSec) }
      );
      return;
    }

    if (!storage || !storage.ready) {
      sendJson(res, 503, { error: 'Booth storage is not configured on this server.' });
      return;
    }

    maybeSweep(now);

    try {
      if (method === 'GET') {
        const id = query.id;
        if (!isValidBoothId(id)) {
          sendJson(res, 400, { error: 'Invalid or missing booth id.' });
          return;
        }
        const record = await storage.get(id);
        if (!record) {
          sendJson(res, 404, { error: 'Booth not found.' });
          return;
        }
        if (isRecordExpired(record, now)) {
          await storage.del(id);
          sendJson(res, 404, { error: 'This booth has expired and its photos were deleted.' });
          return;
        }
        if (query.status === '1') {
          sendJson(res, 200, { host: true, guest: Boolean(record.guest) });
          return;
        }
        sendJson(res, 200, {
          host: record.host,
          guest: record.guest || null,
          heart: record.heart || null,
          meta: record.meta || null,
        });
        return;
      }

      // POST
      const ct = String(req.headers?.['content-type'] || '').toLowerCase();
      if (ct && !ct.includes('application/json')) {
        sendJson(res, 415, { error: 'Content-Type must be application/json.' });
        return;
      }

      const parsed = await readJsonBody(req, MAX_BODY_BYTES);
      if (!parsed.ok) {
        sendJson(res, parsed.status, { error: parsed.error });
        return;
      }

      const valid = validatePostPayload(parsed.data);
      if (!valid.ok) {
        sendJson(res, valid.status, { error: valid.error });
        return;
      }

      const payload = valid.value;

      if (payload.role === 'host') {
        const id = generateBoothId();
        const expiresAt = now + ttlMs;
        const record = {
          id,
          host: payload.frames,
          guest: null,
          heart: null,
          meta: payload.meta || null,
          createdAt: now,
          expiresAt,
          completedAt: null,
          deleteAfter: expiresAt,
        };
        await storage.put(id, record);
        sendJson(res, 201, { id });
        return;
      }

      // Guest finishing an existing booth
      const record = await storage.get(payload.id);
      if (!record) {
        sendJson(res, 404, { error: 'Booth not found.' });
        return;
      }
      if (isRecordExpired(record, now)) {
        await storage.del(payload.id);
        sendJson(res, 404, { error: 'This booth has expired and its photos were deleted.' });
        return;
      }
      if (record.guest) {
        sendJson(res, 409, { error: 'This booth has already been finished.' });
        return;
      }

      const mergedMeta = record.meta || payload.meta
        ? {
            ...(record.meta || {}),
            ...(payload.meta?.to ? { to: payload.meta.to } : {}),
            ...(payload.meta?.theme ? { theme: payload.meta.theme } : {}),
          }
        : null;

      const updated = {
        ...record,
        guest: payload.frames,
        heart: payload.heart,
        meta: mergedMeta,
        completedAt: now,
        deleteAfter: Math.min(record.expiresAt, now + completedTtlMs),
      };
      await storage.put(payload.id, updated);
      sendJson(res, 200, { ok: true });
    } catch (err) {
      console.error('[api/booth] unexpected error:', err);
      sendJson(res, 500, { error: 'Something went wrong in the booth. Please try again.' });
    }
  };
}

let defaultHandler = null;

export default function handler(req, res) {
  if (!defaultHandler) {
    defaultHandler = createBoothHandler();
  }
  return defaultHandler(req, res);
}
