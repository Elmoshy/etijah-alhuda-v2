// ════════════════════════════════════════════════════
//  SETTINGS
// ════════════════════════════════════════════════════
function updateSettingsDate() {
  const now = new Date();
  const hijriDate = getHijriDate(now);
  try {
    const weekday = new Intl.DateTimeFormat("ar-SA", { weekday: "long" }).format(now);
    const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { year: "numeric", month: "long", day: "numeric" }).format(hijriDate);
    document.getElementById("settingsHijriDate").textContent = weekday + "، " + hijri;
  } catch (e) { }
  document.getElementById("settingsGregDate").textContent = now.toLocaleDateString("ar-EG", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  updatePrOffUI();
}

function adjustPrOff(key, delta) {
  const off = JSON.parse(localStorage.getItem("prayer_offsets") || '{"fajr":0,"sunrise":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}');
  off[key] = (off[key] || 0) + delta;
  localStorage.setItem("prayer_offsets", JSON.stringify(off));
  updatePrOffUI();
  if (typeof fetchPrayers === 'function') fetchPrayers();
}

function resetPrayerOffsets() {
  const off = { "fajr": 0, "sunrise": 0, "dhuhr": 0, "asr": 0, "maghrib": 0, "isha": 0 };
  localStorage.setItem("prayer_offsets", JSON.stringify(off));
  updatePrOffUI();
  if (typeof fetchPrayers === 'function') fetchPrayers();
}

const prOffDigits = new Intl.NumberFormat("ar-EG", { useGrouping: false });

function updatePrOffUI() {
  const off = JSON.parse(localStorage.getItem("prayer_offsets") || '{"fajr":0,"sunrise":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}');
  Object.keys(off).forEach(k => {
    const el = document.getElementById("off-" + k);
    if (el) el.textContent = (off[k] > 0 ? "+" : "") + prOffDigits.format(off[k]);
  });
}

function adjustHijri(delta) {
  APP.hijriOffset += delta;
  APP.hijriManual = true;
  localStorage.setItem("hijriOffset", APP.hijriOffset);
  updateSettingsDate();
  updateDateTime();
  // Update offset display
  const disp = document.getElementById("hijriOffsetDisplay");
  if (disp) disp.textContent = typeof hijriOffsetLabel === "function" ? hijriOffsetLabel() : "يدوي";
}
function resetHijriOffset() {
  APP.hijriOffset = 0;
  APP.hijriManual = false;
  localStorage.removeItem("hijriOffset");
  updateSettingsDate();
  updateDateTime();
  const disp = document.getElementById("hijriOffsetDisplay");
  if (disp) disp.textContent = typeof hijriOffsetLabel === "function" ? hijriOffsetLabel() : "تلقائي";
}
function toggleDST() {
  APP.dst = !APP.dst; localStorage.setItem("dst", APP.dst ? "1" : "0"); restoreDSTUI();
  if (APP.lat && APP.lng) fetchPrayers();
}
function restoreHijriDisplay() {
  const disp = document.getElementById("hijriOffsetDisplay");
  if (disp) disp.textContent = typeof hijriOffsetLabel === "function" ? hijriOffsetLabel() : (APP.hijriManual ? "يدوي" : "تلقائي");
}
function restoreDSTUI() {
  const btn = document.getElementById("dstBtn"), s = document.getElementById("dstStatus");
  if (!btn) return;
  if (APP.dst) { btn.textContent = "إيقاف"; btn.classList.add("dst-active"); s.textContent = "✅ مفعّل (+60 دقيقة)"; s.style.color = "var(--gr)"; }
  else { btn.textContent = "تفعيل"; btn.classList.remove("dst-active"); s.textContent = "معطّل"; s.style.color = "var(--tx3)"; }
}
const ALARM_MINUTE_OPTIONS = [
  { value: 0, label: "لا تنبيه" },
  { value: 5, label: "5 دقائق" },
  { value: 10, label: "10 دقائق" },
  { value: 15, label: "15 دقيقة" },
  { value: 20, label: "20 دقيقة" },
  { value: 30, label: "30 دقيقة" }
];

function alarmMinutesLabel(value) {
  const found = ALARM_MINUTE_OPTIONS.find(o => o.value === Number(value));
  return found ? found.label : "10 دقائق";
}

