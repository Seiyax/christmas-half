# Changelog — `other half` v2.0 (Cozy Kawaii Christmas Rebuild)

Summary of what changed from the original single-file `index.slim.html` and why:

## Fixed & Made Production-Ready
- **Real serverless backend (`api/booth.js` + `api/_lib/`):** implemented the missing `/api/booth` API with Vercel Blob as the default storage adapter (plus `LocalFile` for `npm run dev` and `Memory` for tests), 24-char crypto-random IDs, strict JPEG magic-byte & size validation, database-free per-IP rate limiting, write-through caching to prevent immediate post-create 404s, and automatic photo deletion (7 days unopened / 24 hours after completion).
- **Removed external `heart.mp4` dependency:** built a procedural unfolding felt/paper heart animation with sparkles and snowflakes (`assets/js/heart.js`), while preserving `CONFIG.heart.src` + chroma-keying as an optional override.
- **Removed embedded copyrighted audio & lyrics:** replaced with an original royalty-free Web Audio Christmas music-box jingle (`assets/js/audio.js`), 4 original festive captions, a `beatsToTimestamps()` BPM helper (`assets/js/beats.js`), and a documented 1-line swap path for `assets/audio/song.m4a`.
- **Mobile audio & camera robustness:** added iOS/Android user-gesture audio unlocking, `playsinline` / `webkit-playsinline`, fallback `getUserMedia` constraint ladder, specific friendly messages + retry button for permission/hardware errors, silent timer-based beat fallback if audio cannot play, and tab-hidden pause/resume.
- **MediaPipe hand detection resilience:** lazy-loaded only for guests when `needsHands: true`, pinned to `@mediapipe/tasks-vision@0.10.35`, guarded with a timeout and automatic fallback so the booth never stalls.
- **Eliminated layout & animation jank:** replaced per-frame `createImageData` film grain with a pre-baked offscreen tile, replaced resize-recomputed JS `clip-path` polygons with pure CSS scalloped/themed borders, unified snowfall/particles/beat-sync into a single shared `requestAnimationFrame` loop, and fixed mobile layout overflow down to 320px portrait and compact landscape screens.
- **Error recovery without losing photos:** added real upload progress bars, persistent retry buttons that preserve captured frames in memory, offline banner detection, HTTP 409 double-finish messaging, and friendly expired-link states.

## Cozy Kawaii Christmas Redesign & Animations
- **Scrapbook visual identity:** warm candy-red, cranberry, pine, mint, blush, cream, butter-gold, and deep plum palette (WCAG AA contrast), rounded display (`Fredoka`) + handwritten (`Caveat`) typography, pill buttons, stitched borders, washi tape, and subtle CSS felt texture.
- **Original inline SVG mascots (*Snowball & Ginger*):** round snowman + gingerbread friends holding two halves of a paper heart with blinking, waving, peeking, sleepy, sad, and cheering states.
- **Delightful Christmas animations:** 3-depth-layer snowfall with 6-point crystals and pointer/gyro wind; top fairy-lights garland that pulses on the song's beats; bouncing Christmas bauble 3-2-1 countdown with sleigh-bell chimes; star/snowflake flash ring + confetti + booth shake; swaying mistletoe sprig that sways harder on each shutter click; wiggling wrapped gift box that unwraps when the second half arrives; booth curtain opening; strip printing with sleigh-bell whir and a ribbon bow tying on top.
- **Accessibility:** keyboard navigation, visible focus outlines, `aria-live` announcements, persistent mute toggle, and complete `prefers-reduced-motion` support.

## Concrete Product Upgrades
- **3-step home onboarding** and **pre-shoot setup** (4 film looks: *Classic B&W*, *Warm Film*, *Rosy*, *Snowy Cool*; 4 strip frame themes: *Snowflakes*, *Holly & Berries*, *Candy Cane*, *Gingerbread*; optional `"from + to"` strip signature; live camera lighting brightness check).
- **Sharing & results:** copy link with checkmark/sparkles/toast, native Web Share, zero-dependency local QR code generator (`assets/js/qr.js`), generated OG social preview card (`assets/img/og-card.png`), vertical 1080×1920 strip PNG, optional **2×2 grid** PNG layout, and an interactive **Replay** modal with optional `.webm` export.
- **PWA & privacy basics:** `manifest.webmanifest`, vector + PNG icons, offline shell `sw.js`, waiting tab title/favicon badge update, and `noindex` protection on shared booth links.
- **Automated testing:** added Node unit tests (`tests/unit.spec.js`) and Playwright end-to-end tests (`tests/e2e.spec.js`).
