const CACHE_NAME = 'smartexpense-ios-pwa-v2.3';
const ASSETS = [
  './',
  './index.html',
  './assets/styles.css?v=2.3',
  './assets/milkfrog.png?v=2.3',
  './assets/milkfrog-avatar.png?v=2.3',
  './assets/milkfrog-cny-avatar.png?v=2.3',
  './js/receipt-db.js?v=2.3',
  './js/sync-queue.js?v=2.3',
  './js/milkfrog-ui.js?v=2.3',
  './js/shop-compare.js?v=2.3',
  './js/app-core.js?v=2.3',
  './js/app-ledger.js?v=2.3',
  './js/app-quickadd.js?v=2.3',
  './js/app-tools.js?v=2.3',
  './js/app-features.js?v=2.3',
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

  if (url.pathname.endsWith('/version.json') || url.searchParams.has('_ota')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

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
