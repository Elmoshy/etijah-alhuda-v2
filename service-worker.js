// Deploy the same-origin app shell as one unit. Prayer lookups and streams remain online services.
const ROOT = new URL('./', self.location.href);
const CACHE_PREFIX = `etijah:${ROOT.pathname}:`;
const CACHE = CACHE_PREFIX + '10.4.0';
const AUDIO_CACHE = 'huda-audio-v1';
const SHELL = [
  'index.html', 'style.css', 'atelier.css', 'palette.css', 'theme.css', 'icon.png', 'manifest.json',
  'favicon.svg', 'favicon-32.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'js/adhkar.js', 'js/adhkar_data.js', 'js/accent.js', 'js/calendar.js', 'js/data.js', 'js/cities_data.js', 'js/authorities.js',
  'js/daily_ayah.js', 'js/location_picker.js', 'js/motion.js', 'js/sw.js', 'js/version.js',
  'js/navigation.js', 'js/prayers.js', 'js/qibla.js', 'js/quran.js', 'js/quran_data.js', 'js/install.js', 'js/audio_store.js',
  'js/quran-uthmani.js', 'js/radio.js', 'js/settings.js', 'js/state.js', 'js/tasbih.js',
  'vendor/anime.min.js', 'vendor/icons.css', 'vendor/fa-solid-900.woff2', 'vendor/fa-regular-400.woff2',
  'vendor/noto-sans-arabic-arabic-wght-normal.woff2', 'vendor/noto-sans-arabic-latin-wght-normal.woff2',
  'vendor/amiri-quran-arabic-400-normal.woff2', 'vendor/KOOkies-Regular.otf', 'vendor/courtyard.svg'
];
const shellIndex = new Set(SHELL.map(path => new URL(path, ROOT).href));
const indexURL = new URL('index.html', ROOT).href;

async function broadcast(message) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  clients.forEach(client => { try { client.postMessage(message); } catch (e) { } });
}

// تحميل ملفات التطبيق مع تقدّم حقيقي؛ يعيد عدد الملفات التي فشلت
async function precacheShell() {
  const cache = await caches.open(CACHE);
  const total = SHELL.length;
  let done = 0;
  let failed = 0;
  await broadcast({ type: 'install-progress', done: 0, total });
  for (const path of SHELL) {
    const href = new URL(path, ROOT).href;
    try {
      const response = await fetch(new Request(href, { cache: 'reload' }));
      if (response && response.ok) await cache.put(href, response);
      else failed++;
    } catch (e) {
      failed++;
    }
    done++;
    await broadcast({ type: 'install-progress', done, total });
  }
  return { total, failed };
}

async function cachedShellCount() {
  const cache = await caches.open(CACHE);
  let have = 0;
  for (const path of SHELL) {
    if (await cache.match(new URL(path, ROOT).href)) have++;
  }
  return { have, total: SHELL.length };
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const result = await precacheShell();
    await self.skipWaiting();
    if (result.failed === 0) await broadcast({ type: 'install-complete', done: result.total, total: result.total });
    else await broadcast({ type: 'install-failed', failed: result.failed, total: result.total });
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
  if (data.type === 'PRECACHE_STATUS') {
    event.waitUntil((async () => {
      const { have, total } = await cachedShellCount();
      if (have >= total) await broadcast({ type: 'install-complete', done: total, total });
      else await broadcast({ type: 'install-progress', done: have, total });
    })());
  }
  if (data.type === 'PRECACHE' || data.type === 'RETRY_PRECACHE') {
    event.waitUntil((async () => {
      const result = await precacheShell();
      if (result.failed === 0) await broadcast({ type: 'install-complete', done: result.total, total: result.total });
      else await broadcast({ type: 'install-failed', failed: result.failed, total: result.total });
    })());
  }
  if (data.type === 'GET_SHELL' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ cache: CACHE, shell: SHELL.map(p => new URL(p, ROOT).href) });
  }
  if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: CACHE.replace(CACHE_PREFIX, ''), cache: CACHE });
  }
});

// خدمة تلاوة محفوظة: نقرأ الكاش ونقطّعه حسب Range ليعمل السحب دون إنترنت
async function cachedAudioResponse(request) {
  const cache = await caches.open(AUDIO_CACHE);
  const hit = await cache.match(request.url);
  if (!hit) return null;
  const range = request.headers.get('range');
  if (!range) return hit;
  const buffer = await hit.arrayBuffer();
  const size = buffer.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(range);
  let start = match && match[1] ? parseInt(match[1], 10) : 0;
  let end = match && match[2] ? parseInt(match[2], 10) : size - 1;
  if (isNaN(start) || start < 0) start = 0;
  if (isNaN(end) || end >= size) end = size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  const slice = buffer.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(slice.byteLength),
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const reqUrl = request.url;
  const isAudio = request.destination === 'audio' || /\.mp3(\?|$)/i.test(reqUrl);
  if (isAudio) {
    event.respondWith((async () => {
      const cached = await cachedAudioResponse(request);
      if (cached) return cached;
      try {
        return await fetch(request);
      } catch (e) {
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
    return;
  }
  if (request.headers.has('range')) return;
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
