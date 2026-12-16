// ════════════════════════════════════════════════════
//  APP STATE
// ════════════════════════════════════════════════════
const APP = {
  theme: localStorage.getItem("theme") || "dark",
  country: localStorage.getItem("country") || "",
  city: localStorage.getItem("city") || "",
  lat: parseFloat(localStorage.getItem("lat")) || null,
  lng: parseFloat(localStorage.getItem("lng")) || null,
  tz: localStorage.getItem("tz") || "",
  dst: localStorage.getItem("dst") === "1",
  dhikrIdx: 0,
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
};

const AUDIO = { reciter: null, surah: null, playing: false, audio: null };
const RADIO = { playing: false, audio: document.getElementById("radioAudio") };

// ════════════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════════════
window.onload = () => {
  document.body.className = APP.theme;
  updateDateTime();
  setInterval(updateDateTime, 1000);
  fillCountries();
  renderDhikrCard();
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
  const d = new Date(baseDate.getTime() + APP.hijriOffset * 86400000);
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
  if (!next) {
    wrap.style.display = "none";
    // انتهى وقت اليوم بدون مواقيت غد → نحاول جلبها
    if (APP.prayerInstants && !APP.tomorrowFajr && !APP._tomorrowLoading && typeof loadTomorrow === "function") {
      loadTomorrow();
    }
    return;
  }

  const diff = Math.max(0, Math.floor((next.ts - Date.now()) / 1000));
  wrap.style.display = "block";
  const hh = Math.floor(diff / 3600), mm = Math.floor((diff % 3600) / 60), ss = diff % 60;
  timerEl.textContent = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
  nameEl.textContent = next.tomorrow ? "فجر الغد" : next.name;
  timerEl.classList.toggle("urgent", diff < 600);
}
