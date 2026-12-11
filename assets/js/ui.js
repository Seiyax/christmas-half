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
  if (p.rule) root.setProperty('--rule', p.rule);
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
      <rect width="64" height="64" rx="8" fill="#B82924"/>
      <path d="M32 52 C24 44 12 36 12 24 C12 17 17 12 23 12 C27 12 30 15 32 19 C34 15 37 12 41 12 C47 12 52 17 52 24 C52 36 40 44 32 52Z" fill="#FAF8F2"/>
      <circle cx="52" cy="14" r="8" fill="#B89347" stroke="#1A1918" stroke-width="2.5"/>
    </svg>`
  );
  icon.href = `data:image/svg+xml,${badgeSvg}`;
}

export function setStepProgress(stepNum = 1) {
  $$('#stepRail .step-item').forEach((el) => {
    const n = Number(el.dataset.step) || 1;
    el.classList.toggle('active', n === stepNum);
    el.classList.toggle('done', n < stepNum);
  });
}

export function syncCamModeButton(mode = 'live') {
  const btn = $('#camModeBtn');
  const lbl = $('#camModeLabel');
  if (!btn || !lbl) return;
  const isVirtual = mode === 'virtual';
  btn.classList.toggle('virtual-on', isVirtual);
  btn.setAttribute('aria-pressed', String(isVirtual));
  lbl.textContent = isVirtual ? 'virtual cam' : 'webcam';
}

export function buildFairyLights() {
  const host = $('#garland');
  if (!host || !CONFIG.features.fairyLights) return;

  const colors = [
    '#C8A052', '#B82924', '#EFE6CF', '#1E3F32',
    '#C8A052', '#B82924', '#EFE6CF', '#1E3F32',
    '#C8A052', '#B82924', '#EFE6CF', '#C8A052',
  ];
  const bulbs = colors
    .map((color, i) => {
      const t = (i + 0.5) / colors.length;
      const x = (t * 1200).toFixed(1);
      const wave = Math.sin(t * Math.PI * 3) * 9;
      const y = (14 + Math.abs(wave) * 0.72).toFixed(1);
      return `
        <g class="bulb" style="color:${color}">
          <rect x="${Number(x) - 2}" y="${Number(y) - 2.5}" width="4" height="4" rx="1" fill="#1A1918"/>
          <ellipse cx="${x}" cy="${Number(y) + 6}" rx="4" ry="6" fill="${color}" stroke="rgba(26,25,24,0.22)" stroke-width="0.9"/>
          <ellipse cx="${Number(x) - 1.2}" cy="${Number(y) + 4}" rx="1.1" ry="1.8" fill="#FFFFFF" opacity="0.65"/>
        </g>
      `;
    })
    .join('');

  host.innerHTML = `
    <svg viewBox="0 0 1200 44" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path d="M-10 8 Q200 32 400 13 T800 13 T1210 8" fill="none" stroke="rgba(26,25,24,0.22)" stroke-width="1.4" stroke-linecap="round"/>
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

export function updateCameraCheckBar({
  status = 'good',
  message = '',
  showRetry = false,
  showVirtualBtn = false,
}) {
  const bar = $('#camCheckBar');
  const txt = $('#camCheckMsg');
  const retry = $('#retryCamBtn');
  const vbtn = $('#useVirtualCamBtn');
  if (!bar || !txt) return;
  bar.classList.remove('warn', 'err');
  if (status === 'dim' || status === 'offline') bar.classList.add('warn');
  if (status === 'err') bar.classList.add('err');
  txt.textContent = message;
  if (retry) retry.hidden = !showRetry;
  if (vbtn) vbtn.hidden = !showVirtualBtn;
}

/* ---------- Animated Word-Synced Editorial Side Lyrics ---------- */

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
    const cur = String(Math.min(shotIdx + 1, total)).padStart(2, '0');
    const tot = String(total).padStart(2, '0');
    badge.textContent = `${cur} / ${tot}`;
  }
}

/* ---------- Second-Half Strip Frame Studio & Live Results Frame Switcher ---------- */

export function renderFramePickers({ selectedTheme, onThemeChange }) {
  const studioHost = $('#framePickerList');
  if (studioHost) {
    studioHost.innerHTML = CONFIG.themes
      .map(
        (t) => `
        <button
          type="button"
          class="frame-option ${t.id === selectedTheme ? 'active' : ''}"
          role="radio"
          data-theme="${t.id}"
          aria-checked="${t.id === selectedTheme}"
        >
          ${renderIcon3d(t.icon3d, 'ico-3d swatch-ico')}
          <span class="frame-option-meta">
            <span class="frame-option-title">${t.label}</span>
            <span class="frame-option-note">${t.note}</span>
          </span>
        </button>
      `
      )
      .join('');

    studioHost.querySelectorAll('.frame-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.unlock();
        sound.uiPop(1.08);
        onThemeChange(btn.dataset.theme);
      });
    });
  }

  const resHost = $('#resultThemeChips');
  if (resHost) {
    resHost.innerHTML = CONFIG.themes
      .map(
        (t) => `
        <button
          type="button"
          class="result-theme-btn ${t.id === selectedTheme ? 'active' : ''}"
          data-result-theme="${t.id}"
          aria-pressed="${t.id === selectedTheme}"
        >
          ${renderIcon3d(t.icon3d, 'ico-3d')}
          <span>${t.label.split(' ')[0]}</span>
        </button>
      `
      )
      .join('');

    resHost.querySelectorAll('.result-theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.unlock();
        sound.uiPop(1.1);
        onThemeChange(btn.dataset.resultTheme);
      });
    });
  }
}

