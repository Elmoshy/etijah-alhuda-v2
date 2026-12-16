// ════════════════════════════════════════════════════
//  CITY / PRAYER
// ════════════════════════════════════════════════════

// المنطقة الزمنية لكل دولة في القائمة (تُستخدم كاحتياطي إذا لم يرجّعها الخادم)
const COUNTRY_TZ = {
  "مصر": "Africa/Cairo", "السعودية": "Asia/Riyadh", "الإمارات": "Asia/Dubai", "الكويت": "Asia/Kuwait",
  "قطر": "Asia/Qatar", "البحرين": "Asia/Bahrain", "عُمان": "Asia/Muscat", "الأردن": "Asia/Amman",
  "فلسطين": "Asia/Hebron", "سوريا": "Asia/Damascus", "لبنان": "Asia/Beirut", "العراق": "Asia/Baghdad",
  "اليمن": "Asia/Aden", "ليبيا": "Africa/Tripoli", "تونس": "Africa/Tunis", "الجزائر": "Africa/Algiers",
  "المغرب": "Africa/Casablanca", "السودان": "Africa/Khartoum", "موريتانيا": "Africa/Nouakchott",
  "الصومال": "Africa/Mogadishu", "جيبوتي": "Africa/Djibouti", "جزر القمر": "Indian/Comoros"
};

const PRAYER_DEFS = [
  ["Fajr", "fajr"], ["Sunrise", "sunrise"], ["Dhuhr", "dhuhr"],
  ["Asr", "asr"], ["Maghrib", "maghrib"], ["Isha", "isha"]
];
const PRAYER_NAMES = {
  fajr: "الفجر", sunrise: "الشروق", dhuhr: "الظهر",
  asr: "العصر", maghrib: "المغرب", isha: "العشاء"
};

function pad2(n) { return String(n).padStart(2, "0"); }

function cityTimezone() {
  if (APP.tz) return APP.tz;
  if (COUNTRY_TZ[APP.country]) return COUNTRY_TZ[APP.country];
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; }
}

// أجزاء التاريخ والوقت في منطقة زمنية معيّنة
function cityDateParts(ts, tz) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date(ts));
  const o = {};
  parts.forEach(p => { o[p.type] = p.value; });
  return { y: +o.year, m: +o.month, d: +o.day, H: +o.hour, M: +o.minute, S: +o.second };
}

function tzOffsetMs(tz, ts) {
  const c = cityDateParts(ts, tz);
  return Date.UTC(c.y, c.m - 1, c.d, c.H, c.M, c.S) - Math.floor(ts / 1000) * 1000;
}

// تحويل وقت جداري في مدينة إلى لحظة مطلقة (UTC ms)
function zonedToUtc(y, m, d, hh, mm, tz) {
  const guess = Date.UTC(y, m - 1, d, hh, mm, 0);
  const off1 = tzOffsetMs(tz, guess);
  let ts = guess - off1;
  const off2 = tzOffsetMs(tz, ts);
  if (off2 !== off1) ts = guess - off2;
  return ts;
}

function cityDateKey(y, m, d) { return y + "-" + pad2(m) + "-" + pad2(d); }

