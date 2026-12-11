# 🎄 other half — Cozy Christmas Photo Booth for Two

**other half** is an asynchronous, beat-synced holiday photo booth for two people in two different rooms or cities.

1. **Take your half** — step into the red-curtain Christmas booth, pick a film look and strip frame, and strike 4 poses on the musical beats (left half of each photo).
2. **Send the link** — share a private gift link (`?b=<id>`) via Web Share, copy button, or locally generated QR code.
3. **Unwrap together** — your person opens the link, sees your half appear on the exact same beats, finishes the right half (with an unfolding paper-heart moment), and the festive 4-photo strip prints with a ribbon bow for both of you!

---

## Quick Start

Requires **Node.js 20+**. Zero frontend build step required.

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:3000** in two browser windows (or two devices on your local network using `HOST=0.0.0.0 npm run dev`).

### Re-render 3D Assets in Blender 5.3 (Optional)

All mascots, icons, countdown baubles, articulated gift box layers, mistletoe, satin bow, and stitched heart halves are procedurally sculpted and Cycles-rendered via Python scripts in `blender/`. To customize colors/models and re-render all 3D assets:

```bash
npm run render:blender      # Runs Blender headless with Cycles + OpenImageDenoise
npm run generate:assets     # Rebuilds the 1200x630 3D Open Graph social card
```

### Run Tests

```bash
# Unit tests (beat helper, crypto IDs, JPEG validation, API lifecycle, 409, expiry, rate limit, QR)
npm run test:unit

# Playwright end-to-end tests (full host -> guest -> heart -> printed strip + error states)
npx playwright install chromium   # one-time browser install
npm run test:e2e

# Everything together
npm test
```

> **Tip:** Append `?fast=1` to any URL during local development to compress the countdown and beat timings to ~2 seconds while testing the full pipeline.

---

## Project Structure

```text
/
  index.html                 Static entry page (zero framework, zero build step)
  config.js                  Single source of truth: brand, strings, palette, BPM/beats, themes, flags
  manifest.webmanifest       PWA manifest (Add to Home Screen friendly)
  sw.js                      Offline app-shell service worker (never caches private photo API calls)
  scripts/
    dev-server.js            Zero-dependency local dev server mounting static files + /api/booth
    generate-assets.js       Regenerates 1200x630 3D Open Graph card
  vercel.json                Vercel headers (noindex/no-store on API) & function limits
  api/
    booth.js                 Vercel serverless API implementing the exact /api/booth contract
    _lib/
      storage.js             Swappable storage adapters (VercelBlob, LocalFile, Memory) + LRU cache
      validate.js            24-char crypto IDs, strict JPEG magic-byte validation, size caps
      ratelimit.js           Database-free per-IP sliding-window rate limiter
  assets/
    css/                     tokens.css, layout.css, booth.css, strip.css, effects.css
    js/                      main, beats, audio, camera, filters, api, hands, heart, effects, strip, mascots, qr, ui, flow
    audio/                   Licensing README + placeholder (built-in Web Audio Christmas jingle works out of the box)
    img/                     icon.svg, icon-192.png, icon-512.png, og-card.svg, og-card.png
  scripts/
    generate-assets.js       Regenerates PNG PWA icons and 1200x630 OG card from vector SVGs
  tests/
    unit.spec.js             Node built-in unit tests
    e2e.spec.js              Playwright end-to-end tests with fake camera streams
```

---

## How to Retheme (`config.js`)

Almost every visual, audio, copy, and behavioral knob lives in [`config.js`](./config.js):

- **Colors:** edit `CONFIG.palette` — tokens are applied dynamically to `:root` CSS custom properties on boot.
- **Copy & Tone:** edit `CONFIG.strings` (every headline, button label, hint, error message, and toast).
- **Film Looks:** edit or extend `CONFIG.filters` (`bw`, `warm`, `rosy`, `snowy`).
- **Strip Frame Themes:** edit `CONFIG.themes` (`snowflakes`, `holly`, `candycane`, `gingerbread`).
- **Heart Moment:** edit `CONFIG.heart`:
  - `src: ''` uses the built-in procedural unfolding paper-heart animation (no external MP4 needed). Set `src: 'assets/video/heart.mp4'` if you want to override it with a custom video (corner chroma-keying via `keySoft` still works automatically).
  - `needsHands: false` (default forgiving mode) always rewards pose 1 with the paper heart. Set `needsHands: true` to require MediaPipe hand detection across the seam (pinned to `@mediapipe/tasks-vision@0.10.35`, lazy-loaded only for the guest, with a 2.8 s timeout and graceful fallback).
- **Feature Toggles:** toggle `snowfall`, `fairyLights`, `mistletoe`, `curtainIntro`, `qrCode`, `gridLayout`, `replayModal`, or `maxVolume` under `CONFIG.features`.

---

