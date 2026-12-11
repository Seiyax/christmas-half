import { clamp } from './beats.js';

const BW_TONE = [
  [0, [15, 13, 14]],
  [0.28, [52, 49, 50]],
  [0.55, [124, 121, 120]],
  [0.8, [194, 191, 188]],
  [1, [242, 239, 234]],
];

function sampleBwTone(L) {
  for (let k = 1; k < BW_TONE.length; k++) {
    if (L <= BW_TONE[k][0]) {
      const [a, ca] = BW_TONE[k - 1];
      const [b, cb] = BW_TONE[k];
      const t = (L - a) / (b - a);
      return [
        ca[0] + (cb[0] - ca[0]) * t,
        ca[1] + (cb[1] - ca[1]) * t,
        ca[2] + (cb[2] - ca[2]) * t,
      ];
    }
  }
  return BW_TONE[BW_TONE.length - 1][1];
}

// Precompute 256-entry LUT for Classic B&W for zero-allocation hot loop
const BW_LUT = new Uint8Array(256 * 3);
for (let i = 0; i < 256; i++) {
  const [r, g, b] = sampleBwTone(i / 255);
  BW_LUT[i * 3] = r;
  BW_LUT[i * 3 + 1] = g;
  BW_LUT[i * 3 + 2] = b;
}

/**
 * Develops a 720x720 captured frame into one of the 4 festive film looks:
 *  - 'bw'    : Classic matte B&W booth film (original signature look)
 *  - 'warm'  : Warm Film (golden cocoa highlights, cozy fireplace glow)
 *  - 'rosy'  : Rosy (soft blush pink highlights, lifted shadows)
 *  - 'snowy' : Snowy Cool (crisp winter twilight tint, bright pearly highlights)
 *
 * Uses a downscaled 1/4-resolution glow buffer instead of a full-res Gaussian blur
 * so developing stays super snappy (~25ms) even on mid-range phones.
 */
