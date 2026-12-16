// ════════════════════════════════════════════════════
//  QIBLA — بوصلة حقيقية
//  الإبرة تشير إلى الشمال دائمًا، وعلامة القبلة وحدها هي
//  التي تدور مع الهاتف. يُدير المستخدم هاتفه حتى تنطبق
//  علامة القبلة على المؤشر الثابت أعلى الشاشة.
// ════════════════════════════════════════════════════
function initQibla() { }

const QIBLA = {
  bearing: null,     // زاوية القبلة من الشمال الحقيقي
  heading: 0,        // اتجاه أعلى الهاتف الآن
  smooth: null,      // زاوية ملساء للاتجاه
  tilt: 0,           // ميل الهاتف (0 = مسطح)
  lat: null, lng: null,
  listening: false,
  raf: null,
  hasHeading: false
};

function calcQibla(lat, lng) {
  const ML = 21.3891 * Math.PI / 180, MLg = 39.8579 * Math.PI / 180;
  const ul = lat * Math.PI / 180, ulg = lng * Math.PI / 180;
  const dLg = MLg - ulg;
  const y = Math.sin(dLg) * Math.cos(ML);
  const x = Math.cos(ul) * Math.sin(ML) - Math.sin(ul) * Math.cos(ML) * Math.cos(dLg);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

// ── الزاوية الأقصر بين اتجاهين (0..180) ──
function angleGap(a, b) {
  const d = Math.abs(((a - b) % 360 + 540) % 360 - 180);
  return d;
}

// ── تليس دائري حتى لا تقفز الإبرة عند عبور 360° ──
function smoothAngle(prev, next, k) {
  if (prev === null) return next;
  let diff = ((next - prev + 540) % 360) - 180;
  return (prev + diff * k + 360) % 360;
}

function needsOrientationPermission() {
  return typeof DeviceOrientationEvent !== "undefined" &&
    typeof DeviceOrientationEvent.requestPermission === "function";
}

async function askOrientationPermission() {
  if (!needsOrientationPermission()) return true;
  try {
    const res = await DeviceOrientationEvent.requestPermission();
    return res === "granted";
  } catch (e) {
    return false;
  }
}

async function findQibla() {
  const out = document.getElementById("qiblaResult");
  if (!navigator.geolocation) {
    out.innerHTML = "<p>⚠️ المتصفح لا يدعم تحديد الموقع</p>";
    return;
  }
  // إذن حساسات الاتجاه يُطلب من نفس لمسة المستخدم قبل أي انتظار
  const allowed = await askOrientationPermission();
  out.innerHTML = "<p style='color:var(--tx3)'>⏳ جاري تحديد الموقع...</p>";
  navigator.geolocation.getCurrentPosition(pos => {
    QIBLA.lat = pos.coords.latitude;
    QIBLA.lng = pos.coords.longitude;
    QIBLA.bearing = calcQibla(QIBLA.lat, QIBLA.lng);
    showCompass();
    if (!allowed) {
      setQiblaStatus("لا يسمح المتصفح بقراءة اتجاه الهاتف. اتجاه القبلة من مكانك هو <strong>" +
        Math.round(QIBLA.bearing) + "°</strong> من الشمال، والزاوية معروضة على البوصلة.");
    }
  }, () => {
    out.innerHTML = "<p>⚠️ تعذّر تحديد الموقع</p>";
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

function setQiblaStatus(html, aligned) {
  const box = document.getElementById("qiblaStatus");
  if (!box) return;
  box.innerHTML = html;
  box.classList.toggle("aligned", !!aligned);
}

function showCompass() {
  const result = document.getElementById("qiblaResult");
  if (result) result.style.display = "none";
  const wrap = document.getElementById("compassWrap");
  if (wrap) wrap.style.display = "block";
  startHeading();
  drawCompass();
  updateQiblaText();
}

// ── قراءة اتجاه الهاتف ──
function startHeading() {
  if (QIBLA.listening || !window.DeviceOrientationEvent) return;
  QIBLA.listening = true;
  window.addEventListener("deviceorientationabsolute", onOrientation, true);
  window.addEventListener("deviceorientation", onOrientation, true);
}

function onOrientation(e) {
  let heading = null;
  if (typeof e.webkitCompassHeading === "number" && !isNaN(e.webkitCompassHeading)) {
    // iOS: زاوية جاهزة من الشمال المغناطيسي
    heading = e.webkitCompassHeading;
  } else if (e.absolute === true && typeof e.alpha === "number") {
    // أندرويد: ألفا عكس عقارب الساعة
    heading = (360 - e.alpha) % 360;
    const sa = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    if (sa) heading = (heading + sa + 360) % 360;
  }
  if (heading === null) return;

  if (typeof e.beta === "number" && typeof e.gamma === "number") {
    QIBLA.tilt = Math.max(Math.abs(e.beta), Math.abs(e.gamma));
  }
  QIBLA.hasHeading = true;
  QIBLA.smooth = smoothAngle(QIBLA.smooth, heading, 0.28);
  QIBLA.heading = QIBLA.smooth;
  scheduleCompassDraw();
}

function scheduleCompassDraw() {
  if (QIBLA.raf) return;
  QIBLA.raf = requestAnimationFrame(() => {
    QIBLA.raf = null;
    drawCompass();
    updateQiblaText();
  });
}

// ── ألوان البوصلة من لوحة لون التمييز ──
function compassColors() {
  const cs = getComputedStyle(document.body);
  const v = n => (cs.getPropertyValue(n) || "").trim();
  return {
    ac: v("--ac") || "#2f745b",
    ac2: v("--ac2") || "#245c47",
    ink: v("--paper-ink") || "#1c2b26",
    mut: v("--tx3") || "#536f65",
    line: v("--bd") || "#cfe0da",
    face: v("--sf") || "#fff"
  };
}

function drawCompass() {
  const canvas = document.getElementById("compassCanvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const size = canvas.clientWidth || 330;
  if (canvas.width !== Math.round(size * dpr)) {
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const c = compassColors();
  const cx = size / 2, cy = size / 2, R = size / 2 - 12;
  const heading = QIBLA.heading || 0;
  const bearing = QIBLA.bearing || 0;
  const gap = angleGap(heading, bearing);
  const aligned = gap <= 6;

  // قرص دوّار: كل ما فيه يدور عكس اتجاه الهاتف
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-heading * Math.PI / 180);

  // حلقة خارجية
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.strokeStyle = aligned ? c.ac : c.line;
  ctx.lineWidth = aligned ? 3 : 1.5;
  ctx.stroke();

  // علامات الدرجات
  for (let deg = 0; deg < 360; deg += 15) {
    const a = (deg - 90) * Math.PI / 180;
    const major = deg % 45 === 0;
    const r1 = R - (major ? 16 : 9);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * (R - 3), Math.sin(a) * (R - 3));
    ctx.strokeStyle = deg === 0 ? c.ac : c.line;
    ctx.lineWidth = major ? 2 : 1;
    ctx.stroke();
  }

  // الجهات
  const dirs = [["ش", 0], ["شرق", 90], ["ج", 180], ["غرب", 270]];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  dirs.forEach(([label, deg]) => {
    const a = (deg - 90) * Math.PI / 180;
    const r = R - 34;
    ctx.save();
    ctx.translate(Math.cos(a) * r, Math.sin(a) * r);
    ctx.rotate((deg) * Math.PI / 180);
    ctx.fillStyle = deg === 0 ? c.ac2 : c.mut;
    ctx.font = `700 ${label.length > 1 ? 11 : 14}px 'Huda Sans', Tahoma, sans-serif`;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  });

  // إبرة الشمال: ثابتة على 0° من القرص، فتشير إلى الشمال الحقيقي
  const needleLen = R - 44;
  ctx.beginPath();
  ctx.moveTo(0, -needleLen);
  ctx.lineTo(-7, 0);
  ctx.lineTo(7, 0);
  ctx.closePath();
  ctx.fillStyle = c.ac;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, needleLen * .72);
  ctx.lineTo(-7, 0);
  ctx.lineTo(7, 0);
  ctx.closePath();
  ctx.fillStyle = c.line;
  ctx.fill();
  // رأس الإبرة (شمال)
  ctx.beginPath();
  ctx.arc(0, -needleLen, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = c.ac2;
  ctx.fill();

  // علامة القبلة: تدور مع الهاتف
  const ba = (bearing - 90) * Math.PI / 180;
  const mr = R - 46;
  const mx = Math.cos(ba) * mr, my = Math.sin(ba) * mr;
  ctx.beginPath();
  ctx.arc(mx, my, 17, 0, Math.PI * 2);
  ctx.fillStyle = c.ac2;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx, my, 17, 0, Math.PI * 2);
  ctx.strokeStyle = c.face;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate((bearing) * Math.PI / 180);
  ctx.fillStyle = c.face;
  ctx.font = "15px 'Huda Sans', Tahoma, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🕋", 0, 1);
  ctx.restore();

  ctx.restore();

  // المؤشر الثابت: اتجاه نظرك الآن (أعلى الشاشة)
  ctx.beginPath();
  ctx.moveTo(cx, cy - R + 2);
  ctx.lineTo(cx - 8, cy - R + 15);
  ctx.lineTo(cx + 8, cy - R + 15);
  ctx.closePath();
  ctx.fillStyle = c.ac;
  ctx.fill();

  // المحور
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = c.ac;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = c.face;
  ctx.fill();
}

function updateQiblaText() {
  const box = document.getElementById("qiblaStatus");
  if (!box || QIBLA.bearing === null) return;
  const bearing = Math.round(QIBLA.bearing);
  const gap = angleGap(QIBLA.heading, QIBLA.bearing);
  const aligned = gap <= 6;
  const heading = Math.round(QIBLA.heading);
  const flat = QIBLA.tilt > 40;

  let lead;
  if (!QIBLA.hasHeading) {
    lead = "المتصفح لا يرسل اتجاه الهاتف. اتجاه القبلة من مكانك <strong>" + bearing +
      "°</strong> من الشمال؛ استخدم البوصلة بالأسفل أو بوصلة الهاتف.";
  } else if (aligned) {
    lead = "<span class='qibla-alert'>✅ أنت تواجه القبلة الآن</span>";
  } else {
    const dir = ((bearing - heading + 540) % 360) - 180;
    lead = dir > 0
      ? "أدِر الهاتف <strong>" + Math.round(gap) + "°</strong> إلى اليمين حتى تنطبق علامة الكعبة على المؤشر."
      : "أدِر الهاتف <strong>" + Math.round(gap) + "°</strong> إلى اليسار حتى تنطبق علامة الكعبة على المؤشر.";
  }

  const rows = [
    lead,
    flat ? "<span class='qibla-hint'>أمسك الهاتف أفقيًا (الشاشة إلى الأعلى) لقراءة أدق.</span>" : "",
    "<span class='qibla-hint'>الإبرة تشير إلى الشمال، وعلامة 🕋 تدور مع هاتفك. إذا تحرّكت الإبرة وحدها بلا ثبات، حرّك الهاتف على شكل ٨ لمعايرة البوصلة.</span>",
    "<span class='qibla-hint'>اتجاه القبلة: <b>" + bearing + "°</b> من الشمال · اتجاه هاتفك: <b>" +
      (QIBLA.hasHeading ? heading + "°" : "—") + "</b> · موقعك: " +
      QIBLA.lat.toFixed(3) + "، " + QIBLA.lng.toFixed(3) + "</span>"
  ].filter(Boolean);

  box.innerHTML = rows.join("");
  box.classList.toggle("aligned", aligned);
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && QIBLA.bearing !== null) scheduleCompassDraw();
});
window.addEventListener("resize", () => {
  if (QIBLA.bearing !== null) scheduleCompassDraw();
});
