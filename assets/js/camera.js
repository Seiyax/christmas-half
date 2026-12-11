import CONFIG from '../../config.js';

/**
 * Camera controller with iOS Safari / Android Chrome robustness,
 * friendly error categorization, lighting brightness check, and 720x720 mirrored capture.
 */
export class CameraController {
  constructor(videoEl) {
    this.video = videoEl;
    this.stream = null;
    this.active = false;
    this.lastError = null;
    this._lightCanvas = document.createElement('canvas');
    this._lightCanvas.width = 32;
    this._lightCanvas.height = 32;
    this._lightCtx = this._lightCanvas.getContext('2d', { willReadFrequently: true });

    if (this.video) {
      this.video.playsInline = true;
      this.video.muted = true;
      this.video.setAttribute('playsinline', '');
      this.video.setAttribute('webkit-playsinline', '');
      this.video.setAttribute('muted', '');
    }
  }

  isRunning() {
    return Boolean(this.stream && this.stream.active && this.stream.getVideoTracks().some((t) => t.readyState === 'live'));
  }

  async start() {
    if (this.isRunning()) {
      await this.ensurePlaying();
      return { ok: true };
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg =
        location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1'
          ? 'cameras need a secure https link on phones — open the deployed https url!'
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
      {
        video: { facingMode: 'user' },
        audio: false,
      },
      {
        video: true,
        audio: false,
      },
    ];

    let lastErr = null;
    for (const constraints of attempts) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia(constraints);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        // Stop retrying if permission was explicitly denied or device is in use
        if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.name === 'NotReadableError')) {
          break;
        }
      }
    }

    if (lastErr || !this.stream) {
      const mapped = this._mapError(lastErr);
      this.lastError = mapped;
      return { ok: false, ...mapped };
    }

    this.video.srcObject = this.stream;
    await this.ensurePlaying();
    this.active = true;
    this.lastError = null;
    return { ok: true };
  }

  async ensurePlaying() {
    if (!this.video || !this.stream) return;
    try {
      if (this.video.paused) {
        await this.video.play();
      }
    } catch {
      // Autoplay play() may be deferred until tap on some mobile browsers
    }
  }

  stop() {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        try {
          track.stop();
        } catch {}
      }
    }
    this.stream = null;
    this.active = false;
    if (this.video) {
      this.video.srcObject = null;
    }
  }

  /**
   * Captures a mirrored 720x720 square center-crop from the live video stream.
   */
  grabFrame(width = CONFIG.geometry.halfWidth, height = CONFIG.geometry.halfHeight) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const x = c.getContext('2d');

    const vw = this.video?.videoWidth || 0;
    const vh = this.video?.videoHeight || 0;
    if (!vw || !vh) {
      // Fallback placeholder frame if stream temporarily paused
      x.fillStyle = '#2d1c24';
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

  /**
   * Estimates average brightness (0..255) for the pre-shoot "can we see you?" lighting check.
   */
  checkLighting() {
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
