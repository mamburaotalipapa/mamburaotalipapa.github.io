// Mamburao Talipapa MAIN candidate — network-first app shell with automatic safe updates.
const CACHE_NAME = 'mamburao-talipapa-v53';
const CACHE_PREFIX = 'mamburao-talipapa-main-candidate-';
const APP_SHELL = [
  './', './index.html', './manifest.webmanifest', './icons/icon-192-v957.png', './icons/icon-512-v957.png', './icons/apple-touch-icon-v957.png', './backend/data/products.json', './backend/data/categories.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './assets/qr/mamburao-talipapa-website-qr.webp',
  './assets/category-photos/market-hero.jpg', './assets/category-photos/vegetables-fruits.jpg',
  './assets/category-photos/meat-chicken.jpg', './assets/category-photos/fish-seafood.jpg',
  './assets/category-photos/rice-essentials.jpg', './assets/category-photos/grocery-pantry.jpg',
  './assets/product-photos/tomatoes.webp', './assets/product-photos/onions.webp',
  './assets/product-photos/leafy-greens.webp', './assets/product-photos/carrots-potatoes.webp',
  './assets/product-photos/fresh-fish.webp', './assets/product-photos/chicken.webp',
  './assets/product-photos/pork.webp', './assets/product-photos/rice.webp',
  './assets/product-photos/eggs.webp', './assets/product-photos/frozen-seafood.webp',
  './assets/product-photos/garlic-ginger.webp', './assets/product-photos/grocery-staples.webp',
  './privacy-policy.html', './data-deletion.html'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache each app-shell resource independently. Some legacy/catalog files may
    // be served by the Node backend or intentionally absent from public_html;
    // one optional 404 must not abort service-worker installation and PWA eligibility.
    const required = new Set(['./', './index.html', './manifest.webmanifest',
      './icons/icon-192-v957.png', './icons/icon-512-v957.png', './icons/apple-touch-icon-v957.png']);
    const results = await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(new Request(path, { cache: 'no-store' }));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await cache.put(path, response);
        return { path, ok: true };
      } catch (error) {
        if (required.has(path)) throw new Error(`Required PWA resource unavailable: ${path} (${error.message})`);
        console.warn('[PWA cache] Optional resource skipped:', path, error);
        return { path, ok: false };
      }
    }));
    if (results.filter(item => item.ok).length < required.size) {
      throw new Error('Required PWA app-shell resources could not be cached.');
    }
    // Activate the new worker automatically. The page delays its own refresh
    // until the cart/checkout/admin interface is not in active use.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => (key.startsWith(CACHE_PREFIX) || key.startsWith('freshpalengke-')) && key !== CACHE_NAME).map(key => caches.delete(key)));
    // Retire any browser-level push subscription left by older app versions.
    try { const subscription = await self.registration.pushManager?.getSubscription(); if (subscription) await subscription.unsubscribe(); } catch (error) { console.info('[Notification retirement] Subscription cleanup skipped:', error); }
    try { const notices = await self.registration.getNotifications(); notices.forEach(notice => notice.close()); } catch (error) { console.info('[Notification retirement] Existing notice cleanup skipped:', error); }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Live catalog, settings, orders, tracking, payment and admin data must always
  // reach the server. Never store these responses in the offline app cache.
  if (url.pathname.startsWith('/api/') || url.pathname.endsWith('/backend/data/products.json') || url.pathname.endsWith('/backend/data/categories.json') || url.pathname === '/health' ||
      url.pathname === '/webhook' || url.pathname.startsWith('/gcash-pay/')) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const networkRequest = request.mode === 'navigate' ? new Request(request, { cache: 'no-store', headers: new Headers([...request.headers, ['x-fp-app-shell-check','v26']]) }) : new Request(request, { cache: 'no-store' });
      const response = await fetch(networkRequest);
      if (response && response.status === 200 && response.type === 'basic') {
        await cache.put(request, response.clone());
        if (request.mode === 'navigate') {
          await cache.put('./index.html', response.clone());
          await cache.put('./', response.clone());
        }
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const shell = await cache.match('./index.html') || await cache.match('./');
        if (shell) return shell;
      }
      throw error;
    }
  })());
});

