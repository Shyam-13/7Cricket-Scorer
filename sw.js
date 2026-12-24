/* ============================================================================
   7 Cricket — Progressive Web App Service Worker
   Bump CACHE_VERSION on every deployment to refresh cached static assets.
   Never touches or clears browser LocalStorage / sessionStorage.
   ============================================================================ */
'use strict';

const CACHE_VERSION = '7cricket-v1.0.0';
const APP_SHELL = [
  '/',
  '/index.html',
  '/privacy.html',
  '/manifest.json',
  '/css/styles.css',
  '/js/icons.js',
  '/js/audio.js',
  '/js/storage.js',
  '/js/engine.js',
  '/js/effects.js',
  '/js/app.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png'
];

/* Install: pre-cache fresh copies of the application shell */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await Promise.all(
        APP_SHELL.map(async (url) => {
          try {
            const req = new Request(url, { cache: 'reload' });
            const res = await fetch(req);
            if (res && res.ok) {
              await cache.put(url, res);
            }
          } catch (err) {
            // Skip individual optional failures so install still succeeds
          }
        })
      );
    })
  );
});

/* Activate: remove only outdated 7cricket-* caches, preserve all user data */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('7cricket-') && k !== CACHE_VERSION)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* Allow the app to trigger immediate activation after user taps Refresh */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

/* Helper: Network-First with cache update & offline fallback */
async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok && fresh.type === 'basic') {
      cache.put(request, fresh.clone()).catch(() => {});
    }
    return fresh;
  } catch (err) {
    const cached = (await cache.match(request, { ignoreSearch: true })) ||
      (fallbackUrl ? await cache.match(fallbackUrl, { ignoreSearch: true }) : null);
    if (cached) return cached;
    return new Response('Offline — please reconnect to load 7 Cricket.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

/* Helper: Stale-While-Revalidate for static images/icons/manifest */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request, { ignoreSearch: true });
  const networkPromise = fetch(request)
    .then((res) => {
      if (res && res.ok && res.type === 'basic') {
        cache.put(request, res.clone()).catch(() => {});
      }
      return res;
    })
    .catch(() => null);

  return cached || (await networkPromise) || new Response('', { status: 504 });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Only manage same-origin requests; let external resources pass through cleanly
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never cache the service worker script itself
  if (url.pathname === '/sw.js') {
    event.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  // HTML navigations: always try network first, fall back offline to cached app shell
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(networkFirst(req, '/index.html'));
    return;
  }

  // Core CSS & JS: network-first so updates land immediately after deployment
  if (url.pathname.endsWith('.css') || url.pathname.endsWith('.js')) {
    event.respondWith(networkFirst(req));
    return;
  }

  // Icons, manifest, and other static assets: fast cache + background refresh
  event.respondWith(staleWhileRevalidate(req));
});
