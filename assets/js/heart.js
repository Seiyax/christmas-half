import CONFIG from '../../config.js';
import { clamp } from './beats.js';
import { sound } from './audio.js';

/**
 * Heart path helper matching the classic heart silhouette centered at (0, 0).
 */
export function createHeartPath(R) {
  const p = new Path2D();
  p.moveTo(0, R * 0.9);
  p.bezierCurveTo(-R * 0.3, R * 0.55, -R * 1.05, R * 0.1, -R, -R * 0.35);
  p.bezierCurveTo(-R * 0.95, -R * 0.85, -R * 0.3, -R, 0, -R * 0.55);
  p.bezierCurveTo(R * 0.3, -R, R * 0.95, -R * 0.85, R, -R * 0.35);
  p.bezierCurveTo(R * 1.05, R * 0.1, R * 0.3, R * 0.55, 0, R * 0.9);
  p.closePath();
  return p;
}

/**
 * Vector fallback sticker in case the Blender 3D heart image hasn't finished decoding yet.
 */
export function drawPaperHeartSticker(ctx, cx, cy, R, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  const p = createHeartPath(R);
  ctx.save();
  ctx.shadowColor = 'rgba(59, 34, 48, 0.32)';
  ctx.shadowBlur = R * 0.28;
  ctx.shadowOffsetY = R * 0.12;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, R * 0.18);
  ctx.strokeStyle = '#FFFDF8';
  ctx.stroke(p);
  ctx.restore();

  ctx.save();
  ctx.clip(p);
  const gL = ctx.createLinearGradient(-R, -R, 0, R);
  gL.addColorStop(0, '#D43339');
  gL.addColorStop(1, '#A41D28');
  ctx.fillStyle = gL;
  ctx.fillRect(-R * 1.25, -R * 1.25, R * 1.25, R * 2.5);

  const gR = ctx.createLinearGradient(0, -R, R, R);
  gR.addColorStop(0, '#FF6863');
  gR.addColorStop(1, '#E8453C');
  ctx.fillStyle = gR;
  ctx.fillRect(0, -R * 1.25, R * 1.25, R * 2.5);
  ctx.restore();
  ctx.restore();
}

/**
 * 3D Blender Heart Animator:
 *  - Default: unfolds our Cycles-rendered `heart-left.png` + `heart-right.png` in
 *    real 3D CSS perspective across the center seam with spring pop & sparkle burst,
 *    and stamps the 3D Cycles-rendered `heart-full.png` onto the printed photo strip!
 *  - Optional override: if `CONFIG.heart.src` is set to a custom MP4, plays & keys it
 *    automatically with graceful fallback.
 */
export class HeartAnimator {
  constructor() {
    this.videoReady = false;
    this.video = null;
    this.keyColor = null;
    this.stillCanvas = null;
    this.sticker3dImg = null;
    this.busy = false;
    this._onBurst = null;
  }

