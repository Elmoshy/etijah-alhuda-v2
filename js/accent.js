// ════════════════════════════════════════════════════
//  ACCENT COLOURS — لون التمييز
// ════════════════════════════════════════════════════
// لكل لون متغيّراته في atelier.css (body[data-accent="…"])، ولونان:
// نسخة فاتحة للمظهر الفاتح ونسخة مضيئة للمظهر الداكن، حتى يبقى التباين مقروءًا.
// درجات الألوان الست. قيم swatch مأخوذة من palette.css نفسه
// (--ac لكل لون) حتى تعرض النقطة اللون الحقيقي الذي سيطبَّق.
const ACCENTS = [
  { id: "emerald", name: "زمردي", swatch: "#2f745b" },
  { id: "teal", name: "فيروزي", swatch: "#316772" },
  { id: "indigo", name: "نيلي", swatch: "#2e3c76" },
  { id: "plum", name: "أرجواني", swatch: "#62366d" },
  { id: "rose", name: "وردي", swatch: "#713342" },
  { id: "amber", name: "عنبري", swatch: "#77542c" }
];

function currentAccent() {
  const saved = (() => { try { return localStorage.getItem("accent"); } catch (e) { return null; } })();
  const id = saved || document.body.getAttribute("data-accent") || "emerald";
  return ACCENTS.some(a => a.id === id) ? id : "emerald";
}

function applyAccent(id, persist = true) {
  const accent = ACCENTS.find(a => a.id === id) || ACCENTS[0];
  document.body.setAttribute("data-accent", accent.id);
  if (persist) { try { localStorage.setItem("accent", accent.id); } catch (e) { } }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const hero = getComputedStyle(document.body).getPropertyValue("--hero1").trim();
    if (hero) meta.setAttribute("content", hero);
  }
  const label = document.getElementById("accentName");
  if (label) label.textContent = accent.name;
  document.querySelectorAll(".accent-swatch").forEach(button => {
    const on = button.dataset.accent === accent.id;
    button.classList.toggle("selected", on);
    button.setAttribute("aria-checked", on ? "true" : "false");
  });
}

function renderAccentPicker() {
  const row = document.getElementById("accentRow");
  if (!row) return;
  if (!row.childElementCount) {
    row.innerHTML = ACCENTS.map(a => `
      <button type="button" class="accent-swatch" role="radio" aria-checked="false"
        data-accent="${a.id}" style="--swatch:${a.swatch}"
        onclick="applyAccent('${a.id}')" title="${a.name}">
        <span class="accent-dot" aria-hidden="true"></span>
        <span class="accent-label">${a.name}</span>
      </button>`).join("");
  }
  applyAccent(currentAccent(), false);
}