export function developFrame(srcCanvas, filterId = 'bw') {
  // Film look is always classic silver-gelatin B&W booth photography
  filterId = 'bw';
  const w = srcCanvas.width;
  const h = srcCanvas.height;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const x = out.getContext('2d', { willReadFrequently: true });
  x.drawImage(srcCanvas, 0, 0);

  // Downscaled soft-bloom glow buffer (1/4 size = 16x fewer pixels to blur)
  const gw = Math.max(1, w >> 2);
  const gh = Math.max(1, h >> 2);
  const glow = document.createElement('canvas');
  glow.width = gw;
  glow.height = gh;
  const gx = glow.getContext('2d', { willReadFrequently: true });
  gx.filter = 'blur(3px)';
  gx.drawImage(srcCanvas, 0, 0, gw, gh);
  gx.filter = 'none';
  const glowData = gx.getImageData(0, 0, gw, gh).data;

  const img = x.getImageData(0, 0, w, h);
  const d = img.data;

  // Auto-levels histogram (1%..99.6%) for consistent exposure between two different rooms!
  const hist = new Uint32Array(256);
  const totalPx = w * h;
  for (let i = 0; i < d.length; i += 4) {
    hist[(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0]++;
  }
  let acc = 0;
  let lo = 0;
  let hi = 255;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc < totalPx * 0.01) lo = v;
    if (acc < totalPx * 0.996) hi = v;
  }
  if (hi - lo < 52) {
    lo = Math.max(0, lo - 26);
    hi = Math.min(255, hi + 26);
  }
  const invRange = 1 / (hi - lo);
  const cx = w * 0.5;
  const cy = h * 0.42;
  const invRx = 1 / (w * 0.5);
  const invRy = 1 / (h * 0.5);

  // Simple fast deterministic LCG noise for organic film grain
  let seed = (w * 73856093) ^ (h * 19349663) ^ (filterId.charCodeAt(0) * 83492791);
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let y = 0, i = 0; y < h; y++) {
    const gy = Math.min(gh - 1, y >> 2);
    const dy = (y - cy) * invRy;
    const dy2 = dy * dy;

    for (let xx = 0; xx < w; xx++, i += 4) {
      const dx = (xx - cx) * invRx;
      const dist = dx * dx * 0.78 + dy2;
      const vig = 1 - 0.26 * Math.pow(Math.min(dist, 1.6), 1.45);
      const gi = (gy * gw + Math.min(gw - 1, xx >> 2)) * 4;
      const grain = (nextRand() + nextRand() - 1) * 0.028;

      if (filterId === 'bw') {
        const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        let L = clamp((lum - lo) * invRange, 0, 1);
        L = Math.pow(L, 1.15);
        L = L + (L * L * (3 - 2 * L) - L) * 0.48;
        const gLum = glowData[gi] * 0.299 + glowData[gi + 1] * 0.587 + glowData[gi + 2] * 0.114;
        const G = clamp((gLum - lo) * invRange, 0, 1);
        L = 1 - (1 - L) * (1 - 0.13 * G * G * G);
        L = clamp(L * vig + grain, 0, 1);
        const idx = ((L * 255) | 0) * 3;
        d[i] = BW_LUT[idx];
        d[i + 1] = BW_LUT[idx + 1];
        d[i + 2] = BW_LUT[idx + 2];
      } else {
        // Normalize RGB gently using the auto-level window (70% strength to preserve natural color)
        let r = clamp(((d[i] - lo * 0.65) / (hi - lo * 0.65)), 0, 1);
        let g = clamp(((d[i + 1] - lo * 0.65) / (hi - lo * 0.65)), 0, 1);
        let b = clamp(((d[i + 2] - lo * 0.65) / (hi - lo * 0.65)), 0, 1);

        // Soft film S-curve
        r = r + (r * r * (3 - 2 * r) - r) * 0.3;
        g = g + (g * g * (3 - 2 * g) - g) * 0.3;
        b = b + (b * b * (3 - 2 * b) - b) * 0.3;

        // Subtle highlight halation from glow buffer
        const gr = glowData[gi] / 255;
        const gg = glowData[gi + 1] / 255;
        const gb = glowData[gi + 2] / 255;
        r = 1 - (1 - r) * (1 - 0.1 * gr * gr);
        g = 1 - (1 - g) * (1 - 0.1 * gg * gg);
        b = 1 - (1 - b) * (1 - 0.1 * gb * gb);

        if (filterId === 'warm') {
          // Golden cocoa & fireplace warmth
          r = clamp(r * 1.07 + 0.03, 0, 1);
          g = clamp(g * 1.01 + 0.015, 0, 1);
          b = clamp(b * 0.88 + 0.01, 0, 1);
        } else if (filterId === 'rosy') {
          // Blush cheeks & candy softness
          r = clamp(r * 1.08 + 0.045, 0, 1);
          g = clamp(g * 0.98 + 0.02, 0, 1);
          b = clamp(b * 1.03 + 0.035, 0, 1);
        } else if (filterId === 'snowy') {
          // Crisp winter twilight & pearly whites
          const lum = r * 0.299 + g * 0.587 + b * 0.114;
          r = clamp(r * 0.88 + lum * 0.08 + 0.01, 0, 1);
          g = clamp(g * 0.99 + lum * 0.04 + 0.02, 0, 1);
          b = clamp(b * 1.08 + 0.045, 0, 1);
        }

        d[i] = clamp((r * vig + grain) * 255, 0, 255);
        d[i + 1] = clamp((g * vig + grain) * 255, 0, 255);
        d[i + 2] = clamp((b * vig + grain) * 255, 0, 255);
      }
    }
  }

  x.putImageData(img, 0, 0);

  // Subtle vintage analog dust / snow-speck highlights
  for (let k = 0; k < 7; k++) {
    const px = nextRand() * w;
    const py = nextRand() * h;
    const rad = 0.45 + nextRand() * 0.9;
    x.fillStyle =
      filterId === 'snowy'
        ? `rgba(240, 250, 255, ${0.22 + nextRand() * 0.35})`
        : `rgba(255, 244, 226, ${0.18 + nextRand() * 0.3})`;
    x.beginPath();
    x.arc(px, py, rad, 0, Math.PI * 2);
    x.fill();
  }

  return out;
}

export function canvasToJpeg(canvas, quality = 0.86) {
  return canvas.toDataURL('image/jpeg', quality);
}

export function dataUrlToCanvas(src, width = 720, height = 720) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      c.getContext('2d').drawImage(img, 0, 0, width, height);
      resolve(c);
    };
    img.onerror = () => reject(new Error('Could not decode photo frame.'));
    img.src = src;
  });
}