function renderAlarmMinutesValue() {
  const label = document.getElementById("alarmMinutesValue");
  if (label) label.textContent = alarmMinutesLabel(APP.alarmMinutes);
  const btn = document.getElementById("alarmMinutesBtn");
  if (btn) btn.setAttribute("aria-label", "التنبيه قبل الصلاة بـ " + alarmMinutesLabel(APP.alarmMinutes));
}

function openAlarmMinutesPicker() {
  openOptionPicker({
    title: "التنبيه قبل الصلاة بـ",
    options: ALARM_MINUTE_OPTIONS,
    selected: APP.alarmMinutes,
    onPick: value => {
      APP.alarmMinutes = Number(value);
      renderAlarmMinutesValue();
      saveAlarmSettings();
    }
  });
}

function saveAlarmSettings() {
  APP.alarmPrayers = { fajr: document.getElementById("alarm-fajr").checked, dhuhr: document.getElementById("alarm-dhuhr").checked, asr: document.getElementById("alarm-asr").checked, maghrib: document.getElementById("alarm-maghrib").checked, isha: document.getElementById("alarm-isha").checked };
  localStorage.setItem("alarmMinutes", APP.alarmMinutes);
  localStorage.setItem("alarmPrayers", JSON.stringify(APP.alarmPrayers));
  scheduleAlarms();
}
function restoreAlarmUI() {
  renderAlarmMinutesValue();
  ["fajr", "dhuhr", "asr", "maghrib", "isha"].forEach(k => { const el = document.getElementById("alarm-" + k); if (el) el.checked = APP.alarmPrayers[k] !== false; });
}
function testAlarm() {
  reqNotif(() => {
    fireAlarm({ key: "test", name: "اختبار", time: fmtTime(new Date().toTimeString().slice(0, 5)), ts: Date.now() }, true);
  });
}
function reqNotif(cb) {
  if (!("Notification" in window)) { showAppToast("متصفحك لا يدعم الإشعارات"); return; }
  if (Notification.permission === "granted") { cb(); return; }
  if (Notification.permission === "denied") { showAppToast("الإشعارات مرفوضة من إعدادات المتصفح"); return; }
  Notification.requestPermission().then(p => { if (p === "granted") cb(); else showAppToast("لم يُسمح بالإشعارات"); });
}

// ════════════════════════════════════════════════════
//  ALARMS
//  ملاحظة صريحة: المتصفح لا يشغّل جافاسكربت بعد إغلاق الصفحة،
//  لذلك التنبيه يعمل فقط والتطبيق مفتوح (أمامك أو في الخلفية).
// ════════════════════════════════════════════════════
function scheduleAlarms() {
  APP.alarmQueue = [];
  const add = (entries, dayLabel) => {
    (entries || []).forEach(p => {
      if (p.key === "sunrise") return;
      APP.alarmQueue.push({ key: p.key, name: p.name, time: p.time, ts: p.ts, dayLabel: dayLabel });
    });
  };
  add(APP.prayerInstants, "اليوم");
  add(APP.tomorrowEntries, "غدًا");
  cleanupAlarmMarks();
}

function cleanupAlarmMarks() {
  try {
    const keep = {};
    (APP.alarmQueue || []).forEach(a => { keep["notif_" + a.key + "@" + a.ts] = 1; });
    Object.keys(localStorage).forEach(k => {
      if (k.indexOf("notif_") === 0 && !keep[k]) localStorage.removeItem(k);
    });
  } catch (e) { }
}

function checkAlarms() {
  if (!APP.alarmQueue || !APP.alarmQueue.length) return;
  if (APP.alarmMinutes === 0) return;
  const now = Date.now();
  const windowMs = 5 * 60 * 1000; // لا ننبّه على وقت فات أكثر من خمس دقائق
  APP.alarmQueue.forEach(a => {
    if (!APP.alarmPrayers[a.key]) return;
    const trigger = a.ts - APP.alarmMinutes * 60000;
    if (now < trigger || now > trigger + windowMs) return;
    const stamp = "notif_" + a.key + "@" + a.ts;
    if (localStorage.getItem(stamp)) return;
    localStorage.setItem(stamp, "1");
    fireAlarm(a, false);
  });
}

