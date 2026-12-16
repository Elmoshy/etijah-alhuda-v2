// ═══════════════════════════════════════════════════════════════
//  PRAYER AUTHORITIES — الجهة التي تعتمدها كل دولة في مواقيت الصلاة
//  المصدر الأساسي: Mihrab API (https://mihrab-api.elghamri.se) الذي يعيد
//  جداول الجهات المنشورة نفسها لكل بلد، مع قائمة الدول لكل جهة في /v1/methods.
//  الاحتياطي: AlAdhan API (https://aladhan.com/prayer-times-api) برقم الطريقة.
//  التوثيق الكامل للمصادر في PRAYER_AUTHORITIES.md
// ═══════════════════════════════════════════════════════════════

// الجهات التي تعيد جداولها الرسمية عبر Mihrab: كود الدولة ← معرّف الجهة
const MIHRAB_BY_COUNTRY = {
  EG: "egypt", SA: "saudi", TR: "turkiyetakvimi", AE: "uae", KW: "kuwait", QA: "qatar",
  JO: "jordan", PS: "jordan", MA: "morocco", DZ: "algeria", TN: "tunisia", ID: "indonesia",
  PK: "banuri", GB: "wifaq", IE: "wifaq", JE: "wifaq", BN: "brunei", KZ: "kazakhstan",
  AL: "albania", XK: "albania", MK: "albania", ME: "albania", RS: "albania", BG: "bulgaria",
  IR: "tehran", NO: "norway", MV: "maldives", OM: "oman", LK: "srilanka", AT: "iggo",
  ZA: "mjc", SE: "sweden", RU: "cdum"
};

// الأسماء العربية للجهات ومصدر كل واحدة
const AUTHORITY_INFO = {
  egypt: { ar: "الهيئة المصرية العامة للمساحة", src: "https://mihrab-api.elghamri.se/v1/methods" },
  saudi: { ar: "تقويم أم القرى — مكة المكرمة", src: "https://mihrab-api.elghamri.se/v1/methods" },
  turkiyetakvimi: { ar: "رئاسة الشؤون الدينية التركية (ديانت)", src: "https://mihrab-api.elghamri.se/v1/methods" },
  uae: { ar: "الهيئة العامة للشؤون الإسلامية والأوقاف — الإمارات", src: "https://mihrab-api.elghamri.se/v1/methods" },
  kuwait: { ar: "وزارة الأوقاف والشؤون الإسلامية — الكويت", src: "https://mihrab-api.elghamri.se/v1/methods" },
  qatar: { ar: "دار التقويم القطري", src: "https://mihrab-api.elghamri.se/v1/methods" },
  jordan: { ar: "وزارة الأوقاف والمقدسات الإسلامية — الأردن", src: "https://mihrab-api.elghamri.se/v1/methods" },
  morocco: { ar: "وزارة الأوقاف والشؤون الإسلامية — المغرب", src: "https://mihrab-api.elghamri.se/v1/methods" },
  algeria: { ar: "وزارة الشؤون الدينية والأوقاف — الجزائر", src: "https://mihrab-api.elghamri.se/v1/methods" },
  tunisia: { ar: "المعهد الوطني للرصد الجوي — تونس", src: "https://mihrab-api.elghamri.se/v1/methods" },
  indonesia: { ar: "وزارة الشؤون الدينية — إندونيسيا (Kemenag)", src: "https://mihrab-api.elghamri.se/v1/methods" },
  banuri: { ar: "جامعة العلوم الإسلامية — كراتشي (بنوري تاون)", src: "https://mihrab-api.elghamri.se/v1/methods" },
  wifaq: { ar: "وفاق العلماء — بريطانيا", src: "https://mihrab-api.elghamri.se/v1/methods" },
  brunei: { ar: "وزارة الشؤون الدينية — بروناي", src: "https://mihrab-api.elghamri.se/v1/methods" },
  kazakhstan: { ar: "الإدارة الدينية لمسلمي كازاخستان", src: "https://mihrab-api.elghamri.se/v1/methods" },
  albania: { ar: "المشيخة الإسلامية في ألبانيا (KMSH)", src: "https://mihrab-api.elghamri.se/v1/methods" },
  bulgaria: { ar: "المفتي العام — بلغاريا", src: "https://mihrab-api.elghamri.se/v1/methods" },
  tehran: { ar: "معهد الجيوفيزياء — جامعة طهران", src: "https://mihrab-api.elghamri.se/v1/methods" },
  norway: { ar: "المجلس الإسلامي النرويجي", src: "https://mihrab-api.elghamri.se/v1/methods" },
  maldives: { ar: "وزارة الشؤون الإسلامية — المالديف", src: "https://mihrab-api.elghamri.se/v1/methods" },
  oman: { ar: "وزارة الأوقاف والشؤون الدينية — عُمان", src: "https://mihrab-api.elghamri.se/v1/methods" },
  srilanka: { ar: "جمعية علماء سريلانكا (ACJU)", src: "https://mihrab-api.elghamri.se/v1/methods" },
  iggo: { ar: "المجتمع الإسلامي في النمسا (IGGÖ)", src: "https://mihrab-api.elghamri.se/v1/methods" },
  mjc: { ar: "المجلس القضائي الإسلامي — جنوب أفريقيا", src: "https://mihrab-api.elghamri.se/v1/methods" },
  sweden: { ar: "الاتحاد الإسلامي السويدي", src: "https://mihrab-api.elghamri.se/v1/methods" },
  cdum: { ar: "الإدارة الدينية المركزية لمسلمي روسيا", src: "https://mihrab-api.elghamri.se/v1/methods" }
};

