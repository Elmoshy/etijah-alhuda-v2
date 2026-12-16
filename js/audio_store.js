// ════════════════════════════════════════════════════
//  AUDIO STORE — حفظ التلاوات للعمل دون إنترنت
//  • Bytes في Cache API، والبيانات الوصفية في IndexedDB
//  • ميزانية تخزين مع إخلاء الأقدم أولًا
//  • الحفظ في الخلفية لا يعطّل الواجهة، ويُعلن فشله بصراحة
// ════════════════════════════════════════════════════
const AUDIO_STORE = {
  dbName: "huda-offline",
  storeName: "audio",
  cacheName: "huda-audio-v1",
  budgetBytes: 400 * 1024 * 1024,   // ٤٠٠ ميجابايت
  db: null,
  meta: [],
  saving: {},        // {key: {loaded, total}}
  listeners: []
};

function audioKey(surah, reciter) { return reciter + ":" + surah; }

function openAudioDB() {
  if (AUDIO_STORE.db) return Promise.resolve(AUDIO_STORE.db);
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("no-idb"));
    const req = indexedDB.open(AUDIO_STORE.dbName, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE.storeName)) {
        const os = db.createObjectStore(AUDIO_STORE.storeName, { keyPath: "key" });
        os.createIndex("at", "at");
      }
    };
    req.onsuccess = () => { AUDIO_STORE.db = req.result; resolve(req.result); };
    req.onerror = () => reject(req.error);
  });
}

function audioTx(mode) {
  return openAudioDB().then(db => db.transaction(AUDIO_STORE.storeName, mode).objectStore(AUDIO_STORE.storeName));
}

async function loadAudioMeta() {
  try {
    const store = await audioTx("readonly");
    AUDIO_STORE.meta = await new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    AUDIO_STORE.meta = [];
  }
  return AUDIO_STORE.meta;
}

function savedAudio(surah, reciter) {
  const key = audioKey(surah, reciter || (typeof AUDIO !== "undefined" && AUDIO.reciter) || "");
  return AUDIO_STORE.meta.find(m => m.key === key) || null;
}

function audioTotalBytes() {
  return AUDIO_STORE.meta.reduce((sum, m) => sum + (m.bytes || 0), 0);
}

function notifyAudioStore() {
  AUDIO_STORE.listeners.forEach(fn => { try { fn(); } catch (e) { } });
  if (typeof renderSurahSavedMarks === "function") renderSurahSavedMarks();
  if (typeof renderStorageScreen === "function") renderStorageScreen();
}

// حفظ تلاوة: نقرأ الملف كاملًا (CORS) مع تقدّم حقيقي، ثم نخزنه
async function saveAudioOffline(surah, reciterId, url, opts) {
  const options = opts || {};
  const key = audioKey(surah, reciterId);
  if (AUDIO_STORE.saving[key]) return AUDIO_STORE.saving[key];
  if (savedAudio(surah, reciterId)) return Promise.resolve(true);
  const job = (async () => {
    try {
      const res = await fetch(url, { mode: "cors", cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const total = Number(res.headers.get("Content-Length")) || 0;
      const reader = res.body && res.body.getReader ? res.body.getReader() : null;
      let loaded = 0;
      const chunks = [];
      if (reader) {
        AUDIO_STORE.saving[key] = { loaded: 0, total };
        notifyAudioStore();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          loaded += value.length;
          AUDIO_STORE.saving[key] = { loaded, total };
          notifyAudioStore();
        }
      } else {
        const buf = await res.arrayBuffer();
        chunks.push(new Uint8Array(buf));
        loaded = buf.byteLength;
      }
      const blob = new Blob(chunks, { type: "audio/mpeg" });
      const cache = await caches.open(AUDIO_STORE.cacheName);
      await cache.put(url, new Response(blob, {
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Length": String(blob.size),
          "Accept-Ranges": "bytes"
        }
      }));
      const record = { key, surah: Number(surah), reciter: reciterId, url, bytes: blob.size, at: Date.now() };
      const store = await audioTx("readwrite");
      await new Promise((resolve, reject) => {
        const req = store.put(record);
        req.onsuccess = resolve;
        req.onerror = () => reject(req.error);
      });
      AUDIO_STORE.meta = AUDIO_STORE.meta.filter(m => m.key !== key).concat(record);
      delete AUDIO_STORE.saving[key];
      await enforceAudioBudget();
      notifyAudioStore();
      if (options.announce) showAppToast("تم حفظ التلاوة للعمل دون إنترنت");
      return true;
    } catch (e) {
      delete AUDIO_STORE.saving[key];
      AUDIO_STORE.lastError = (e && e.message) || "save-failed";
      notifyAudioStore();
      if (options.announce) showAppToast("تعذّر حفظ التلاوة — ستبقى تعمل بالإنترنت");
      return false;
    }
  })();
  AUDIO_STORE.saving[key] = { loaded: 0, total: 0 };
  return job;
}

// ميزانية التخزين: عند التجاوز نحذف الأقدم حفظًا أولًا
async function enforceAudioBudget() {
  let total = audioTotalBytes();
  if (total <= AUDIO_STORE.budgetBytes) return;
  const oldest = [...AUDIO_STORE.meta].sort((a, b) => a.at - b.at);
  for (const item of oldest) {
    if (total <= AUDIO_STORE.budgetBytes) break;
    await deleteAudioOffline(item.key);
    total -= item.bytes || 0;
  }
}

async function deleteAudioOffline(key) {
  const record = AUDIO_STORE.meta.find(m => m.key === key);
  try {
    const cache = await caches.open(AUDIO_STORE.cacheName);
    if (record && record.url) await cache.delete(record.url);
  } catch (e) { }
  try {
    const store = await audioTx("readwrite");
    await new Promise((resolve, reject) => {
      const req = store.delete(key);
      req.onsuccess = resolve;
      req.onerror = () => reject(req.error);
    });
  } catch (e) { }
  AUDIO_STORE.meta = AUDIO_STORE.meta.filter(m => m.key !== key);
  notifyAudioStore();
}

async function clearAudioStore() {
  const keys = AUDIO_STORE.meta.map(m => m.key);
  for (const key of keys) await deleteAudioOffline(key);
  try {
    const cache = await caches.open(AUDIO_STORE.cacheName);
    const reqs = await cache.keys();
    for (const req of reqs) await cache.delete(req);
  } catch (e) { }
  AUDIO_STORE.meta = [];
  notifyAudioStore();
}

function fmtBytes(n) {
  if (!n) return "0 م.ب";
  const mb = n / (1024 * 1024);
  if (mb < 1) return Math.round(n / 1024) + " ك.ب";
  if (mb < 1024) return mb.toFixed(mb < 10 ? 1 : 0) + " م.ب";
  return (mb / 1024).toFixed(2) + " ج.ب";
}

// وسم السور المحفوظة في قائمة التلاوة
function renderSurahSavedMarks() {
  document.querySelectorAll(".audio-item").forEach(el => {
    const n = Number(el.id.replace("as-", ""));
    if (!n) return;
    const saved = savedAudio(n, typeof AUDIO !== "undefined" ? AUDIO.reciter : "");
    let mark = el.querySelector(".audio-saved");
    if (saved && !mark) {
      mark = document.createElement("span");
      mark.className = "audio-saved";
      mark.title = "محفوظة للعمل دون إنترنت";
      mark.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i>';
      el.appendChild(mark);
      el.classList.add("is-saved");
    } else if (!saved && mark) {
      mark.remove();
      el.classList.remove("is-saved");
    }
  });
}
