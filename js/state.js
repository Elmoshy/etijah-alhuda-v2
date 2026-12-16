// ════════════════════════════════════════════════════
//  APP STATE
// ════════════════════════════════════════════════════
const APP = {
  theme: localStorage.getItem("theme") || "light",
  country: localStorage.getItem("country") || "",
  countryCode: localStorage.getItem("countryCode") || "",
  city: localStorage.getItem("city") || "",
  lat: parseFloat(localStorage.getItem("lat")) || null,
  lng: parseFloat(localStorage.getItem("lng")) || null,
  tz: localStorage.getItem("tz") || "",
  dst: localStorage.getItem("dst") === "1",
  currentPrayers: null,      // مواقيت اليوم (كائنات بلحظات مطلقة)
  prayerInstants: null,
  prayerDate: null,          // "YYYY-MM-DD" بتوقيت المدينة
  tomorrowFajr: null,
  tomorrowEntries: null,
  alarmMinutes: parseInt(localStorage.getItem("alarmMinutes") || "10"),
  alarmPrayers: JSON.parse(localStorage.getItem("alarmPrayers") || '{"fajr":true,"dhuhr":true,"asr":true,"maghrib":true,"isha":true}'),
  alarmQueue: [],
  alarmTimer: null,
  hijriOffset: parseInt(localStorage.getItem("hijriOffset") || "0"),
  hijriManual: localStorage.getItem("hijriOffset") !== null,   // هل عدّل المستخدم التاريخ الهجري بنفسه؟
};

const AUDIO = { reciter: null, surah: null, playing: false, audio: null,
  dragging: false, error: null, slow: false, pausedByUser: false, loadTimer: null, nextTimer: null, durationFix: false };
const RADIO = { playing: false, audio: document.getElementById("radioAudio") };

// ════════════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════════════
window.onload = () => {
  document.body.classList.toggle("light", APP.theme === "light");
  document.body.classList.toggle("dark", APP.theme === "dark");
  if (typeof applyAccent === "function") applyAccent(typeof currentAccent === "function" ? currentAccent() : "emerald", false);
  if (typeof renderDailyAyah === "function") renderDailyAyah();
  updateDateTime();
  setInterval(updateDateTime, 1000);
  if (typeof loadAudioMeta === 'function') {
    loadAudioMeta().then(() => {
      if (typeof renderSurahSavedMarks === 'function') renderSurahSavedMarks();
      if (typeof renderStorageScreen === 'function') renderStorageScreen();
    }).catch(() => { });
  }
  fillCountries();
  if (APP.country) restoreSelects();
  restoreDSTUI();
  restoreAlarmUI();
  scheduleAlarms();
  renderTasbihPresets();
};

// ════════════════════════════════════════════════════
//  DATE & TIME
// ════════════════════════════════════════════════════
function getHijriDate(baseDate) {
  // بلا تعديل يدوي: تقويم دولة المستخدم (جهتها المعلنة)، وإلا أم القرى
  const off = (typeof effectiveHijriOffset === "function") ? effectiveHijriOffset() : APP.hijriOffset;
  const d = new Date(baseDate.getTime() + off * 86400000);
  return d;
}

function updateDateTime() {
  const now = new Date();
  const h = now.getHours(), m = now.getMinutes();
  const ampm = h >= 12 ? "م" : "ص";
  const hh = h % 12 || 12;
  document.getElementById("heroTime").textContent = hh + ":" + String(m).padStart(2, "0") + " " + ampm;

  const gregStr = now.toLocaleDateString("ar-EG", { weekday: "short", month: "short", day: "numeric" });
  document.getElementById("gregDisplay").textContent = gregStr;
  document.getElementById("heroGreg").textContent = gregStr;

  try {
    const hijriDate = getHijriDate(now);
    const weekday = new Intl.DateTimeFormat("ar-SA", { weekday: "long" }).format(now);
    const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { year: "numeric", month: "long", day: "numeric" }).format(hijriDate);
    const fullHijri = weekday + "، " + hijri;
    document.getElementById("hijriDisplay").textContent = fullHijri;
    document.getElementById("heroHijri").textContent = fullHijri;
  } catch (e) { }

  if (typeof checkPrayerDayRollover === "function") checkPrayerDayRollover();
  updateCountdown();
  if (typeof checkAlarms === "function") checkAlarms();
}

// الصلاة القادمة كلحظة مطلقة (بتوقيت المدينة)
function nextPrayer() {
  if (!APP.prayerInstants) return null;
  const now = Date.now();
  for (const p of APP.prayerInstants) {
    if (p.key !== "sunrise" && p.ts > now) return p;
  }
  if (APP.tomorrowFajr) {
    return { key: "fajr", name: PRAYER_NAMES.fajr, time: APP.tomorrowFajr.time, ts: APP.tomorrowFajr.ts, tomorrow: true };
  }
  return null;
}

function updateCountdown() {
  const wrap = document.getElementById("countdownWrap");
  const timerEl = document.getElementById("countdownTimer");
  const nameEl = document.getElementById("countdownName");
  if (!wrap || !timerEl || !nameEl) return;

  const next = nextPrayer();
  const idle = document.getElementById('countdownIdle');
  const hint = document.getElementById('countdownHint');
  wrap.hidden = !next;
  idle.hidden = !!next;
  hint.textContent = APP.city ? 'العدّاد يظهر عند توفر موعد الصلاة القادمة' : 'اختر مدينتك لعرض الصلاة القادمة';
  if (!next) {
    if (APP.prayerInstants && !APP.tomorrowFajr && !APP._tomorrowLoading && typeof loadTomorrow === 'function') loadTomorrow();
    return;
  }
  const diff = Math.max(0, Math.floor((next.ts - Date.now()) / 1000));
  const values = [Math.floor(diff / 3600), Math.floor(diff / 60) % 60, diff % 60].map(n => String(n).padStart(2, '0'));
  if (timerEl.children.length !== 3) {
    timerEl.replaceChildren();
    values.forEach((_, i) => {
      if (i) timerEl.append(':');
      timerEl.append(document.createElement('span'));
    });
  }
  const name = next.tomorrow ? 'فجر الغد' : next.name;
  if (nameEl.textContent !== name) {
    nameEl.textContent = name;
    HudaMotion.timer(nameEl);
  }
  values.forEach((value, i) => {
    const segment = timerEl.children[i];
    if (segment.textContent !== value) {
      segment.textContent = value;
      HudaMotion.timer(segment);
    }
  });
  timerEl.classList.toggle('urgent', diff < 600);
  const key = next.key + (next.tomorrow ? '-tomorrow' : '');
  if (APP._paintedPrayer !== key && APP.prayerInstants) {
    APP._paintedPrayer = key;
    renderPrayerCards(APP.prayerInstants);
  }
}
