const CACHE_NAME = 'jutun-bookkeeping-pwa-v2.7.0';
const ASSETS = [
  './',
  './index.html',
  './assets/styles.css?v=2.7.0',
  './assets/capybara.png?v=2.6.4',
  './assets/capybara-avatar.png?v=2.6.4',
  './assets/capybara-cny-avatar.png?v=2.6.4',
  './js/receipt-db.js?v=2.6.4',
  './js/sync-queue.js?v=2.6.4',
  './js/capybara-ui.js?v=2.6.4',
  './data/tw-cards.json?v=2.6.4',
  './js/card-rewards.js?v=2.6.4',
  './js/app-insights.js?v=2.6.4',
  './js/app-core.js?v=2.6.7',
  './js/app-ledger.js?v=2.6.4',
  './js/app-quickadd.js?v=2.6.4',
  './js/app-tools.js?v=2.6.6',
  './js/dev-analytics.js?v=2.6.7',
  './js/app-features.js?v=2.7.0',
  './firebase-config.js',
  './manifest.webmanifest',
  './apple-touch-icon.png?v=2.6.4',
  './icon-512.png?v=2.6.4',
  './favicon.png?v=2.6.4'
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
