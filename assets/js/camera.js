import CONFIG from '../../config.js';

/**
 * Dual-Mode Studio Camera Controller
 * ==================================
 * 1. 'live'    : Real hardware webcam via getUserMedia (iOS Safari / Android / Desktop)
 * 2. 'virtual' : Built-in animated B&W Virtual Studio Cam so anyone without a webcam
 *                can test and enjoy the entire two-half booth experience effortlessly!
 */
export class CameraController {
  constructor(videoEl) {
    this.video = videoEl;
    this.stream = null;
    this.active = false;
    this.mode = 'none'; // 'none' | 'live' | 'virtual'
    this.lastError = null;

    this._lightCanvas = document.createElement('canvas');
    this._lightCanvas.width = 32;
    this._lightCanvas.height = 32;
    this._lightCtx = this._lightCanvas.getContext('2d', { willReadFrequently: true });

    // Virtual Studio Cam renderer state
    this._vCanvas = document.createElement('canvas');
    this._vCanvas.width = 720;
    this._vCanvas.height = 720;
    this._vCtx = this._vCanvas.getContext('2d');
    this._vRaf = 0;
    this._vRole = 'host'; // 'host' (left, faces right) | 'guest' (right, faces left)
    this._vShot = 0;
    this._vStartMs = performance.now();

    if (this.video) {
      this.video.playsInline = true;
      this.video.muted = true;
      this.video.setAttribute('playsinline', '');
      this.video.setAttribute('webkit-playsinline', '');
      this.video.setAttribute('muted', '');
    }
  }

  isRunning() {
    if (this.mode === 'virtual' && this.active) return true;
    return Boolean(
      this.stream &&
        this.stream.active &&
        this.stream.getVideoTracks().some((t) => t.readyState === 'live')
    );
  }

  setVirtualContext({ role, shotIdx } = {}) {
    if (role) this._vRole = role;
    if (typeof shotIdx === 'number') this._vShot = Math.max(0, Math.min(3, shotIdx));
  }

  async start({ preferVirtual = false, autoFallbackOnMissing = true } = {}) {
    if (preferVirtual) {
      return this.startVirtual();
    }

    if (this.mode === 'live' && this.isRunning()) {
      await this.ensurePlaying();
      return { ok: true, mode: 'live' };
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (autoFallbackOnMissing) {
        return this.startVirtual({ autoFallback: true });
      }
      const msg =
        location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1'
          ? 'cameras need a secure https link — or switch to virtual studio cam.'
          : CONFIG.strings.hints.camNotFound;
      this.lastError = { code: 'UNSUPPORTED', message: msg };
      return { ok: false, ...this.lastError };
    }

    const attempts = [
      {
        video: {
          facingMode: { ideal: 'user' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
      { video: { facingMode: 'user' }, audio: false },
      { video: true, audio: false },
    ];

    let lastErr = null;
    for (const constraints of attempts) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia(constraints);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.name === 'NotReadableError')) {
          break;
        }
      }
    }

    if (lastErr || !this.stream) {
      const mapped = this._mapError(lastErr);
      this.lastError = mapped;
      // If PC simply has no webcam hardware, seamlessly boot Virtual Studio Cam!
      if (autoFallbackOnMissing && (mapped.code === 'NOT_FOUND' || mapped.code === 'UNSUPPORTED')) {
        return this.startVirtual({ autoFallback: true });
      }
      return { ok: false, ...mapped };
    }

