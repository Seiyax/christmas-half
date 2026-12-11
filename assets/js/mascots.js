/**
 * Blender 5.3 Cycles 3D Mascots, Props & UI Icons Renderer
 * ========================================================
 * Renders studio-lit 3D Snowball & Ginger mascots (5 moods), articulated 2-layer
 * 3D gift box (base + lid that pops off!), 3D mistletoe sprig, 3D brand logo,
 * and crisp 3D UI icons.
 */

import CONFIG from '../../config.js';

export function renderIcon3d(src, cls = 'ico-3d', alt = '') {
  return `<img class="${cls}" src="${src}" alt="${alt}" aria-hidden="${alt ? 'false' : 'true'}" decoding="async" draggable="false" />`;
}

export function renderLogo3d() {
  return `<img class="brand-3d-logo" src="${CONFIG.assets3d.logo}" width="32" height="32" alt="" aria-hidden="true" decoding="async" draggable="false" />`;
}

export function renderMascots3d(mood = 'wave') {
  const src = CONFIG.assets3d.mascots[mood] || CONFIG.assets3d.mascots.wave;
  return `
    <button type="button" class="mascot-3d-btn mood-${mood}" aria-label="Snowball and Ginger mascots — tap for a holiday chime">
      <span class="mascot-glow" aria-hidden="true"></span>
      <img class="mascot-3d-img" src="${src}" width="170" height="95" alt="3D Snowball and Ginger holding two halves of a holiday heart" decoding="async" draggable="false" />
    </button>
  `;
}

export function renderMistletoe3d() {
  return `<img class="mistletoe-3d-img" src="${CONFIG.assets3d.mistletoe}" width="118" height="79" alt="" aria-hidden="true" decoding="async" draggable="false" />`;
}

export function renderGiftBox3d() {
  return `
    <div class="gift-3d-rig" aria-hidden="true">
      <div class="gift-magic-glow"></div>
      <img class="gift-layer gift-base-img" src="${CONFIG.assets3d.giftBase}" width="144" height="144" alt="" decoding="async" draggable="false" />
      <img class="gift-layer gift-lid-img" src="${CONFIG.assets3d.giftLid}" width="144" height="144" alt="" decoding="async" draggable="false" />
    </div>
  `;
}

export function renderBauble3d(num) {
  const src = CONFIG.assets3d.baubles[num] || CONFIG.assets3d.baubles[3];
  return `
    <div class="bauble-3d-wrap" data-n="${num}">
      <span class="bauble-halo" aria-hidden="true"></span>
      <img class="bauble-3d-img" src="${src}" width="132" height="132" alt="${num}" decoding="async" draggable="false" />
    </div>
  `;
}
