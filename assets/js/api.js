import CONFIG from '../../config.js';

const MINE_KEY = 'otherhalf-mine';
const ARCHIVE_KEY = 'otherhalf-archive-v1';
const LOCAL_PREFIX = 'otherhalf:';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function cleanHeart(h) {
  if (!h || typeof h !== 'object') return null;
  const y = Number(h.y);
  const s = Number(h.s);
  return Number.isFinite(y) && Number.isFinite(s) && y > 0 && y < 1 && s > 0 && s < 1
    ? { y, s }
    : null;
}

export function getMyBoothIds() {
  try {
    return JSON.parse(localStorage.getItem(MINE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function markBoothMine(id) {
  try {
    const next = [...new Set([...getMyBoothIds(), id])].slice(-30);
    localStorage.setItem(MINE_KEY, JSON.stringify(next));
  } catch {}
}

export function getStudioArchive() {
  try {
    const list = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveStudioArchiveEntry(entry) {
  if (!entry || !entry.id) return;
  try {
    const prev = getStudioArchive().filter((item) => item.id !== entry.id);
    const next = [
      {
        id: entry.id,
        role: entry.role || 'host',
        status: entry.status || 'waiting',
        from: (entry.from || '').trim(),
        to: (entry.to || '').trim(),
        theme: entry.theme || 'holly',
        updatedAt: Date.now(),
        thumb: entry.thumb || '',
      },
      ...prev,
    ].slice(0, 14);
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(next));
  } catch {}
}

export function clearStudioArchive() {
  try {
    localStorage.removeItem(ARCHIVE_KEY);
  } catch {}
}

/**
 * Generates an unguessable 24-char ID for local demo mode matching backend ID rules.
 */
function generateDemoId() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

/**
 * Booth storage client: talks to `/api/booth` when deployed/running locally,
 * or falls back transparently to localStorage demo mode if static-only.
 */
export const boothApi = {
  mode: 'local', // 'api' | 'local'
  adapter: 'localStorage',

  localKey(id) {
    return LOCAL_PREFIX + id;
  },

  async detect() {
    try {
      const r = await fetch(`${CONFIG.api.endpoint}?ping=1`, { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        if (j && j.ok && j.blob) {
          this.mode = 'api';
          this.adapter = j.adapter || 'api';
          return 'api';
        }
      }
    } catch {
      // Static hosting without API -> demo mode
    }
    this.mode = 'local';
    this.adapter = 'localStorage';
    return 'local';
  },

  /**
   * Sends JSON with upload progress reporting via XHR when onProgress is passed,
   * falling back to fetch otherwise.
   */
  request(method, query = '', body = null, onProgress = null) {
    const url = CONFIG.api.endpoint + query;
    if (body && typeof onProgress === 'function' && typeof XMLHttpRequest !== 'undefined') {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.timeout = 30_000;
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            onProgress(Math.min(0.95, ev.loaded / ev.total));
          }
        };
        xhr.onload = () => {
          let json = {};
          try {
            json = JSON.parse(xhr.responseText || '{}');
          } catch {}
          if (xhr.status >= 200 && xhr.status < 300) {
            onProgress(1);
            resolve(json);
          } else {
            const err = new Error(json.error || `Request failed (${xhr.status})`);
            err.status = xhr.status;
            reject(err);
          }
        };
        xhr.onerror = () => {
          const err = new Error('Network connection interrupted.');
          err.status = 0;
          reject(err);
        };
        xhr.ontimeout = () => {
          const err = new Error('Upload timed out — check your signal and try again.');
          err.status = 408;
          reject(err);
        };
        xhr.send(JSON.stringify(body));
      });
    }

    return fetch(url, {
      method,
      cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    }).then(async (r) => {
      const json = await r.json().catch(() => ({}));
      if (!r.ok) {
        const err = new Error(json.error || `Request failed (${r.status})`);
        err.status = r.status;
        throw err;
      }
      return json;
    });
  },

  async create(frames, meta = null, onProgress = null) {
    if (this.mode === 'api') {
      const payload = { role: 'host', frames };
      if (meta) payload.meta = meta;
      const res = await this.request('POST', '', payload, onProgress);
      return res.id;
    }
    if (onProgress) onProgress(0.5);
    const id = generateDemoId();
    localStorage.setItem(
      this.localKey(id),
      JSON.stringify({
        host: frames,
        guest: null,
        heart: null,
        meta: meta || null,
      })
    );
    if (onProgress) onProgress(1);
    return id;
  },

  async status(id) {
    if (this.mode === 'api') {
      return this.request('GET', `?id=${encodeURIComponent(id)}&status=1`);
    }
    const raw = JSON.parse(localStorage.getItem(this.localKey(id)) || 'null');
    if (!raw) {
      const err = new Error('Booth not found.');
      err.status = 404;
      throw err;
    }
    return { host: true, guest: Boolean(raw.guest) };
  },

  async get(id) {
    if (this.mode === 'api') {
      return this.request('GET', `?id=${encodeURIComponent(id)}`);
    }
    const raw = JSON.parse(localStorage.getItem(this.localKey(id)) || 'null');
    if (!raw) {
      const err = new Error('Booth not found.');
      err.status = 404;
      throw err;
    }
    return raw;
  },

  /**
   * Loads a booth with friendly retries in API mode in case a freshly created
   * blob is still propagating across CDN regions.
   */
  async loadWithRetry(id, onWaiting = null) {
    const delays = this.mode === 'api' ? CONFIG.api.loadRetryDelaysMs : [];
    let attempt = 0;
    while (true) {
      try {
        return await this.get(id);
      } catch (err) {
        if (err.status !== 404 || attempt >= delays.length) {
          throw err;
        }
        if (typeof onWaiting === 'function') {
          onWaiting(attempt + 1, delays.length);
        }
        await sleep(delays[attempt]);
        attempt++;
      }
    }
  },

  async finish(id, frames, heart = null, meta = null, onProgress = null) {
    if (this.mode === 'api') {
      const payload = { role: 'guest', id, frames, heart: cleanHeart(heart) };
      if (meta) payload.meta = meta;
      return this.request('POST', '', payload, onProgress);
    }
    if (onProgress) onProgress(0.5);
    const raw = JSON.parse(localStorage.getItem(this.localKey(id)) || 'null');
    if (!raw) {
      const err = new Error('Booth not found.');
      err.status = 404;
      throw err;
    }
    if (raw.guest) {
      const err = new Error('This booth has already been finished.');
      err.status = 409;
      throw err;
    }
    raw.guest = frames;
    raw.heart = cleanHeart(heart);
    if (meta && (meta.to || meta.theme)) {
      raw.meta = {
        ...(raw.meta || {}),
        ...(meta.to ? { to: meta.to } : {}),
        ...(meta.theme ? { theme: meta.theme } : {}),
      };
    }
    localStorage.setItem(this.localKey(id), JSON.stringify(raw));
    if (onProgress) onProgress(1);
    return { ok: true };
  },
};