## How to Change the Song, Beats & Captions

Out of the box, **other half** synthesizes a **100% original, royalty-free Christmas music-box jingle** with Web Audio so you never hit missing-file errors or copyright issues.

To use your own licensed track:

1. Place a 15–20 second clip (AAC/M4A, ~128 kbps) at `assets/audio/song.m4a`.
2. In `config.js`, set `CONFIG.music.audioSrc = 'assets/audio/song.m4a'`.
3. Choose either **BPM + beat numbers** (converted automatically via `beatsToTimestamps()` in `assets/js/beats.js`):
   ```js
   music: {
     bpm: 108,
     offsetSec: 0.2,
     shotBeats: [6, 14, 23, 30],
     endBeat: 32,
     shotsOverride: null,
     audioSrc: 'assets/audio/song.m4a',
     useSynthJingle: true,
   }
   ```
   **Or** provide exact second timestamps directly via `shotsOverride: [3.35, 7.8, 13.1, 16.7]` and `endOverride: 16.9`.
4. Edit `CONFIG.captions` with 4 short lines (one per photo). Leave any slot `''` to fall back to `"pose N of 4"`.

If a phone blocks audio playback (iOS silent mode or strict autoplay), the booth automatically falls back to silent visual beat timing so the session never gets stuck.

---

## Deploy in 5 Minutes

### Option A: Vercel + Vercel Blob (Default, Recommended)

1. Push this repository to GitHub / GitLab / Bitbucket (or run `npx vercel` directly from this folder).
2. In the **Vercel Dashboard**, import the project (Framework Preset: **Other**, Build Command: *(leave empty)*, Output Directory: `.`).
3. Open your project's **Storage** tab → **Create Database** → choose **Blob** → connect it to the project. Vercel automatically injects `BLOB_READ_WRITE_TOKEN`.
4. *(Optional)* Add environment variables under **Settings → Environment Variables**:
   - `BOOTH_TTL_HOURS=168` (default: 7 days before unopened booths expire)
   - `COMPLETED_TTL_HOURS=24` (default: 24 hours after both halves finish before photos auto-delete)
   - `RATE_LIMIT_MAX_POST=25` / `RATE_LIMIT_MAX_GET=180`
5. Redeploy (`npx vercel --prod`) and open `https://<your-app>.vercel.app/api/booth?ping=1` — verify it returns `{ "ok": true, "blob": true, "adapter": "vercel-blob" }`.

> **Without `BLOB_READ_WRITE_TOKEN` on Vercel:** `/api/booth?ping=1` safely returns `blob: false` and the client automatically drops into single-browser Demo Mode rather than crashing.

### Option B: Cloudflare Pages Functions + KV (Swappable Adapter Alternative)

Because `api/_lib/storage.js` isolates storage behind a tiny 3-method adapter (`get`, `put`, `del`), you can deploy on **Cloudflare Pages** in ~2 minutes:

1. Create a KV namespace in Cloudflare Dashboard (`BOOTHS_KV`) and bind it to your Pages project.
2. Create `functions/api/booth.js` that maps `request` / `env.BOOTHS_KV` to a 15-line KV adapter:
   ```js
   class CloudflareKvAdapter {
     constructor(kv) { this.kv = kv; this.name = 'cf-kv'; this.ready = Boolean(kv); }
     async get(id) { return this.kv.get(`booth:${id}`, 'json'); }
     async put(id, rec) {
       const ttlSec = Math.max(60, Math.ceil((rec.deleteAfter - Date.now()) / 1000));
       await this.kv.put(`booth:${id}`, JSON.stringify(rec), { expirationTtl: ttlSec });
     }
     async del(id) { await this.kv.delete(`booth:${id}`); }
   }
   ```
   Pass that adapter + `validatePostPayload` from `api/_lib/validate.js` into your Cloudflare Pages Function (KV automatically honors `expirationTtl` for effortless zero-cron expiry!).

---

## Privacy & Security

- **Unguessable private links:** every booth gets a 24-character crypto-random ID (`crypto.randomBytes(18).toString('base64url')`, 144 bits of entropy).
- **Non-listable:** no listing endpoint exists and raw storage URLs are never exposed to clients.
- **Auto-deletion:** unfinished booths expire after 7 days (configurable); finished booths auto-delete 24 hours after both halves complete, both on read and via opportunistic background sweeps.
- **Strict input validation:** enforces exactly 4 frames, `data:image/jpeg;base64,` prefix, valid base64, JPEG SOI magic bytes (`0xFF 0xD8 0xFF`), per-frame byte cap (450 KB), and request payload cap (2.6 MB). Rejects unexpected fields.
- **Search privacy:** `X-Robots-Tag: noindex, nofollow, noarchive` on API routes and `?b=` links, plus dynamic `<meta name="robots" content="noindex, nofollow">` in the client.
- **Zero third-party photo sharing:** no analytics, no ad trackers, no external QR APIs (QR codes render locally in `assets/js/qr.js`). Optional MediaPipe hand detection runs 100% locally in WebAssembly inside the guest's browser.

