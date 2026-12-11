import CONFIG from '../../config.js';
import { clamp } from './beats.js';

/**
 * Single shared requestAnimationFrame engine powering:
 *  1. 3-depth-layer Snowfall (bokeh front, 6-point crystal flakes mid, fine distant dots)
 *     + warm holiday bokeh lights softly floating in the deep background
 *     + pointer & gyro wind response + device-power adaptive density + tab-hidden pause.
 *  2. Burst particles (flash star/snowflake ring + confetti, heart sparkle trail, unwrap bursts).
 *  3. Smoothly damped interactive 3D pointer tilt on the Booth Cabinet & Printed Strip!
 *  4. Pre-baked offscreen film grain tile (zero per-frame ImageData allocation).
 *  5. Beat-sync frame subscribers (shooting clock + pulsing fairy lights + equalizer bars).
 */
class EffectsEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.flakes = [];
    this.bokeh = [];
    this.particles = [];
    this.subscribers = new Set();
    this.tiltTargets = new Map();

    this.pointerX = 0.5;
    this.pointerY = 0.5;
    this.pointerActive = false;
    this.windTarget = 0;
    this.windCurrent = 0;

    this.running = false;
    this.rafId = 0;
    this.lastTs = 0;
    this.reducedMotion = false;

    this.grainTile = null;
    this.grainCanvas = null;
    this.grainCtx = null;
    this.grainActive = false;
    this._frameCounter = 0;
    this.flakeSprite = null;
  }

  init(snowCanvas, grainCanvas) {
    this.canvas = snowCanvas;
    this.ctx = snowCanvas?.getContext('2d') || null;
    this.grainCanvas = grainCanvas;
    this.grainCtx = grainCanvas?.getContext('2d') || null;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = mq.matches;
    mq.addEventListener?.('change', (e) => {
      this.reducedMotion = e.matches;
      this._buildSnowflakes();
      if (this.reducedMotion) {
        this._resetTiltTargets();
        this._renderStaticReducedMotionFrame();
      }
    });

    this._buildFlakeSprite();
    this._buildGrainTile();
    this.resize();

    window.addEventListener(
      'pointermove',
      (e) => {
        if (!this.width || !this.height) return;
        this.pointerActive = e.pointerType !== 'touch';
        this.pointerX = clamp(e.clientX / this.width, 0, 1);
        this.pointerY = clamp(e.clientY / this.height, 0, 1);
        const norm = (this.pointerX - 0.5) * 2;
        this.windTarget = clamp(norm * 26, -28, 28);
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerleave',
      () => {
        this.pointerActive = false;
      },
      { passive: true }
    );

    window.addEventListener(
      'deviceorientation',
      (e) => {
        if (typeof e.gamma === 'number') {
          this.windTarget = clamp((e.gamma / 35) * 28, -32, 32);
        }
      },
      { passive: true }
    );

    let resizeTimer = 0;
    window.addEventListener(
      'resize',
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => this.resize(), 120);
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
      else this.start();
    });

    this.start();
  }

  subscribe(fn) {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  /**
   * Registers a DOM element for silky damped 3D pointer-reactive perspective tilt.
   */
  registerTilt(el, maxDeg = 4.5) {
    if (!el || !CONFIG.features.tilt3d) return;
    this.tiltTargets.set(el, { maxDeg, rx: 0, ry: 0 });
  }

  _resetTiltTargets() {
    for (const el of this.tiltTargets.keys()) {
      el.style.setProperty('--tilt-x', '0deg');
      el.style.setProperty('--tilt-y', '0deg');
    }
  }

  setGrainActive(active) {
    this.grainActive = Boolean(active);
  }

  _buildFlakeSprite() {
    const s = 32;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const x = c.getContext('2d');
    const mid = s / 2;
    x.translate(mid, mid);
    x.strokeStyle = 'rgba(255, 253, 248, 0.96)';
    x.lineWidth = 1.8;
    x.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      x.save();
      x.rotate((Math.PI / 3) * i);
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(0, -12);
      x.moveTo(0, -6.5);
      x.lineTo(-3.5, -9.5);
      x.moveTo(0, -6.5);
      x.lineTo(3.5, -9.5);
      x.stroke();
      x.restore();
    }
    x.fillStyle = '#FFFDF8';
    x.beginPath();
    x.arc(0, 0, 2, 0, Math.PI * 2);
    x.fill();
    this.flakeSprite = c;
  }

  _buildGrainTile() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const x = c.getContext('2d');
    const im = x.createImageData(size, size);
    const d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    this.grainTile = c;
  }

  resize() {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._buildSnowflakes();
    if (this.reducedMotion) this._renderStaticReducedMotionFrame();
  }

  _computeSnowCount() {
    if (!CONFIG.features.snowfall) return 0;
    const area = (this.width * this.height) / (1280 * 800);
    const cores = navigator.hardwareConcurrency || 4;
    const powerScale = cores <= 2 ? 0.55 : cores <= 4 ? 0.82 : 1.0;
    const base = Math.round(clamp(area * 56 * powerScale, 20, 74));
    return this.reducedMotion ? Math.min(22, base) : base;
  }

  _buildSnowflakes() {
    const count = this._computeSnowCount();
    this.flakes = [];
    for (let i = 0; i < count; i++) {
      const r = Math.random();
      const layer = r < 0.5 ? 0 : r < 0.84 ? 1 : 2;
      const isCrystal = layer === 1 && Math.random() < 0.56;
      this.flakes.push({
        layer,
        isCrystal,
        x: Math.random() * (this.width || 1000),
        y: Math.random() * (this.height || 800),
        size:
          layer === 0
            ? 1.8 + Math.random() * 1.9
            : layer === 1
            ? (isCrystal ? 12 + Math.random() * 8 : 3.2 + Math.random() * 2.2)
            : 7.0 + Math.random() * 6.0,
        vy: layer === 0 ? 14 + Math.random() * 12 : layer === 1 ? 26 + Math.random() * 18 : 42 + Math.random() * 22,
        driftAmp: layer === 0 ? 6 : layer === 1 ? 14 : 20,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.9,
        alpha: layer === 0 ? 0.45 + Math.random() * 0.25 : layer === 1 ? 0.72 + Math.random() * 0.24 : 0.28 + Math.random() * 0.22,
      });
    }

    // Soft floating holiday fairy-glow bokeh orbs
    const bokehColors = ['rgba(255,201,74,0.16)', 'rgba(255,180,196,0.18)', 'rgba(191,232,210,0.18)'];
    this.bokeh = Array.from({ length: 7 }, (_, i) => ({
      x: Math.random() * (this.width || 1000),
      y: Math.random() * (this.height || 800),
      r: 34 + Math.random() * 44,
      color: bokehColors[i % bokehColors.length],
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.35,
    }));
  }

  burstFlash(cx, cy) {
    if (this.reducedMotion) return;
    const colors = ['#FFC94A', '#FFFDF8', '#FFD3DC', '#BFE8D2', '#E8453C'];
    const ringCount = 20;
    for (let i = 0; i < ringCount; i++) {
      const a = (Math.PI * 2 * i) / ringCount + (Math.random() - 0.5) * 0.18;
      const speed = 135 + Math.random() * 165;
      this.particles.push({
        kind: i % 3 === 0 ? 'flake' : i % 2 === 0 ? 'star' : 'confetti',
        x: cx,
        y: cy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 35,
        gravity: 210,
        drag: 0.95,
        size: i % 3 === 0 ? 15 : 5 + Math.random() * 5.5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.38,
      });
    }
  }

  burstHeart(cx, cy) {
    if (this.reducedMotion) return;
    const colors = ['#FFC94A', '#FF8BA0', '#FFFDF8', '#E8453C'];
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 145;
      this.particles.push({
        kind: i % 4 === 0 ? 'flake' : 'star',
        x: cx + (Math.random() - 0.5) * 26,
        y: cy + (Math.random() - 0.5) * 26,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 48,
        gravity: i % 4 === 0 ? 55 : 110,
        drag: 0.96,
        size: i % 4 === 0 ? 14 : 5 + Math.random() * 6.5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 5,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.65,
      });
    }
  }

  burstSparkles(cx, cy, count = 24) {
    if (this.reducedMotion) return;
    const colors = ['#FFC94A', '#E8453C', '#BFE8D2', '#FFD3DC', '#FFFDF8'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 75 + Math.random() * 195;
      this.particles.push({
        kind: i % 2 === 0 ? 'star' : 'confetti',
        x: cx,
        y: cy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 90,
        gravity: 240,
        drag: 0.955,
        size: 5 + Math.random() * 5.5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: 0.72 + Math.random() * 0.52,
      });
    }
  }

  clearParticles() {
    this.particles.length = 0;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this._tick(ts));
  }

  pause() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _drawStar(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(0, 0, size, 0);
    ctx.quadraticCurveTo(0, 0, 0, size);
    ctx.quadraticCurveTo(0, 0, -size, 0);
    ctx.quadraticCurveTo(0, 0, 0, -size);
    ctx.fill();
  }

  _renderStaticReducedMotionFrame() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    for (const f of this.flakes) {
      ctx.save();
      ctx.globalAlpha = f.alpha * 0.7;
      if (f.isCrystal && this.flakeSprite) {
        ctx.drawImage(this.flakeSprite, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
      } else {
        ctx.fillStyle = '#FFFDF8';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _tickGrain() {
    if (!this.grainActive || !this.grainCtx || !this.grainTile || this.reducedMotion) return;
    if (this._frameCounter % 3 !== 0) return;
    const gw = this.grainCanvas.width;
    const gh = this.grainCanvas.height;
    const ox = -((Math.random() * 64) | 0);
    const oy = -((Math.random() * 64) | 0);
    this.grainCtx.drawImage(this.grainTile, ox, oy, gw + 64, gh + 64);
  }

  _tickTilt(dt) {
    if (this.reducedMotion || !this.tiltTargets.size) return;
    const lerp = 1 - Math.exp(-7.5 * dt);
    const nx = this.pointerActive ? (this.pointerX - 0.5) * 2 : 0;
    const ny = this.pointerActive ? (this.pointerY - 0.5) * 2 : 0;

    for (const [el, cfg] of this.tiltTargets.entries()) {
      const targetRy = nx * cfg.maxDeg;
      const targetRx = -ny * cfg.maxDeg;
      cfg.rx += (targetRx - cfg.rx) * lerp;
      cfg.ry += (targetRy - cfg.ry) * lerp;
      if (Math.abs(cfg.rx) < 0.01 && Math.abs(cfg.ry) < 0.01 && !this.pointerActive) continue;
      el.style.setProperty('--tilt-x', `${cfg.rx.toFixed(2)}deg`);
      el.style.setProperty('--tilt-y', `${cfg.ry.toFixed(2)}deg`);
    }
  }

  _tick(ts) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame((nextTs) => this._tick(nextTs));

    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this._frameCounter++;

    for (const fn of this.subscribers) {
      try {
        fn(dt, ts);
      } catch (err) {
        console.error('[effects subscriber]', err);
      }
    }

    this._tickGrain();
    this._tickTilt(dt);

    if (!this.ctx || this.reducedMotion) return;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 0. Gentle drifting ambient holiday bokeh glow
    for (let i = 0; i < this.bokeh.length; i++) {
      const b = this.bokeh[i];
      b.phase += dt * b.speed;
      const bx = b.x + Math.sin(b.phase) * 22;
      const by = b.y + Math.cos(b.phase * 0.8) * 16;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, b.r);
      g.addColorStop(0, b.color);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth wind inertia
    this.windCurrent += (this.windTarget - this.windCurrent) * Math.min(1, dt * 2.5);
    this.windTarget *= 0.992;

    // 1. Snowfall (3 depth layers)
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      const windFactor = f.layer === 0 ? 0.35 : f.layer === 1 ? 0.75 : 1.2;
      f.phase += dt * (0.9 + f.layer * 0.35);
      f.x += (this.windCurrent * windFactor + Math.sin(f.phase) * f.driftAmp) * dt;
      f.y += f.vy * dt;
      f.rot += f.vrot * dt;

      if (f.y > this.height + 24) {
        f.y = -20;
        f.x = Math.random() * this.width;
      }
      if (f.x < -30) f.x = this.width + 25;
      else if (f.x > this.width + 30) f.x = -25;

      ctx.save();
      ctx.globalAlpha = f.alpha;
      if (f.isCrystal && this.flakeSprite) {
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(this.flakeSprite, -f.size / 2, -f.size / 2, f.size, f.size);
      } else if (f.layer === 2) {
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size);
        grad.addColorStop(0, 'rgba(255, 253, 248, 0.92)');
        grad.addColorStop(0.55, 'rgba(255, 246, 232, 0.42)');
        grad.addColorStop(1, 'rgba(255, 246, 232, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFFDF8';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      const t = p.life / p.maxLife;
      const alpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;

      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.kind === 'flake' && this.flakeSprite) {
        ctx.drawImage(this.flakeSprite, -p.size / 2, -p.size / 2, p.size, p.size);
      } else if (p.kind === 'star') {
        this._drawStar(ctx, p.size, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.65, -p.size * 0.38, p.size * 1.3, p.size * 0.76);
      }
      ctx.restore();
    }
  }
}

export const effects = new EffectsEngine();
