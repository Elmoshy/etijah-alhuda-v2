// ════════════════════════════════════════════════════
//  INSTALL — تثبيت التطبيق + شاشة التحميل الأولى
//  • زر تثبيت حقيقي عبر beforeinstallprompt
//  • إرشادات iOS حيث لا يوجد الحدث
//  • شاشة تحميل أولى بتقدّم حقيقي من عامل الخدمة (لا دوّارة وهمية)
// ════════════════════════════════════════════════════
const INSTALL = { deferred: null, installed: false, standalone: false };

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true;
}

function isIOS() {
  const ua = navigator.userAgent || "";
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return iOS && !window.MSStream;
}

function initInstall() {
  INSTALL.standalone = isStandalone();
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    INSTALL.deferred = event;
    renderInstallRow();
  });
  window.addEventListener("appinstalled", () => {
    INSTALL.installed = true;
    INSTALL.deferred = null;
    renderInstallRow();
    showAppToast("تم تثبيت التطبيق");
  });
  renderInstallRow();
}

function renderInstallRow() {
  const row = document.getElementById("installRow");
  const btn = document.getElementById("installBtn");
  const note = document.getElementById("installNote");
  if (!row || !btn) return;
  if (INSTALL.standalone || INSTALL.installed) {
    row.dataset.state = "installed";
    btn.textContent = "التطبيق مثبَّت";
    btn.disabled = true;
    if (note) note.textContent = "تفتح النسخة المثبَّتة بلا شريط المتصفح.";
    return;
  }
  row.dataset.state = INSTALL.deferred ? "ready" : (isIOS() ? "ios" : "unsupported");
  btn.disabled = false;
  if (INSTALL.deferred) {
    btn.textContent = "تثبيت التطبيق";
    if (note) note.textContent = "يُضاف إلى الشاشة الرئيسية ويفتح بلا شريط المتصفح.";
  } else if (isIOS()) {
    btn.textContent = "كيف أثبّته على الآيفون؟";
    if (note) note.textContent = "سفاري: زر المشاركة ← إضافة إلى الشاشة الرئيسية.";
  } else {
    btn.textContent = "تثبيت التطبيق";
    if (note) note.textContent = "من قائمة المتصفح: تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية.";
  }
}

async function doInstall() {
  if (INSTALL.deferred) {
    const ev = INSTALL.deferred;
    INSTALL.deferred = null;
    try {
      ev.prompt();
      const choice = await ev.userChoice;
      if (choice && choice.outcome === "accepted") showAppToast("جارٍ تثبيت التطبيق…");
      else showAppToast("أُلغي التثبيت — يمكنك المحاولة لاحقًا");
    } catch (e) {
      showAppToast("تعذّر فتح نافذة التثبيت من المتصفح");
    }
    renderInstallRow();
    return;
  }
  if (isIOS()) { openIOSInstallSheet(); return; }
  showAppToast("افتح قائمة المتصفح واختر «تثبيت التطبيق»");
}

function openIOSInstallSheet() {
  openOptionPicker({
    title: "تثبيت على الآيفون",
    options: [
      { value: "1", label: "١. اضغط زر المشاركة في سفاري" },
      { value: "2", label: "٢. اختر «إضافة إلى الشاشة الرئيسية»" },
      { value: "3", label: "٣. اضغط «إضافة» — وسيفتح بلا شريط" }
    ],
    selected: null,
    onPick: null
  });
}

// ── شاشة التحميل الأولى: تقدّم حقيقي من عامل الخدمة ──
const BOOT = { total: 0, done: 0, failed: false, finished: false };

function bootEl(id) { return document.getElementById(id); }

function showBootSplash() {
  const el = bootEl("bootSplash");
  if (!el) return;
  if (document.documentElement.classList.contains("offline-ready")) { el.hidden = true; return; }
  el.hidden = false;
  document.body.classList.add("booting");
}

function hideBootSplash() {
  const el = bootEl("bootSplash");
  if (!el) return;
  document.documentElement.classList.add("offline-ready");
  if (el.hidden) return;
  el.classList.add("done");
  document.body.classList.remove("booting");
  setTimeout(() => { el.hidden = true; }, 420);
}

function paintBoot(progress, file) {
  const bar = bootEl("bootBar");
  const label = bootEl("bootLabel");
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  if (bar) bar.style.width = pct + "%";
  if (label) {
    label.textContent = pct < 100
      ? "جارٍ تجهيز المصحف للعمل دون إنترنت… " + pct + "%" + (file ? " · " + file : "")
      : "التطبيق جاهز للعمل دون إنترنت";
  }
  const track = bootEl("bootTrack");
  if (track) track.setAttribute("aria-valuenow", String(pct));
}

function bootFailed(message) {
  BOOT.failed = true;
  const label = bootEl("bootLabel");
  const retry = bootEl("bootRetry");
  const bar = bootEl("bootBar");
  if (label) label.textContent = message || "تعذّر إكمال التحميل — تحقّق من الاتصال ثم أعد المحاولة";
  if (retry) retry.hidden = false;
  if (bar) bar.style.width = "0%";
  const splash = bootEl("bootSplash");
  if (splash) splash.dataset.state = "failed";
}

