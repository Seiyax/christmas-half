/**
 * Lightweight database-free per-IP sliding-window rate limiter.
 * Safe for Vercel serverless warm instances and local Node servers.
 */
export class RateLimiter {
  constructor({
    postLimit = 25,
    postWindowMs = 10 * 60_000,
    getLimit = 180,
    getWindowMs = 60_000,
    maxKeys = 2000,
  } = {}) {
    this.postLimit = postLimit;
    this.postWindowMs = postWindowMs;
    this.getLimit = getLimit;
    this.getWindowMs = getWindowMs;
    this.maxKeys = maxKeys;
    this.buckets = new Map();
  }

  check(ip, kind = 'get', now = Date.now()) {
    const key = `${kind}:${ip || 'unknown'}`;
    const limit = kind === 'post' ? this.postLimit : this.getLimit;
    const windowMs = kind === 'post' ? this.postWindowMs : this.getWindowMs;

    if (this.buckets.size > this.maxKeys) {
      this.prune(now);
    }

    const cutoff = now - windowMs;
    let stamps = this.buckets.get(key) || [];
    stamps = stamps.filter((t) => t > cutoff);

    if (stamps.length >= limit) {
      const oldest = stamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      this.buckets.set(key, stamps);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    stamps.push(now);
    this.buckets.set(key, stamps);
    return { allowed: true, remaining: Math.max(0, limit - stamps.length), retryAfterSec: 0 };
  }

  prune(now = Date.now()) {
    const maxWin = Math.max(this.postWindowMs, this.getWindowMs);
    const cutoff = now - maxWin;
    for (const [k, stamps] of this.buckets.entries()) {
      const recent = stamps.filter((t) => t > cutoff);
      if (recent.length === 0) this.buckets.delete(k);
      else this.buckets.set(k, recent);
    }
    // Hard cap oldest keys if still above limit
    while (this.buckets.size > this.maxKeys) {
      const firstKey = this.buckets.keys().next().value;
      this.buckets.delete(firstKey);
    }
  }
}

export function getClientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  const real = req.headers?.['x-real-ip'];
  if (typeof real === 'string' && real.trim()) {
    return real.trim();
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}
