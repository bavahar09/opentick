// Keeps the app's own files so it opens without a connection. Network first, so an update
// arrives on the next launch. Market data comes from other hosts and is never touched here.
const CACHE = 'opentick-app-v1';
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k.startsWith('opentick-app-') && k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const file = url.pathname.slice(scope.pathname.length).replace(/^index\.html$/, '') || './';
  if (!FILES.includes(file)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fresh = fetch(e.request).then((res) => { if (res.ok) cache.put(file, res.clone()); return res; });
    const slow = new Promise((resolve) => setTimeout(resolve, 3000)).then(() => cache.match(file));
    try { return (await Promise.race([fresh, slow])) || await fresh; }
    catch (err) { const kept = await cache.match(file); if (kept) return kept; throw err; }
  })());
});