export function syncSelectedTheme(themeId, animateStrip = false) {
  $$('#framePickerList .frame-option').forEach((btn) => {
    const on = btn.dataset.theme === themeId;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-checked', String(on));
  });
  $$('#resultThemeChips .result-theme-btn').forEach((btn) => {
    const on = btn.dataset.resultTheme === themeId;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });

  const strip = $('#bstrip');
  if (strip) {
    strip.dataset.theme = themeId;
    if (animateStrip) {
      strip.classList.remove('frame-flash');
      void strip.offsetWidth;
      strip.classList.add('frame-flash');
    }
  }
  const cab = $('#boothCabinet');
  if (cab) cab.dataset.theme = themeId;
}

/* ---------- Studio Archive Folio Drawer ---------- */

function formatRelativeTime(ts) {
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export function renderArchiveList(entries = [], onOpenEntry = null) {
  const badge = $('#archiveCount');
  if (badge) {
    badge.textContent = String(entries.length);
    badge.hidden = entries.length === 0;
  }

  const host = $('#archiveList');
  if (!host) return;

  if (!entries.length) {
    host.innerHTML = `<p class="archive-empty">No recent sessions in this browser yet. Complete a half to save your QR passes &amp; printed strips here.</p>`;
    return;
  }

  host.innerHTML = entries
    .map((e) => {
      const names = [e.from, e.to].filter(Boolean).join(' + ') || 'Untitled Christmas Strip';
      const isDone = e.status === 'completed';
      const statusTxt = isDone ? 'printed' : 'waiting';
      const thumbHtml = e.thumb
        ? `<img class="archive-thumb" src="${e.thumb}" alt="" />`
        : `<div class="archive-thumb" aria-hidden="true"></div>`;
      return `
        <button type="button" class="archive-item" data-archive-id="${e.id}">
          ${thumbHtml}
          <span class="archive-meta">
            <span class="archive-names">${names}</span>
            <span class="archive-sub">${formatRelativeTime(e.updatedAt)} · ${e.theme || 'holly'}</span>
          </span>
          <span class="archive-status ${isDone ? 'done' : ''}">${statusTxt}</span>
        </button>
      `;
    })
    .join('');

  host.querySelectorAll('.archive-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (typeof onOpenEntry === 'function') onOpenEntry(btn.dataset.archiveId);
    });
  });
}

export function setArchiveDrawerOpen(open) {
  const drawer = $('#archiveDrawer');
  const scrim = $('#archiveScrim');
  const trigger = $('#archiveBtn');
  if (!drawer || !scrim) return;

  if (trigger) trigger.setAttribute('aria-expanded', String(open));
  if (open) {
    drawer.hidden = false;
    scrim.hidden = false;
    requestAnimationFrame(() => {
      drawer.classList.add('show');
      scrim.classList.add('show');
    });
    $('#archiveCloseBtn')?.focus();
  } else {
    drawer.classList.remove('show');
    scrim.classList.remove('show');
    setTimeout(() => {
      drawer.hidden = true;
      scrim.hidden = true;
    }, 340);
  }
}

/* ---------- Static Decor & Christmas QR Pass ---------- */

export function renderStaticDecor() {
  applyConfigTokens();
  buildFairyLights();
  buildSideLyrics();

  const logo = $('#brandLogo');
  if (logo) logo.innerHTML = renderLogo3d();
  const brandTxt = $('#brandName');
  if (brandTxt) brandTxt.textContent = CONFIG.brand;
  const plateMark = $('#plateMark');
  if (plateMark) plateMark.textContent = CONFIG.brand;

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

  effects.registerTilt($('#boothCabinet'), 2.8);
  effects.registerTilt($('#gridPreviewWrap'), 3.4);

  syncMuteButton();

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
          }, 960);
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
  btn.innerHTML = `${renderIcon3d(ico, 'ico-3d pill-ico')}<span class="btn-hide-xs">${lbl}</span>`;
}

export async function renderQrGiftPass(url, { from = '', to = '' } = {}) {
  const canvas = $('#qrCardCanvas');
  if (!canvas || !url || !CONFIG.features.qrCode) return;
  try {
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
