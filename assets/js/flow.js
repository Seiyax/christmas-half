import CONFIG from '../../config.js';
import { beatPulseAt, resolveSchedule, shotProgress } from './beats.js';
import { sound } from './audio.js';
import { CameraController } from './camera.js';
import { canvasToJpeg, dataUrlToCanvas, developFrame } from './filters.js';
import { boothApi, cleanHeart, getMyBoothIds, markBoothMine } from './api.js';
import { heartAnimator } from './heart.js';
import { effects } from './effects.js';
import { renderBauble3d } from './mascots.js';

let _stripModPromise = null;
const loadStripMod = () => (_stripModPromise ||= import('./strip.js'));
let _handsModPromise = null;
const loadHandsMod = () => (_handsModPromise ||= import('./hands.js'));
import {
  $,
  $$,
  applyPreviewStyle,
  popButtonSparkles,
  renderSetupChips,
  renderShareQr,
  setBeatPulse,
  setHint,
  setMascotMood,
  setNoIndex,
  setNotificationBadge,
  setUploadProgress,
  shakeBooth,
  showToast,
  swayMistletoeHard,
  syncMuteButton,
  updateCameraCheckBar,
} from './ui.js';

const { shotsCount: N, halfWidth: HW, halfHeight: HH, jpegQuality } = CONFIG.geometry;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isFastMode = () => new URLSearchParams(location.search).has('fast');

export class BoothFlow {
  constructor() {
    this.camera = new CameraController($('#cam'));
    this.schedule = resolveSchedule(CONFIG.music, { fastMode: isFastMode() });

    this.state = {
      role: 'host', // 'host' | 'guest'
      view: 'start',
      phase: 'idle', // 'idle' | 'starting' | 'countdown' | 'shooting' | 'developing' | 'saving' | 'ready' | 'waiting' | 'gsaving' | 'results' | 'error'
      mySide: 'l',
      shotIdx: 0,
      raw: [],
      hostDev: [],
      guestDev: [],
      heart: null,
      id: null,
      link: '',
      filter: CONFIG.defaultFilter,
      theme: CONFIG.defaultTheme,
      fromName: '',
      toName: '',
      stripCanvas: null,
      verticalPng: null,
      gridPng: null,
      activeLayout: 'strip', // 'strip' | 'grid'
      printId: 0,
      skipPrint: false,
      anims: [],
      lastUploadFailed: false,
    };

    this._pollTimer = 0;
    this._pollDelay = CONFIG.api.pollBaseMs;
    this._revealing = false;
    this._countdownTimers = [];
    this._lightCheckTimer = 0;
    this._replayTimer = 0;
    this._mediaRecorder = null;
  }

  async boot() {
    const frameEl = $('#frame');
    frameEl.style.setProperty('--gy', String(CONFIG.heart.y));
    frameEl.style.setProperty('--gs', String(CONFIG.heart.size));

    sound.initExternalAudio($('#song'));
    heartAnimator.init({
      onBurst: (cx, cy) => effects.burstHeart(cx, cy),
    });

    this._bindEvents();
    this._bindNetworkStatus();
    this._bindVisibility();

    // Subscribe beat-synced shooting & fairy-light pulsing to the single shared rAF loop
    effects.subscribe(() => this._onAnimationFrame());

    renderSetupChips({
      selectedFilter: this.state.filter,
      selectedTheme: this.state.theme,
      onFilterChange: (f) => {
        this.state.filter = f;
        applyPreviewStyle(this.state.filter, this.state.theme);
      },
      onThemeChange: (t) => {
        this.state.theme = t;
        applyPreviewStyle(this.state.filter, this.state.theme);
      },
    });
    applyPreviewStyle(this.state.filter, this.state.theme);
    this._clearStripThumbs();
    this._showPoseCaption(0);

    // Detect backend vs demo mode
    const mode = await boothApi.detect();
    $('#demoBanner').hidden = mode === 'api';

    const params = new URLSearchParams(location.search);
    const bid = params.get('b');

    if (!bid) {
      setNoIndex(false);
      this.state.role = 'host';
      this.setView('start');
      this._slotReady(0);
      await this._startCameraWithCheck();
      return;
    }

    // Shared booth link -> prevent search engine indexing
    setNoIndex(true);
    this.state.id = bid;
    this.state.link = `${location.origin}${location.pathname}?b=${encodeURIComponent(bid)}`;
    this.setView('loading');
    this._placeFrame(null);

    let boothData = null;
    try {
      boothData = await boothApi.loadWithRetry(bid, () => {
        setHint(CONFIG.strings.hints.openingSlow);
      });
    } catch {
      boothData = null;
    }
    setHint('');

    if (!boothData || !Array.isArray(boothData.host) || boothData.host.length !== N) {
      this.setView('missing');
      return;
    }

    // Inherit host's chosen filter, theme, and names if saved
    if (boothData.meta) {
      if (boothData.meta.filter) this.state.filter = boothData.meta.filter;
      if (boothData.meta.theme) this.state.theme = boothData.meta.theme;
      if (boothData.meta.from) this.state.fromName = boothData.meta.from;
      if (boothData.meta.to) this.state.toName = boothData.meta.to;
      applyPreviewStyle(this.state.filter, this.state.theme);
      if ($('#guestNameInput')) $('#guestNameInput').value = this.state.toName;
    }

    try {
      this.state.hostDev = await Promise.all(boothData.host.map((src) => dataUrlToCanvas(src, HW, HH)));
    } catch {
      this.setView('missing');
      return;
    }
    this._clearStripThumbs();

    // Already completed booth -> jump right to strip reveal!
    if (Array.isArray(boothData.guest) && boothData.guest.length === N) {
      this.state.guestDev = await Promise.all(boothData.guest.map((src) => dataUrlToCanvas(src, HW, HH)));
      this.state.heart = cleanHeart(boothData.heart);
      this._clearStripThumbs();
      this.setView('gsaving', {
        title: ['your strip', 'is ready'],
        sub: 'opening both cozy halves…',
      });
      setTimeout(() => this.showResults(true), isFastMode() ? 180 : 750);
      return;
    }

    // Host revisiting their own link -> waiting screen + auto-poll
    if (getMyBoothIds().includes(bid)) {
      this.state.role = 'host';
      this.setView('waiting');
      renderShareQr(this.state.link);
      this._startPolling();
      return;
    }

    // Guest opening friend's link!
    this.state.role = 'guest';
    if (CONFIG.heart.needsHands) loadHandsMod().then((m) => m.preloadHands());
    this.setView('gstart');
    this._slotReady(0);
    this._clearHalf('r', CONFIG.strings.emptyRightGuest);
    await this._startCameraWithCheck();
  }