// ════════════════════════════════════════════════════
//  CITY / COUNTRY — نصّ عادي يُفتح منه المنتقي
// ════════════════════════════════════════════════════
function fillCountries() {
  // القوائم تُبنى عند فتح المنتقي من COUNTRIES، فلا حاجة لملء عناصر مسبقًا
  updateLocationUI();
}
let prayerRequestVersion = 0;
function onCountryChange(country) {
  const next = country === undefined ? APP.country : country;
  resetPrayerLocation();
  APP.country = next || "";
  if (APP.country) localStorage.setItem("country", APP.country);
  else localStorage.removeItem("country");
  updateLocationUI();
}
function onCityChange(city) {
  if (!city || !APP.country || !COUNTRIES[APP.country]) { resetPrayerLocation(); return; }
  APP.city = city;
  const coords = COUNTRIES[APP.country].cities[city];
  APP.lat = coords[0]; APP.lng = coords[1];
  // منطقة زمنية جديدة للمدينة الجديدة
  APP.tz = COUNTRY_TZ[APP.country] || APP.tz;
  localStorage.setItem("city", city);
  localStorage.setItem("lat", APP.lat);
  localStorage.setItem("lng", APP.lng);
  localStorage.setItem("tz", APP.tz || "");
  updateLocationUI();
  // عند تغيير المدينة: امسح العدّاد والتنبيهات القديمة ثم اجلب المواقيت الجديدة
  clearPrayerState();
  fetchPrayers();
}
// نصّ الدولة والمدينة في لوحة المواقيت (بلا أسهم ولا قوائم منسدلة)
function updateLocationUI() {
  const countryBtn = document.getElementById("countryValue");
  const cityBtn = document.getElementById("cityValue");
  if (countryBtn) {
    countryBtn.textContent = APP.country || "اختر الدولة";
    countryBtn.classList.toggle("is-empty", !APP.country);
  }
  if (cityBtn) {
    cityBtn.textContent = APP.city || "اختر المدينة";
    cityBtn.classList.toggle("is-empty", !APP.city);
  }
  updateHeroLocation();
}
function updateHeroLocation() {
  const el = document.getElementById('heroLocation');
  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-location-dot';
  icon.setAttribute('aria-hidden', 'true');
  el.replaceChildren(icon, APP.city ? `${APP.city}، ${APP.country}` : 'لم تُحدَّد مدينة');
}

function resetPrayerLocation() {
  prayerRequestVersion++;
  APP.city = APP.tz = '';
  APP.lat = APP.lng = null;
  for (const key of ['city', 'tz', 'lat', 'lng']) localStorage.removeItem(key);
  clearPrayerState();
  updateLocationUI();
  document.getElementById('prayerTimes').innerHTML = '<div class="prayer-empty"><i class="fa-regular fa-clock" aria-hidden="true"></i><div><strong>المواقيت حسب مدينتك</strong><p>اختر الدولة والمدينة لعرض أوقات الصلاة والعدّاد بتوقيت المدينة.</p></div></div>';
}

function restoreSelects() {
  updateLocationUI();
  if (APP.lat !== null && APP.lng !== null) fetchPrayers();
}

// Prayer icons SVG paths
const PRAYER_FA_ICONS = {
  fajr: "fa-solid fa-cloud-sun",
  sunrise: "fa-solid fa-sun",
  dhuhr: "fa-solid fa-sun",
  asr: "fa-solid fa-sun-plant-wilt",
  maghrib: "fa-solid fa-cloud-moon",
  isha: "fa-solid fa-moon",
};

// ════════════════════════════════════════════════════
//  PRAYER METHOD PER COUNTRY
// ════════════════════════════════════════════════════
function methodForCountry(c) {
  if (c === "قطر") return 10;                       // Qatar
  if (c === "السعودية") return 4;                   // Umm Al-Qura
  if (c === "الكويت") return 9;                     // Kuwait
  if (c === "الإمارات" || c === "البحرين" || c === "عُمان") return 8; // Gulf
  if (c === "مصر") return 5;                        // Egyptian General Authority
  if (!c) return 5;
  return 3;                                         // Muslim World League
}

// ════════════════════════════════════════════════════
//  FETCH
// ════════════════════════════════════════════════════
function cacheKeyFor(y, m, d) {
  return "prayer_cache_v2:" + (APP.city || "?") + ":" + cityDateKey(y, m, d);
}

