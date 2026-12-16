// ════════════════════════════════════════════════════
//  SERVICE WORKER — offline-safe
//  • يُخزّن هيكل التطبيق (HTML/CSS/JS/الصور) محليًا
//  • لا يعتمد نجاح التثبيت على أي مورد خارجي (خطوط/أيقونات)
//  • يخزّن الملفات الجديدة عند استخدامها (runtime caching)
// ════════════════════════════════════════════════════
const VERSION = 'v3.0.0';
const SHELL_CACHE = 'etijah-shell-' + VERSION;
const RUNTIME_CACHE = 'etijah-runtime-' + VERSION;

// هيكل التطبيق — كلها من نفس الموقع
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css',
  './icon.png',
  './manifest.json',
  './js/adhkar.js',
  './js/adhkar_data.js',
  './js/calendar.js',
  './js/data.js',
  './js/navigation.js',
  './js/prayers.js',
  './js/qibla.js',
  './js/qibla_tabs.js',
  './js/quran.js',
  './js/quran_data.js',
  './js/quran-uthmani.js',
  './js/radio.js',
  './js/settings.js',
  './js/state.js',
  './js/tasbih.js',
  './js/theme.js'
];

// موارد خارجية اختيارية: فشلها لا يُفشل التثبيت
const EXTERNAL_ASSETS = [
  'https://fonts.googleapis.com/css2?family=Scheherazade+New:wght@400;700&family=Amiri:wght@400;700&family=Cairo:wght@300;400;600;700;900&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// ── Install ──────────────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    // كل ملف على حدة: ملف واحد مفقود لا يُسقط التثبيت كله
    const results = await Promise.allSettled(
      SHELL_ASSETS.map(url => shell.add(new Request(url, { cache: 'reload' })))
    );
    results.forEach((r, i) => {
      if (r.status === 'rejected') console.warn('[SW] shell asset failed:', SHELL_ASSETS[i], r.reason);
    });

    // الموارد الخارجية: أفضل جهد فقط
    const runtime = await caches.open(RUNTIME_CACHE);
    await Promise.allSettled(
      EXTERNAL_ASSETS.map(async url => {
        const res = await fetch(url, { mode: 'cors' });
        if (res && (res.ok || res.type === 'opaque')) await runtime.put(url, res.clone());
      })
    );

    await self.skipWaiting();
  })());
});

// ── Activate ─────────────────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k => k !== SHELL_CACHE && k !== RUNTIME_CACHE).map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

// ── Helpers ──────────────────────────────────────────
const SHELL_PATHS = new Set(SHELL_ASSETS.map(p => new URL(p, self.location).pathname));

function isCacheableSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isExternalAsset(url) {
  return url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'cdnjs.cloudflare.com';
}

// الشبكة أولًا للتنقل: نضمن أحدث نسخة، ومع انقطاع الشبكة نعرض النسخة المخزّنة
async function handleNavigation(request) {
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(new Request(new URL('./index.html', self.location).href), fresh.clone());
    }
    return fresh;
  } catch (err) {
    const cached = await caches.match(new URL('./index.html', self.location).href, { ignoreSearch: true });
    if (cached) return cached;
    const shell = await caches.match(new URL('./', self.location).href, { ignoreSearch: true });
    if (shell) return shell;
    return new Response('التطبيق غير متاح دون اتصال بعد.', {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

// نفس الموقع: الشبكة أولًا (حتى لا تبقى نسخة قديمة من الـ JS) ثم المخزّن
async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    const shell = await cache.match(new URL('./' + request.url.split('/').pop(), self.location).href, { ignoreSearch: true });
    if (shell) return shell;
    return new Response('', { status: 504 });
  }
}

// موارد خارجية (خطوط/أيقونات): مخزّن أولًا ثم تحديث
async function cacheFirstExternal(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    fetch(request).then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone()); }).catch(() => { });
    return cached;
  }
  try {
    const res = await fetch(request);
    if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
    return res;
  } catch (err) {
    return new Response('', { status: 504 });
  }
}

// ── Fetch ────────────────────────────────────────────
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (e) { return; }

  // لا نتدخّل في الطلبات الجزئية (صوت/فيديو)
  if (request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (isCacheableSameOrigin(url)) {
    // لا نخزّن طلبات الـ API المحلية إن وُجدت
    event.respondWith(networkFirst(request));
    return;
  }

  if (isExternalAsset(url)) {
    event.respondWith(cacheFirstExternal(request));
    return;
  }

  // بقية الطلبات (مواقيت الصلاة، الصوت) تذهب للشبكة مباشرة
});
