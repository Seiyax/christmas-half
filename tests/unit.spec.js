import test from 'node:test';
import assert from 'node:assert/strict';

import CONFIG from '../config.js';
import { beatPulseAt, beatsToTimestamps, resolveSchedule, shotProgress } from '../assets/js/beats.js';
import { createQrMatrix } from '../assets/js/qr.js';
import {
  generateBoothId,
  isValidBoothId,
  MAX_FRAME_BYTES,
  validateFrame,
  validateFrames,
  validateHeart,
  validatePostPayload,
} from '../api/_lib/validate.js';
import { createBoothHandler } from '../api/booth.js';
import { MemoryStorageAdapter } from '../api/_lib/storage.js';
import { RateLimiter } from '../api/_lib/ratelimit.js';

// Minimal syntactically valid JPEG header + bytes for testing
const VALID_JPEG =
  'data:image/jpeg;base64,' +
  Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
    0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
  ]).toString('base64');

const FOUR_JPEGS = [VALID_JPEG, VALID_JPEG, VALID_JPEG, VALID_JPEG];

function invokeHandler(handler, { method = 'GET', url = '/api/booth', body = undefined, headers = {}, ip = '10.0.0.1' } = {}) {
  return new Promise((resolve) => {
    const resHeaders = {};
    const req = {
      method,
      url,
      headers: {
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        'x-forwarded-for': ip,
        ...headers,
      },
      body,
      socket: { remoteAddress: ip },
    };
    const res = {
      statusCode: 200,
      setHeader(k, v) {
        resHeaders[k.toLowerCase()] = v;
      },
      end(payload = '') {
        let json = null;
        try {
          json = payload ? JSON.parse(payload) : null;
        } catch {}
        resolve({ status: res.statusCode, headers: resHeaders, body: json, raw: payload });
      },
    };
    handler(req, res);
  });
}

/* ============================================================================
   1. Beat Helper Tests
   ============================================================================ */

test('beatsToTimestamps converts BPM + beat numbers + offset accurately', () => {
  const ts120 = beatsToTimestamps([1, 2, 3, 4], 120, 0);
  assert.deepEqual(ts120, [0.5, 1, 1.5, 2]);

  const ts112 = beatsToTimestamps([6, 13, 20, 27], 112, 0.25);
  assert.deepEqual(ts112, [3.464, 7.214, 10.964, 14.714]);

  assert.throws(() => beatsToTimestamps([], 120), /non-empty/);
  assert.throws(() => beatsToTimestamps([1], 0), /positive/);
  assert.throws(() => beatsToTimestamps([-1], 120), /Invalid beat/);
});

test('resolveSchedule handles BPM mode, explicit override, and fastMode', () => {
  const sched = resolveSchedule({ bpm: 120, offsetSec: 0.5, shotBeats: [2, 4, 6, 8], endBeat: 10 });
  assert.deepEqual(sched.shots, [1.5, 2.5, 3.5, 4.5]);
  assert.equal(sched.end, 5.5);

  const override = resolveSchedule({
    bpm: 108,
    shotsOverride: [3.35, 7.8, 13.1, 16.7],
    endOverride: 16.9,
  });
  assert.deepEqual(override.shots, [3.35, 7.8, 13.1, 16.7]);
  assert.equal(override.end, 16.9);

  const fast = resolveSchedule({ bpm: 112 }, { fastMode: true });
  assert.equal(fast.shots.length, 4);
  assert.ok(fast.end < 3, 'fastMode should complete in under 3 seconds');
});

test('beatPulseAt peaks on beat boundaries and decays cleanly', () => {
  const onBeat = beatPulseAt(1.0, 120, 0);
  const midBeat = beatPulseAt(1.25, 120, 0);
  assert.ok(onBeat > 0.95);
  assert.ok(midBeat < onBeat * 0.2);
  assert.equal(beatPulseAt(0.1, 120, 0.5), 0);
});

test('shotProgress clamps cleanly between 0 and 1', () => {
  const shots = [3, 6, 9, 12];
  assert.equal(shotProgress(0, shots, 0, 1.5), 0);
  assert.equal(shotProgress(4.5, shots, 1), 0.5);
  assert.equal(shotProgress(15, shots, 4), 1);
});

/* ============================================================================
   2. Crypto ID Generation & Strict API Input Validation
   ============================================================================ */