async function fireAlarm(a, isTest) {
  const title = isTest ? "🔔 اتجاه الهدى" : "🕌 " + a.name + " بعد " + APP.alarmMinutes + " دقيقة";
  const body = isTest
    ? "هذا اختبار للتنبيه! (يعمل والتطبيق مفتوح)"
    : "موعد صلاة " + a.name + " الساعة " + fmtTime(a.time) + (a.dayLabel === "غدًا" ? " غدًا" : "");
  showAppToast(title + " — " + body);
  playAlarmChime();
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        const reg = await navigator.serviceWorker.ready;
        reg.showNotification(title, {
          body: body, tag: isTest ? "test" : a.key + "@" + a.ts,
          icon: "./icon.png", badge: "./icon.png", vibrate: [200, 100, 200]
        });
      } else {
        new Notification(title, { body: body });
      }
    }
  } catch (e) { }
}

let _chimeCtx = null;
function playAlarmChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!_chimeCtx) _chimeCtx = new Ctx();
    const ctx = _chimeCtx;
    if (ctx.state === "suspended") ctx.resume();
    [0, 0.45, 0.9].forEach((offset, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = [660, 880, 990][i];
      const t = ctx.currentTime + offset;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.45);
    });
  } catch (e) { }
}

function showAppToast(msg) {
  let el = document.getElementById("appToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "appToast";
    el.className = "radio-toast";
    el.style.cssText = "position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:9999;max-width:90vw;text-align:center;white-space:normal;line-height:1.7";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 8000);
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) { updateDateTime(); checkAlarms(); }
});

// ════════════════════════════════════════════════════
//  المحفوظ دون إنترنت — العرض والحذف
// ════════════════════════════════════════════════════
function renderStorageScreen() {
  const list = document.getElementById("storageList");
  const totalEl = document.getElementById("storageTotal");
  const note = document.getElementById("storageNote");
  const clearBtn = document.getElementById("storageClearBtn");
  if (!list || typeof AUDIO_STORE === "undefined") return;

  const saved = [...AUDIO_STORE.meta].sort((a, b) => b.at - a.at);
  const total = audioTotalBytes();
  if (totalEl) totalEl.textContent = fmtBytes(total) + " من " + fmtBytes(AUDIO_STORE.budgetBytes);

  const savingKeys = Object.keys(AUDIO_STORE.saving || {});
  list.replaceChildren();
  saved.forEach(item => {
    const row = document.createElement("div");
    row.className = "storage-row";
    const name = document.createElement("div");
    name.className = "storage-name";
    const surahName = (typeof SURAHS !== "undefined" && SURAHS.find(s => s.n === item.surah)) ? SURAHS.find(s => s.n === item.surah).ar : "سورة " + item.surah;
    const reciter = (typeof RECITERS !== "undefined" && RECITERS.find(r => r.id === item.reciter)) ? RECITERS.find(r => r.id === item.reciter).name : "";
    name.innerHTML = '<b>' + surahName + '</b><span>' + reciter + ' · ' + fmtBytes(item.bytes) + '</span>';
    const del = document.createElement("button");
    del.type = "button";
    del.className = "storage-del";
    del.setAttribute("aria-label", "حذف " + surahName);
    del.innerHTML = '<i class="fa-solid fa-trash" aria-hidden="true"></i>';
    del.addEventListener("click", () => deleteAudioOffline(item.key));
    row.append(name, del);
    list.appendChild(row);
  });
  savingKeys.forEach(key => {
    const state = AUDIO_STORE.saving[key] || {};
    const pct = state.total ? Math.round((state.loaded / state.total) * 100) : 0;
    const row = document.createElement("div");
    row.className = "storage-row is-saving";
    row.innerHTML = '<div class="storage-name"><b>جارٍ الحفظ…</b><span>' + pct + '%</span></div>';
    list.appendChild(row);
  });
  if (!saved.length && !savingKeys.length) {
    list.innerHTML = '<div class="storage-empty">لا توجد تلاوات محفوظة بعد. شغّل سورة وستُحفظ تلقائيًا.</div>';
  }
  if (clearBtn) clearBtn.disabled = !saved.length;
  if (note) {
    note.textContent = AUDIO_STORE.lastError && !saved.length
      ? "تعذّر حفظ آخر تلاوة — تحقّق من الاتصال. التلاوة تعمل الآن عبر الإنترنت فقط."
      : "كل سورة تستمع إليها تُحفظ تلقائيًا للعمل دون إنترنت، حتى حدود ٤٠٠ م.ب، ثم تُحذف الأقدم أولًا.";
  }
}
