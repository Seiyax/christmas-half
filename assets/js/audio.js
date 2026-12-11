import CONFIG from '../../config.js';

const MUTE_KEY = 'otherhalf-muted';

/**
 * Original cozy holiday music-box melody (100% original composition in F major,
 * 4/4 time, 32 beats — completely royalty-free).
 * Format: [beatOffset, midiNote, durationBeats, velocity]
 */
const JINGLE_MELODY = [
  // Bar 1 (beats 0..3): playful music-box pickup
  [0, 65, 0.9, 0.7], [1, 69, 0.9, 0.75], [2, 72, 0.9, 0.85], [3, 74, 0.9, 0.8],
  // Bar 2 (beats 4..7): sparkle lands on shot 1 (beat 6)
  [4, 72, 0.9, 0.8], [5, 69, 0.9, 0.75], [6, 77, 1.8, 1.0],
  // Bar 3 (beats 8..11)
  [8, 76, 0.9, 0.8], [9, 74, 0.9, 0.75], [10, 72, 0.9, 0.85], [11, 70, 0.9, 0.75],
  // Bar 4 (beats 12..15): lands on shot 2 (beat 13)
  [12, 69, 0.9, 0.8], [13, 72, 1.9, 1.0], [15, 70, 0.8, 0.7],
  // Bar 5 (beats 16..19): warm ascending bridge
  [16, 67, 0.9, 0.75], [17, 70, 0.9, 0.8], [18, 74, 0.9, 0.85], [19, 76, 0.9, 0.85],
  // Bar 6 (beats 20..23): lands on shot 3 (beat 20)
  [20, 77, 1.6, 1.0], [22, 74, 0.9, 0.8], [23, 72, 0.9, 0.8],
  // Bar 7 (beats 24..27): joyful sleigh finale -> shot 4 (beat 27)
  [24, 74, 0.9, 0.85], [25, 76, 0.9, 0.9], [26, 77, 0.9, 0.9], [27, 81, 2.2, 1.0],
  // Bar 8 (beats 28..30): warm resolving twinkle
  [29, 77, 1.8, 0.8],
];

