import CONFIG from '../../config.js';
import { effects } from './effects.js';
import { $, renderStaticDecor } from './ui.js';
import { BoothFlow } from './flow.js';
import { boothApi } from './api.js';
import { sound } from './audio.js';
import { heartAnimator } from './heart.js';
import { developFrame } from './filters.js';

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function init() {
  renderStaticDecor();
  effects.init($('#snowCanvas'), $('#grain'));

  const flow = new BoothFlow();
  flow.boot();
  registerServiceWorker();

  // Debug & automated test inspection hook (compatible with original `window.__b`)
  window.__b = {
    CONFIG,
    flow,
    st: flow.state,
    store: boothApi,
    sound,
    heart: heartAnimator,
    effects,
    develop: developFrame,
    loadStripModule: () => import('./strip.js'),
    loadHandsModule: () => import('./hands.js'),
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
