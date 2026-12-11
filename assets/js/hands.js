import CONFIG from '../../config.js';

const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${CONFIG.heart.mediapipeVersion}`;
const HAND_MODEL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');

let landmarkerPromise = null;

/**
 * Lazy-loads MediaPipe HandLandmarker ONLY when requested by a guest
 * and only if CONFIG.heart.needsHands is enabled. Never blocks the booth.
 */
export function preloadHands() {
  if (!CONFIG.heart.needsHands) return Promise.resolve(null);
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FilesetResolver, HandLandmarker } = await import(`${MP_BASE}/vision_bundle.mjs`);
      const vision = await FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
      return HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: HAND_MODEL },
        runningMode: 'IMAGE',
        numHands: 4,
        minHandDetectionConfidence: 0.28,
        minHandPresenceConfidence: 0.28,
      });
    })().catch((err) => {
      console.warn('[other half] MediaPipe hand check unavailable; falling back gracefully:', err);
      return null;
    });
  }
  return landmarkerPromise;
}

/**
 * Pure geometry check: returns { y, s } if one hand on the left half and one hand
 * on the right half reach toward the middle seam at roughly matching height.
 */
export function heartFromLandmarks(found) {
  const NEAR = 0.14;
  const PAST = 0.14;
  const TIPS = [4, 8, 12, 16, 20];

  const reach = (hand, side) => {
    const near = TIPS.map((k) => hand[k]).filter((q) =>
      side === 'l' ? q.x > 0.5 - NEAR && q.x < 0.5 + PAST : q.x < 0.5 + NEAR && q.x > 0.5 - PAST
    );
    const wristDist = Math.abs(hand[0].x - 0.5);
    const closestTip = Math.min(...TIPS.map((k) => Math.abs(hand[k].x - 0.5)));
    return near.length && wristDist > closestTip ? near : null;
  };

  const leftHands = found.filter((p) => p[0].x < 0.5);
  const rightHands = found.filter((p) => p[0].x >= 0.5);

  heartFromLandmarks.why =
    !leftHands.length && !rightHands.length
      ? 'no hands found'
      : !leftHands.length
      ? 'no hand in left half'
      : !rightHands.length
      ? 'no hand in right half'
      : '';

  for (const a of leftHands) {
    for (const b of rightHands) {
      const na = reach(a, 'l');
      const nb = reach(b, 'r');
      if (!na || !nb) {
        heartFromLandmarks.why = 'fingertips not at center seam';
        continue;
      }
      const span = (pts) => [Math.min(...pts.map((t) => t.y)), Math.max(...pts.map((t) => t.y))];
      const [a0, a1] = span(na);
      const [b0, b1] = span(nb);
      if (a0 - 0.22 > b1 || b0 - 0.22 > a1) {
        heartFromLandmarks.why = 'hands at different heights';
        continue;
      }
      return { y: CONFIG.heart.y, s: CONFIG.heart.size };
    }
  }
  return null;
}

function drawDebugLandmarks(frameEl, found) {
  if (!DEBUG || !frameEl) return;
  const HW = CONFIG.geometry.halfWidth;
  const HH = CONFIG.geometry.halfHeight;
  let c = frameEl.querySelector('#dbgHands');
  if (!c) {
    c = document.createElement('canvas');
    c.id = 'dbgHands';
    c.width = HW * 2;
    c.height = HH;
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:9;pointer-events:none';
    frameEl.appendChild(c);
  }
  const x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  for (const hand of found) {
    hand.forEach((pt, idx) => {
      x.fillStyle = idx === 8 ? '#E8453C' : idx === 4 ? '#1F5E4B' : idx === 0 ? '#FFC94A' : 'rgba(255,255,255,0.75)';
      x.beginPath();
      x.arc(pt.x * c.width, pt.y * c.height, idx === 0 || idx === 4 || idx === 8 ? 9 : 4, 0, Math.PI * 2);
      x.fill();
    });
  }
  clearTimeout(drawDebugLandmarks._t);
  drawDebugLandmarks._t = setTimeout(() => x.clearRect(0, 0, c.width, c.height), 5000);
}

/**
 * Checks whether the host + guest formed a heart across the seam.
 * In default forgiving mode (needsHands: false) or when MediaPipe fails/times out,
 * always returns the default heart position so the magical moment always shines.
 */
export async function detectHeart(leftCanvas, rightCanvas, frameEl = null) {
  const defaultHeart = { y: CONFIG.heart.y, s: CONFIG.heart.size };
  if (!CONFIG.heart.needsHands) return defaultHeart;

  const lm = await Promise.race([
    preloadHands(),
    sleep(CONFIG.heart.mediapipeTimeoutMs).then(() => null),
  ]);

  if (!lm) return defaultHeart;

  try {
    const HW = CONFIG.geometry.halfWidth;
    const HH = CONFIG.geometry.halfHeight;
    const found = [];

    for (const [img, side] of [
      [leftCanvas, 'l'],
      [rightCanvas, 'r'],
    ]) {
      for (const padFrac of [0.28, 0]) {
        const pad = Math.round(HW * padFrac);
        const W = HW + pad;
        const c = document.createElement('canvas');
        c.width = W;
        c.height = HH;
        const x = c.getContext('2d');
        x.fillStyle = '#808080';
        x.fillRect(0, 0, W, HH);
        x.drawImage(img, side === 'l' ? 0 : pad, 0, HW, HH);
        const result = lm.detect(c);
        for (const pts of result?.landmarks || []) {
          found.push(
            pts.map((q) => {
              const px = q.x * W - (side === 'l' ? 0 : pad);
              return {
                x: side === 'l' ? px / (HW * 2) : 0.5 + px / (HW * 2),
                y: q.y,
              };
            })
          );
        }
      }
    }

    drawDebugLandmarks(frameEl, found);
    return heartFromLandmarks(found);
  } catch (err) {
    console.warn('[other half] Hand detection error, defaulting to heart:', err);
    return defaultHeart;
  }
}
