// Works offline: newest files when online, saved copies when not.
const CACHE = 'fwl-2';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'store.js', 'foods.js', 'barcode.js', 'claude.js', 'sync.js', 'manifest.webmanifest', 'icons/icon-192.png', 'vendor/zxing.js', 'vendor/anthropic.js', 'vendor/commissioner-latin-wght-normal.woff2', 'vendor/commissioner-latin-ext-wght-normal.woff2'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fwl-') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