async function requestTimings(y, m, d) {
  const cacheKey = cacheKeyFor(y, m, d);
  const fallbackTimezone = cityTimezone();
  const url = `https://api.aladhan.com/v1/timings/${pad2(d)}-${pad2(m)}-${y}` +
    `?latitude=${APP.lat}&longitude=${APP.lng}&method=${methodForCountry(APP.country)}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const json = await res.json();
  if (!json || json.code !== 200 || !json.data || !json.data.timings) throw new Error("bad payload");
  const tz = (json.data.meta && json.data.meta.timezone) || fallbackTimezone;
  const out = { timings: json.data.timings, tz: tz };
  try { localStorage.setItem(cacheKey, JSON.stringify({ timings: out.timings, tz: tz, at: Date.now() })); } catch (e) { }
  return out;
}

function cachedTimings(y, m, d) {
  try {
    const raw = localStorage.getItem(cacheKeyFor(y, m, d));
    if (!raw) return null;
    const v = JSON.parse(raw);
    if (!v || !v.timings) return null;
    return { timings: v.timings, tz: v.tz || cityTimezone(), stale: true };
  } catch (e) { return null; }
}

async function getTimings(y, m, d) {
  try {
    return await requestTimings(y, m, d);
  } catch (e) {
    const c = cachedTimings(y, m, d);
    if (c) return c;
    throw e;
  }
}

function buildPrayerEntries(timings, tz, y, m, d) {
  const offsets = JSON.parse(localStorage.getItem("prayer_offsets") || '{"fajr":0,"sunrise":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}');
  return PRAYER_DEFS.map(([apiKey, key]) => {
    const [bh, bm] = cleanTime(timings[apiKey]).split(":").map(Number);
    let total = bh * 60 + bm + (parseInt(offsets[key]) || 0) + (APP.dst ? 60 : 0);
    total = ((total % 1440) + 1440) % 1440;
    const hh = Math.floor(total / 60), mm = total % 60;
    return {
      key: key,
      name: PRAYER_NAMES[key],
      time: pad2(hh) + ":" + pad2(mm),
      ts: zonedToUtc(y, m, d, hh, mm, tz)
    };
  });
}

function renderPrayerCards(entries) {
  const wrap = document.getElementById("prayerTimes");
  const now = Date.now();
  let nextIdx = entries.findIndex(p => p.key !== "sunrise" && p.ts > now);
  let nextIsTomorrow = false;
  if (nextIdx === -1 && APP.tomorrowFajr) { nextIdx = 0; nextIsTomorrow = true; } // بعد العشاء: فجر الغد
  const current = entries[nextIdx];
  APP._paintedPrayer = current ? current.key + (nextIsTomorrow ? "-tomorrow" : "") : "";
  wrap.innerHTML = `<div class="prayer-grid">${entries.map((p, i) => `
      <div class="prayer-card ${i === nextIdx ? 'next-prayer' : ''}">
        <div class="p-icon"><i class="${PRAYER_FA_ICONS[p.key] || PRAYER_FA_ICONS.dhuhr}"></i></div>
        <div class="prayer-name">${p.name}</div>
        <div class="prayer-time">${fmtTime(p.time)}</div>
        ${i === nextIdx ? '<div class="next-badge">' + (nextIsTomorrow ? 'غدًا' : 'القادمة') + '</div>' : ''}
      </div>`).join("")}</div>`;
  HudaMotion.prayers(wrap.querySelectorAll(".prayer-card"));
}

async function fetchPrayers() {
  if (APP.lat === null || APP.lng === null) return;
  const generation = ++prayerRequestVersion;
  clearPrayerState();
  const wrap = document.getElementById("prayerTimes");
  wrap.innerHTML = '<div class="loader">جاري تحميل المواقيت...</div>';
  const nowParts = cityDateParts(Date.now(), cityTimezone());
  try {
    const data = await getTimings(nowParts.y, nowParts.m, nowParts.d);
    if (generation !== prayerRequestVersion) return;
    APP.tz = data.tz || cityTimezone();
    localStorage.setItem("tz", APP.tz);
    const entries = buildPrayerEntries(data.timings, APP.tz, nowParts.y, nowParts.m, nowParts.d);
    APP.prayerDate = cityDateKey(nowParts.y, nowParts.m, nowParts.d);
    APP.prayerInstants = entries;
    APP.currentPrayers = entries;
    APP.tomorrowFajr = null;
    APP._tomorrowLoading = false;
    renderPrayerCards(entries);
    scheduleAlarms();
    updateCountdown();
    // بعد العشاء لا توجد صلاة اليوم → نجلب مواقيت الغد لفجر الغد
    if (!entries.some(p => p.key !== "sunrise" && p.ts > Date.now())) await loadTomorrow();
  } catch (e) {
    if (generation !== prayerRequestVersion) return;
    clearPrayerState();
    wrap.innerHTML = '<div class="error-msg">⚠️ تعذّر تحميل المواقيت — تحقق من الاتصال</div>';
  }
}

// مواقيت الغد (تُجلب بعد العشاء وعند تغيّر اليوم)
async function loadTomorrow() {
  if (APP._tomorrowLoading || Date.now() < (APP._tomorrowRetryAt || 0)) return;
  if (APP.lat === null || APP.lng === null) return;
  const generation = prayerRequestVersion;
  APP._tomorrowLoading = true;
  const tz = cityTimezone();
  const nowParts = cityDateParts(Date.now(), tz);
  const tomorrow = new Date(Date.UTC(nowParts.y, nowParts.m - 1, nowParts.d) + 86400000);
  const ty = tomorrow.getUTCFullYear(), tm = tomorrow.getUTCMonth() + 1, td = tomorrow.getUTCDate();
  try {
    const data = await getTimings(ty, tm, td);
    if (generation !== prayerRequestVersion) return;
    const entries = buildPrayerEntries(data.timings, data.tz || tz, ty, tm, td);
    const fajr = entries.find(p => p.key === "fajr");
    APP.tomorrowFajr = fajr ? { ts: fajr.ts, time: fajr.time } : null;
    APP.tomorrowEntries = entries;
    if (APP.prayerInstants) renderPrayerCards(APP.prayerInstants);
    scheduleAlarms();
    updateCountdown();
  } catch (e) {
    if (generation !== prayerRequestVersion) return;
    APP._tomorrowRetryAt = Date.now() + 60_000;
    APP.tomorrowFajr = null;
    APP.tomorrowEntries = null;
    scheduleAlarms();
    updateCountdown();
  } finally {
    if (generation === prayerRequestVersion) APP._tomorrowLoading = false;
  }
}

// عند تغيّر يوم المدينة: نعيد جلب مواقيت اليوم الجديد
function checkPrayerDayRollover() {
  if (!APP.lat || !APP.lng) return;
  const p = cityDateParts(Date.now(), cityTimezone());
  const key = cityDateKey(p.y, p.m, p.d);
  if (APP.prayerDate && APP.prayerDate !== key && !APP._dayRolling) {
    APP._dayRolling = true;
    fetchPrayers().finally(() => { APP._dayRolling = false; });
  }
}

// مسح العدّاد والتنبيهات (تغيير المدينة أو فشل الجلب)
function clearPrayerState() {
  APP.currentPrayers = null;
  APP.prayerInstants = null;
  APP.prayerDate = null;
  APP.tomorrowFajr = null;
  APP.tomorrowEntries = null;
  APP._tomorrowLoading = false;
  APP._tomorrowRetryAt = 0;
  APP.alarmQueue = [];
  if (APP.alarmTimer) { clearTimeout(APP.alarmTimer); APP.alarmTimer = null; }
  const wrap = document.getElementById("countdownWrap");
  if (wrap) wrap.hidden = true;
  document.getElementById("countdownIdle").hidden = false;
  APP._paintedPrayer = "";
  const timerEl = document.getElementById("countdownTimer");
  if (timerEl) { timerEl.textContent = "--:--:--"; timerEl.classList.remove("urgent"); }
  const nameEl = document.getElementById("countdownName");
  if (nameEl) nameEl.textContent = "—";
}

function cleanTime(tStr) {
  if (!tStr) return "00:00";
  return String(tStr).split(" ")[0]; // takes "05:14" out of "05:14 (EET)"
}

function fmtTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "م" : "ص"}`;
}

// ════════════════════════════════════════════════════
//  DHIKR CARD
