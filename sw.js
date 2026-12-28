/* Service worker: makes Note Maker installable and usable offline.
 * Strategy: serve from cache immediately, refresh the cache in the background
 * (stale-while-revalidate), so a new version appears on the next launch.
 * Bump CACHE_VERSION when you add or rename files in ASSETS. */
const CACHE_VERSION = 'note-maker-v1';
const ASSETS = [
  './', 'index.html', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'css/base.css', 'css/sidebar.css', 'css/toolbar.css', 'css/layout.css', 'css/editor.css', 'css/welcome.css', 'css/markdown.css',
  'js/state.js', 'js/notes.js', 'js/folder.js', 'js/sidebar.js', 'js/editor.js', 'js/highlight.js', 'js/editing.js',
  'js/files.js', 'js/markdown.js', 'js/preview.js', 'js/vim.js', 'js/app.js', 'js/pwa.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE_VERSION).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => cached);
      return cached || fresh;
    })
  );
});
