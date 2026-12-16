// Deploy the same-origin app shell as one unit. Prayer lookups and streams remain online services.
const ROOT = new URL('./', self.location.href);
const CACHE_PREFIX = `etijah:${ROOT.pathname}:`;
const CACHE = CACHE_PREFIX + '9.1.0';
const SHELL = [
  'index.html', 'style.css', 'atelier.css', 'icon.png', 'manifest.json',
  'js/adhkar.js', 'js/adhkar_data.js', 'js/accent.js', 'js/calendar.js', 'js/data.js',
  'js/daily_ayah.js', 'js/location_picker.js', 'js/motion.js',
  'js/navigation.js', 'js/prayers.js', 'js/qibla.js', 'js/quran.js', 'js/quran_data.js',
  'js/quran-uthmani.js', 'js/radio.js', 'js/settings.js', 'js/state.js', 'js/tasbih.js',
  'vendor/anime.min.js', 'vendor/icons.css', 'vendor/fa-solid-900.woff2', 'vendor/fa-regular-400.woff2',
  'vendor/noto-sans-arabic-arabic-wght-normal.woff2', 'vendor/noto-sans-arabic-latin-wght-normal.woff2',
  'vendor/amiri-quran-arabic-400-normal.woff2', 'vendor/KOOkies-Regular.otf', 'vendor/courtyard.svg'
];
const shellIndex = new Set(SHELL.map(path => new URL(path, ROOT).href));
const indexURL = new URL('index.html', ROOT).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map(path => new Request(new URL(path, ROOT), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  url.search = '';
  // Once installed, use a single version of the shell. Browser worker updates install the next one.
  const isAppEntry = request.mode === 'navigate' && (url.href === ROOT.href || url.href === indexURL);
  if (!isAppEntry && !shellIndex.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(isAppEntry ? indexURL : url.href)) || fetch(request);
  })());
});
