import crypto from 'node:crypto';

export const REQUIRED_FRAMES = 4;
export const MAX_FRAME_BYTES = 450_000;
export const MAX_BODY_BYTES = 2_600_000;
export const JPEG_PREFIX = 'data:image/jpeg;base64,';

export const ALLOWED_FILTERS = new Set(['bw', 'warm', 'rosy', 'snowy']);
export const ALLOWED_THEMES = new Set(['snowflakes', 'holly', 'candycane', 'gingerbread']);
const ALLOWED_TOP_KEYS = new Set(['role', 'id', 'frames', 'heart', 'meta']);
const ALLOWED_META_KEYS = new Set(['from', 'to', 'filter', 'theme']);
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
const BOOTH_ID_RE = /^[A-Za-z0-9_-]{16,40}$/;

/**
 * Generates an unguessable, URL-safe 24-character ID (144 bits of entropy).
 */
export function generateBoothId() {
  return crypto.randomBytes(18).toString('base64url');
}

export function isValidBoothId(id) {
  return typeof id === 'string' && BOOTH_ID_RE.test(id);
}

/**
 * Validates a single JPEG data URL frame: strict prefix, base64 characters,
 * decoded byte limit, and JPEG SOI magic bytes (0xFF 0xD8 0xFF).
 */
export function validateFrame(frame, index = 0) {
  if (typeof frame !== 'string') {
    return { ok: false, status: 400, error: `Frame ${index + 1} must be a JPEG data URL string.` };
  }
  if (!frame.startsWith(JPEG_PREFIX)) {
    return { ok: false, status: 400, error: `Frame ${index + 1} must be a data:image/jpeg;base64 URL.` };
  }
  const b64 = frame.slice(JPEG_PREFIX.length);
  if (b64.length < 24) {
    return { ok: false, status: 400, error: `Frame ${index + 1} is too small to be a valid JPEG.` };
  }
  // Quick pre-decode cap (base64 expands 3 bytes -> 4 chars)
  const maxB64Len = Math.ceil((MAX_FRAME_BYTES / 3) * 4) + 4;
  if (b64.length > maxB64Len) {
    return { ok: false, status: 413, error: `Frame ${index + 1} exceeds the ${Math.round(MAX_FRAME_BYTES / 1000)} KB size limit.` };
  }
  if (b64.length % 4 !== 0 || !BASE64_RE.test(b64)) {
    return { ok: false, status: 400, error: `Frame ${index + 1} contains invalid base64 data.` };
  }
  const buf = Buffer.from(b64, 'base64');
  if (buf.length > MAX_FRAME_BYTES) {
    return { ok: false, status: 413, error: `Frame ${index + 1} exceeds the ${Math.round(MAX_FRAME_BYTES / 1000)} KB size limit.` };
  }
  if (buf.length < 16 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
    return { ok: false, status: 400, error: `Frame ${index + 1} is not a valid JPEG image.` };
  }
  return { ok: true, bytes: buf.length };
}

export function validateFrames(frames) {
  if (!Array.isArray(frames) || frames.length !== REQUIRED_FRAMES) {
    return { ok: false, status: 400, error: `Exactly ${REQUIRED_FRAMES} frames are required.` };
  }
  let totalBytes = 0;
  for (let i = 0; i < frames.length; i++) {
    const res = validateFrame(frames[i], i);
    if (!res.ok) return res;
    totalBytes += res.bytes;
  }
  if (totalBytes > MAX_FRAME_BYTES * REQUIRED_FRAMES) {
    return { ok: false, status: 413, error: 'Combined frame size exceeds the request limit.' };
  }
  return { ok: true, totalBytes };
}

export function validateHeart(heart) {
  if (heart === null || heart === undefined) {
    return { ok: true, value: null };
  }
  if (typeof heart !== 'object' || Array.isArray(heart)) {
    return { ok: false, status: 400, error: 'Heart must be an object with y and s, or null.' };
  }
  const y = Number(heart.y);
  const s = Number(heart.s);
  if (!Number.isFinite(y) || !Number.isFinite(s) || y <= 0 || y >= 1 || s <= 0 || s >= 1) {
    return { ok: false, status: 400, error: 'Heart coordinates y and s must be numbers strictly between 0 and 1.' };
  }
  return { ok: true, value: { y: Math.round(y * 10000) / 10000, s: Math.round(s * 10000) / 10000 } };
}

function sanitizeLabel(val, maxLen = 24) {
  if (typeof val !== 'string') return '';
  // Strip control chars and collapse whitespace
  return val.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function validateMeta(meta) {
  if (meta === null || meta === undefined) {
    return { ok: true, value: null };
  }
  if (typeof meta !== 'object' || Array.isArray(meta)) {
    return { ok: false, status: 400, error: 'Meta must be a plain object.' };
  }
  for (const key of Object.keys(meta)) {
    if (!ALLOWED_META_KEYS.has(key)) {
      return { ok: false, status: 400, error: `Unknown meta field: ${key}` };
    }
  }
  const clean = {};
  if ('from' in meta && meta.from != null) clean.from = sanitizeLabel(meta.from);
  if ('to' in meta && meta.to != null) clean.to = sanitizeLabel(meta.to);
  if ('filter' in meta && meta.filter != null) {
    if (!ALLOWED_FILTERS.has(meta.filter)) {
      return { ok: false, status: 400, error: 'Invalid film filter selection.' };
    }
    clean.filter = meta.filter;
  }
  if ('theme' in meta && meta.theme != null) {
    if (!ALLOWED_THEMES.has(meta.theme)) {
      return { ok: false, status: 400, error: 'Invalid strip theme selection.' };
    }
    clean.theme = meta.theme;
  }
  return { ok: true, value: Object.keys(clean).length ? clean : null };
}

export function validatePostPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'Request body must be a JSON object.' };
  }
  for (const key of Object.keys(body)) {
    if (!ALLOWED_TOP_KEYS.has(key)) {
      return { ok: false, status: 400, error: `Unexpected field: ${key}` };
    }
  }
  const { role, id, frames, heart, meta } = body;
  if (role !== 'host' && role !== 'guest') {
    return { ok: false, status: 400, error: 'role must be "host" or "guest".' };
  }
  const framesRes = validateFrames(frames);
  if (!framesRes.ok) return framesRes;

  const metaRes = validateMeta(meta);
  if (!metaRes.ok) return metaRes;

  if (role === 'host') {
    return {
      ok: true,
      value: { role: 'host', frames, meta: metaRes.value },
    };
  }

  if (!isValidBoothId(id)) {
    return { ok: false, status: 400, error: 'Invalid or missing booth id.' };
  }
  const heartRes = validateHeart(heart);
  if (!heartRes.ok) return heartRes;

  return {
    ok: true,
    value: { role: 'guest', id, frames, heart: heartRes.value, meta: metaRes.value },
  };
}
