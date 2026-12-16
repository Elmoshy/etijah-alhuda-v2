// Deploy the same-origin app shell as one unit. Prayer lookups and streams remain online services.
const ROOT = new URL('./', self.location.href);
const CACHE_PREFIX = `etijah:${ROOT.pathname}:`;
const CACHE = CACHE_PREFIX + '10.1.0';
const SHELL = [
  'index.html', 'style.css', 'atelier.css', 'palette.css', 'theme.css', 'icon.png', 'manifest.json',
  'favicon.svg', 'favicon-32.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'js/adhkar.js', 'js/adhkar_data.js', 'js/accent.js', 'js/calendar.js', 'js/data.js', 'js/cities_data.js', 'js/authorities.js',
  'js/daily_ayah.js', 'js/location_picker.js', 'js/motion.js', 'js/sw.js', 'js/version.js',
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
    await self.skipWaiting();   // لا ننتظر إغلاق التبويبات: النسخة الجديدة تتولّى فورًا
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // حذف كل كاشات النسخ القديمة
    const keys = await caches.keys();
    const stale = keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE);
    await Promise.all(stale.map(key => caches.delete(key)));
    await self.clients.claim();
    // إبلاغ الصفحات المفتوحة بالنسخة العاملة
    const all = await self.clients.matchAll({ type: 'window' });
    all.forEach(client => client.postMessage({ type: 'SW_ACTIVATED', version: CACHE }));

    // لا نعيد تحميل الصفحات قسرًا من هنا: الصفحة الحديثة تعيد تحميل نفسها عند
    // controllerchange، والصفحة القديمة تصل إلى النسخة الجديدة عند فتحها التالي
    // لأن التنقّل أصبح من الشبكة أولًا.
  })());
});

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: CACHE.replace(CACHE_PREFIX, ''), cache: CACHE });
  }
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  url.search = '';
  const isAppEntry = request.mode === 'navigate' && (url.href === ROOT.href || url.href === indexURL);

  // صفحة التطبيق: الشبكة أولًا حتى لا يبقى المستخدم على نسخة قديمة، والكاش عند انقطاع الشبكة
  if (isAppEntry) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(new Request(indexURL, { cache: 'no-store' }));
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE);
          cache.put(indexURL, fresh.clone());
          return fresh;
        }
        throw new Error('bad response');
      } catch (e) {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(indexURL);
        if (hit) return hit;
        return fetch(request);
      }
    })());
    return;
  }

  if (!shellIndex.has(url.href)) return;

  // ملفات الواجهة: من الكاش (نفس نسخة عامل الخدمة)، ثم الشبكة
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(url.href);
    if (hit) return hit;
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(url.href, fresh.clone());
    return fresh;
  })());
});
