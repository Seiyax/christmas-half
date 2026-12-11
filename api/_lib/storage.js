import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Tiny bounded write-through cache so freshly created booths are readable
 * immediately on warm instances (avoiding CDN eventual-consistency 404s).
 */
class WriteThroughCache {
  constructor(maxEntries = 32, ttlMs = 5 * 60_000) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
    this.map = new Map();
  }

  get(id, now = Date.now()) {
    const entry = this.map.get(id);
    if (!entry) return undefined;
    if (entry.expiresAt <= now) {
      this.map.delete(id);
      return undefined;
    }
    // Refresh LRU position
    this.map.delete(id);
    this.map.set(id, entry);
    return entry.value;
  }

  set(id, value, now = Date.now()) {
    if (this.map.has(id)) this.map.delete(id);
    this.map.set(id, { value, expiresAt: now + this.ttlMs });
    while (this.map.size > this.maxEntries) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
    }
  }

  delete(id) {
    this.map.delete(id);
  }
}

/**
 * In-memory storage adapter (great for unit/E2E tests).
 */
export class MemoryStorageAdapter {
  constructor() {
    this.name = 'memory';
    this.ready = true;
    this.store = new Map();
  }

  async get(id) {
    const raw = this.store.get(id);
    return raw ? structuredClone(raw) : null;
  }

  async put(id, record) {
    this.store.set(id, structuredClone(record));
  }

  async del(id) {
    this.store.delete(id);
  }

  async sweepExpired(now = Date.now()) {
    let removed = 0;
    for (const [id, rec] of this.store.entries()) {
      if (isRecordExpired(rec, now)) {
        this.store.delete(id);
        removed++;
      }
    }
    return removed;
  }
}

/**
 * Local disk JSON adapter (used by `npm run dev` when BLOB_READ_WRITE_TOKEN is unset,
 * so two phones on the same Wi-Fi / two browsers work out of the box!).
 */
export class LocalFileStorageAdapter {
  constructor(dir = path.resolve(process.cwd(), '.local-booths')) {
    this.name = 'local-file';
    this.ready = true;
    this.dir = dir;
    this.cache = new WriteThroughCache();
  }

  filePath(id) {
    return path.join(this.dir, `${id}.json`);
  }

  async ensureDir() {
    await fs.mkdir(this.dir, { recursive: true });
  }

  async get(id) {
    const cached = this.cache.get(id);
    if (cached !== undefined) return structuredClone(cached);
    try {
      const txt = await fs.readFile(this.filePath(id), 'utf8');
      const parsed = JSON.parse(txt);
      this.cache.set(id, parsed);
      return structuredClone(parsed);
    } catch (err) {
      if (err && err.code === 'ENOENT') return null;
      throw err;
    }
  }

  async put(id, record) {
    await this.ensureDir();
    const target = this.filePath(id);
    const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(record), 'utf8');
    await fs.rename(tmp, target);
    this.cache.set(id, structuredClone(record));
  }

  async del(id) {
    this.cache.delete(id);
    try {
      await fs.unlink(this.filePath(id));
    } catch (err) {
      if (!err || err.code !== 'ENOENT') throw err;
    }
  }

  async sweepExpired(now = Date.now()) {
    let removed = 0;
    try {
      const files = await fs.readdir(this.dir);
      for (const f of files.slice(0, 40)) {
        if (!f.endsWith('.json')) continue;
        const id = f.slice(0, -5);
        try {
          const rec = await this.get(id);
          if (rec && isRecordExpired(rec, now)) {
            await this.del(id);
            removed++;
          }
        } catch {
          // Ignore malformed/in-flight files during sweep
        }
      }
    } catch {
      // Directory doesn't exist yet
    }
    return removed;
  }
}

/**
 * Default production adapter: Vercel Blob.
 *
 * Uses immutable objects per phase:
 *   - `booths/<id>.json`      written once by the host
 *   - `booths/<id>-done.json` written once when the guest finishes
 *
 * Why two immutable objects instead of overwriting?
 *   1. Completely eliminates Vercel Blob edge-cache staleness when the guest completes a booth.
 *   2. Avoids `allowOverwrite` version differences across `@vercel/blob` releases.
 *   3. Booth IDs have 144 bits of cryptographic entropy and are never listed or exposed as raw URLs.
 */
export class VercelBlobStorageAdapter {
  constructor({ token, access = 'public', prefix = 'booths/' } = {}) {
    this.name = 'vercel-blob';
    this.ready = Boolean(token);
    this.token = token;
    this.access = access;
    this.prefix = prefix;
    this.cache = new WriteThroughCache();
    this._sdkPromise = null;
  }

