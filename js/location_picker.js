// ════════════════════════════════════════════════════
//  LOCATION PICKER — اختيار الدولة والمدينة
// ════════════════════════════════════════════════════
// الدولة والمدينة تُعرضان كنصّ عادي بلا أسهم. الضغط على النص يفتح منتقيًا
// (ورقة سفلية على الهاتف، نافذة وسطية على الشاشات الكبيرة) مع بحث بالاسم.
const PICKER = { kind: "country", items: [], focusBack: null, options: [], selected: null, onPick: null, title: "" };

// تطبيع عربي للبحث: إزالة التشكيل وتوحيد الألف والياء والتاء المربوطة
function pickerNormalize(value) {
  return String(value || "")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim()
    .toLowerCase();
}

function pickerCountries() {
  return Object.keys(WORLD_CITIES).map(code => WORLD_CITIES[code].a);
}

function pickerCities(country) {
  const code = countryCodeFor(country);
  return citiesOfCountry(code).map(row => row[0]);
}

function pickerLabelFor(name) {
  const code = countryCodeFor(name);
  if (code && WORLD_CITIES[code]) return WORLD_CITIES[code].e;
  return "";
}

// الاسم الإنجليزي للمدينة (يُعرض بجانب العربي في القائمة)
function cityLabelEn(country, cityName) {
  const row = cityEntry(countryCodeFor(country), cityName);
  return row ? row[1] : "";
}

// منتقٍ عام للخيارات: نفس الورقة السفلية، بلا أي قائمة منسدلة أصلية
function openOptionPicker(opts) {
  const options = (opts && opts.options) || [];
  PICKER.kind = "options";
  PICKER.options = options;
  PICKER.selected = opts ? opts.selected : null;
  PICKER.onPick = (opts && opts.onPick) || null;
  PICKER.title = (opts && opts.title) || "اختر";
  PICKER.focusBack = document.activeElement;
  const overlay = document.getElementById("pickerOverlay");
  const title = document.getElementById("pickerTitle");
  const search = document.getElementById("pickerSearch");
  const searchWrap = document.querySelector(".picker-search");
  if (!overlay || !title) return;
  title.textContent = PICKER.title;
  if (search) search.value = "";
  if (searchWrap) searchWrap.hidden = options.length <= 8;
  renderPickerList("");
  overlay.hidden = false;
  document.body.classList.add("picker-open");
  requestAnimationFrame(() => {
    overlay.classList.add("open");
    if (searchWrap && !searchWrap.hidden && search && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) search.focus({ preventScroll: true });
  });
}

function openLocationPicker(kind) {
  if (kind === "city" && !APP.country) kind = "country";
  PICKER.kind = kind;
  PICKER.items = kind === "country" ? pickerCountries() : pickerCities(APP.country);
  PICKER.focusBack = document.activeElement;
  const overlay = document.getElementById("pickerOverlay");
  const title = document.getElementById("pickerTitle");
  const search = document.getElementById("pickerSearch");
  if (!overlay) return;
  title.textContent = kind === "country" ? "اختر الدولة" : "اختر المدينة" + (APP.country ? " · " + APP.country : "");
  search.value = "";
  const searchWrap = document.querySelector(".picker-search");
  if (searchWrap) searchWrap.hidden = false;
  PICKER.options = [];
  PICKER.onPick = null;
  renderPickerList("");
  overlay.hidden = false;
  document.body.classList.add("picker-open");
  requestAnimationFrame(() => {
    overlay.classList.add("open");
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) search.focus({ preventScroll: true });
  });
}

function renderPickerList(query) {
  const list = document.getElementById("pickerList");
  if (!list) return;
  const q = pickerNormalize(query);
  if (PICKER.kind === "options") {
    const opts = PICKER.options.filter(o => !q || pickerNormalize(o.label).includes(q));
    if (!opts.length) { list.innerHTML = `<div class="picker-empty">لا يوجد خيار مطابق</div>`; return; }
    list.innerHTML = opts.map(o => `
      <button type="button" class="picker-item${Number(o.value) === Number(PICKER.selected) ? " selected" : ""}" role="option"
        aria-selected="${Number(o.value) === Number(PICKER.selected) ? "true" : "false"}" data-value="${o.value}">
        <span class="picker-item-name">${o.label}</span>
        <span class="picker-item-meta"></span>
        ${Number(o.value) === Number(PICKER.selected) ? '<i class="fa-solid fa-check" aria-hidden="true"></i>' : ""}
      </button>`).join("");
    list.querySelectorAll(".picker-item").forEach(button => {
      button.addEventListener("click", () => {
        const value = button.dataset.value;
        PICKER.selected = value;
        const cb = PICKER.onPick;
        PICKER.onPick = null;
        closeLocationPicker();
        if (cb) cb(value);
      });
    });
    return;
  }
  const selected = PICKER.kind === "country" ? APP.country : APP.city;
  const items = PICKER.items.filter(name => {
    if (!q) return true;
    const latin = PICKER.kind === "country" ? pickerLabelFor(name) : cityLabelEn(APP.country, name);
    return pickerNormalize(name).includes(q) || pickerNormalize(latin).includes(q);
  });
  if (!items.length) {
    list.innerHTML = `<div class="picker-empty">لا يوجد اسم مطابق</div>`;
    return;
  }
  list.innerHTML = items.map((name, i) => `
    <button type="button" class="picker-item${name === selected ? " selected" : ""}" role="option"
      aria-selected="${name === selected ? "true" : "false"}" data-name="${name}" data-index="${i}">
      <span class="picker-item-name">${name}</span>
      <span class="picker-item-meta">${PICKER.kind === "country" ? pickerLabelFor(name) : cityLabelEn(APP.country, name)}</span>
      ${name === selected ? '<i class="fa-solid fa-check" aria-hidden="true"></i>' : ""}
    </button>`).join("");
  list.querySelectorAll(".picker-item").forEach(button => {
    button.addEventListener("click", () => {
      const name = button.dataset.name;
      if (PICKER.kind === "country") {
        onCountryChange(name);
        openLocationPicker("city");
      } else {
        onCityChange(name);
        closeLocationPicker();
      }
    });
  });
}

function filterPicker(query) {
  renderPickerList(query);
}

function closeLocationPicker() {
  const overlay = document.getElementById("pickerOverlay");
  if (!overlay || overlay.hidden) return;
  overlay.classList.remove("open");
  document.body.classList.remove("picker-open");
  const hide = () => { overlay.hidden = true; };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) hide();
  else setTimeout(hide, 180);
  const back = PICKER.focusBack;
  PICKER.focusBack = null;
  if (back && back.focus) back.focus({ preventScroll: true });
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeLocationPicker();
});