    this._stopVirtualLoop();
    this.mode = 'live';
    this.video.srcObject = this.stream;
    await this.ensurePlaying();
    this.active = true;
    this.lastError = null;
    return { ok: true, mode: 'live' };
  }

  /**
   * Launches the animated B&W Virtual Studio Cam (zero hardware required).
   */
  async startVirtual({ autoFallback = false } = {}) {
    this.stop();
    this.mode = 'virtual';
    this.active = true;
    this.lastError = null;
    this._vStartMs = performance.now();

    this._renderVirtualFrame(0, false);
    this._startVirtualLoop();

    if (typeof this._vCanvas.captureStream === 'function') {
      try {
        this.stream = this._vCanvas.captureStream(24);
        this.video.srcObject = this.stream;
        await this.ensurePlaying();
      } catch {
        this.stream = null;
      }
    }

    return {
      ok: true,
      mode: 'virtual',
      autoFallback,
      message: autoFallback ? CONFIG.strings.hints.camVirtualAuto : CONFIG.strings.hints.camVirtualOn,
    };
  }

  _startVirtualLoop() {
    this._stopVirtualLoop();
    const tick = (now) => {
      if (this.mode !== 'virtual' || !this.active) return;
      this._renderVirtualFrame((now - this._vStartMs) / 1000, true);
      this._vRaf = requestAnimationFrame(tick);
    };
    this._vRaf = requestAnimationFrame(tick);
  }

  _stopVirtualLoop() {
    if (this._vRaf) {
      cancelAnimationFrame(this._vRaf);
      this._vRaf = 0;
    }
  }

  /**
   * Renders an artistic, live-animated silver-gelatin B&W darkroom studio portrait
   * tailored per role (Host left / Friend right) and per pose (1..4).
   * Note: Live `<video>` is CSS-mirrored (`scaleX(-1)`), so we pre-mirror X inside
   * the canvas so Host always reaches toward the RIGHT center seam and Guest toward LEFT!
   */
  _renderVirtualFrame(t, forLivePreview = true) {
    const c = this._vCanvas;
    const x = this._vCtx;
    const W = c.width;
    const H = c.height;
    const isGuest = this._vRole === 'guest';
    const pose = this._vShot;

    x.save();
    // Pre-mirror when feeding `<video>` (which applies scaleX(-1)) so final screen orientation is exact
    if (forLivePreview) {
      x.translate(W, 0);
      x.scale(-1, 1);
    }

    // 1. Soft darkroom studio backdrop with raking keylight gradient
    const bg = x.createRadialGradient(
      isGuest ? W * 0.34 : W * 0.66,
      H * 0.28,
      40,
      W * 0.5,
      H * 0.5,
      W * 0.78
    );
    bg.addColorStop(0, '#5B5956');
    bg.addColorStop(0.52, '#353331');
    bg.addColorStop(1, '#1A1918');
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);

    // Subtle analog holiday bokeh circles drifting gently in background
    for (let i = 0; i < 11; i++) {
      const seed = i * 1.91 + (isGuest ? 4.2 : 0.7);
      const bx = ((Math.sin(seed * 2.1 + t * 0.22) * 0.42 + 0.5) * W);
      const by = (((seed * 73 + t * 18) % (H + 80)) - 40);
      const br = 12 + (i % 4) * 11;
      const g = x.createRadialGradient(bx, by, 1, bx, by, br);
      g.addColorStop(0, 'rgba(244, 240, 232, 0.26)');
      g.addColorStop(1, 'rgba(244, 240, 232, 0)');
      x.fillStyle = g;
      x.beginPath();
      x.arc(bx, by, br, 0, Math.PI * 2);
      x.fill();
    }

    // Subtle curtain pleat shadow on outer wall
    x.fillStyle = 'rgba(18, 17, 16, 0.24)';
    for (let k = 0; k < 5; k++) {
      const px = isGuest ? W - 26 - k * 34 : 26 + k * 34;
      x.fillRect(px, 0, 14, H);
    }

    // 2. Expressive Scandinavian Studio Portrait Figure leaning toward the center seam!
    const dir = isGuest ? -1 : 1; // +1 means leaning right (toward center seam), -1 leaning left
    const swayX = Math.sin(t * 1.9 + (isGuest ? 1.4 : 0)) * 7;
    const breathY = Math.sin(t * 2.6) * 5;
    const baseX = W * (isGuest ? 0.56 : 0.44) + swayX + (pose === 2 ? dir * 24 : 0);
    const baseY = H * 0.52 + breathY;

    // Soft studio rim backlight halo behind head & shoulders
    const rim = x.createRadialGradient(baseX + dir * 24, baseY - 70, 20, baseX, baseY - 20, 240);
    rim.addColorStop(0, 'rgba(248, 244, 236, 0.34)');
    rim.addColorStop(1, 'rgba(248, 244, 236, 0)');
    x.fillStyle = rim;
    x.beginPath();
    x.arc(baseX, baseY - 20, 240, 0, Math.PI * 2);
    x.fill();

    // Wool winter coat shoulders
    x.fillStyle = isGuest ? '#D7D3CA' : '#262422';
    x.beginPath();
    x.ellipse(baseX, H * 0.96 + breathY * 0.6, 215, 225, 0, Math.PI, Math.PI * 2);
    x.fill();

    // Knit winter scarf draped around neck
    x.fillStyle = isGuest ? '#3A3835' : '#C9C4BA';
    x.beginPath();
    x.roundRect(baseX - 108, H * 0.68 + breathY * 0.8, 216, 62, 30);
    x.fill();
    x.fillStyle = isGuest ? '#242220' : '#E8E3D8';
    x.beginPath();
    x.roundRect(baseX - dir * 52, H * 0.71 + breathY * 0.8, 48, 138, 18);
    x.fill();

    // Sculpted head with slight expressive tilt per pose
    const headTilt =
      pose === 0 ? dir * 0.08 : pose === 1 ? -dir * 0.09 : pose === 2 ? dir * 0.14 : Math.sin(t * 3.4) * 0.08;
    const headX = baseX + dir * (pose === 2 ? 26 : 10);
    const headY = H * 0.44 + breathY;

    x.save();
    x.translate(headX, headY);
    x.rotate(headTilt);

    // Head silhouette
    const skin = x.createRadialGradient(-dir * 26, -30, 12, 0, 0, 135);
    skin.addColorStop(0, '#F0ECE3');
    skin.addColorStop(0.75, '#CBC6BC');
    skin.addColorStop(1, '#9E9990');
    x.fillStyle = skin;
    x.beginPath();
    x.ellipse(0, 0, 102, 114, 0, 0, Math.PI * 2);
    x.fill();

    // Minimalist cozy winter headwear (Host: knit beanie; Guest: winter beret/earmuffs)
    if (!isGuest) {
      x.fillStyle = '#232120';
      x.beginPath();
      x.ellipse(0, -68, 108, 66, -0.05, Math.PI, Math.PI * 2);
      x.fill();
      x.fillStyle = '#3B3936';
      x.beginPath();
      x.roundRect(-108, -76, 216, 30, 14);
      x.fill();
      x.fillStyle = '#E6E1D6';
      x.beginPath();
      x.arc(-8, -138, 22, 0, Math.PI * 2);
      x.fill();
    } else {
      // Soft winter hair + knit beret
      x.fillStyle = '#2A2826';
      x.beginPath();
      x.arc(0, -18, 112, Math.PI * 0.92, Math.PI * 2.08);
      x.fill();
      x.fillStyle = '#DDD8CD';
      x.beginPath();
      x.ellipse(16, -94, 116, 42, 0.18, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.arc(28, -132, 12, 0, Math.PI * 2);
      x.fill();
    }

    // Minimalist expressive eyes & smile (subtle fine-art charcoal strokes)
    const eyeY = -8;
    x.strokeStyle = '#1D1B1A';
    x.fillStyle = '#1D1B1A';
    x.lineWidth = 6.5;
    x.lineCap = 'round';
    if (pose === 3) {
      // Joyful laughing eye arcs
      for (const sx of [-34, 34]) {
        x.beginPath();
        x.arc(sx, eyeY + 6, 15, Math.PI * 1.12, Math.PI * 1.88);
        x.stroke();
      }
    } else {
      for (const sx of [-34, 34]) {
        x.beginPath();
        x.ellipse(sx, eyeY, 8.5, pose === 1 && sx === dir * 34 ? 3 : 10, 0, 0, Math.PI * 2);
        x.fill();
      }
    }
    // Warm smile
    x.beginPath();
    x.arc(0, 26, pose === 3 ? 28 : 22, 0.18 * Math.PI, 0.82 * Math.PI);
    x.stroke();
    x.restore();

    // 3. Pose-Specific Hand / Gesture Choreography!
    x.save();
    x.fillStyle = '#E8E3D9';
    x.strokeStyle = '#1E1C1A';
    x.lineWidth = 5;
    if (pose === 0) {
      // Pose 1: Cozy curved winter sleeve + half-heart hand reaching to the center seam at y = 0.60
      const seamX = isGuest ? 34 : W - 34;
      const hy = H * 0.60 + Math.sin(t * 2.5) * 4;
      // Soft curved wool sleeve
      x.strokeStyle = isGuest ? '#D7D3CA' : '#353331';
      x.lineWidth = 44;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(baseX + dir * 72, H * 0.80);
      x.quadraticCurveTo(baseX + dir * 155, H * 0.72, seamX - dir * 48, hy + 14);
      x.stroke();
      // Rounded mitten hand curving to complete the center heart
      x.fillStyle = '#EAE5DC';
      x.strokeStyle = '#1E1C1A';
      x.lineWidth = 4.5;
      x.beginPath();
      x.ellipse(seamX - dir * 32, hy + 4, 34, 24, dir * -0.45, 0, Math.PI * 2);
      x.fill();
      x.stroke();
    } else if (pose === 1) {
      // Pose 2: Friendly waving mitten near outer shoulder
      const wx = baseX - dir * 145 + Math.sin(t * 6.5) * 14;
      const wy = H * 0.45 + Math.cos(t * 6.5) * 6;
      x.beginPath();
      x.ellipse(wx, wy, 36, 46, -dir * 0.25 + Math.sin(t * 6.5) * 0.18, 0, Math.PI * 2);
      x.fill();
      x.stroke();
    } else if (pose === 2) {
      // Pose 3: Cozy steaming cocoa mug held close to center
      const mx = baseX + dir * 95;
      const my = H * 0.66;
      x.fillStyle = '#FAF7F0';
      x.beginPath();
      x.roundRect(mx - 42, my - 38, 84, 86, 12);
      x.fill();
      x.stroke();
      // Rising steam wisps
      x.strokeStyle = 'rgba(250, 247, 240, 0.55)';
      x.lineWidth = 4;
      for (const ox of [-14, 10]) {
        x.beginPath();
        x.moveTo(mx + ox, my - 46);
        x.quadraticCurveTo(mx + ox + Math.sin(t * 3 + ox) * 12, my - 72, mx + ox, my - 98);
        x.stroke();
      }
    } else {
      // Pose 4: Joyful raised hands + subtle winter snow sparkles
      for (const sgn of [-1, 1]) {
        const cx = baseX + sgn * 148;
        const cy = H * 0.36 + Math.sin(t * 4.5 + sgn) * 10;
        x.beginPath();
        x.ellipse(cx, cy, 32, 42, sgn * 0.3, 0, Math.PI * 2);
        x.fill();
        x.stroke();
      }
    }
    x.restore();

    x.restore();
  }

  async ensurePlaying() {
    if (!this.video || !this.stream) return;
    try {
      if (this.video.paused) {
        await this.video.play();
      }
    } catch {}
  }

  stop() {
    this._stopVirtualLoop();
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        try {
          track.stop();
        } catch {}
      }
    }
    this.stream = null;
    this.active = false;
    this.mode = 'none';
    if (this.video) {
      this.video.srcObject = null;
    }
  }

  /**
   * Captures a 720x720 square frame from either live webcam (mirrored) or Virtual Studio Cam.
   */
  grabFrame(width = CONFIG.geometry.halfWidth, height = CONFIG.geometry.halfHeight) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const x = c.getContext('2d');

    if (this.mode === 'virtual') {
      // Render crisp non-mirrored studio portrait straight onto capture canvas
      this._renderVirtualFrame((performance.now() - this._vStartMs) / 1000, false);
      x.drawImage(this._vCanvas, 0, 0, width, height);
      // Restore mirrored buffer for ongoing live preview
      this._renderVirtualFrame((performance.now() - this._vStartMs) / 1000, true);
      return c;
    }

    const vw = this.video?.videoWidth || 0;
    const vh = this.video?.videoHeight || 0;
    if (!vw || !vh) {
      x.fillStyle = '#262422';
      x.fillRect(0, 0, width, height);
      return c;
    }

    const ar = width / height;
    let sw = vh * ar;
    let sh = vh;
    if (sw > vw) {
      sw = vw;
      sh = vw / ar;
    }
    x.save();
    x.translate(width, 0);
    x.scale(-1, 1);
    x.drawImage(this.video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, width, height);
    x.restore();
    return c;
  }

  checkLighting() {
    if (this.mode === 'virtual' && this.active) {
      return { ready: true, status: 'virtual', luma: 128, message: CONFIG.strings.hints.camVirtualOn };
    }
    if (!this.isRunning() || !this.video.videoWidth) {
      return { ready: false, status: 'offline', luma: 0, message: CONFIG.strings.hints.camStarting };
    }
    this._lightCtx.drawImage(this.video, 0, 0, 32, 32);
    const data = this._lightCtx.getImageData(0, 0, 32, 32).data;
    let sum = 0;
    const count = 32 * 32;
    for (let i = 0; i < data.length; i += 4) {
      sum += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    }
    const avg = sum / count;
    if (avg < 52) {
      return { ready: true, status: 'dim', luma: avg, message: CONFIG.strings.hints.camDim };
    }
    if (avg > 175) {
      return { ready: true, status: 'bright', luma: avg, message: CONFIG.strings.hints.camBright };
    }
    return { ready: true, status: 'good', luma: avg, message: CONFIG.strings.hints.camReady };
  }

  _mapError(err) {
    const name = err?.name || '';
    const h = CONFIG.strings.hints;
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      return { code: 'DENIED', message: h.camDenied };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return { code: 'NOT_FOUND', message: h.camNotFound };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
      return { code: 'IN_USE', message: h.camInUse };
    }
    return { code: 'GENERIC', message: h.camGeneric };
  }
}
