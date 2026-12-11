import CONFIG from '../../config.js';
import {
  renderGiftBox3d,
  renderIcon3d,
  renderLogo3d,
  renderMascots3d,
  renderMistletoe3d,
} from './mascots.js';
import { sound } from './audio.js';
import { effects } from './effects.js';

export const $ = (sel) => document.querySelector(sel);
export const $$ = (sel) => [...document.querySelectorAll(sel)];

let toastTimer = 0;
let _lyricLineEls = [];
let _lyricWordGroups = [];

export function applyConfigTokens() {
  const root = document.documentElement.style;
  const p = CONFIG.palette;
  root.setProperty('--candy-red', p.candyRed);
  root.setProperty('--cranberry', p.cranberry);
  root.setProperty('--pine', p.pine);
  root.setProperty('--pine-deep', p.pineDeep);
  root.setProperty('--mint', p.mint);
  root.setProperty('--blush', p.blush);
  root.setProperty('--cream', p.cream);
  root.setProperty('--paper', p.paper);
  root.setProperty('--gold', p.gold);
  root.setProperty('--ink', p.ink);
  root.setProperty('--ink-soft', p.inkSoft);
}

export function setNoIndex(flag) {
  let meta = document.querySelector('meta[name="robots"]');
  if (flag) {
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow, noarchive';
  } else if (meta) {
    meta.remove();
  }
}

