// Dommi: the service worker, after Subbi's. Everything the app needs is cached on install, so it opens offline and installs as an app. Cache
// first; a new VERSION replaces the old cache on the next visit. Nothing is ever sent anywhere: the save stays in the browser's storage.
// (Web push, when it comes, is received here too: see docs/design.md, Notifications.)
const VERSION = 'dommi-1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/subbi-pixel.otf', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/rng.js', 'js/clock.js', 'js/dom.js', 'js/rules.js', 'js/implements.js', 'js/marks.js', 'js/memory.js', 'js/talk.js', 'js/discipline.js',
  'js/session.js', 'js/lines.js', 'js/world.js', 'js/save.js', 'js/ui/pix.js', 'js/ui/figure.js', 'js/ui/sound.js', 'js/ui/view.js', 'js/ui/setup.js', 'js/ui/app.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
