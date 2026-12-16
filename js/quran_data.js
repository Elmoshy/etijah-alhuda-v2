// ════════════════════════════════════════════════════
//  QURAN DATA (local, offline)
// ════════════════════════════════════════════════════
// نص القرآن محفوظ داخل المستودع في js/quran-uthmani.js
// (نص تنزيل العثماني، رخصة CC BY 3.0 — انظر QURAN_TEXT.md)
// يُحمَّل مرة واحدة عند الحاجة ويبقى في الذاكرة. لا يوجد أي طلب شبكة لنص القرآن.

// البسملة تُؤخذ من نص السورة الأولى نفسها (١:١) حتى لا تختلف الحركات
const BASMALA_FALLBACK = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
let _basmala = null;
function quranBasmala() {
  if (_basmala) return _basmala;
  if (quranTextReady() && window.QURAN_TEXT["1"] && window.QURAN_TEXT["1"][0]) {
    _basmala = window.QURAN_TEXT["1"][0].trim();
    return _basmala;
  }
  return BASMALA_FALLBACK;
}
const TOTAL_AYAHS = 6236;
const TOTAL_PAGES = 604;
const TOTAL_JUZ = 30;

let _quranLoading = null;
let _quranRefs = null;
let _quranSurahStart = null;

function quranTextReady() {
  return typeof window.QURAN_TEXT === "object" && window.QURAN_TEXT !== null;
}

// يحمّل ملف النص مرة واحدة فقط (من نفس الموقع، ومخزَّن في الـ service worker)
function ensureQuranText() {
  if (quranTextReady()) return Promise.resolve(true);
  if (_quranLoading) return _quranLoading;
  _quranLoading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "js/quran-uthmani.js";
    s.async = true;
    s.onload = () => quranTextReady() ? resolve(true) : reject(new Error("quran text missing"));
    s.onerror = () => { _quranLoading = null; reject(new Error("quran text failed to load")); };
    document.head.appendChild(s);
  });
  return _quranLoading;
}

// فهرس موضع كل سورة (١-based) داخل تسلسل الآيات الكامل
function quranSurahStarts() {
  if (_quranSurahStart) return _quranSurahStart;
  const starts = [0];
  let acc = 0;
  for (let s = 1; s <= 114; s++) {
    starts.push(acc + 1);
    acc += window.QURAN_TEXT[String(s)].length;
  }
  _quranSurahStart = starts;
  return starts;
}

// [surah, ayah] لكل آية بترتيب المصحف
function quranRefs() {
  if (_quranRefs) return _quranRefs;
  const refs = [];
  for (let s = 1; s <= 114; s++) {
    const n = window.QURAN_TEXT[String(s)].length;
    for (let a = 1; a <= n; a++) refs.push([s, a]);
  }
  _quranRefs = refs;
  return refs;
}

function quranPosition(surah, ayah) {
  return quranSurahStarts()[surah] + (ayah - 1);
}

function quranSurahAyahs(n) {
  const raw = quranTextReady() ? window.QURAN_TEXT[String(n)] : null;
  if (!raw) return [];
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    let t = raw[i];
    // البسملة في أول السورة تُعرض كعنوان مستقل قبل السورة (كما في المصحف)،
    // والنص المخزَّن يبقى كما هو تمامًا.
    const b = quranBasmala();
    if (i === 0 && n !== 1 && n !== 9 && t.indexOf(b) === 0) {
      t = t.slice(b.length).trim();
    }
    out.push({ n: i + 1, text: t });
  }
  return out;
}

function quranJuzStart(j) {
  const ref = window.QURAN_JUZ_START[j - 1];
  return ref ? { surah: ref[0], ayah: ref[1] } : null;
}

function quranPageAyahs(p) {
  if (!quranTextReady()) return [];
  if (p < 1 || p > TOTAL_PAGES) return [];
  const refs = quranRefs();
  const start = quranPosition(window.QURAN_PAGE_START[p - 1][0], window.QURAN_PAGE_START[p - 1][1]);
  const end = p < TOTAL_PAGES
    ? quranPosition(window.QURAN_PAGE_START[p][0], window.QURAN_PAGE_START[p][1]) - 1
    : TOTAL_AYAHS;
  const out = [];
  for (let i = start; i <= end; i++) {
    const [s, a] = refs[i - 1];
    out.push({
      n: a,
      sNum: s,
      sName: (SURAHS.find(x => x.n === s) || {}).ar || "",
      text: quranSurahAyahs(s)[a - 1].text
    });
  }
  return out;
}
