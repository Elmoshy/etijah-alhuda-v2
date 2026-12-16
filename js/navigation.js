// ════════════════════════════════════════════════════
//  NAVIGATION & ANIMATIONS
// ════════════════════════════════════════════════════
const PAGE_ORDER = ["home", "quran", "adhkar", "tasbih", "qibla", "calendar", "settings"];

function nav(page) {
  if (!PAGE_ORDER.includes(page)) return;
  const target = document.getElementById(`page-${page}`);
  if (target.classList.contains('active')) return;
  const current = document.querySelector('.page.active');
  const direction = Math.sign(PAGE_ORDER.indexOf(page) - PAGE_ORDER.indexOf(current?.id.slice(5)));
  document.querySelectorAll('.page').forEach(section => {
    section.hidden = section !== target;
    section.classList.toggle('active', section === target);
  });
  document.querySelectorAll('.ni').forEach(button => {
    const selected = button.id === `nav-${page}`;
    button.classList.toggle('active', selected);
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  document.body.dataset.screen = page;
  window.scrollTo(0, 0);
  if (page === 'quran') initQuranPage();
  if (page === 'adhkar') renderAdhkar();
  if (page === 'calendar') { renderCalendar(); renderCalInner(); }
  if (page === 'tasbih') renderTasbihPresets();
  if (page === 'settings') { updateSettingsDate(); restoreDSTUI(); restoreAlarmUI(); restoreHijriDisplay(); if (typeof renderAccentPicker === 'function') renderAccentPicker(); if (typeof renderStorageScreen === 'function') renderStorageScreen(); if (typeof renderInstallRow === 'function') renderInstallRow(); }
  if (page === 'home' && typeof renderDailyAyah === 'function') renderDailyAyah();
  HudaMotion.page(target, direction);
}

// ════════════════════════════════════════════════════
//  SWIPE GESTURES
// ════════════════════════════════════════════════════
let touchStartX = 0, touchStartY = 0;
document.addEventListener('touchstart', e => {
  touchStartX = e.changedTouches[0].screenX;
  touchStartY = e.changedTouches[0].screenY;
}, { passive: true });

document.addEventListener('touchend', e => {
  const touchEndX = e.changedTouches[0].screenX;
  const touchEndY = e.changedTouches[0].screenY;
  const xDiff = touchEndX - touchStartX;
  const yDiff = touchEndY - touchStartY;

  // Ignore if scrolling vertically more than horizontally
  if (Math.abs(yDiff) > Math.abs(xDiff) * 1.5) return;

  if (Math.abs(xDiff) > 70) {
    const activePg = document.querySelector('.page.active');
    if (!activePg) return;
    const pgId = activePg.id.replace('page-', '');

    // Internal Quran Tabs Swipe
    if (pgId === "quran" && document.getElementById("qp-main").style.display !== "none") {
      const tabs = ["mushaf", "juz", "browse", "audio"];
      const tIdx = tabs.indexOf(qtMode);
      if (xDiff < 0 && tIdx < tabs.length - 1) { switchQT(tabs[tIdx + 1]); return; }
      else if (xDiff > 0 && tIdx > 0) { switchQT(tabs[tIdx - 1]); return; }
    }

    // Quran Reader Swipe (Swipe Right to Go Back)
    if (pgId === "quran" && document.getElementById("qp-reader").style.display === "block") {
      if (xDiff > 100) { closeReader(); return; }
      return; // prevent main nav swipe while in reader
    }

    const idx = PAGE_ORDER.indexOf(pgId);
    if (idx === -1) return;

    if (xDiff < -70 && idx < PAGE_ORDER.length - 1) {
      nav(PAGE_ORDER[idx + 1], 'slide-left');
    } else if (xDiff > 70 && idx > 0) {
      nav(PAGE_ORDER[idx - 1], 'slide-right');
    }
  }
}, { passive: true });

// ════════════════════════════════════════════════════
//  THEME
// ════════════════════════════════════════════════════
function toggleTheme() {
  APP.theme = APP.theme === "dark" ? "light" : "dark";
  document.body.classList.toggle("light", APP.theme === "light");
  document.body.classList.toggle("dark", APP.theme === "dark");
  localStorage.setItem("theme", APP.theme);
}


// ════════════════════════════════════════════════════
//  اللمس مقابل لوحة المفاتيح: النقر بالإصبع لا يرسم إطار تركيز
//  (المستطيل الأزرق على زر التشغيل وغيره)، ولوحة المفاتيح تحتفظ بحلقة التمييز
// ════════════════════════════════════════════════════
(function () {
  const root = document.documentElement;
  const markTouch = () => root.classList.add("touch-ui");
  window.addEventListener("touchstart", markTouch, { passive: true, capture: true });
  window.addEventListener("pointerdown", e => { if (e.pointerType === "touch" || e.pointerType === "pen") markTouch(); }, { passive: true, capture: true });
  window.addEventListener("mousedown", markTouch, { passive: true, capture: true });
  window.addEventListener("keydown", e => {
    if (e.key === "Tab" || e.key === "Enter" || e.key === " " || e.key.indexOf("Arrow") === 0) root.classList.remove("touch-ui");
  }, true);
})();
