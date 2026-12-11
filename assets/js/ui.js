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
      <rect width="64" height="64" rx="18" fill="#E8453C"/>
      <path d="M32 52 C24 44 12 36 12 24 C12 17 17 12 23 12 C27 12 30 15 32 19 C34 15 37 12 41 12 C47 12 52 17 52 24 C52 36 40 44 32 52Z" fill="#FFFDF8"/>
      <circle cx="52" cy="14" r="10" fill="#FFC94A" stroke="#3B2230" stroke-width="3"/>
    </svg>`
  );
  icon.href = `data:image/svg+xml,${badgeSvg}`;
}

export function buildFairyLights() {
  const host = $('#garland');
  if (!host || !CONFIG.features.fairyLights) return;

  const colors = [
    '#E8453C', '#FFC94A', '#BFE8D2', '#FFD3DC',
    '#FFC94A', '#E8453C', '#BFE8D2', '#FFC94A',
    '#FFD3DC', '#E8453C', '#BFE8D2', '#FFC94A',
  ];
  const bulbs = colors
    .map((color, i) => {
      const t = (i + 0.5) / colors.length;
      const x = (t * 1200).toFixed(1);
      const wave = Math.sin(t * Math.PI * 3) * 14;
      const y = (22 + Math.abs(wave) * 0.85).toFixed(1);
      return `
        <g class="bulb" style="color:${color}">
          <rect x="${Number(x) - 3}" y="${Number(y) - 4}" width="6" height="6" rx="1.5" fill="#1F5E4B"/>
          <ellipse cx="${x}" cy="${Number(y) + 9}" rx="6.5" ry="9.5" fill="${color}" stroke="#3B2230" stroke-width="1.6"/>
          <ellipse cx="${Number(x) - 2}" cy="${Number(y) + 6}" rx="1.8" ry="3" fill="#FFFFFF" opacity="0.72"/>
        </g>
      `;
    })
    .join('');

  host.innerHTML = `
    <svg viewBox="0 0 1200 62" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path d="M-10 14 Q200 48 400 20 T800 20 T1210 14" fill="none" stroke="#1F5E4B" stroke-width="3.2" stroke-linecap="round"/>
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

export function renderStaticDecor() {
  applyConfigTokens();
  buildFairyLights();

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

  // Build 3-step onboarding cards with Blender 3D icons
  const ob = $('#onboarding');
  if (ob) {
    ob.innerHTML = CONFIG.strings.onboarding
      .map(
        (s, i) => `
        <div class="step-card" style="--stagger:${i}">
          <span class="step-ico">${renderIcon3d(CONFIG.assets3d.icons[s.iconKey], 'ico-3d step-3d-ico')}</span>
          <div>
            <span class="step-title">${s.title}</span>
            <span class="step-desc">${s.desc}</span>
          </div>
        </div>
      `
      )
      .join('');
  }

  // Register smooth 3D pointer tilt on hero stage cards
  effects.registerTilt($('#boothCabinet'), 3.6);
  effects.registerTilt($('#gridPreviewWrap'), 4.2);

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
          }, 1050);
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

export async function renderShareQr(url) {
  const canvas = $('#qrCanvas');
  if (!canvas || !url || !CONFIG.features.qrCode) return;
  try {
    const { renderQrToCanvas } = await import('./qr.js');
    renderQrToCanvas(canvas, url, {
      fg: CONFIG.palette.ink,
      accent: CONFIG.palette.cranberry,
      bg: CONFIG.palette.paper,
    });
  } catch (err) {
    console.warn('[qr]', err);
  }
}

export function popButtonSparkles(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  effects.burstSparkles(r.left + r.width / 2, r.top + r.height / 2, 18);
}
