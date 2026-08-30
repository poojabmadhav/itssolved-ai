/* Macros PWA service worker.
   Scope: /macros. Caches the single-file app shell so it runs offline.
   Data lives in IndexedDB and is never touched by this worker. */
const CACHE = 'macros-v1';
const SHELL = [
  '/macros',
  '/macros.html',
  '/macros-manifest.webmanifest',
  '/macros-icon-192.png',
  '/macros-icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Network-first for the app document so a deploy is picked up,
   cache-first for everything else in scope. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (!url.pathname.startsWith('/macros')) return;

  if (req.mode === 'navigate' || url.pathname === '/macros' || url.pathname === '/macros.html') {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('/macros', copy));
          return res;
        })
        .catch(() => caches.match('/macros').then(r => r || caches.match('/macros.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }))
  );
});