// طرق AlAdhan الاحتياطية (بالأرقام) لمن لا جهة منشورة له في Mihrab
const ALADHAN_METHODS = {
  1: { ar: "جامعة العلوم الإسلامية — كراتشي", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  2: { ar: "الجمعية الإسلامية لأمريكا الشمالية (ISNA)", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  3: { ar: "رابطة العالم الإسلامي (MWL)", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  4: { ar: "تقويم أم القرى — مكة المكرمة", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  5: { ar: "الهيئة المصرية العامة للمساحة", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  8: { ar: "منطقة الخليج", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  9: { ar: "وزارة الأوقاف — الكويت", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  10: { ar: "دار التقويم القطري", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  11: { ar: "مجلس علماء الإسلام — سنغافورة", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  12: { ar: "اتحاد المنظمات الإسلامية في فرنسا", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  13: { ar: "رئاسة الشؤون الدينية التركية (ديانت)", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  15: { ar: "لجنة رؤية الهلال العالمية", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  17: { ar: "إدارة الشؤون الإسلامية الماليزية (JAKIM)", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  18: { ar: "تونس", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  19: { ar: "الجزائر", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  20: { ar: "وزارة الشؤون الدينية — إندونيسيا", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  21: { ar: "وزارة الأوقاف — المغرب", src: "https://aladhan.com/prayer-times-api#GetMethods" },
  23: { ar: "وزارة الأوقاف — الأردن", src: "https://aladhan.com/prayer-times-api#GetMethods" }
};

// الطريقة الاحتياطية حسب الدولة (عند تعذّر مصدر الجهة)
const ALADHAN_METHOD_BY_COUNTRY = {
  US: 2, CA: 2, MX: 2, IN: 1, BD: 1, AF: 1, NP: 1, MM: 1, LK: 1, MY: 17, SG: 11,
  FR: 12, TR: 13, EG: 5, SA: 4, AE: 8, KW: 9, QA: 10, BH: 8, OM: 8, YE: 8,
  JO: 23, PS: 23, MA: 21, DZ: 19, TN: 18, ID: 20, BN: 11, IR: 7,
  PK: 1, GB: 15, IE: 15, AU: 15, NZ: 15, ZA: 15
};
const ALADHAN_DEFAULT_METHOD = 3;   // رابطة العالم الإسلامي

// ═══════════════════════════════════════════════════════════════
//  التقويم الهجري — لكل دولة جهتها التي تُعلن بداية الشهر الهجري
//  الأساس الذي يحوّل به المتصفح التاريخ: تقويم أم القرى
//  (Intl islamic-umalqura). والفارق هنا بالأيام عن أم القرى لكل دولة،
//  مع الجهة التي أعلنته.
//  المعايرة: إعلانات غرة شهر رجب 1448هـ (ديسمبر 2026م) من الجهة المذكورة،
//  حيث أعلنت الجهات التالية ١ رجب يوم الخميس ١٠ ديسمبر 2026م (مثل أم القرى):
//  السعودية، مصر، إندونيسيا، تركيا، الإمارات، الكويت، قطر، فلسطين، تونس.
//  وأعلنت الجهات التالية ١ رجب يوم الجمعة ١١ ديسمبر 2026م (يومًا بعد أم القرى):
//  باكستان، المغرب، عُمان، الأردن، ماليزيا، جنوب أفريقيا.
//  ما لم يُذكر هنا يبقى على أم القرى لأن الجهة لم يتأكد إعلانها من مصدر موثوق.
//  ملاحظة: الفارق ليس ثابتًا أبدًا لأن كل جهة تُعلن كل شهر برؤيتها،
//  فتُراجَع هذه القيم مع كل إعلان شهري جديد.
// ═══════════════════════════════════════════════════════════════
const HIJRI_CALENDAR = {
  SA: { d: 0, by: "تقويم أم القرى — مكة المكرمة", src: "https://www.ummulqura.org.sa/" },
  EG: { d: 0, by: "دار الإفتاء المصرية", note: "بيان رؤية هلال رجب 1448: الخميس ١٠ ديسمبر 2026", src: "https://www.dar-alifta.org/ar" },
  ID: { d: 0, by: "وزارة الشؤون الدينية — إندونيسيا (Kemenag)", note: "Kalender Hijriah Indonesia: ١ رجب ١٤٤٨ الخميس ١٠ ديسمبر ٢٠٢٦", src: "https://sihat.kemenag.go.id/kalender-hijriah" },
  TR: { d: 0, by: "رئاسة الشؤون الدينية التركية (ديانت)", note: "١ رجب ١٤٤٨ الخميس ١٠ ديسمبر ٢٠٢٦" },
  AE: { d: 0, by: "الهيئة العامة للشؤون الإسلامية والأوقاف — الإمارات", note: "بداية رجب ١٤٤٨ الخميس ١٠ ديسمبر ٢٠٢٦" },
  KW: { d: 0, by: "مركز العجيري العلمي — الكويت", note: "١ رجب ١٤٤٨ الخميس ١٠ ديسمبر ٢٠٢٦" },
  QA: { d: 0, by: "دار التقويم القطري", note: "١ رجب ١٤٤٨ الخميس ١٠ ديسمبر ٢٠٢٦" },
  PS: { d: 0, by: "المفتي العام للقدس والديار الفلسطينية", note: "١ رجب ١٤٤٨ الخميس ١٠ ديسمبر ٢٠٢٦" },
  TN: { d: 0, by: "مفتي الجمهورية التونسية", note: "١ رجب ١٤٤٨ الخميس ١٠ ديسمبر ٢٠٢٦" },
  PK: { d: -1, by: "لجنة رؤية الهلال المركزية — باكستان", note: "١ رجب ١٤٤٨ الجمعة ١١ ديسمبر ٢٠٢٦" },
  MA: { d: -1, by: "وزارة الأوقاف والشؤون الإسلامية — المغرب", note: "فاتح رجب ١٤٤٨ الجمعة ١١ ديسمبر ٢٠٢٦", src: "https://www.habous.gov.ma/" },
  OM: { d: -1, by: "وزارة الأوقاف والشؤون الدينية — عُمان", note: "غرة رجب ١٤٤٨ الجمعة ١١ ديسمبر ٢٠٢٦" },
  JO: { d: -1, by: "مفتي المملكة الأردنية الهاشمية", note: "غرة رجب ١٤٤٨ الجمعة ١١ ديسمبر ٢٠٢٦" },
  MY: { d: -1, by: "إدارة الشؤون الإسلامية الماليزية (JAKIM)", note: "١ رجب ١٤٤٨ الجمعة ١١ ديسمبر ٢٠٢٦" },
  ZA: { d: -1, by: "مجلس علماء جنوب أفريقيا (UUCSA) / المجلس القضائي الإسلامي", note: "١ رجب ١٤٤٨ الجمعة ١١ ديسمبر ٢٠٢٦" }
};

// فوارق التقويم الهجري حسب كود الدولة (بالأيام عن أم القرى)
const HIJRI_ADJUST_BY_COUNTRY = {};
for (const _cc in HIJRI_CALENDAR) HIJRI_ADJUST_BY_COUNTRY[_cc] = HIJRI_CALENDAR[_cc].d;

function countryCodeFor(countryName) {
  if (!countryName) return "";
  if (typeof WORLD_CITIES !== "undefined" && WORLD_CITIES[countryName]) return countryName;
  if (typeof countryCodeByName === "function") return countryCodeByName(countryName);
  return "";
}

// الجهة المسؤولة عن مواقيت الدولة: من Mihrab إن وُجدت، وإلا طريقة AlAdhan
function authorityFor(countryName) {
  const code = countryCodeFor(countryName) || APP.countryCode || "";
  const slug = MIHRAB_BY_COUNTRY[code];
  if (slug && AUTHORITY_INFO[slug]) {
    return {
      code: code,
      slug: slug,
      name: AUTHORITY_INFO[slug].ar,
      source: AUTHORITY_INFO[slug].src,
      method: ALADHAN_METHOD_BY_COUNTRY[code] || ALADHAN_DEFAULT_METHOD,
      kind: "mihrab"
    };
  }
  const method = ALADHAN_METHOD_BY_COUNTRY[code] || ALADHAN_DEFAULT_METHOD;
  const info = ALADHAN_METHODS[method] || ALADHAN_METHODS[ALADHAN_DEFAULT_METHOD];
  return {
    code: code,
    slug: null,
    name: info.ar,
    source: info.src,
    method: method,
    kind: "aladhan"
  };
}

function hijriAdjustFor(countryName) {
  const code = countryCodeFor(countryName) || APP.countryCode || "";
  return HIJRI_ADJUST_BY_COUNTRY[code] || 0;
}

// جهة التقويم الهجري لدولة معيّنة (أو أم القرى إن لم تُعاير)
function hijriCalendarFor(countryName) {
  const code = countryCodeFor(countryName) || APP.countryCode || "";
  return HIJRI_CALENDAR[code] || { d: 0, by: "تقويم أم القرى — مكة المكرمة", src: "https://www.ummulqura.org.sa/" };
}

// الفارق المطبَّق فعليًا: تعديل المستخدم اليدوي إن وُجد، وإلا تقويم الدولة
function effectiveHijriOffset() {
  if (typeof APP === "undefined") return 0;
  if (APP.hijriManual) return APP.hijriOffset || 0;
  return hijriAdjustFor(APP.country || APP.countryCode || "");
}

// نص يوضح مصدر التاريخ الهجري المعروض
function hijriOffsetLabel() {
  if (typeof APP !== "undefined" && APP.hijriManual) {
    const o = APP.hijriOffset || 0;
    return "يدوي " + (o > 0 ? "+" : "") + o + " يوم";
  }
  return "تلقائي — " + hijriCalendarFor((typeof APP !== "undefined" ? APP.country || APP.countryCode : "") || "").by;
}
