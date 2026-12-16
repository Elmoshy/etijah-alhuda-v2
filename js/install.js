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

function paintBoot(progress) {
  const bar = bootEl("bootBar");
  const label = bootEl("bootLabel");
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  if (bar) bar.style.width = pct + "%";
  if (label) label.textContent = pct < 100 ? "جارٍ تجهيز المصحف للعمل دون إنترنت… " + pct + "%" : "التطبيق جاهز للعمل دون إنترنت";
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

function retryBoot() {
  const retry = bootEl("bootRetry");
  if (retry) retry.hidden = true;
  const splash = bootEl("bootSplash");
  if (splash) splash.dataset.state = "loading";
  paintBoot(0);
  BOOT.failed = false;
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: "RETRY_PRECACHE" });
  } else if (navigator.serviceWorker) {
    navigator.serviceWorker.getRegistration().then(reg => reg && reg.update());
  } else {
    bootFailed("المتصفح لا يدعم العمل دون إنترنت هنا");
  }
}

function offlineReady() {
  try { return localStorage.getItem("offline_ready") === "1"; } catch (e) { return false; }
}

function markOfflineReady() {
  try { localStorage.setItem("offline_ready", "1"); } catch (e) { }
}

function initBoot() {
  if (!("serviceWorker" in navigator)) return;
  if (offlineReady()) { hideBootSplash(); return; }
  showBootSplash();
  paintBoot(0);
  navigator.serviceWorker.addEventListener("message", event => {
    const data = event.data || {};
    if (data.type === "install-progress") {
      BOOT.done = data.done || 0;
      BOOT.total = data.total || 0;
      paintBoot(BOOT.total ? BOOT.done / BOOT.total : 0);
    } else if (data.type === "install-complete") {
      BOOT.finished = true;
      paintBoot(1);
      markOfflineReady();
      setTimeout(hideBootSplash, 700);
    } else if (data.type === "install-failed") {
      bootFailed("تعذّر تحميل بعض الملفات — تحقّق من الاتصال ثم أعد المحاولة");
    }
  });
  // تقدّم حقيقي: نسأل العامل كم ملفًا صار في الكاش كل ٤٠٠ مللي
  const ask = () => {
    if (BOOT.finished || BOOT.failed) return;
    if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: "PRECACHE_STATUS" });
  };
  if (navigator.serviceWorker.controller) ask();
  else navigator.serviceWorker.addEventListener("controllerchange", ask);
  const timer = setInterval(() => {
    if (BOOT.finished || BOOT.failed) { clearInterval(timer); return; }
    ask();
  }, 350);
  // شبكة أمان: لا تبقى الشاشة معلّقة إن لم يصل أي حدث (كاش مكتمل مسبقًا)
  setTimeout(() => {
    if (!BOOT.finished && !BOOT.failed) {
      const pct = BOOT.total ? BOOT.done / BOOT.total : 0;
      if (pct >= 1) { markOfflineReady(); hideBootSplash(); }
      else if (!navigator.onLine) bootFailed("لا يوجد اتصال — لا يمكن تجهيز النسخة دون إنترنت الآن");
    }
  }, 20000);
}

window.addEventListener("load", () => {
  try { initInstall(); } catch (e) { }
  try { initBoot(); } catch (e) { }
});