const JINGLE_BASS = [
  [0, 53, 3.8], [4, 53, 3.8], [8, 55, 3.8], [12, 48, 3.8],
  [16, 58, 3.8], [20, 53, 3.8], [24, 55, 1.8], [26, 48, 1.8], [27, 53, 3.0],
];

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = this._loadMute();
    this.audioEl = null;
    this.audioReady = false;
    this.audioError = false;
    this._fadeTimer = 0;

    // Playback clock state (works identically for audio file, synth jingle, or silent timer fallback)
    this.mode = 'idle'; // 'idle' | 'file' | 'synth' | 'timer'
    this.playing = false;
    this.paused = false;
    this.startPerfMs = 0;
    this.pausedElapsedSec = 0;
    this.durationSec = 18;
    this.schedule = null;
    this._synthTimers = [];
    this._lastHoverMs = 0;
  }

  _loadMute() {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {}
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : CONFIG.features.maxVolume,
        this.ctx.currentTime,
        0.02
      );
    }
    if (this.audioEl) {
      this.audioEl.muted = this.muted;
    }
    return this.muted;
  }

  toggleMute() {
    const next = this.setMuted(!this.muted);
    if (!next) {
      this.unlock();
      this.uiPop(1.1);
    }
    return next;
  }

  /**
   * Call inside a user gesture (click/tap) to unlock Web Audio & HTML5 Audio on iOS/Android.
   */
  unlock() {
    if (!CONFIG.features.soundEffects) return false;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : CONFIG.features.maxVolume;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      // iOS silent-buffer unlock nudge
      const buf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.master);
      src.start(0);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Prepares optional external `<audio>` element when CONFIG.music.audioSrc is non-empty.
   */
  initExternalAudio(audioEl) {
    this.audioEl = audioEl;
    this.audioReady = false;
    this.audioError = false;
    const src = (CONFIG.music.audioSrc || '').trim();
    if (!audioEl || !src) return;

    audioEl.muted = this.muted;
    audioEl.volume = 0.78;
    const markReady = () => {
      this.audioReady = true;
      this.audioError = false;
    };
    audioEl.addEventListener('canplay', markReady);
    audioEl.addEventListener('canplaythrough', markReady);
    audioEl.addEventListener('loadeddata', markReady);
    audioEl.addEventListener('error', () => {
      this.audioReady = false;
      this.audioError = true;
    });
    audioEl.src = src;
    audioEl.load();
  }

  /**
   * Unlocks HTML5 `<audio>` playback silently during the user's tap on "start booth"
   * so iOS Safari / Android Chrome allow the chorus to start automatically after 3-2-1.
   */
  primeExternalAudio() {
    if (!this.audioEl || !this.audioEl.src || this.audioError) return;
    try {
      clearInterval(this._fadeTimer);
      this._fadeTimer = 0;
      const prevMuted = this.muted;
      this.audioEl.muted = true;
      this.audioEl.volume = 0.78;
      const p = this.audioEl.play();
      if (p && p.then) {
        p.then(() => {
          if (this.mode !== 'idle') return;
          this.audioEl.pause();
          this.audioEl.currentTime = 0;
          this.audioEl.muted = this.muted;
          this.audioReady = true;
        }).catch(() => {
          if (this.mode === 'idle') this.audioEl.muted = this.muted;
        });
      }
    } catch {}
  }

  /* ---------- Music Transport (Uploaded Song -> Web Audio Synth -> Silent Timer fallback) ---------- */

  async startMusic(schedule) {
    this.stopMusic({ fadeMs: 0 });
    this.schedule = schedule;
    this.durationSec = schedule.end + 0.5;
    this.pausedElapsedSec = 0;
    this.paused = false;

    const isFast = schedule.end < 4;

    // 1. Play the uploaded Christmas chorus (`assets/audio/song.m4a`) whenever available
    if (!isFast && this.audioEl && this.audioEl.src && !this.audioError) {
      // Wait briefly if audio is still finishing its initial buffer
      if (!this.audioReady && this.audioEl.readyState < 2) {
        await new Promise((resolve) => {
          const done = () => {
            this.audioEl.removeEventListener('canplay', done);
            this.audioEl.removeEventListener('error', done);
            resolve();
          };
          this.audioEl.addEventListener('canplay', done, { once: true });
          this.audioEl.addEventListener('error', done, { once: true });
          setTimeout(done, 750);
        });
      }

      if (!this.audioError) {
        try {
          this.audioEl.currentTime = 0;
          this.audioEl.volume = 0.78;
          this.audioEl.muted = this.muted;
          await this.audioEl.play();
          this.mode = 'file';
          this.playing = true;
          this.startPerfMs = performance.now();
          return { mode: 'file', fallback: false };
        } catch {
          // Fall through gracefully to synth / visual beat timer
        }
      }
    }

    // 2. Try built-in original Web Audio Christmas music-box jingle
    this.unlock();
    const canSynth =
      CONFIG.music.useSynthJingle &&
      this.ctx &&
      this.ctx.state !== 'closed';

    this.startPerfMs = performance.now();
    this.playing = true;

    if (canSynth && this.ctx.state === 'running') {
      this.mode = 'synth';
      this._scheduleSynthJingle(schedule, 0);
      return { mode: 'synth', fallback: false };
    }

    // Even if AudioContext is still resuming, attempt resume and start synth if unlocked
    if (canSynth) {
      try {
        await Promise.race([
          this.ctx.resume(),
          new Promise((r) => setTimeout(r, 250)),
        ]);
        if (this.ctx.state === 'running') {
          this.mode = 'synth';
          this.startPerfMs = performance.now();
          this._scheduleSynthJingle(schedule, 0);
          return { mode: 'synth', fallback: false };
        }
      } catch {}
    }

    // 3. Always-working silent visual timer fallback so the booth NEVER breaks
    this.mode = 'timer';
    return { mode: 'timer', fallback: true };
  }

  _clearSynthTimers() {
    for (const id of this._synthTimers) clearTimeout(id);
    this._synthTimers.length = 0;
  }

  _scheduleSynthJingle(schedule, fromElapsedSec = 0) {
    this._clearSynthTimers();
    if (!this.ctx || !this.master) return;

    const beatDur = schedule.beatDuration || 60 / 112;
    const offset = schedule.offsetSec || 0;

    // Schedule celesta melody notes
    for (const [beat, midi, durBeats, vel] of JINGLE_MELODY) {
      const noteTime = offset + beat * beatDur;
      if (noteTime > schedule.end + 0.3) continue;
      const delayMs = (noteTime - fromElapsedSec) * 1000;
      if (delayMs < -30) continue;
      const id = setTimeout(() => {
        if (!this.playing || this.paused) return;
        this._playCelesta(midiToHz(midi), Math.min(durBeats * beatDur, 1.4), vel * 0.42);
      }, Math.max(0, delayMs));
      this._synthTimers.push(id);
    }

    // Warm music-box bass pads
    for (const [beat, midi, durBeats] of JINGLE_BASS) {
      const noteTime = offset + beat * beatDur;
      if (noteTime > schedule.end) continue;
      const delayMs = (noteTime - fromElapsedSec) * 1000;
      if (delayMs < -30) continue;
      const id = setTimeout(() => {
        if (!this.playing || this.paused) return;
        this._playWarmPad(midiToHz(midi), Math.min(durBeats * beatDur, 2.2), 0.16);
      }, Math.max(0, delayMs));
      this._synthTimers.push(id);
    }

    // Gentle sleigh-bell pulse on every other beat
    const totalBeats = Math.ceil((schedule.end - offset) / beatDur);
    for (let b = 0; b <= totalBeats; b++) {
      const t = offset + b * beatDur;
      const delayMs = (t - fromElapsedSec) * 1000;
      if (delayMs < -20) continue;
      const isStrong = b % 2 === 0;
      const id = setTimeout(() => {
        if (!this.playing || this.paused) return;
        this._playSleighTick(isStrong ? 0.13 : 0.06);
      }, Math.max(0, delayMs));
      this._synthTimers.push(id);
    }
  }

  getMusicTime() {
    if (!this.playing) return this.pausedElapsedSec;
    if (this.paused) return this.pausedElapsedSec;
    if (this.mode === 'file' && this.audioEl && !this.audioEl.paused) {
      return this.audioEl.currentTime;
    }
    return this.pausedElapsedSec + (performance.now() - this.startPerfMs) / 1000;
  }

  isMusicEnded() {
    if (!this.playing) return true;
    if (this.mode === 'file' && this.audioEl && this.audioEl.ended) return true;
    return this.getMusicTime() >= this.durationSec;
  }

  pauseMusic() {
    if (!this.playing || this.paused) return;
    this.pausedElapsedSec = this.getMusicTime();
    this.paused = true;
    this._clearSynthTimers();
    if (this.mode === 'file' && this.audioEl) {
      this.audioEl.pause();
    }
  }

  resumeMusic() {
    if (!this.playing || !this.paused) return;
    this.paused = false;
    this.startPerfMs = performance.now();
    if (this.mode === 'file' && this.audioEl) {
      this.audioEl.play().catch(() => {
        this.mode = 'timer';
      });
    } else if (this.mode === 'synth' && this.schedule) {
      this._scheduleSynthJingle(this.schedule, this.pausedElapsedSec);
    }
  }

  stopMusic({ fadeMs = 0 } = {}) {
    clearInterval(this._fadeTimer);
    this._fadeTimer = 0;
    this.playing = false;
    this.paused = false;
    this.mode = 'idle';
    this.pausedElapsedSec = 0;
    this._clearSynthTimers();
    if (this.audioEl) {
      const el = this.audioEl;
      if (fadeMs > 0 && !el.paused && !this.muted) {
        const startVol = el.volume;
        const steps = 10;
        let step = 0;
        this._fadeTimer = setInterval(() => {
          step++;
          const nextVol = Math.max(0, startVol * (1 - step / steps));
          try {
            el.volume = nextVol;
          } catch {}
          if (step >= steps) {
            clearInterval(this._fadeTimer);
            this._fadeTimer = 0;
            try {
              el.pause();
              el.currentTime = 0;
              el.volume = 0.78;
            } catch {}
          }
        }, Math.max(16, Math.round(fadeMs / steps)));
      } else {
        try {
          el.pause();
          el.currentTime = 0;
          el.volume = 0.78;
        } catch {}
      }
    }
  }

  /* ---------- Synthesized Cozy Christmas SFX ---------- */

  _canSound() {
    return (
      CONFIG.features.soundEffects &&
      !this.muted &&
      this.ctx &&
      this.master &&
      this.ctx.state === 'running'
    );
  }

  _playCelesta(freq, dur = 0.6, vol = 0.35) {
    if (!this._canSound()) return;
    const c = this.ctx;
    const t = c.currentTime;

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const g = c.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);

    // Bell-like upper harmonic shimmer
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, t);

    const g2 = c.createGain();
    g2.gain.setValueAtTime(vol * 0.28, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(dur * 0.5, 0.25));

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.master);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.03);
    osc2.stop(t + dur + 0.03);
  }

  _playWarmPad(freq, dur = 1.6, vol = 0.14) {
    if (!this._canSound()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const filt = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.value = 620;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _playSleighTick(vol = 0.1) {
    if (!this._canSound()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * 0.09);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const src = c.createBufferSource();
    src.buffer = buf;

    const hp = c.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 6400;
    hp.Q.value = 3.2;

    const g = c.createGain();
    g.gain.value = vol;

    src.connect(hp);
    hp.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  /** Soft sleigh-bell chime for 3-2-1 ornament countdown */
  countdownChime(n) {
    this.unlock();
    if (!this._canSound()) return;
    const freqs = { 3: 587.33, 2: 659.25, 1: 880.0 };
    const f = freqs[n] || 659.25;
    this._playCelesta(f, 0.45, 0.5);
    this._playCelesta(f * 1.5, 0.25, 0.16);
    this._playSleighTick(0.18);
  }

  /** Crisp camera shutter + gentle sparkle ping */
  shutter() {
    if (!this._canSound()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * 0.085);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2300;
    const g = c.createGain();
    g.gain.value = 0.62;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(t);
    this._playCelesta(1318.5, 0.2, 0.22);
  }

  /** Soft tape-whir + holiday jingle bells as the strip prints out */
  jinglePrint(dur = 2.4) {
    if (!this._canSound()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const n = Math.floor(c.sampleRate * dur);
    const b = c.createBuffer(1, n, c.sampleRate);
    const a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;

    const s = c.createBufferSource();
    s.buffer = b;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 500;
    f.Q.value = 1.5;

    const m = c.createGain();
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 22;
    lg.gain.value = 0.3;
    lfo.connect(lg);
    lg.connect(m.gain);

    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.14);
    g.gain.setValueAtTime(0.16, t + dur - 0.22);
    g.gain.linearRampToValueAtTime(0, t + dur);

    s.connect(f);
    f.connect(m);
    m.connect(g);
    g.connect(this.master);
    s.start(t);
    lfo.start(t);
    s.stop(t + dur);
    lfo.stop(t + dur);

    // Gentle festive sleigh-bell shimmer taps along the print
    const bells = [0.05, 0.45, 0.85, 1.3, 1.75, 2.15];
    const notes = [1046.5, 1174.7, 1318.5, 1567.98, 1318.5, 1760.0];
    bells.forEach((delay, idx) => {
      if (delay >= dur) return;
      setTimeout(() => {
        if (!this._canSound()) return;
        this._playCelesta(notes[idx % notes.length], 0.35, 0.22);
        this._playSleighTick(0.14);
      }, delay * 1000);
    });
  }

  /** Soft tray landing thud + bow tie chime */
  tap() {
    if (!this._canSound()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const n = Math.floor(c.sampleRate * 0.05);
    const b = c.createBuffer(1, n, c.sampleRate);
    const a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    const s = c.createBufferSource();
    s.buffer = b;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1400;
    const g = c.createGain();
    g.gain.value = 0.55;
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t);
    this._playCelesta(1046.5, 0.5, 0.3);
  }

  /** Paper heart unfold rustle + sparkle chime */
  paper() {
    if (!this._canSound()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const n = Math.floor(c.sampleRate * 0.34);
    const b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) {
      d[i] =
        (Math.random() * 2 - 1) *
        Math.pow(Math.sin((Math.PI * i) / n), 2) *
        (Math.random() < 0.3 ? 1 : 0.35);
    }
    const s = c.createBufferSource();
    s.buffer = b;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1900;
    const g = c.createGain();
    g.gain.value = 0.22;
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t + 0.15);

    setTimeout(() => this._playCelesta(1174.7, 0.38, 0.26), 220);
    setTimeout(() => this._playCelesta(1567.98, 0.55, 0.3), 380);
  }

  /** Gift unwrap celebration arpeggio */
  unwrapChime() {
    if (!this._canSound()) return;
    [659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, i) => {
      setTimeout(() => {
        this._playCelesta(freq, 0.55, 0.32);
        if (i === 4) this._playSleighTick(0.22);
      }, i * 85);
    });
  }

  /** Cozy micro-jingle for button interactions */
  uiPop(pitchScale = 1) {
    const now = performance.now();
    if (now - this._lastHoverMs < 70) return;
    this._lastHoverMs = now;
    if (!this._canSound()) return;
    this._playCelesta(987.77 * pitchScale, 0.14, 0.14);
  }
}

export const sound = new SoundEngine();