function offlineReady() {
  try { return localStorage.getItem("offline_ready") === "1"; } catch (e) { return false; }
}

function markOfflineReady() {
  try { localStorage.setItem("offline_ready", "1"); } catch (e) { }
}

// قائمة ملفات التطبيق واسم الكاش من عامل الخدمة نفسه (مصدر واحد للحقيقة)
function shellFromWorker() {
  return new Promise((resolve, reject) => {
    const sw = navigator.serviceWorker.controller || (navigator.serviceWorker.ready && null);
    if (!sw) { reject(new Error("no-controller")); return; }
    const ch = new MessageChannel();
    let settled = false;
    ch.port1.onmessage = e => { settled = true; resolve(e.data || {}); };
    setTimeout(() => { if (!settled) reject(new Error("shell-timeout")); }, 4000);
    try { sw.postMessage({ type: "GET_SHELL" }, [ch.port2]); } catch (e) { reject(e); }
  });
}

window.OFFLINE_MANIFEST = window.OFFLINE_MANIFEST || [];
const OFFLINE_MANIFEST = [
  'index.html',
  'style.css',
  'atelier.css',
  'palette.css',
  'theme.css',
  'icon.png',
  'manifest.json',
  'favicon.svg',
  'favicon-32.png',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'js/adhkar.js',
  'js/adhkar_data.js',
  'js/accent.js',
  'js/calendar.js',
  'js/data.js',
  'js/cities_data.js',
  'js/authorities.js',
  'js/daily_ayah.js',
  'js/location_picker.js',
  'js/motion.js',
  'js/sw.js',
  'js/version.js',
  'js/navigation.js',
  'js/prayers.js',
  'js/qibla.js',
  'js/quran.js',
  'js/quran_data.js',
  'js/install.js',
  'js/audio_store.js',
  'js/quran-uthmani.js',
  'js/radio.js',
  'js/settings.js',
  'js/state.js',
  'js/tasbih.js',
  'vendor/anime.min.js',
  'vendor/icons.css',
  'vendor/fa-solid-900.woff2',
  'vendor/fa-regular-400.woff2',
  'vendor/noto-sans-arabic-arabic-wght-normal.woff2',
  'vendor/noto-sans-arabic-latin-wght-normal.woff2',
  'vendor/amiri-quran-arabic-400-normal.woff2',
  'vendor/KOOkies-Regular.otf',
  'vendor/courtyard.svg'
];

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// كاش التطبيق الحالي (نفس النسخة التي يملؤها عامل الخدمة)
async function appCache() {
  const keys = await caches.keys();
  const key = keys.filter(k => k.startsWith("etijah:")).sort().pop();
  return key ? caches.open(key) : null;
}

async function countCached(cache, urls) {
  let have = 0;
  for (const url of urls) {
    if (await cache.match(url)) have++;
  }
  return have;
}

// عدّاد ملفات حقيقي: نقرأ الكاش بينما يمتلئ، بلا كتابة ولا تحميل من الصفحة
async function runBoot() {
  const urls = OFFLINE_MANIFEST.map(p => new URL(p, location.href).href);
  let last = -1;
  let stalled = 0;
  const started = Date.now();
  while (true) {
    const cache = await appCache();
    const have = cache ? await countCached(cache, urls) : 0;
    if (have !== last) { last = have; stalled = 0; } else { stalled++; }
    paintBoot(have / urls.length, have < urls.length ? "(" + have + " من " + urls.length + " ملفًا)" : "");
    if (have >= urls.length) {
      BOOT.finished = true;
      paintBoot(1);
      markOfflineReady();
      setTimeout(hideBootSplash, 500);
      return;
    }
    if (Date.now() - started > 120000 || stalled > 240) {
      bootFailed("تعذّر إكمال التحميل — تحقّق من الاتصال ثم أعد المحاولة");
      return;
    }
    await sleep(400);
  }
}

function retryBoot() {
  if (typeof window.__bootLoop === 'function') { window.__bootLoop(); return; }
  const retry = bootEl("bootRetry");
  if (retry) retry.hidden = true;
  const splash = bootEl("bootSplash");
  if (splash) splash.dataset.state = "loading";
  BOOT.failed = false;
  paintBoot(0);
  runBoot();
}

function initBoot() {
  if (!("serviceWorker" in navigator)) return;
  if (offlineReady()) { hideBootSplash(); return; }
  showBootSplash();
  paintBoot(0);
  runBoot();
}

// شاشة التحميل تبدأ مع أول رسم لا بعد اكتمال كل الملفات، حتى يتحرّك العدّاد أمام المستخدم
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { try { initBoot(); } catch (e) { } });
else { try { initBoot(); } catch (e) { } }

window.addEventListener("load", () => {
  try { initInstall(); } catch (e) { }
  try { if (!BOOT.finished && !BOOT.failed && !offlineReady()) initBoot(); } catch (e) { }
});
