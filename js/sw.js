// ════════════════════════════════════════════════════
//  SERVICE WORKER — التحديث الفوري
//  • نسخة جديدة تعمل فورًا (skipWaiting + claim)
//  • كاشات النسخ القديمة تُحذف في service-worker.js
//  • التطبيق المثبَّت يعيد التحميل تلقائيًا مرة واحدة
//  • زر "تحديث الآن" يمسح كل شيء ويعيد الجلب
// ════════════════════════════════════════════════════
(function () {
  const RELOAD_KEY = "huda_reload_at";
  let registration = null;
  let activeVersion = null;

  function renderVersion() {
    const el = document.getElementById("appVersion");
    if (!el) return;
    const bits = ["الإصدار " + (typeof APP_VERSION !== "undefined" ? APP_VERSION : "—")];
    if (activeVersion) bits.push("كاش " + activeVersion);
    el.textContent = bits.join(" · ");
  }

  // نسخة عامل الخدمة العامل فعلًا: دليل أن التحديث وصل فعلًا
  function askSwVersion() {
    const sw = navigator.serviceWorker;
    if (!sw || !sw.controller) { renderVersion(); return; }
    const ch = new MessageChannel();
    ch.port1.onmessage = e => {
      if (e.data && e.data.version) {
        activeVersion = e.data.version;
        renderVersion();
      }
    };
    try { sw.controller.postMessage({ type: "GET_VERSION" }, [ch.port2]); } catch (err) { renderVersion(); }
  }

  function showUpdateBanner(text, actionLabel, action) {
    let el = document.getElementById("updateBanner");
    if (!el) {
      el = document.createElement("div");
      el.id = "updateBanner";
      el.className = "update-banner";
      document.body.appendChild(el);
    }
    el.replaceChildren();
    const span = document.createElement("span");
    span.textContent = text;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = actionLabel;
    btn.addEventListener("click", action);
    el.append(span, btn);
  }

  function reloadOnce() {
    try {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
      if (Date.now() - last < 12000) return;   // لا نعيد التحميل مرتين متتاليتين
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch (e) { }
    location.reload();
  }

  async function forceUpdateApp() {
    renderVersion();
    const el = document.getElementById("appVersion");
    if (el) el.textContent = "جارٍ التحديث…";
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
      }
      if (window.caches) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } catch (e) { }
    try { sessionStorage.removeItem(RELOAD_KEY); } catch (e) { }
    const url = new URL(location.href);
    url.searchParams.set("v", Date.now());
    location.replace(url.toString());
  }
  window.forceUpdateApp = forceUpdateApp;

  async function register() {
    if (!("serviceWorker" in navigator)) { renderVersion(); return; }
    try {
      registration = await navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" });
    } catch (e) {
      renderVersion();
      return;
    }

    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state !== "installed") return;
        if (!navigator.serviceWorker.controller) return;   // أول تثبيت: لا حاجة لإعادة تحميل
        // تفعيل فوري بدل انتظار إغلاق التبويبات
        worker.postMessage({ type: "SKIP_WAITING" });
        setTimeout(() => {
          if (navigator.serviceWorker.controller === worker) return;
          if (registration.waiting) {
            showUpdateBanner("نسخة جديدة جاهزة", "تحديث الآن", () => {
              registration.waiting.postMessage({ type: "SKIP_WAITING" });
              setTimeout(reloadOnce, 1200);
            });
          }
        }, 2500);
      });
    });

    // إقرار باستلام إشعار النسخة الجديدة: يمنع عامل الخدمة من إعادة تحميلنا قسرًا
    navigator.serviceWorker.addEventListener("message", event => {
      const data = event.data || {};
      if (data.type !== "SW_ACTIVATED") return;
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "ACK_ACTIVATED" });
      }
      askSwVersion();
    });

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      askSwVersion();
      reloadOnce();
    });

    if (navigator.serviceWorker.controller) askSwVersion();
    else renderVersion();

    const check = () => { if (registration) registration.update().catch(() => { }); };
    setTimeout(check, 3500);
    let last = Date.now();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      if (Date.now() - last < 30 * 60 * 1000) return;
      last = Date.now();
      check();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderVersion();
    askSwVersion();
  });
  // التسجيل مبكرًا حتى يبدأ تحميل الملفات للعمل دون إنترنت مع تحميل الصفحة نفسها
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", register);
  else register();
})();