export function setNotificationBadge(active) {
  document.title = active ? CONFIG.waitingDoneTitle : CONFIG.pageTitle;
  const icon = document.querySelector('link[rel="icon"]');
  if (!icon) return;
  if (!icon.dataset.baseHref) icon.dataset.baseHref = icon.href;
  if (!active) {
    icon.href = icon.dataset.baseHref;
    return;
  }
  const badgeSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="18" fill="#9E1B26"/>
      <path d="M32 52 C24 44 12 36 12 24 C12 17 17 12 23 12 C27 12 30 15 32 19 C34 15 37 12 41 12 C47 12 52 17 52 24 C52 36 40 44 32 52Z" fill="#FDFBF7"/>
      <circle cx="52" cy="14" r="9" fill="#D4A138" stroke="#1F181C" stroke-width="2.5"/>
    </svg>`
  );
  icon.href = `data:image/svg+xml,${badgeSvg}`;
}

export function buildFairyLights() {
  const host = $('#garland');
  if (!host || !CONFIG.features.fairyLights) return;

  // Minimalist champagne-gold, ivory, pine-frost & crimson micro-bulbs
  const colors = [
    '#D4A138', '#C92732', '#F7E7B8', '#CFE6DB',
    '#D4A138', '#C92732', '#F7E7B8', '#CFE6DB',
    '#D4A138', '#C92732', '#F7E7B8', '#D4A138',
  ];
  const bulbs = colors
    .map((color, i) => {
      const t = (i + 0.5) / colors.length;
      const x = (t * 1200).toFixed(1);
      const wave = Math.sin(t * Math.PI * 3) * 11;
      const y = (18 + Math.abs(wave) * 0.78).toFixed(1);
      return `
        <g class="bulb" style="color:${color}">
          <rect x="${Number(x) - 2.2}" y="${Number(y) - 3}" width="4.4" height="4.8" rx="1.2" fill="#164234"/>
          <ellipse cx="${x}" cy="${Number(y) + 7}" rx="4.8" ry="7.2" fill="${color}" stroke="rgba(31,24,28,0.22)" stroke-width="1"/>
          <ellipse cx="${Number(x) - 1.4}" cy="${Number(y) + 4.8}" rx="1.3" ry="2.2" fill="#FFFFFF" opacity="0.72"/>
        </g>
      `;
    })
    .join('');

  host.innerHTML = `
    <svg viewBox="0 0 1200 54" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path d="M-10 12 Q200 40 400 17 T800 17 T1210 12" fill="none" stroke="rgba(22,66,52,0.45)" stroke-width="2" stroke-linecap="round"/>
      ${bulbs}
    </svg>
  `;
}

export function setBeatPulse(intensity, active = false) {
  const g = $('#garland');
  if (g) g.classList.toggle('beat-active', active);
  document.documentElement.style.setProperty('--beat-pulse', intensity.toFixed(3));
}

export function swayMistletoeHard() {
  const m = $('#mistletoeWrap');
  if (!m) return;
  m.classList.remove('sway-hard');
  void m.offsetWidth;
  m.classList.add('sway-hard');
}

export function shakeBooth() {
  const cab = $('#boothCabinet');
  if (!cab) return;
  cab.classList.remove('shake');
  void cab.offsetWidth;
  cab.classList.add('shake');
}

function wireMascotInteractive(container) {
  const btn = container?.querySelector('.mascot-3d-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    sound.unlock();
    sound.unwrapChime();
    btn.classList.remove('boing');
    void btn.offsetWidth;
    btn.classList.add('boing');
    popButtonSparkles(btn);
  });
}

export function setMascotMood(mood) {
  const el = $('#mascotStage');
  if (!el || el.dataset.mood === mood) return;
  el.dataset.mood = mood;
  el.innerHTML = renderMascots3d(mood);
  wireMascotInteractive(el);
}

export function showToast(text, { iconKey = 'sparkle', duration = 2600 } = {}) {
  const t = $('#toast');
  if (!t) return;
  const icoSrc = CONFIG.assets3d.icons[iconKey] || CONFIG.assets3d.icons.sparkle;
  t.innerHTML = `${renderIcon3d(icoSrc, 'ico-3d toast-ico')}<span>${text}</span>`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), duration);
}

export function setHint(text) {
  const el = $('#hint');
  if (el) el.textContent = text || '';
}

export function setUploadProgress(visible, fraction = 0) {
  const wrap = $('#uploadProgress');
  const fill = $('#uploadProgressFill');
  if (!wrap || !fill) return;
  wrap.hidden = !visible;
  fill.style.width = `${Math.round(Math.max(0, Math.min(1, fraction)) * 100)}%`;
}

export function updateCameraCheckBar({ status = 'good', message = '', showRetry = false }) {
  const bar = $('#camCheckBar');
  const txt = $('#camCheckMsg');
  const retry = $('#retryCamBtn');
  if (!bar || !txt) return;
  bar.classList.remove('warn', 'err');
  if (status === 'dim' || status === 'offline') bar.classList.add('warn');
  if (status === 'err') bar.classList.add('err');
  txt.textContent = message;
  if (retry) retry.hidden = !showRetry;
}

/* ---------- Animated Word-Synced Side Lyrics (Strictly beside photobooth!) ---------- */

export function buildSideLyrics() {
  const host = $('#lyricsList');
  if (!host) return;

  const lines = CONFIG.lyricsTimeline || [];
  host.innerHTML = lines
    .map(
      (line, idx) => `
      <div class="lyric-line ${idx === 0 ? 'active' : 'upcoming'}" data-line="${idx}">
        ${line.words
          .map(
            (word, wi) =>
              `<span class="lw" data-t="${word.t}" data-widx="${wi}">${word.w}</span>`
          )
          .join('')}
      </div>
    `
    )
    .join('');

  _lyricLineEls = [...host.querySelectorAll('.lyric-line')];
  _lyricWordGroups = _lyricLineEls.map((lineEl) =>
    [...lineEl.querySelectorAll('.lw')].map((el) => ({
      el,
      t: Number(el.dataset.t) || 0,
    }))
  );
}

export function updateSideLyrics(elapsedSec = 0, shotIdx = 0) {
  const lines = CONFIG.lyricsTimeline || [];
  if (!_lyricLineEls.length || !lines.length) return;

  // Determine active lyric line based on music timestamp (with clean fallback to pose index)
  let activeLine = Math.min(shotIdx, lines.length - 1);
  if (elapsedSec > 0) {
    activeLine = 0;
    for (let i = 0; i < lines.length; i++) {
      if (elapsedSec >= lines[i].start) {
        activeLine = i;
      }
    }
  }

  for (let i = 0; i < _lyricLineEls.length; i++) {
    const lineEl = _lyricLineEls[i];
    const isPast = i < activeLine;
    const isActive = i === activeLine;
    const isUpcoming = i > activeLine;

    lineEl.classList.toggle('past', isPast);
    lineEl.classList.toggle('active', isActive);
    lineEl.classList.toggle('upcoming', isUpcoming);

    const words = _lyricWordGroups[i];
    if (!words) continue;

    if (!isActive) {
      for (const w of words) {
        w.el.classList.toggle('sung', isPast);
        w.el.classList.remove('current');
      }
      continue;
    }

    // Highlight words up to current music timestamp, accentuating the active word
    let currentWordIdx = -1;
    for (let wi = 0; wi < words.length; wi++) {
      if (elapsedSec >= words[wi].t) {
        currentWordIdx = wi;
      }
    }

    for (let wi = 0; wi < words.length; wi++) {
      words[wi].el.classList.toggle('sung', wi <= currentWordIdx);
      words[wi].el.classList.toggle('current', wi === currentWordIdx);
    }
  }

  const badge = $('#poseBadge');
  if (badge) {
    const total = CONFIG.geometry.shotsCount;
    badge.textContent = `pose ${Math.min(shotIdx + 1, total)} / ${total}`;
  }
}

/* ---------- Static Decor, Chips & Christmas QR Gift Pass ---------- */

export function renderStaticDecor() {
  applyConfigTokens();
  buildFairyLights();
  buildSideLyrics();

  const logo = $('#brandLogo');
  if (logo) logo.innerHTML = renderLogo3d();
  const brandTxt = $('#brandName');
  if (brandTxt) brandTxt.textContent = CONFIG.brand;
  const plateMark = $('#plateMark');
  if (plateMark) plateMark.textContent = `${CONFIG.brand} ♥`;

  const mistletoe = $('#mistletoeWrap');
  if (mistletoe && CONFIG.features.mistletoe) {
    mistletoe.innerHTML = renderMistletoe3d();
  }

  const gift = $('#giftBoxSlot');
  if (gift) gift.innerHTML = renderGiftBox3d();

  const resMascot = $('#resultMascotStage');
  if (resMascot) {
    resMascot.innerHTML = renderMascots3d('cheer');
    wireMascotInteractive(resMascot);
  }

  const priv = $('#privacyNote');
  if (priv) priv.textContent = CONFIG.strings.privacyNote;
  const demo = $('#demoBanner');
  if (demo) demo.textContent = CONFIG.strings.demoBanner;
  const off = $('#offlineBanner');
  if (off) off.textContent = CONFIG.strings.offlineBanner;

  // Minimalist 3-step inline pill strip with Blender 3D icons
  const ob = $('#onboarding');
  if (ob) {
    ob.innerHTML = CONFIG.strings.onboarding
      .map(
        (s, i) => `
        <div class="step-card" style="--stagger:${i}">
          <span class="step-ico">${renderIcon3d(CONFIG.assets3d.icons[s.iconKey], 'ico-3d step-3d-ico')}</span>
          <span class="step-title">${s.title}</span>
        </div>
      `
      )
      .join('');
  }

  // Subtle damped 3D pointer tilt on stage cards
  effects.registerTilt($('#boothCabinet'), 3.0);
  effects.registerTilt($('#gridPreviewWrap'), 3.6);

  syncMuteButton();

  // Opening curtain animation (skipped cleanly for reduced motion)
  const curtain = $('#curtain');
  if (curtain) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!CONFIG.features.curtainIntro || reduced) {
      curtain.hidden = true;
      document.body.classList.add('entered');
    } else {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          curtain.classList.add('open');
          document.body.classList.add('entered');
          setTimeout(() => {
            curtain.hidden = true;
          }, 1020);
        });
      });
    }
  }
}

export function syncMuteButton() {
  const btn = $('#muteBtn');
  if (!btn) return;
  const muted = sound.muted;
  btn.setAttribute('aria-pressed', String(muted));
  const ico = muted ? CONFIG.assets3d.icons.bellMute : CONFIG.assets3d.icons.bell;
  const lbl = muted ? CONFIG.strings.buttons.soundOff : CONFIG.strings.buttons.soundOn;
  btn.innerHTML = `${renderIcon3d(ico, 'ico-3d pill-ico')}<span>${lbl}</span>`;
}

export function renderSetupChips({ selectedFilter, selectedTheme, onFilterChange, onThemeChange }) {
  const fHost = $('#filterChips');
  if (fHost) {
    fHost.innerHTML = CONFIG.filters
      .map(
        (f) => `
        <button type="button" class="chip ${f.id === selectedFilter ? 'active' : ''}"
          data-filter="${f.id}" aria-pressed="${f.id === selectedFilter}">
          ${renderIcon3d(f.icon3d, 'ico-3d chip-ico')}
          <span>${f.label}</span>
        </button>
      `
      )
      .join('');
    fHost.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.unlock();
        sound.uiPop(1.06);
        const id = btn.dataset.filter;
        fHost.querySelectorAll('.chip').forEach((b) => {
          const on = b.dataset.filter === id;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        onFilterChange(id);
      });
    });
  }

  const tHost = $('#themeChips');
  if (tHost) {
    tHost.innerHTML = CONFIG.themes
      .map(
        (t) => `
        <button type="button" class="chip ${t.id === selectedTheme ? 'active' : ''}"
          data-theme="${t.id}" aria-pressed="${t.id === selectedTheme}">
          ${renderIcon3d(t.icon3d, 'ico-3d chip-ico')}
          <span>${t.label}</span>
        </button>
      `
      )
      .join('');
    tHost.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.unlock();
        sound.uiPop(1.12);
        const id = btn.dataset.theme;
        tHost.querySelectorAll('.chip').forEach((b) => {
          const on = b.dataset.theme === id;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        onThemeChange(id);
      });
    });
  }
}

export function applyPreviewStyle(filterId, themeId) {
  const f = CONFIG.filters.find((item) => item.id === filterId) || CONFIG.filters[0];
  document.documentElement.style.setProperty('--cam-filter', f.previewCss);
  const strip = $('#bstrip');
  if (strip) strip.dataset.theme = themeId;
  const cab = $('#boothCabinet');
  if (cab) cab.dataset.theme = themeId;
}

export async function renderQrGiftPass(url, { from = '', to = '' } = {}) {
  const canvas = $('#qrCardCanvas');
  if (!canvas || !url || !CONFIG.features.qrCode) return;
  try {
    // Give Google Fonts a brief chance to settle without ever stalling rendering
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 450))]);
    }
    const { renderChristmasQrCard } = await import('./qr.js');
    await renderChristmasQrCard(canvas, url, {
      from,
      to,
      brand: CONFIG.brand,
      hollySrc: CONFIG.assets3d.mistletoe,
      heartSrc: CONFIG.assets3d.heartFull,
      mascotSrc: CONFIG.assets3d.mascots.wave,
    });
  } catch (err) {
    console.warn('[qr]', err);
  }
}

export function popButtonSparkles(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  effects.burstSparkles(r.left + r.width / 2, r.top + r.height / 2, 16);
}
