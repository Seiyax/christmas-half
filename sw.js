const CACHE_NAME = 'other-half-shell-v4';
const SHELL_ASSETS = [
  './',
  './index.html',
  './config.js',
  './manifest.webmanifest',
  './assets/css/tokens.css',
  './assets/css/layout.css',
  './assets/css/booth.css',
  './assets/css/strip.css',
  './assets/css/effects.css',
  './assets/js/main.js',
  './assets/js/beats.js',
  './assets/js/audio.js',
  './assets/js/camera.js',
  './assets/js/filters.js',
  './assets/js/api.js',
  './assets/js/hands.js',
  './assets/js/heart.js',
  './assets/js/effects.js',
  './assets/js/strip.js',
  './assets/js/mascots.js',
  './assets/js/qr.js',
  './assets/js/ui.js',
  './assets/js/flow.js',
  './assets/img/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never cache private photo API requests or external CDNs
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return;
  }

  // Network-first for HTML pages (so config updates land promptly), cache fallback when offline
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Cache clean shell only (never ?b=... private booth URLs)
          if (res.ok && !url.searchParams.has('b')) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Stale-while-revalidate for static assets
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
