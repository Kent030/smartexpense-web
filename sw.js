const CACHE_NAME = 'smartexpense-ios-pwa-v21.1';
const ASSETS = [
  './',
  './index.html',
  './assets/styles.css?v=21.1',
  './js/receipt-db.js?v=21.1',
  './js/sync-queue.js?v=21.1',
  './js/app-core.js?v=21.1',
  './js/app-ledger.js?v=21.1',
  './js/app-quickadd.js?v=21.1',
  './js/app-tools.js?v=21.1',
  './js/app-features.js?v=21.1',
  './firebase-config.js',
  './manifest.webmanifest',
  './apple-touch-icon.png?v=cny2026',
  './icon-512.png?v=cny2026',
  './favicon.png?v=cny2026'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(ASSETS);
      // Pre-cache jsQR for 100% offline Taiwan e-invoice scanning when online
      try {
        await cache.add('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js');
      } catch {}
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Cache-first for offline jsQR CDN bundle
  if (url.href.includes('jsqr@1.4.0/dist/jsQR.min.js')) {
    event.respondWith(
      caches.match(event.request).then(cached => cached || fetch(event.request).then(res => {
        if (res && res.ok) {
          const cl = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, cl));
        }
        return res;
      }))
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // Never cache version.json so OTA version checks are always fresh
  if (url.pathname.endsWith('/version.json') || url.searchParams.has('_ota')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  // Network-first with no-store for HTML navigations; fallback to cache when offline
  const isNav = event.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  event.respondWith(
    fetch(event.request, isNav ? { cache: 'no-store' } : undefined)
      .then(res => {
        if (res && res.ok) {
          const cl = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, cl));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then(m => m || caches.match('./index.html')))
  );
});