test('generateBoothId produces unguessable >= 16-char unique URL-safe IDs', () => {
  const seen = new Set();
  for (let i = 0; i < 150; i++) {
    const id = generateBoothId();
    assert.ok(id.length >= 16, `Expected length >= 16, got ${id.length}`);
    assert.ok(isValidBoothId(id), `Generated id failed validation: ${id}`);
    assert.ok(!seen.has(id), 'Duplicate booth id generated');
    seen.add(id);
  }

  assert.equal(isValidBoothId('short'), false);
  assert.equal(isValidBoothId('../../../etc/passwd'), false);
  assert.equal(isValidBoothId('has spaces and !@# symbols'), false);
});

test('validateFrame enforces JPEG data URL prefix, magic bytes, and size limits', () => {
  assert.equal(validateFrame(VALID_JPEG).ok, true);

  // Reject PNG data URL
  const png = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).toString('base64');
  assert.equal(validateFrame(png).ok, false);

  // Reject non-JPEG bytes disguised as JPEG data URL
  const fakeJpeg = 'data:image/jpeg;base64,' + Buffer.from('<html><script>alert(1)</script></html>').toString('base64');
  assert.equal(validateFrame(fakeJpeg).ok, false);

  // Reject oversized JPEG frame with 413
  const hugeBuf = Buffer.alloc(MAX_FRAME_BYTES + 1024, 0x11);
  hugeBuf[0] = 0xff;
  hugeBuf[1] = 0xd8;
  hugeBuf[2] = 0xff;
  const hugeRes = validateFrame('data:image/jpeg;base64,' + hugeBuf.toString('base64'));
  assert.equal(hugeRes.ok, false);
  assert.equal(hugeRes.status, 413);
});

test('validateFrames, validateHeart, and validatePostPayload enforce strict schemas', () => {
  assert.equal(validateFrames(FOUR_JPEGS).ok, true);
  assert.equal(validateFrames([VALID_JPEG, VALID_JPEG]).ok, false);
  assert.equal(validateFrames([...FOUR_JPEGS, VALID_JPEG]).ok, false);

  assert.deepEqual(validateHeart(null), { ok: true, value: null });
  assert.deepEqual(validateHeart({ y: 0.6, s: 0.3 }), { ok: true, value: { y: 0.6, s: 0.3 } });
  assert.equal(validateHeart({ y: 1.2, s: 0.3 }).ok, false);
  assert.equal(validateHeart({ y: 0.5, s: 0 }).ok, false);

  // Reject unknown top-level keys
  const extraKey = validatePostPayload({ role: 'host', frames: FOUR_JPEGS, evil: true });
  assert.equal(extraKey.ok, false);

  // Sanitize meta labels and reject bad filter/theme
  const cleanMeta = validatePostPayload({
    role: 'host',
    frames: FOUR_JPEGS,
    meta: { from: '  Alice\n\t ', to: 'Bob', filter: 'rosy', theme: 'candycane' },
  });
  assert.equal(cleanMeta.ok, true);
  assert.equal(cleanMeta.value.meta.from, 'Alice');

  const badFilter = validatePostPayload({
    role: 'host',
    frames: FOUR_JPEGS,
    meta: { filter: 'sepia-hack' },
  });
  assert.equal(badFilter.ok, false);
});

/* ============================================================================
   3. Serverless Booth API Handler Lifecycle, Expiry, 409 & Rate Limiting
   ============================================================================ */

