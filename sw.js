// Zorgt dat de app ook zonder internet opent.
// Verhoog VERSION bij elke nieuwe versie van de app.
const VERSION = 'v2';
const CACHE = 'huishouden-' + VERSION;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/store.js', 'js/sync.js', 'js/config.js', 'js/vendor/supabase.js', 'js/views/account.js', 'js/dates.js', 'js/ui.js', 'js/sheets.js', 'js/vendor/preact-htm.js',
  'js/views/week.js', 'js/views/month.js', 'js/views/koken.js', 'js/views/dishform.js',
  'js/views/klussen.js', 'js/views/boodschappen.js', 'js/views/instellingen.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'img/gerechten/pasta.jpg', 'img/gerechten/nasi.jpg', 'img/gerechten/wraps.jpg', 'img/gerechten/chili.jpg',
  'img/gerechten/pizza.jpg', 'img/gerechten/falafel.jpg', 'img/gerechten/salade.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('huishouden-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Eerst internet proberen (zodat je altijd de nieuwste versie hebt), anders de opgeslagen versie.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('.supabase.co')) return; // gegevens altijd live ophalen
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && (new URL(e.request.url).origin === location.origin || e.request.url.includes('fonts.'))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