  /* ---------- Event Wiring ---------- */

  _bindEvents() {
    $('#muteBtn').addEventListener('click', () => {
      sound.toggleMute();
      syncMuteButton();
    });

    $('#startBtn').addEventListener('click', () => {
      sound.unlock();
      sound.uiPop(1.08);
      this.startShoot();
    });

    $('#retryCamBtn').addEventListener('click', async () => {
      sound.unlock();
      sound.uiPop(1);
      await this._startCameraWithCheck();
    });

    $('#copyLinkBtn').addEventListener('click', async () => {
      sound.unlock();
      await this._copyShareLink($('#copyLinkBtn'));
    });

    $('#sendBtn').addEventListener('click', async () => {
      sound.unlock();
      await this._shareLinkNative();
    });

    $('#qrToggleBtn').addEventListener('click', () => {
      sound.unlock();
      sound.uiPop(1.05);
      const drawer = $('#qrDrawer');
      const nextHidden = !drawer.hidden;
      drawer.hidden = nextHidden;
      $('#qrToggleBtn').setAttribute('aria-expanded', String(!nextHidden));
      if (!nextHidden) renderShareQr(this.state.link);
    });

    $('#retakeBtn').addEventListener('click', async () => {
      sound.unlock();
      sound.uiPop(0.95);
      if (this.state.id) history.replaceState(null, '', location.pathname);
      setNoIndex(false);
      this.state.id = null;
      this.state.link = '';
      this.state.role = 'host';
      this.state.lastUploadFailed = false;
      this._stopPolling();
      this._resetBooth();
      await this._startCameraWithCheck();
    });

    $('#retryUploadBtn').addEventListener('click', () => {
      sound.unlock();
      sound.uiPop(1.05);
      if (this.state.role === 'host') {
        this._uploadHostFrames();
      } else {
        this._resendGuestFrames();
      }
    });

    const startOwn = () => {
      sound.unlock();
      sound.uiPop(1.05);
      location.href = location.pathname;
    };
    $('#newBtn').addEventListener('click', startOwn);
    $('#againBtn').addEventListener('click', startOwn);

    // Name inputs
    $('#fromNameInput')?.addEventListener('input', (e) => {
      this.state.fromName = e.target.value.slice(0, CONFIG.api.maxNameLength);
      this._updateMiniFooter();
    });
    $('#toNameInput')?.addEventListener('input', (e) => {
      this.state.toName = e.target.value.slice(0, CONFIG.api.maxNameLength);
      this._updateMiniFooter();
    });
    $('#guestNameInput')?.addEventListener('input', (e) => {
      this.state.toName = e.target.value.slice(0, CONFIG.api.maxNameLength);
      this._updateMiniFooter();
    });

    // Results actions
    $('#layoutStripBtn').addEventListener('click', () => this._switchResultLayout('strip'));
    $('#layoutGridBtn').addEventListener('click', () => this._switchResultLayout('grid'));
    $('#shareStripBtn').addEventListener('click', () => this._shareResultImage());
    $('#saveStripBtn').addEventListener('click', () => this._saveResultImage());
    $('#resendBtn').addEventListener('click', () => this._resendGuestFrames());
    $('#replayBtn').addEventListener('click', () => this._openReplayModal());
    $('#gridPreviewCanvas').addEventListener('click', () => {
      if (this.state.gridPng) this._openLightbox(this.state.gridPng);
    });

    $('#stage').addEventListener('click', (e) => {
      if (e.target.tagName !== 'CANVAS') this._skipPrintAnim();
    });

    // Lightbox modal
    $('#lightClose').addEventListener('click', () => this._closeLightbox());
    $('#lightC').addEventListener('click', () => this._closeLightbox());
    $('#lightModal').addEventListener('click', (e) => {
      if (e.target.id === 'lightModal') this._closeLightbox();
    });
    $('#lightSave').addEventListener('click', () => {
      $('#lightC').toBlob((blob) => {
        if (blob) {
          this._downloadBlob(blob, this.state.activeLayout === 'grid' ? 'other-half-grid.png' : 'other-half-strip.png');
          showToast(CONFIG.strings.hints.savedToast, { iconKey: 'gift' });
        }
      }, 'image/png');
    });

    // Replay modal
    $('#replayCloseBtn').addEventListener('click', () => this._closeReplayModal());
    $('#replayModal').addEventListener('click', (e) => {
      if (e.target.id === 'replayModal') this._closeReplayModal();
    });
    $('#replayAgainBtn').addEventListener('click', () => this._runReplayAnimation());
    $('#replaySaveBtn').addEventListener('click', () => this._exportReplayVideo());

    // Keyboard shortcuts (Escape closes modals; Enter/Space starts when body focused)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('#lightModal').hidden) this._closeLightbox();
        else if (!$('#replayModal').hidden) this._closeReplayModal();
        return;
      }
      if (
        (e.key === 'Enter' || e.key === ' ') &&
        this.state.phase === 'idle' &&
        !$('#startBtn').hidden &&
        document.activeElement === document.body
      ) {
        e.preventDefault();
        sound.unlock();
        this.startShoot();
      }
    });

    // Cross-tab instant wakeup in demo mode
    window.addEventListener('storage', (e) => {
      if (this.state.view === 'waiting' && e.key === boothApi.localKey(this.state.id)) {
        this._pollOnce();
      }
    });

    // Clear animation classes cleanly when finished
    for (const el of [$('#big'), $('#flash'), $('#sflash'), $('#boothCabinet'), $('#mistletoeWrap')]) {
      el?.addEventListener('animationend', () => {
        el.classList.remove('pop', 'go', 'shake', 'sway-hard');
      });
    }
  }

  _bindNetworkStatus() {
    const sync = () => {
      $('#offlineBanner').hidden = navigator.onLine !== false;
    };
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    sync();
  }

  _bindVisibility() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.state.phase === 'shooting') {
          sound.pauseMusic();
        }
      } else {
        setNotificationBadge(false);
        if (this.state.phase === 'shooting') {
          sound.resumeMusic();
          this.camera.ensurePlaying();
        } else if (this.state.view === 'waiting') {
          this._pollDelay = CONFIG.api.pollBaseMs;
          this._pollOnce();
        }
      }
    });
  }

  /* ---------- View Management ---------- */

  setView(name, overrides = {}) {
    this.state.view = name;
    const copy = { ...(CONFIG.strings.views[name] || CONFIG.strings.views.start), ...overrides };

    if (copy.title) {
      $('#title').innerHTML = copy.title.map((line) => `<span class="l">${line}</span>`).join('');
    }
    if ('sub' in copy) {
      $('#sub').textContent = copy.sub;
    }

    // Mascot emotional reaction per view
    const moodMap = {
      start: 'wave',
      gstart: 'peek',
      shooting: 'peek',
      saving: 'peek',
      gsaving: 'cheer',
      loading: 'peek',
      ready: 'cheer',
      waiting: 'sleepy',
      missing: 'sad',
      error: 'sad',
    };
    setMascotMood(moodMap[name] || 'wave');

    // Visibility toggles
    const isStart = name === 'start';
    const isGStart = name === 'gstart';
    const isReady = name === 'ready';
    const isWaiting = name === 'waiting';
    const isSaving = name === 'saving' || name === 'gsaving' || name === 'loading';
    const isError = name === 'error';
    const isMissing = name === 'missing';

    $('#onboarding').hidden = !isStart;
    $('#setupCard').hidden = !(isStart || isGStart);
    $('#hostThemeRow').hidden = !isStart;
    $('#hostFilterRow').hidden = !isStart;
    $('#hostNamesRow').hidden = !isStart;
    $('#guestNameRow').hidden = !isGStart;

    $('#startBtn').hidden = !(isStart || isGStart);
    $('#startBtn').disabled = false;
    $('#startBtnLabel').textContent = isGStart
      ? CONFIG.strings.buttons.startGuest
      : CONFIG.strings.buttons.startHost;

    $('#shareCard').hidden = !(isReady || isWaiting);
    $('#retakeBtn').hidden = !(isReady || isError);
    $('#retryUploadBtn').hidden = !(isError && this.state.hostDev.length === N);
    $('#newBtn').hidden = !isMissing;
    $('#ribbonLoader').hidden = !isSaving;

    if (isReady || isWaiting) {
      $('#linkTxt').textContent = this.state.link;
      $('#sendBtn').textContent = isWaiting
        ? CONFIG.strings.buttons.resendLink
        : CONFIG.strings.buttons.shareLink;
    }

    $('#giftCard').hidden = !isWaiting;
    $('#frame').classList.toggle('waiting', isWaiting);
    this._updateMiniFooter();
  }

  _updateMiniFooter() {
    const names = [this.state.fromName, this.state.toName].map((s) => s.trim()).filter(Boolean);
    const left = $('#stripMiniLeft');
    if (left) {
      left.textContent =
        names.length === 2 ? `${names[0]} + ${names[1]}` : names.length === 1 ? `from ${names[0]}` : '2 cozy halves';
    }
  }

  /* ---------- Camera & Lighting Check ---------- */

  async _startCameraWithCheck() {
    updateCameraCheckBar({ status: 'offline', message: CONFIG.strings.hints.camStarting, showRetry: false });
    const res = await this.camera.start();
    if (!res.ok) {
      updateCameraCheckBar({ status: 'err', message: res.message, showRetry: true });
      effects.setGrainActive(false);
      return false;
    }

    effects.setGrainActive(true);
    if (this.state.view === 'start') this._setLiveSide('l');
    if (this.state.view === 'gstart') this._setLiveSide('r');

    // Run lighting check once video frames arrive
    clearTimeout(this._lightCheckTimer);
    const check = () => {
      if (this.state.view !== 'start' && this.state.view !== 'gstart') return;
      const info = this.camera.checkLighting();
      if (!info.ready) {
        this._lightCheckTimer = setTimeout(check, 350);
        return;
      }
      updateCameraCheckBar({ status: info.status, message: info.message, showRetry: false });
    };
    this._lightCheckTimer = setTimeout(check, 450);
    return true;
  }

  _halfEl(side) {
    return side === 'l' ? $('#halfL') : $('#halfR');
  }

  _setLiveSide(side) {
    const h = this._halfEl(side);
    const cam = $('#cam');
    if (cam.parentNode !== h) h.appendChild(cam);
    h.classList.remove('has-still');
    h.classList.add('live');
    this._halfEl(side === 'l' ? 'r' : 'l').classList.remove('live');
    this.camera.ensurePlaying();
  }

  _showStill(side, canvas) {
    const h = this._halfEl(side);
    const c = h.querySelector('.still');
    c.getContext('2d').drawImage(canvas, 0, 0, HW, HH);
    h.classList.add('has-still');
    h.classList.remove('live');
  }

  _clearHalf(side, label = null) {
    const h = this._halfEl(side);
    h.classList.remove('has-still', 'live');
    if (label != null) h.querySelector('.empty').textContent = label;
  }

  _placeFrame(index) {
    const f = $('#frame');
    if (index == null || index >= N) {
      f.hidden = true;
      return;
    }
    f.hidden = false;
    $$('#bstrip .slot')[index].appendChild(f);
    this.camera.ensurePlaying();
  }

  _slotReady(index) {
    this._placeFrame(index);
    $('#count').textContent = `${index + 1}/${N}`;
    $('#heartGuide').classList.toggle('on', CONFIG.heart.showGuide && index === CONFIG.heart.frameIndex);
    if (this.state.role === 'guest') {
      this._showStill('l', this.state.hostDev[index]);
      this._setLiveSide('r');
    } else {
      this._clearHalf('r', CONFIG.strings.emptyRightHost);
      this._setLiveSide('l');
    }
  }

  _setThumb(index, fresh = true) {
    const c = $$('#bstrip .slot > canvas')[index];
    if (!c) return;
    const x = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    x.fillStyle = '#23161D';
    x.fillRect(0, 0, w, h);
    if (this.state.hostDev[index]) x.drawImage(this.state.hostDev[index], 0, 0, w / 2, h);
    if (this.state.guestDev[index]) x.drawImage(this.state.guestDev[index], w / 2, 0, w / 2, h);
    x.fillStyle = 'rgba(255, 246, 232, 0.42)';
    x.fillRect(w / 2 - 0.5, 0, 1, h);
    if (
      index === CONFIG.heart.frameIndex &&
      this.state.hostDev[index] &&
      this.state.guestDev[index] &&
      this.state.heart &&
      !heartAnimator.busy
    ) {
      heartAnimator.drawSticker(x, w / 2, 0, h, this.state.heart);
    }
    if (fresh) {
      c.classList.add('fresh');
      requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove('fresh')));
    }
  }

  _clearStripThumbs() {
    for (let i = 0; i < N; i++) this._setThumb(i, false);
  }

  _showPoseCaption(index) {
    const caption = (CONFIG.captions[index] || '').trim() || `pose ${index + 1} of ${N}`;
    $('#trackLbl').textContent = caption;
    $('#poseBadge').textContent = `pose ${index + 1} of ${N}`;
  }

  /* ---------- Shooting Sequence (Countdown -> Beat-Synced Capture) ---------- */

  async startShoot() {
    if (this.state.phase !== 'idle') return;
    this.state.phase = 'starting';
    $('#startBtn').disabled = true;

    sound.unlock();
    sound.primeExternalAudio();

    if (!(await this._startCameraWithCheck())) {
      this.state.phase = 'idle';
      $('#startBtn').disabled = false;
      setHint(this.camera.lastError?.message || CONFIG.strings.hints.camDenied);
      return;
    }

    const isGuest = this.state.role === 'guest';
    this.state.mySide = isGuest ? 'r' : 'l';
    if (isGuest) {
      this.state.guestDev = [];
      this.state.heart = null;
    } else {
      this.state.hostDev = [];
    }
    this.state.raw = [];
    this.state.shotIdx = 0;

    this.setView('shooting');
    setHint('');
    $('#frame').classList.add('live');
    $('#cueWrap').hidden = false;
    this._clearStripThumbs();
    this._showPoseCaption(0);
    this._slotReady(0);

    setTimeout(() => this._runCountdown(), isFastMode() ? 80 : 280);
  }

  _clearCountdownTimers() {
    for (const id of this._countdownTimers) clearTimeout(id);
    this._countdownTimers.length = 0;
  }

  _runCountdown() {
    this.state.phase = 'countdown';
    this._clearCountdownTimers();
    const big = $('#big');
    const stepMs = this.schedule.countdownStepMs;

    const triggerNum = (n) => {
      if (this.state.phase !== 'countdown') return;
      if (n === 0) {
        big.innerHTML = '';
        big.classList.remove('pop');
        this._beginMusicAndShooting();
        return;
      }
      big.innerHTML = renderBauble3d(n);
      big.classList.remove('pop');
      void big.offsetWidth;
      big.classList.add('pop');
      sound.countdownChime(n);
      this._countdownTimers.push(setTimeout(() => triggerNum(n - 1), stepMs));
    };

    triggerNum(3);
  }

  async _beginMusicAndShooting() {
    this.state.phase = 'shooting';
    this.state.shotIdx = 0;

    const started = await sound.startMusic(this.schedule);
    if (started.fallback) {
      setHint(CONFIG.strings.hints.audioFallback);
    }
  }

  _onAnimationFrame() {
    if (this.state.phase !== 'shooting') {
      setBeatPulse(0, false);
      return;
    }

    const t = sound.getMusicTime();
    const { shots, end, bpm, offsetSec } = this.schedule;

    // Pulse the top fairy lights garland directly on the musical beat!
    const pulse = beatPulseAt(t, bpm, offsetSec);
    setBeatPulse(pulse, true);

    if (this.state.shotIdx < N && t >= shots[this.state.shotIdx]) {
      this._captureShot(this.state.shotIdx);
      this.state.shotIdx++;
      if (this.state.shotIdx < N) {
        this._showPoseCaption(this.state.shotIdx);
      }
    }

    const idx = Math.min(this.state.shotIdx, N - 1);
    const k = shotProgress(t, shots, idx);
    $('#bar').style.width = `${(this.state.shotIdx >= N ? 100 : k * 100).toFixed(1)}%`;
    $$('#segs b').forEach((bar, j) => {
      bar.style.width = `${j < this.state.shotIdx ? 100 : j === this.state.shotIdx ? k * 100 : 0}%`;
    });

    if (this.state.shotIdx >= N && (sound.isMusicEnded() || t >= end)) {
      this._finishShoot();
    }
  }

  _captureShot(i) {
    sound.shutter();
    swayMistletoeHard();
    shakeBooth();

    // Flash overlay + star/snowflake sparkle ring burst on the active slot
    for (const el of [$('#flash'), $('#sflash')]) {
      el.classList.remove('go');
      void el.offsetWidth;
      el.classList.add('go');
    }
    const slotEl = $$('#bstrip .slot')[i];
    if (slotEl) {
      const r = slotEl.getBoundingClientRect();
      effects.burstFlash(r.left + r.width * 0.5, r.top + r.height * 0.5);
    }

    $('#heartGuide').classList.remove('on');
    const raw = this.camera.grabFrame(HW, HH);
    this.state.raw[i] = raw;

    const outArr = this.state.role === 'guest' ? this.state.guestDev : this.state.hostDev;
    const isHeartShot = this.state.role === 'guest' && i === CONFIG.heart.frameIndex;

    // Develop slightly off the beat so audio timing stays silky smooth
    setTimeout(async () => {
      outArr[i] = developFrame(raw, this.state.filter);

      if (isHeartShot) {
        this._showStill(this.state.mySide, outArr[i]);
        if (CONFIG.heart.needsHands) {
          const { detectHeart } = await loadHandsMod();
          this.state.heart = await detectHeart(this.state.hostDev[i], outArr[i], $('#frame'));
        } else {
          this.state.heart = { y: CONFIG.heart.y, s: CONFIG.heart.size };
        }
        if (this.state.heart) heartAnimator.busy = true;
      }

      this._setThumb(i, true);
      this._placeFrame(null);

      if (isHeartShot && this.state.heart) {
        heartAnimator
          .play(this.state.heart, i, $$('#bstrip .slot')[i], $('#heartWrap'))
          .then(() => this._setThumb(i, false));
      }

      if (i + 1 < N && this.state.phase === 'shooting') {
        setTimeout(() => {
          if (this.state.phase === 'shooting') this._slotReady(i + 1);
        }, isFastMode() ? 110 : 520);
      }
    }, 75);
  }

  _finishShoot() {
    this.state.phase = 'developing';
    sound.stopMusic();
    setBeatPulse(0, false);
    $('#frame').classList.remove('live');
    $('#cueWrap').hidden = true;
    effects.setGrainActive(false);

    const outArr = this.state.role === 'guest' ? this.state.guestDev : this.state.hostDev;
    setTimeout(() => {
      for (let i = 0; i < N; i++) {
        if (!outArr[i]) {
          const fallbackRaw = this.state.raw[i] || this.camera.grabFrame(HW, HH);
          outArr[i] = developFrame(fallbackRaw, this.state.filter);
          this._setThumb(i, false);
        }
      }
      this.camera.stop();
      if (this.state.role === 'guest') this._guestDone();
      else this._uploadHostFrames();
    }, isFastMode() ? 120 : 280);
  }

  _resetBooth() {
    this._clearCountdownTimers();
    sound.stopMusic();
    setBeatPulse(0, false);
    this.state.phase = 'idle';
    $('#frame').classList.remove('live');
    $('#cueWrap').hidden = true;
    $('#bar').style.width = '0%';
    $$('#segs b').forEach((b) => (b.style.width = '0%'));
    this.state.raw = [];
    this.state.shotIdx = 0;
    this._showPoseCaption(0);
    setUploadProgress(false, 0);

    if (this.state.role === 'guest') {
      this.state.guestDev = [];
      this.state.heart = null;
      this._clearStripThumbs();
      this.setView('gstart');
    } else {
      this.state.hostDev = [];
      this._clearStripThumbs();
      this.setView('start');
    }
    this._slotReady(0);
  }

  /* ---------- Upload, Share, QR & Polling ---------- */

  async _uploadHostFrames() {
    this.state.phase = 'saving';
    this.setView('saving');
    this._placeFrame(null);
    setHint(CONFIG.strings.hints.uploading);
    setUploadProgress(true, 0.08);

    const jpegs = this.state.hostDev.map((c) => canvasToJpeg(c, jpegQuality));
    const meta = {
      from: this.state.fromName.trim(),
      to: this.state.toName.trim(),
      filter: this.state.filter,
      theme: this.state.theme,
    };

    try {
      const id = await boothApi.create(jpegs, meta, (p) => setUploadProgress(true, p));
      this.state.id = id;
      markBoothMine(id);
      setNoIndex(true);
      this.state.link = `${location.origin}${location.pathname}?b=${encodeURIComponent(id)}`;
      history.replaceState(null, '', `?b=${encodeURIComponent(id)}`);
      this.state.phase = 'ready';
      this.state.lastUploadFailed = false;
      setUploadProgress(false, 0);
      this.setView('ready');
      renderShareQr(this.state.link);
      setHint('');
      sound.unwrapChime();
    } catch (err) {
      this.state.phase = 'error';
      this.state.lastUploadFailed = true;
      setUploadProgress(false, 0);
      this.setView('error', {
        sub: `${CONFIG.strings.hints.uploadFailed} (${err.message || 'offline'})`,
      });
      setHint('');
    }
  }

  async _copyShareLink(btnEl) {
    if (!this.state.link) return;
    try {
      await navigator.clipboard.writeText(this.state.link);
      sound.uiPop(1.25);
      popButtonSparkles(btnEl);
      btnEl.classList.add('copied-ok');
      const prev = btnEl.textContent;
      btnEl.textContent = `✓ ${CONFIG.strings.buttons.copied}`;
      showToast(CONFIG.strings.hints.copiedToast, { iconKey: 'envelope' });
      setTimeout(() => {
        btnEl.classList.remove('copied-ok');
        btnEl.textContent = prev;
      }, 2200);
      this._enterWaitingState();
    } catch {
      showToast('select & copy the link above', { iconKey: 'envelope' });
    }
  }

  async _shareLinkNative() {
    if (!this.state.link) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: CONFIG.brand,
          text: 'i wrapped half a Christmas photo strip for you 🎁 finish the poses:',
          url: this.state.link,
        });
        this._enterWaitingState();
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await this._copyShareLink($('#copyLinkBtn'));
  }

  _enterWaitingState() {
    if (this.state.view === 'waiting') return;
    this.state.phase = 'waiting';
    this.setView('waiting');
    this._placeFrame(null);
    this._startPolling();
  }

  _startPolling() {
    this._stopPolling();
    this._pollDelay = CONFIG.api.pollBaseMs;
    this._pollOnce();
  }

  _stopPolling() {
    clearTimeout(this._pollTimer);
    this._pollTimer = 0;
  }

  async _pollOnce() {
    this._stopPolling();
    if (this.state.view !== 'waiting' || !this.state.id) return;

    try {
      const s = await boothApi.status(this.state.id);
      if (s && s.guest) {
        await this._revealForHost();
        return;
      }
    } catch {
      // Transient offline / network issue -> back off gently
    }

    this._pollDelay = Math.min(
      CONFIG.api.pollMaxMs,
      Math.round(this._pollDelay * CONFIG.api.pollBackoffFactor)
    );
    this._pollTimer = setTimeout(() => this._pollOnce(), this._pollDelay);
  }

  async _revealForHost() {
    if (this._revealing) return;
    this._revealing = true;
    this._stopPolling();

    let data;
    try {
      data = await boothApi.get(this.state.id);
    } catch {
      this._revealing = false;
      this._startPolling();
      return;
    }

    if (!data || !Array.isArray(data.guest)) {
      this._revealing = false;
      this._startPolling();
      return;
    }

    if (data.meta?.to) this.state.toName = data.meta.to;
    this.state.guestDev = await Promise.all(data.guest.map((src) => dataUrlToCanvas(src, HW, HH)));
    this.state.heart = cleanHeart(data.heart);

    if (document.hidden) {
      setNotificationBadge(true);
    }

    // Articulated 3D Gift Unwrap Animation!
    sound.unlock();
    sound.unwrapChime();
    const giftRig = $('#giftBoxSlot .gift-3d-rig');
    if (giftRig) {
      giftRig.classList.add('unwrapping');
      const r = giftRig.getBoundingClientRect();
      effects.burstSparkles(r.left + r.width / 2, r.top + r.height * 0.4, 34);
    }
    await sleep(isFastMode() ? 180 : 820);

    this.setView('gsaving', {
      title: ['they unwrapped', 'your gift!'],
      sub: 'stitching your two halves together…',
    });

    // Quick frame-by-frame flash reveal + paper heart
    for (let i = 0; i < N; i++) {
      this._placeFrame(i);
      this._showStill('l', this.state.hostDev[i]);
      this._showStill('r', this.state.guestDev[i]);
      sound.shutter();
      const fl = $('#sflash');
      fl.classList.remove('go');
      void fl.offsetWidth;
      fl.classList.add('go');
      await sleep(isFastMode() ? 100 : 320);

      if (i === CONFIG.heart.frameIndex && this.state.heart) {
        heartAnimator.busy = true;
        this._setThumb(i, true);
        this._placeFrame(null);
        await heartAnimator.play(this.state.heart, i, $$('#bstrip .slot')[i], $('#heartWrap'));
        this._setThumb(i, false);
        await sleep(isFastMode() ? 60 : 220);
        continue;
      }
      await sleep(isFastMode() ? 80 : 320);
      this._setThumb(i, true);
      this._placeFrame(null);
      await sleep(isFastMode() ? 50 : 180);
    }

    await sleep(isFastMode() ? 100 : 450);
    this.showResults(true);
  }

  async _guestDone() {
    this.state.phase = 'gsaving';
    this.setView('gsaving');
    setHint(CONFIG.strings.hints.uploading);
    setUploadProgress(true, 0.1);

    const jpegs = this.state.guestDev.map((c) => canvasToJpeg(c, jpegQuality));
    const meta = this.state.toName.trim() ? { to: this.state.toName.trim() } : null;

    let sent = true;
    let errStatus = 0;
    try {
      await boothApi.finish(this.state.id, jpegs, this.state.heart, meta, (p) => setUploadProgress(true, p));
    } catch (err) {
      sent = false;
      errStatus = err.status || 0;
    }

    setUploadProgress(false, 0);
    setHint('');
    this.showResults(sent, errStatus);
  }

  async _resendGuestFrames() {
    $('#shareNote').textContent = CONFIG.strings.hints.uploading;
    const jpegs = this.state.guestDev.map((c) => canvasToJpeg(c, jpegQuality));
    const meta = this.state.toName.trim() ? { to: this.state.toName.trim() } : null;
    try {
      await boothApi.finish(this.state.id, jpegs, this.state.heart, meta);
      $('#resendBtn').hidden = true;
      $('#shareNote').textContent = CONFIG.strings.hints.guestResent;
      showToast(CONFIG.strings.hints.guestResent, { iconKey: 'gift' });
    } catch (err) {
      $('#shareNote').textContent =
        err.status === 409
          ? CONFIG.strings.hints.alreadyFinished
          : CONFIG.strings.hints.uploadFailed;
      if (err.status === 409) $('#resendBtn').hidden = true;
    }
  }

  /* ---------- Results Printing, Bow Tie, 2x2 Grid, Lightbox & Replay ---------- */

  async showResults(sent = true, errStatus = 0) {
    this.state.phase = 'results';
    this.camera.stop();
    effects.setGrainActive(false);

    const { buildStripCanvas, compositeGridPng } = await loadStripMod();
    const opts = {
      heart: this.state.heart,
      themeId: this.state.theme,
      from: this.state.fromName,
      to: this.state.toName,
    };

    this.state.stripCanvas = buildStripCanvas(this.state.hostDev, this.state.guestDev, opts);
    this.state.verticalPng = null;
    this.state.gridPng = compositeGridPng(this.state.hostDev, this.state.guestDev, opts);
    this.state.activeLayout = 'strip';

    // Update 2x2 grid preview canvas
    const gp = $('#gridPreviewCanvas');
    gp.width = this.state.gridPng.width;
    gp.height = this.state.gridPng.height;
    gp.getContext('2d').drawImage(this.state.gridPng, 0, 0);

    // Mount vertical strip inside print feed slot
    const feed = $('#feed');
    feed.innerHTML = '';
    const s = this.state.stripCanvas;
    s.style.left = `calc(50% - ${(32 * s.width) / s.height}cqh)`;
    s.tabIndex = 0;
    s.setAttribute('role', 'button');
    s.setAttribute('aria-label', 'Open holiday photo strip');
    s.onclick = () => {
      if (s.classList.contains('landed')) this._openLightbox(s);
      else this._skipPrintAnim();
    };
    s.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (s.classList.contains('landed')) this._openLightbox(s);
        else this._skipPrintAnim();
      }
    };
    feed.append(s);

    $('#stripBow').classList.remove('tied');
    this._switchResultLayout('strip', true);

    $('#results').classList.remove('printed');
    if (!sent) {
      $('#shareNote').textContent =
        errStatus === 409
          ? CONFIG.strings.hints.alreadyFinished
          : CONFIG.strings.hints.guestNotSent;
      $('#resendBtn').hidden = errStatus === 409;
    } else {
      $('#shareNote').textContent = '';
      $('#resendBtn').hidden = true;
    }

    document.body.classList.add('done');
    const resultsEl = $('#results');
    resultsEl.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => resultsEl.classList.add('show')));

    const pid = (this.state.printId = (this.state.printId || 0) + 1);
    this.state.skipPrint = false;
    $('#printNote').textContent = CONFIG.strings.hints.printPrinting;
    setTimeout(() => this._animatePrint(pid), isFastMode() ? 80 : 480);
  }

  _switchResultLayout(layout, silent = false) {
    this.state.activeLayout = layout;
    if (!silent) {
      sound.unlock();
      sound.uiPop(1.06);
    }
    const isStrip = layout === 'strip';
    $('#stage').hidden = !isStrip;
    $('#gridPreviewWrap').hidden = isStrip;
    $('#layoutStripBtn').classList.toggle('active', isStrip);
    $('#layoutStripBtn').setAttribute('aria-pressed', String(isStrip));
    $('#layoutGridBtn').classList.toggle('active', !isStrip);
    $('#layoutGridBtn').setAttribute('aria-pressed', String(!isStrip));
  }

  _skipPrintAnim() {
    if (this.state.phase !== 'results' || $('#results').classList.contains('printed')) return;
    this.state.skipPrint = true;
    for (const a of this.state.anims) {
      try {
        a.finish();
      } catch {}
    }
  }

  async _animatePrint(pid) {
    const stage = $('#stage');
    const strip = this.state.stripCanvas;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fast = isFastMode();
    const isAlive = () => this.state.printId === pid && this.state.phase === 'results';

    stage.classList.add('printing');
    sound.unlock();
    const q = reduced || fast || this.state.skipPrint;
    const dur = (ms) => (q ? 10 : ms);

    strip.style.visibility = 'visible';
    if (!q) sound.jinglePrint(2.4);

    // Warm photo development fade-in
    const shade = 'drop-shadow(0 0.8cqh 1.4cqh rgba(59,34,48,0.22))';
    strip.animate(
      [
        { filter: `brightness(1.7) contrast(0.45) ${shade}` },
        { filter: `brightness(1) contrast(1) ${shade}` },
      ],
      { duration: dur(3600), easing: 'ease-out', fill: 'forwards' }
    );

    // Feed out of the booth slot with a cute paper wobble!
    const feedAnim = strip.animate(
      [
        { offset: 0, transform: 'translate(0, -64cqh) rotate(0deg)' },
        { offset: 0.24, transform: 'translate(0, -47cqh) rotate(-0.8deg)' },
        { offset: 0.48, transform: 'translate(0, -31cqh) rotate(0.9deg)' },
        { offset: 0.74, transform: 'translate(0, -15cqh) rotate(-0.7deg)' },
        { offset: 1, transform: 'translate(0, 0cqh) rotate(0deg)' },
      ],
      { duration: dur(2350), fill: 'forwards' }
    );
    this.state.anims = [feedAnim];
    await feedAnim.finished;
    if (!isAlive()) return;

    await sleep(q ? 0 : 240);
    if (!isAlive()) return;

    // Drop softly into the pine tray
    const q2 = reduced || fast || this.state.skipPrint;
    const dur2 = (ms) => (q2 ? 10 : ms);
    const dropAnim = strip.animate(
      [
        { offset: 0, transform: 'translate(0, 0cqh) rotate(0deg)', easing: 'cubic-bezier(0.5, 0, 0.9, 0.55)' },
        { offset: 0.7, transform: 'translate(0, 21.8cqh) rotate(-3.2deg)', easing: 'ease-out' },
        { offset: 0.86, transform: 'translate(0, 21.1cqh) rotate(-1.4deg)', easing: 'ease-in-out' },
        { offset: 1, transform: 'translate(0, 21.8cqh) rotate(-2deg)' },
      ],
      { duration: dur2(760), fill: 'forwards' }
    );
    if (!q2) {
      setTimeout(() => {
        if (isAlive() && !this.state.skipPrint) sound.tap();
      }, 520);
    }
    this.state.anims = [dropAnim];
    await dropAnim.finished;
    if (!isAlive()) return;

    strip.classList.add('landed');
    stage.classList.remove('printing');

    // Tie the festive ribbon bow onto the strip + burst sparkles!
    const bow = $('#stripBow');
    bow.classList.add('tied');
    const r = stage.getBoundingClientRect();
    effects.burstSparkles(r.left + r.width / 2, r.top + r.height * 0.34, 28);

    $('#results').classList.add('printed');
    $('#printNote').textContent = CONFIG.strings.hints.printDone;
  }

  async _getExportBlob() {
    await document.fonts.ready;
    if (this.state.activeLayout === 'grid') {
      return new Promise((res) => this.state.gridPng.toBlob(res, 'image/png'));
    }
    if (!this.state.verticalPng) {
      const { compositeVerticalPng } = await loadStripMod();
      this.state.verticalPng = compositeVerticalPng(this.state.stripCanvas, {
        themeId: this.state.theme,
        from: this.state.fromName,
        to: this.state.toName,
      });
    }
    return new Promise((res) => this.state.verticalPng.toBlob(res, 'image/png'));
  }

  async _shareResultImage() {
    sound.unlock();
    sound.uiPop(1.1);
    const blob = await this._getExportBlob();
    const filename = this.state.activeLayout === 'grid' ? 'other-half-grid.png' : 'other-half-strip.png';
    const file = new File([blob], filename, { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `${CONFIG.brand} — holiday strip ♥`,
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    this._downloadBlob(blob, filename);
    popButtonSparkles($('#shareStripBtn'));
    showToast(CONFIG.strings.hints.savedToast, { iconKey: 'gift' });
  }

  async _saveResultImage() {
    sound.unlock();
    sound.uiPop(1.12);
    const blob = await this._getExportBlob();
    const filename = this.state.activeLayout === 'grid' ? 'other-half-grid.png' : 'other-half-strip.png';
    this._downloadBlob(blob, filename);
    popButtonSparkles($('#saveStripBtn'));
    showToast(CONFIG.strings.hints.savedToast, { iconKey: 'gift' });
  }

  _downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
  }

  /* ---------- Lightbox ---------- */

  _openLightbox(canvasSrc) {
    sound.unlock();
    sound.uiPop(1.08);
    const c = $('#lightC');
    c.width = canvasSrc.width;
    c.height = canvasSrc.height;
    c.getContext('2d').drawImage(canvasSrc, 0, 0);
    const modal = $('#lightModal');
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('show'));
    $('#lightClose').focus();
  }

  _closeLightbox() {
    const modal = $('#lightModal');
    modal.classList.remove('show');
    setTimeout(() => {
      modal.hidden = true;
    }, 260);
  }

  /* ---------- Animated Replay Modal (+ Zero-Dependency WebM Export) ---------- */

  _openReplayModal() {
    sound.unlock();
    sound.uiPop(1.1);
    const modal = $('#replayModal');
    const saveBtn = $('#replaySaveBtn');
    const canRecord = typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
    if (saveBtn) saveBtn.hidden = !canRecord;
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('show'));
    this._runReplayAnimation();
  }

  _closeReplayModal() {
    clearTimeout(this._replayTimer);
    const modal = $('#replayModal');
    modal.classList.remove('show');
    setTimeout(() => {
      modal.hidden = true;
    }, 260);
  }

  _drawReplayFrame(canvas, i, flashAlpha = 0) {
    const x = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    x.fillStyle = '#23161D';
    x.fillRect(0, 0, W, H);
    if (this.state.hostDev[i]) x.drawImage(this.state.hostDev[i], 0, 0, W / 2, H);
    if (this.state.guestDev[i]) x.drawImage(this.state.guestDev[i], W / 2, 0, W / 2, H);
    x.fillStyle = 'rgba(255, 246, 232, 0.45)';
    x.fillRect(W / 2 - 1, 0, 2, H);
    if (i === CONFIG.heart.frameIndex && this.state.heart) {
      heartAnimator.drawSticker(x, W / 2, 0, H, this.state.heart);
    }
    if (flashAlpha > 0) {
      x.fillStyle = `rgba(255, 253, 248, ${flashAlpha})`;
      x.fillRect(0, 0, W, H);
    }
  }

  _runReplayAnimation(onFinish = null) {
    clearTimeout(this._replayTimer);
    const canvas = $('#replayCanvas');
    const capEl = $('#replayCaption');
    let idx = 0;

    const step = () => {
      if ($('#replayModal').hidden) return;
      if (idx >= N) {
        if (typeof onFinish === 'function') onFinish();
        return;
      }
      const cur = idx;
      capEl.textContent = (CONFIG.captions[cur] || '').trim() || `pose ${cur + 1} of ${N}`;
      sound.shutter();
      this._drawReplayFrame(canvas, cur, 0.72);
      setTimeout(() => this._drawReplayFrame(canvas, cur, 0.25), 80);
      setTimeout(() => this._drawReplayFrame(canvas, cur, 0), 180);
      idx++;
      this._replayTimer = setTimeout(step, 950);
    };
    step();
  }

  async _exportReplayVideo() {
    const canvas = $('#replayCanvas');
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') return;
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';
    if (!mime) {
      showToast('video recording isn’t supported on this browser — use Save PNG!', { iconKey: 'camera' });
      return;
    }

    const btn = $('#replaySaveBtn');
    btn.disabled = true;
    btn.textContent = 'recording…';

    const chunks = [];
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      this._downloadBlob(blob, 'other-half-replay.webm');
      btn.disabled = false;
      btn.textContent = 'save replay (.webm)';
      showToast('saved your replay clip!', { iconKey: 'sparkle' });
    };

    recorder.start();
    this._runReplayAnimation(() => {
      setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 400);
    });
  }
}
