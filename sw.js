// Feder service worker: lets the Home Screen app start without a connection.
// Pages load from the cache first and refresh it in the background,
// so an updated index.html arrives on the next launch.
const PREFIX = 'feder-';
const CACHE = PREFIX + 'v16';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'fonts.css', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'fonts/carlito-latin-400-italic.woff2',
  'fonts/carlito-latin-400-normal.woff2',
  'fonts/carlito-latin-700-italic.woff2',
  'fonts/carlito-latin-700-normal.woff2',
  'fonts/carlito-latin-ext-400-italic.woff2',
  'fonts/carlito-latin-ext-400-normal.woff2',
  'fonts/carlito-latin-ext-700-italic.woff2',
  'fonts/carlito-latin-ext-700-normal.woff2',
  'fonts/fraunces-latin-600-normal.woff2',
  'fonts/fraunces-latin-ext-600-normal.woff2',
  'fonts/inter-tight-latin-400-normal.woff2',
  'fonts/inter-tight-latin-500-normal.woff2',
  'fonts/inter-tight-latin-600-normal.woff2',
  'fonts/inter-tight-latin-ext-400-normal.woff2',
  'fonts/inter-tight-latin-ext-500-normal.woff2',
  'fonts/inter-tight-latin-ext-600-normal.woff2'];
// Other fonts (Arimo, Tinos …) are cached the first time a document uses them.

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

// Other apps on the same github.io address share this storage, so only own caches are removed.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cacheable = url.origin === location.origin;
  if (!cacheable) return;

  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: url.origin === location.origin });
      const fresh = fetch(req)
        .then(res => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      if (cached) { event.waitUntil(fresh); return cached; }
      const res = await fresh;
      if (res) return res;
      if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
      return Response.error();
    })
  );
});