---

## Verification & Performance

### Automated Verification (Executed on Local Dev Server)
- **Unit tests (`npm run test:unit`):** 10/10 passing (beat conversion, schedule overrides, beat pulse envelope, 150-sample unique crypto IDs, JPEG magic-byte & 413 cap validation, host/guest/409/404/expiry lifecycle, 429 rate limiting, local QR matrix).
- **Playwright E2E (`npm run test:e2e`):** 4/4 passing in headless Chromium with fake camera streams:
  - Full two-context Host → Share Link + Local QR → Guest → Paper Heart → Printed Strip (1080×1920 PNG) + Ribbon Bow + 2×2 Grid + Lightbox + Replay Modal + Host Auto-Poll Gift Unwrap + HTTP 409 Double-Finish check.
  - Missing / expired booth link friendly recovery state.
  - Mute toggle persistence across reload, `prefers-reduced-motion`, and zero horizontal overflow across `320×568`, `360×640`, and `667×375` viewports.
  - Camera permission denied friendly error bar + retry button.

### Manual Browser / Device Matrix Notes
- **Desktop Chromium (Playwright-verified):** full flow, 320px/360px/390px/667px/1280px viewports, reduced motion, camera denied, expired link, 409 double-finish, zero console/page errors.
- **iOS Safari / Android Chrome / Firefox / Safari desktop:** implemented with standard mobile safeguards (`playsinline`, `webkit-playsinline`, user-gesture `AudioContext` + silent-buffer unlock, `100dvh` + `env(safe-area-inset-*)`, `getUserMedia` fallback ladder, silent timer beat fallback, `MediaRecorder` capability check). Physical iOS/Android hardware testing is recommended right after deploying to HTTPS on Vercel (since mobile browsers require HTTPS for `getUserMedia`).

### Performance Budget
- **Initial JS loaded on first paint:** ~138 KB uncompressed (~36 KB gzipped) — `qr.js`, `strip.js`, `hands.js`, and MediaPipe are all lazy-loaded only when needed.
- **Single shared `requestAnimationFrame` loop** drives 3-layer snowfall, particle bursts, pre-baked offscreen film grain, and beat-synced fairy-light pulsing; pauses automatically when the tab is hidden.
- **Zero base64 media in `index.html`** and zero resize `clip-path` recomputation jank.

---

## Known Limitations

- **Serverless rate limiting:** the database-free rate limiter lives in memory per warm serverless instance, so limits reset on cold starts. For high-traffic public launches, place Vercel Firewall / Cloudflare WAF rate limiting in front of `/api/booth`.
- **Replay video download (`.webm`):** uses native `canvas.captureStream` + `MediaRecorder` with zero external libraries. On browsers without `MediaRecorder` WebM support (such as older iOS Safari), the interactive Replay modal still plays normally and hides the `.webm` export button while keeping **Save PNG** and **Share Strip**.
- **HTTPS required for phone cameras:** `navigator.mediaDevices.getUserMedia` works on `http://localhost` / `http://127.0.0.1` for local development, and requires HTTPS (provided automatically by Vercel) on real phones.

---

## Assumptions Made

1. **Default storage target:** used **Vercel Serverless Functions + Vercel Blob** (`@vercel/blob`) in `api/booth.js`, with an automatic `LocalFileStorageAdapter` when running `npm run dev` locally so two browsers/devices work immediately without cloud keys.
2. **Default music:** shipped with an original, cozy Web Audio synthesized Christmas music-box jingle (`CONFIG.music.audioSrc = ''`) instead of bundling copyrighted audio or leaving a broken 404 `<audio src="song.m4a">`, while making swapping in `assets/audio/song.m4a` a 1-line change in `config.js`.
3. **Default heart detection mode:** set `CONFIG.heart.needsHands = false` (forgiving mode) as requested so the procedural paper-heart animation reliably delights every pair, while keeping MediaPipe hand verification ready to enable with one boolean flip (`needsHands: true`).
4. **Backward-compatible API extension:** preserved every field of the existing `/api/booth` contract and added an optional, strictly validated `meta` object (`from`, `to`, `filter`, `theme`) so the guest automatically inherits the host's film look, frame theme, and strip signature.
5. **Mascot pair:** created **Snowball & Ginger** (a round snowman friend + gingerbread friend each holding half of a stitched paper heart) as original inline SVGs used across onboarding, loading, waiting, errors, and celebration screens.
6. **OG / PWA PNG generation:** generated `icon-192.png`, `icon-512.png`, and `og-card.png` from vector SVGs via `scripts/generate-assets.js` so social shares in iMessage/WhatsApp render crisp previews with zero remote image dependencies.
