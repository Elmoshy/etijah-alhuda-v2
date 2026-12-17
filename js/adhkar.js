// ════════════════════════════════════════════════════
//  ADHKAR
// ════════════════════════════════════════════════════
const adhkarDigits = new Intl.NumberFormat('ar-EG', { useGrouping: false });
// عدّ عربي سليم: ١ ذكر واحد، ٢ ذكران، ٣–١٠ أذكار، ١١+ ذكرًا
function adhkarCount(n) {
  const num = adhkarDigits.format(n);
  if (n === 1) return 'ذكر واحد';
  if (n === 2) return 'ذكران';
  if (n >= 3 && n <= 10) return num + ' أذكار';
  return num + ' ذكرًا';
}
const ADHKAR_FA_ICONS = {
  morning: "fa-solid fa-sun",
  evening: "fa-solid fa-moon",
  sleep: "fa-solid fa-bed",
  prayer: "fa-solid fa-person-praying",
  dua: "fa-solid fa-hands-praying",
};

function renderAdhkar() {
  const wrap = document.getElementById("adhkarContent");
  if (wrap.dataset.loaded) return;
  wrap.dataset.loaded = "1";
  wrap.innerHTML = `<header class="chapter-heading"><div><p class="eyebrow">ورد اليوم والليلة</p><h1>الأذكار والأدعية</h1><p>اختر مجموعة للبدء.</p></div><i class="fa-solid fa-hands-praying" aria-hidden="true"></i></header>` +
    ADHKAR_CATS.map((cat, ci) => `
      <div class="adhkar-cat anim-item" style="animation-delay:${(ci % 10) * 0.05}s">
        <button type="button" class="adhkar-cat-hdr" onclick="toggleCat(${ci})" aria-expanded="false" aria-controls="al-${ci}">
          <span class="adhkar-cat-icon"><i class="${ADHKAR_FA_ICONS[cat.icon] || ADHKAR_FA_ICONS.dua}" aria-hidden="true"></i></span>
          <span class="adhkar-cat-text">
            <span class="adhkar-cat-title">${cat.title}</span>
            <span class="adhkar-cat-count">${adhkarCount(cat.items.length)}</span>
          </span>
          <span class="toggle-arrow" id="ta-${ci}"><i class="fa-solid fa-chevron-down"></i></span>
        </button>
        <div class="adhkar-list" id="al-${ci}" style="display:none">
          ${cat.items.map((item, ii) => `
            <div class="adhkar-item" id="adi-${ci}-${ii}">
              <div class="adhkar-text">${item.text}</div>
              <div class="adhkar-footer">
                <div class="adhkar-src"><i class="fa-solid fa-book-open-reader"></i> ${item.src}</div>
                ${item.count > 1 ? `<div class="counter-wrap"><button class="counter-btn" id="cnt-${ci}-${ii}" onclick="tapCount(${ci},${ii},${item.count})">٠ / ${adhkarDigits.format(item.count)}</button><button class="reset-btn" onclick="resetCount(${ci},${ii})"><i class="fa-solid fa-rotate-right"></i></button></div>` : ""}
              </div>
            </div>`).join("")}
        </div>
      </div>`).join("");
}
const _cntMap = {};
function toggleCat(i) {
  const list = document.getElementById("al-" + i), arrow = document.getElementById("ta-" + i);
  const hdr = arrow ? arrow.closest(".adhkar-cat-hdr") : null;
  const open = list.style.display !== "none";
  list.style.display = open ? "none" : "block";
  arrow.classList.toggle("open", !open);
  if (hdr) hdr.setAttribute("aria-expanded", open ? "false" : "true");
}
function tapCount(ci, ii, max) {
  const key = `${ci}-${ii}`;
  _cntMap[key] = (_cntMap[key] || 0) + 1;
  const btn = document.getElementById(`cnt-${ci}-${ii}`);
  if (_cntMap[key] >= max) {
    _cntMap[key] = max;
    btn.textContent = `${adhkarDigits.format(max)} / ${adhkarDigits.format(max)}`;
    btn.classList.add("done-btn");
    document.getElementById(`adi-${ci}-${ii}`).classList.add("done");
  } else { btn.textContent = `${adhkarDigits.format(_cntMap[key])} / ${adhkarDigits.format(max)}`; }
}
function resetCount(ci, ii) {
  const key = `${ci}-${ii}`;
  _cntMap[key] = 0;
  document.getElementById(`cnt-${ci}-${ii}`).textContent = `٠ / ${document.getElementById(`cnt-${ci}-${ii}`).textContent.split("/")[1]}`;
  document.getElementById(`cnt-${ci}-${ii}`).classList.remove("done-btn");
  document.getElementById(`adi-${ci}-${ii}`).classList.remove("done");
}
