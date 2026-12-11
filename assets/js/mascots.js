/**
 * Blender 5.3 Heirloom 3D Mascots ("Nori & Kip"), Props & Studio Icons Renderer
 */

import CONFIG from '../../config.js';

export function renderIcon3d(src, cls = 'ico-3d', alt = '') {
  return `<img class="${cls}" src="${src}" alt="${alt}" aria-hidden="${alt ? 'false' : 'true'}" decoding="async" draggable="false" />`;
}

export function renderLogo3d() {
  return `<img class="brand-3d-logo" src="${CONFIG.assets3d.logo}" width="28" height="28" alt="" aria-hidden="true" decoding="async" draggable="false" />`;
}

export function renderMascots3d(mood = 'wave') {
  const src = CONFIG.assets3d.mascots[mood] || CONFIG.assets3d.mascots.wave;
  return `
    <button type="button" class="mascot-3d-btn mood-${mood}" aria-label="Nori and Kip heirloom studio figurines — tap for a holiday chime">
      <img class="mascot-3d-img" src="${src}" width="160" height="98" alt="Handcrafted ceramic Arctic fox Nori and turned-beechwood Nordic bear Kip holding two halves of a lacquer and brass heart" decoding="async" draggable="false" />
    </button>
  `;
}

export function renderMistletoe3d() {
  return `<img class="mistletoe-3d-img" src="${CONFIG.assets3d.mistletoe}" width="104" height="62" alt="" aria-hidden="true" decoding="async" draggable="false" />`;
}

export function renderGiftBox3d() {
  return `
    <div class="gift-3d-rig" aria-hidden="true">
      <div class="gift-magic-glow"></div>
      <img class="gift-layer gift-base-img" src="${CONFIG.assets3d.giftBase}" width="142" height="142" alt="" decoding="async" draggable="false" />
      <img class="gift-layer gift-lid-img" src="${CONFIG.assets3d.giftLid}" width="142" height="142" alt="" decoding="async" draggable="false" />
    </div>
  `;
}

export function renderBauble3d(num) {
  const src = CONFIG.assets3d.baubles[num] || CONFIG.assets3d.baubles[3];
  return `
    <div class="bauble-3d-wrap" data-n="${num}">
      <span class="bauble-halo" aria-hidden="true"></span>
      <img class="bauble-3d-img" src="${src}" width="124" height="124" alt="${num}" decoding="async" draggable="false" />
    </div>
  `;
}
