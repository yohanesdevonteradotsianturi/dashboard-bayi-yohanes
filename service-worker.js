const CACHE_NAME = 'bayi-v1';
const ASSETS = [
  './',
  './dashboard-bayi.html',
  './chart.min.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Install: cache semua asset
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(ASSETS).catch(err => console.warn('Cache fail:', err)))
  );
  self.skipWaiting();
});

// Activate: hapus cache lama
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: network-first untuk sync Apps Script, cache-first untuk asset
self.addEventListener('fetch', e => {
  const url = e.request.url;

  // Bypass cache untuk Apps Script (selalu live)
  if (url.includes('script.google.com') || url.includes('googleusercontent.com')) {
    e.respondWith(
      fetch(e.request).catch(() =>
        new Response('{"error":"offline"}', {
          headers: { 'Content-Type': 'application/json' }
        })
      )
    );
    return;
  }

  // Cache-first untuk asset lainnya
  e.respondWith(
    caches.match(e.request).then(cached =>
      cached || fetch(e.request).then(res => {
        if (res.ok && e.request.method === 'GET') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match('./dashboard-bayi.html'))
    )
  );
});