  init({ onBurst = null } = {}) {
    this._onBurst = onBurst;

    // Preload the Blender 5.3 Cycles 3D heart sticker image for crisp strip compositing
    if (CONFIG.assets3d?.heartFull) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.sticker3dImg = img;
      };
      img.src = CONFIG.assets3d.heartFull;
    }

    const src = (CONFIG.heart.src || '').trim();
    if (!src) {
      this.videoReady = false;
      return;
    }

    const v = (this.video = document.createElement('video'));
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.preload = 'auto';
    v.addEventListener(
      'loadeddata',
      () => {
        this.videoReady = true;
        this._captureVideoStill();
      },
      { once: true }
    );
    v.addEventListener('error', () => {
      this.videoReady = false;
    });
    v.src = src;
  }

  _sampleCorners(d, w, x0, y0, dw, dh) {
    let r = 0, g = 0, b = 0, n = 0;
    const pts = [
      [x0 + 3, y0 + 3],
      [x0 + dw - 4, y0 + 3],
      [x0 + 3, y0 + dh - 4],
      [x0 + dw - 4, y0 + dh - 4],
    ];
    for (const [px, py] of pts) {
      for (let oy = 0; oy < 3; oy++) {
        for (let ox = 0; ox < 3; ox++) {
          const idx = ((py + oy) * w + px + ox) * 4;
          r += d[idx];
          g += d[idx + 1];
          b += d[idx + 2];
          n++;
        }
      }
    }
    return [r / n, g / n, b / n];
  }

  _keyVideoFrame(dstCanvas) {
    const v = this.video;
    if (!v || !v.videoWidth) return;
    const w = dstCanvas.width;
    const h = dstCanvas.height;
    const x = dstCanvas.getContext('2d', { willReadFrequently: true });
    const s = Math.min(w / v.videoWidth, h / v.videoHeight);
    const dw = Math.floor(v.videoWidth * s);
    const dh = Math.floor(v.videoHeight * s);
    const ox = (w - dw) >> 1;
    const oy = (h - dh) >> 1;
    x.clearRect(0, 0, w, h);
    x.drawImage(v, ox, oy, dw, dh);

    const img = x.getImageData(0, 0, w, h);
    const d = img.data;
    if (!this.keyColor) {
      this.keyColor = this._sampleCorners(d, w, ox, oy, dw, dh);
    }
    const [kr, kg, kb] = this.keyColor;
    const [t0, t1] = CONFIG.heart.keySoft || [12, 45];
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const dist = Math.abs(d[i] - kr) + Math.abs(d[i + 1] - kg) + Math.abs(d[i + 2] - kb);
      d[i + 3] = clamp((dist - t0) / Math.max(1, t1 - t0), 0, 1) * 255;
    }
    x.putImageData(img, 0, 0);
  }

  _captureVideoStill() {
    const v = this.video;
    if (!v || !Number.isFinite(v.duration) || !v.duration) return;
    const onSeek = () => {
      const c = document.createElement('canvas');
      c.width = 400;
      c.height = 400;
      this._keyVideoFrame(c);
      this.stillCanvas = c;
      v.currentTime = 0;
    };
    v.addEventListener('seeked', onSeek, { once: true });
    v.currentTime = Math.max(0.01, v.duration * (CONFIG.heart.stillAt || 0));
  }

  /**
   * Stamps the Cycles 3D heart sticker (or custom video still / vector fallback) onto canvas.
   */
  drawSticker(ctx, cx, top, photoHeight, heartPos) {
    if (!heartPos) return;
    const box = photoHeight * heartPos.s * 1.15;
    const cy = top + photoHeight * heartPos.y;
    const src = this.stillCanvas || this.sticker3dImg;

    if (src) {
      ctx.save();
      ctx.shadowColor = 'rgba(59, 34, 48, 0.36)';
      ctx.shadowBlur = box * 0.08;
      ctx.shadowOffsetY = box * 0.04;
      ctx.drawImage(src, cx - box / 2, cy - box / 2, box, box);
      ctx.restore();
    } else {
      drawPaperHeartSticker(ctx, cx, cy, box * 0.4, 0);
    }
  }

  play(heartPos, slotIndex, slotEl, wrapEl) {
    if (!slotEl || !wrapEl) return Promise.resolve();
    slotEl.appendChild(wrapEl);
    wrapEl.style.setProperty('--hy', String(heartPos.y));
    wrapEl.style.setProperty('--hs', String(heartPos.s * 1.15));

    sound.paper();
    this.busy = true;

    if (typeof this._onBurst === 'function') {
      const rect = slotEl.getBoundingClientRect();
      this._onBurst(rect.left + rect.width * 0.5, rect.top + rect.height * heartPos.y);
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const useVideo = this.videoReady && !reducedMotion;
    wrapEl.classList.toggle('vid', useVideo);

    return new Promise((resolve) => {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        wrapEl.classList.remove('on');
        setTimeout(() => {
          this.busy = false;
          resolve();
        }, reducedMotion ? 80 : 280);
      };

      wrapEl.classList.remove('on');
      void wrapEl.offsetWidth;
      wrapEl.classList.add('on');

      if (!useVideo) {
        setTimeout(done, reducedMotion ? 600 : 1650);
        return;
      }

      const v = this.video;
      const canvas = wrapEl.querySelector('#heartC');
      v.currentTime = 0;

      const tick = () => {
        if (finished) return;
        if (v.readyState >= 2 && canvas) this._keyVideoFrame(canvas);
        if (v.ended) done();
        else requestAnimationFrame(tick);
      };

      v.play()
        .then(() => requestAnimationFrame(tick))
        .catch(() => {
          wrapEl.classList.remove('vid');
          setTimeout(done, 1500);
        });

      const maxMs = (Number.isFinite(v.duration) ? v.duration * 1000 : 2600) + 1200;
      setTimeout(done, maxMs);
    });
  }
}

export const heartAnimator = new HeartAnimator();
