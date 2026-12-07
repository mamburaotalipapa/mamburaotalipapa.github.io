// FreshPalengke v3 — network-first app shell, never cache live API data.
const CACHE_NAME = 'freshpalengke-v8.4.1';
const CACHE_PREFIX = 'freshpalengke-shell-';
const APP_SHELL = [
  './', './index.html', './manifest.webmanifest', './backend/data/products.json', './backend/data/categories.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './gcash-qr.png',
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
    await Promise.all(APP_SHELL.map(async path => {
      const response = await fetch(new Request(path, { cache: 'no-store' }));
      if (!response.ok) throw new Error(`Unable to cache ${path}: ${response.status}`);
      await cache.put(path, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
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
      const response = await fetch(new Request(request, { cache: 'no-store' }));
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
