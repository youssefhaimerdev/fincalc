/* ============================================================
   sw.js — ClearCalc Service Worker
   Cache-first for assets, network-first for HTML pages
   ============================================================ */

const CACHE_NAME = 'clearcalc-v1';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/budget-calculator.html',
  '/savings-goal-calculator.html',
  '/loan-calculator.html',
  '/compound-interest-calculator.html',
  '/about.html',
  '/contact.html',
  '/privacy-policy.html',
  '/css/style.css',
  '/js/main.js',
  '/js/budget.js',
  '/js/savings.js',
  '/js/loan.js',
  '/js/compound.js',
  '/favicon.svg',
];

/* ── Install ─────────────────────────────────────────────── */
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(PRECACHE_URLS); })
      .then(function () { return self.skipWaiting(); })
  );
});

/* ── Activate ────────────────────────────────────────────── */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

/* ── Fetch ───────────────────────────────────────────────── */
self.addEventListener('fetch', function (event) {
  var req = event.request;
  var url = new URL(req.url);

  // Only handle same-origin
  if (url.origin !== location.origin) return;

  // Cache-first for static assets (CSS, JS, fonts, images)
  if (req.destination === 'style' || req.destination === 'script' || req.destination === 'image' || req.destination === 'font') {
    event.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (response) {
          var clone = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
          return response;
        });
      })
    );
    return;
  }

  // Network-first for HTML navigation
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (response) {
        var clone = response.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
        return response;
      }).catch(function () {
        return caches.match(req);
      })
    );
  }
});