test('api/booth full host -> status -> guest -> 409 double-finish -> expiry lifecycle', async () => {
  let fakeNow = 1_700_000_000_000;
  const storage = new MemoryStorageAdapter();
  const handler = createBoothHandler({
    storage,
    limiter: new RateLimiter({ postLimit: 50, getLimit: 200 }),
    ttlHours: 24 * 7,
    completedTtlHours: 24,
    nowFn: () => fakeNow,
  });

  // 1. Ping
  const ping = await invokeHandler(handler, { method: 'GET', url: '/api/booth?ping=1' });
  assert.equal(ping.status, 200);
  assert.equal(ping.body.ok, true);
  assert.equal(ping.body.blob, true);
  assert.match(ping.headers['x-robots-tag'], /noindex/);
  assert.match(ping.headers['cache-control'], /no-store/);

  // 2. Host creates booth
  const created = await invokeHandler(handler, {
    method: 'POST',
    url: '/api/booth',
    body: {
      role: 'host',
      frames: FOUR_JPEGS,
      meta: { from: 'Clara', to: 'Leo', filter: 'warm', theme: 'holly' },
    },
  });
  assert.equal(created.status, 201);
  assert.ok(isValidBoothId(created.body.id));
  const id = created.body.id;

  // 3. Status before guest finishes
  const st1 = await invokeHandler(handler, { method: 'GET', url: `/api/booth?id=${id}&status=1` });
  assert.equal(st1.status, 200);
  assert.deepEqual(st1.body, { host: true, guest: false });

  // 4. Guest finishes booth and selects the Christmas strip frame!
  const finish = await invokeHandler(handler, {
    method: 'POST',
    url: '/api/booth',
    body: {
      role: 'guest',
      id,
      frames: FOUR_JPEGS,
      heart: { y: 0.6, s: 0.3 },
      meta: { to: 'Leo ✨', theme: 'candycane' },
    },
  });
  assert.equal(finish.status, 200);
  assert.deepEqual(finish.body, { ok: true });

  // 5. Double-finish returns 409 Conflict
  const doubleFinish = await invokeHandler(handler, {
    method: 'POST',
    url: '/api/booth',
    body: { role: 'guest', id, frames: FOUR_JPEGS, heart: null },
  });
  assert.equal(doubleFinish.status, 409);

  // 6. Reading completed booth returns both halves, heart & guest-chosen theme
  const loaded = await invokeHandler(handler, { method: 'GET', url: `/api/booth?id=${id}` });
  assert.equal(loaded.status, 200);
  assert.equal(loaded.body.host.length, 4);
  assert.equal(loaded.body.guest.length, 4);
  assert.deepEqual(loaded.body.heart, { y: 0.6, s: 0.3 });
  assert.equal(loaded.body.meta.from, 'Clara');
  assert.equal(loaded.body.meta.to, 'Leo ✨');
  assert.equal(loaded.body.meta.theme, 'candycane');

  // 7. Auto-deletion after completedTtlHours (24h)
  fakeNow += 25 * 3600_000;
  const expired = await invokeHandler(handler, { method: 'GET', url: `/api/booth?id=${id}` });
  assert.equal(expired.status, 404);
  assert.equal(await storage.get(id), null, 'Expired booth should be deleted from storage');

  // 8. Disallowed method returns 405
  const del = await invokeHandler(handler, { method: 'DELETE', url: `/api/booth?id=${id}` });
  assert.equal(del.status, 405);
});

test('api/booth rate limiter blocks burst abuse with 429 and Retry-After', async () => {
  const storage = new MemoryStorageAdapter();
  const handler = createBoothHandler({
    storage,
    limiter: new RateLimiter({ postLimit: 2, getLimit: 5 }),
  });

  const payload = { role: 'host', frames: FOUR_JPEGS };
  const r1 = await invokeHandler(handler, { method: 'POST', body: payload, ip: '203.0.113.5' });
  const r2 = await invokeHandler(handler, { method: 'POST', body: payload, ip: '203.0.113.5' });
  const r3 = await invokeHandler(handler, { method: 'POST', body: payload, ip: '203.0.113.5' });

  assert.equal(r1.status, 201);
  assert.equal(r2.status, 201);
  assert.equal(r3.status, 429);
  assert.ok(Number(r3.headers['retry-after']) >= 1);
});

/* ============================================================================
   4. Local QR Generator Sanity Test
   ============================================================================ */

test('createQrMatrix generates valid ECC-H square QR matrix for booth share URLs', () => {
  const sampleUrl = `https://christmas-half.vercel.app/?b=${generateBoothId()}`;
  const qr = createQrMatrix(sampleUrl);
  assert.equal(qr.ecc, 'H');
  assert.equal(qr.size, qr.version * 4 + 17);
  assert.equal(qr.grid.length, qr.size);
  assert.equal(qr.grid[0].length, qr.size);
  // Top-left finder corner must be dark (1)
  assert.equal(qr.grid[0][0], 1);
  assert.equal(qr.grid[6][6], 1);
});

test('CONFIG chorus audio and word-timed side lyrics timeline are strictly ascending', () => {
  assert.equal(CONFIG.music.audioSrc, 'assets/audio/song.m4a');
  assert.equal(CONFIG.lyricsTimeline.length, 4);
  let prev = -1;
  for (const line of CONFIG.lyricsTimeline) {
    assert.ok(line.words.length >= 5, 'Each chorus line should have word timestamps');
    assert.ok(line.start >= prev, 'Line starts must not go backwards');
    for (const word of line.words) {
      assert.ok(word.t >= prev, `Word "${word.w}" timestamp must ascend`);
      prev = word.t;
    }
  }
});