  async sdk() {
    if (!this._sdkPromise) {
      this._sdkPromise = import('@vercel/blob');
    }
    return this._sdkPromise;
  }

  hostKey(id) {
    return `${this.prefix}${id}.json`;
  }

  doneKey(id) {
    return `${this.prefix}${id}-done.json`;
  }

  async _fetchBlobJson(url) {
    const fetchUrl = `${url}${url.includes('?') ? '&' : '?'}cb=${Date.now()}`;
    const res = await fetch(fetchUrl, {
      cache: 'no-store',
      headers: this.access === 'private' ? { Authorization: `Bearer ${this.token}` } : {},
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new Error(`Blob fetch failed (${res.status})`);
    }
    return res.json();
  }

  async get(id) {
    const cached = this.cache.get(id);
    // Completed booths are immutable -> safe to serve directly from warm instance cache
    if (cached && cached.guest) {
      return structuredClone(cached);
    }

    const { list } = await this.sdk();
    const { blobs } = await list({
      token: this.token,
      prefix: `${this.prefix}${id}`,
      limit: 5,
    });

    const doneBlob = blobs.find((b) => b.pathname === this.doneKey(id));
    const hostBlob = blobs.find((b) => b.pathname === this.hostKey(id));
    const chosen = doneBlob || hostBlob;

    if (!chosen) {
      // Fall back to warm write-through cache if the brand-new blob is still propagating
      return cached ? structuredClone(cached) : null;
    }

    const parsed = await this._fetchBlobJson(chosen.url);
    if (!parsed) {
      return cached ? structuredClone(cached) : null;
    }
    this.cache.set(id, parsed);
    return parsed;
  }

  async put(id, record) {
    const { put } = await this.sdk();
    const pathname = record.guest ? this.doneKey(id) : this.hostKey(id);
    await put(pathname, JSON.stringify(record), {
      token: this.token,
      access: this.access,
      addRandomSuffix: false,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
    this.cache.set(id, structuredClone(record));
  }

  async del(id) {
    this.cache.delete(id);
    const { list, del } = await this.sdk();
    try {
      const { blobs } = await list({
        token: this.token,
        prefix: `${this.prefix}${id}`,
        limit: 5,
      });
      const urls = blobs
        .filter((b) => b.pathname === this.hostKey(id) || b.pathname === this.doneKey(id))
        .map((b) => b.url);
      if (urls.length) {
        await del(urls, { token: this.token });
      }
    } catch {
      // Already deleted or missing
    }
  }

  async sweepExpired(now = Date.now(), maxChecked = 15) {
    const { list, del } = await this.sdk();
    let removed = 0;
    try {
      const { blobs } = await list({
        token: this.token,
        prefix: this.prefix,
        limit: maxChecked,
      });
      for (const blob of blobs) {
        try {
          const rec = await this._fetchBlobJson(blob.url);
          if (rec && isRecordExpired(rec, now)) {
            await del(blob.url, { token: this.token });
            if (rec.id) this.cache.delete(rec.id);
            removed++;
          }
        } catch {
          // Skip individual errors during best-effort sweep
        }
      }
    } catch {
      // Non-fatal cleanup error
    }
    return removed;
  }
}

export function isRecordExpired(record, now = Date.now()) {
  if (!record || typeof record !== 'object') return true;
  const hardExpiry = Number(record.expiresAt) || 0;
  const softExpiry = Number(record.deleteAfter) || hardExpiry;
  const cutoff = Math.min(hardExpiry || Infinity, softExpiry || Infinity);
  return Number.isFinite(cutoff) && now >= cutoff;
}

export function createStorageAdapter(env = process.env) {
  const mode = (env.STORAGE_ADAPTER || '').toLowerCase();
  if (mode === 'memory') return new MemoryStorageAdapter();
  if (mode === 'file') return new LocalFileStorageAdapter(env.LOCAL_BOOTHS_DIR);

  if (env.BLOB_READ_WRITE_TOKEN) {
    return new VercelBlobStorageAdapter({
      token: env.BLOB_READ_WRITE_TOKEN,
      access: env.BLOB_ACCESS || 'public',
    });
  }

  // On Vercel without a Blob token, signal `null` so client drops gracefully to demo mode
  if (env.VERCEL) {
    return null;
  }

  // Local development default: persistent local JSON folder
  return new LocalFileStorageAdapter(env.LOCAL_BOOTHS_DIR);
}
