// ═══════════════════════════════════════════════════════════════
//  تصحيح الأسماء العربية للمدن في js/cities_data.js
//  المشكلة: الأسماء العربية جاءت من وسوم Wikidata، فظهرت أحيانًا
//  حرفية (بالإنجليزية) أو ناقلة صوتيًا، أو اسمًا لكيان آخر غير المدينة
//  (نادٍ رياضي، ملعب، برلمان، جامعة، غواصة، خريطة…)، أو مع لاحقة إدارية
//  زائدة (مقاطعة/بلدية/إقليم/دائرة/معتمدية/لواء/مركز/مديرية).
//
//  التشغيل:  node tools/fix_ar_names.js
//  لا يغيّر إلا العمود الأول من كل صف (الاسم العربي). الأسماء الإنجليزية
//  والإحداثيات والمنطقة الزمنية والبنية تبقى كما هي.
// ═══════════════════════════════════════════════════════════════
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "..", "js", "cities_data.js");

// لاحقات إدارية تُحذف متى كان ما بعدها هو اسم المكان نفسه
const ADMIN_PREFIXES = [
  "مقاطعة ", "بلدية ", "إقليم ", "دائرة ", "معتمدية ", "لواء ",
  "مديرية ", "جماعة ", "مركز ", "محافظة ", "منطقة "
];

// تصحيحات صريحة: "كود الدولة|الاسم الإنجليزي": "الاسم العربي الصحيح"
const FIXES = {
  // أسماء جاءت حرفية بالإنجليزية
  "EC|Pasaje": "باساخي",
  "EC|La Troncal": "لا ترونكال",
  "EC|Rosa Zarate": "روزا ساراتي",
  "EC|Atuntaqui": "أتونتاكي",
  "EC|Machachi": "ماتشاتشي",
  "EC|Bahia de Caraquez": "باهيا دي كاراكيس",
  "EC|Calceta": "كالسيتا",
  "EC|Puerto Ayora": "بويرتو أيورا",
  "EC|Tosagua": "توساغوا",
  "EG|Suez": "السويس",
  "NG|Ogbomoso": "أوغبوموشو",

  // أسماء كيانات لا مدن (أندية، ملاعب، جامعات، سفن، صفحات ويكيبيديا)
  "AU|Southport": "ساوثبورت",
  "AU|Torquay": "توركي",
  "AT|Sankt Johann in Tirol": "سانت يوهان في تيرول",
  "BE|Brussels": "بروكسل",
  "RS|Brus": "بروس",
  "DE|Kaiserslautern": "كايزرسلاوترن",
  "GD|Saint David's": "سانت ديفيدز",
  "IR|Orumiyeh": "أرومية",
  "JP|Tsu": "تسو",
  "KZ|Alga": "ألغا",
  "NO|Os": "أوس",
  "NO|Strand": "ستراند",
  "NO|Bryne": "برينه",
  "NO|Faberg": "فابيرغ",
  "PA|Panama City": "بنما",
  "PT|Pacos de Ferreira": "باسوش دي فيريرا",
  "QA|Al Wakrah": "الوكرة",
  "RU|Kursk": "كورسك",
  "ZA|Stellenbosch": "ستيلينبوش",
  "GB|Westminster": "وستمنستر",
  "GB|Barnsley": "بارنسلي",
  "GB|Luton": "لوتون",
  "GB|Saint Helens": "سانت هيلينز",
  "GB|Southend": "ساوثند",
  "GB|Middlesbrough": "ميدلزبره",
  "GB|Blackpool": "بلاكبول",
  "GB|Rochdale": "روتشديل",
  "GB|Doncaster": "دونكاستر",
  "GB|Rotherham": "روثرهام",
  "GB|Gillingham": "غيلينغهام",
  "GB|Wembley": "ويمبلي",
  "GB|Southport": "ساوثبورت",
  "GB|Stockport": "ستوكبورت",
  "GB|Wolverhampton": "وولفرهامبتون",
  "GB|Swindon": "سويندون",
  "GB|Huddersfield": "هدرسفيلد",
  "GB|Blackburn": "بلاكبيرن",
  "GB|Wigan": "ويغان",
  "GB|Caerdydd": "كارديف",
  "GB|Abertawe": "سوانزي",

  // ترجمات خاطئة (كلمة عربية أخرى لا اسم المكان)
  "AL|Lac": "لاتش",
  "AT|Rum": "روم",
  "BN|Seria": "سيريا",
  "BG|Lom": "لوم",
  "BG|Sredets": "سريديتس",
  "IR|Bahar": "بهار",
  "MV|Male": "ماليه",
  "RU|Kurgan": "كورغان",
  "RU|Novorossiysk": "نوفوروسيسك",
  "RU|Stavropol": "ستافروبول",
  "RS|Ruma": "روما",
  "RS|Indija": "إنديجيا",
  "RS|Bor": "بور",
  "RS|Lebane": "ليباني",
  "RS|Lucani": "لوتشاني",
  "ZA|Brits": "بريتس",
  "ZA|Secunda": "سيكوندا",
  "TR|Van": "وان",
  "TR|Elazig": "إلازيغ",
  "TR|Alanya": "ألانيا",
  "TR|Usak": "أوشاك",
  "TR|Mezitli": "ميزيتلي",
  "JO|Sahab": "سحاب",
  "DZ|Sig": "سيق",
  "EG|Awsim": "أوسيم",
  "EG|Tala": "تلا",

  // مصر
  "EG|Kafr Saqr": "كفر صقر",
  "EG|Maghaghah": "مغاغة",

  // السعودية
  "SA|Tabuk": "تبوك",
  "SA|Buraydah": "بريدة",
  "SA|Al Khubar": "الخبر",
  "SA|Qara": "قارة",

  // الأردن والمغرب (اللاحقة الإدارية تُحذف)
  "JO|Amman": "عمّان",
  "JO|Busayra": "بصيرا",

  // الجزائر
  "DZ|Constantine": "قسنطينة",
  "DZ|Medea": "المدية",
  "DZ|Baraki": "براقي",
  "DZ|Mila": "ميلة",

  // تونس
  "TN|Ariana": "أريانة",
  "TN|Monastir": "المنستير",
  "TN|Carthage": "قرطاج",

  // تركيا
  "TR|Esenyurt": "إسنيورت",
  "TR|Cankaya": "تشانكايا",
  "TR|Kecioren": "كيتشيورن",
  "TR|Bagcilar": "باغجيلار",
  "TR|Umraniye": "أومرانية",
  "TR|Denizli": "دنيزلي",
  "TR|Etimesgut": "إتيمسغوت",
  "TR|Bornova": "بورنوفا",
  "TR|Avcilar": "أفجيلار",
  "TR|Gebze": "غبزة",
  "TR|Gungoren": "غونغورن",
  "TR|Sakarya": "ساكاريا",
  "TR|Tarsus": "طرسوس",
  "TR|Silivri": "سيليفري",
  "TR|Adiyaman": "أديامان",

  // إندونيسيا
  "ID|Jember": "جمبر",
  "ID|Banjar": "بنجار",
  "ID|Pematangsiantar": "بيماتانغسيانتار",

  // باكستان
  "PK|Gujranwala": "غوجرانوالا",
  "PK|Gujrat": "غوجرات",
  "PK|Sukkur": "سكّور",
  "PK|Muzaffargarh": "مظفرجاره",
  "PK|Ahmadpur East": "أحمدبور شرقي",
  "PK|Nowshera": "نوشيرا",
  "PK|Mingaora": "مينغورا",
  "PK|Jaranwala": "جارانوالا",
  "PK|Chakwal": "تشاكوال",
  "PK|Shekhupura": "شيخوبورا",
  "PK|Chiniot": "تشينيوت",
  "PK|Mandi Bahauddin": "ماندي بهاودين",
  "PK|Khuzdar": "خوزدار",
  "PK|Kohat": "كوهات",
  "PK|Muridke": "موريدكي",
  "PK|Gojra": "غوجرا",
  "PK|Wazirabad": "وزير آباد",
  "PK|Vihari": "فيهاري",
  "PK|Ghotki": "غوتكي",
  "PK|Swabi": "صوابي",
  "PK|Dera Ismail Khan": "ديرا إسماعيل خان",
  "PK|Dera Ghazi Khan": "ديرا غازي خان",
  "PK|Sargodha": "سرغودها",
  "PK|Bahawalpur": "بهاولبور",
  "PK|Larkana": "لاركانا",
  "PK|Nawabshah": "نوابشاه",
  "PK|Sahiwal": "ساهيوال",
  "PK|Jacobabad": "جاكوب آباد",
  "PK|Jhelum": "جيلام",
  "PK|Abbottabad": "أبوت آباد",
  "PK|Bahawalnagar": "بهاولنغر",
  "PK|Pakpattan": "باكباتان",

  // ألبانيا
  "AL|Kavaje": "كافاجا",

  // صربيا
  "RS|Titel": "تيتل",

  // بلغاريا
  "BG|Kardzhali": "كارجالي",
  "BG|Botevgrad": "بوتيفغراد",
  "BG|Elhovo": "إلهوفو",
  "BG|Stara Zagora": "ستارا زاغورا",
  "BG|Nova Zagora": "نوفا زاغورا",
  "BG|Chirpan": "تشيربان",
  "BG|Balchik": "بالتشيك",
  "BG|Peshtera": "بيشتيرا",
  "BG|Troyan": "ترويان",
  "BG|Levski": "ليفسكي",

  // إيران
  "IR|Baneh": "بانه",
  "IR|Sarta": "سارتا",
  "IR|Khorramshahr": "خرمشهر",
  "IR|Birjand": "بيرجند",

  // سريلانكا
  "LK|Mannar": "منار",

  // النمسا
  "AT|Leibnitz": "لايبنيتس",
  "AT|Baden": "بادن",
  "AT|Amstetten": "أمستيتن",
  "AT|Wolfsberg": "فولفسبرغ",

  // السويد والنرويج
  "SE|Boo": "بو",

  // جنوب أفريقيا
  "ZA|Port Shepstone": "بورت شيبستون",
  "ZA|Newcastle": "نيوكاسل",

  // روسيا
  "RU|Kirov": "كيروف",
  "RU|Khabarovsk": "خاباروفسك",
  "RU|Perm": "بيرم",
  "RU|Pskov": "بسكوف",

  // أيرلندا
  "IE|Lucan": "لوكا",
  "IE|Swords": "سوردز",
  "IE|Wexford": "ويكسفورد",
  "IE|Nenagh": "نينا",
  "IE|Cobh": "كوف",

  // تصادمات: اسمان عربيان متطابقان لمدينتين مختلفتين في بلد واحد
  "CN|Luzhou": "لوتشو",
  "KE|Kisii": "كيسي"
};

const src = fs.readFileSync(FILE, "utf8");
const marker = "const WORLD_CITIES = ";
const start = src.indexOf(marker) + marker.length;
const end = src.indexOf(";\n", start);
if (start < marker.length || end < 0) throw new Error("WORLD_CITIES not found");
const json = src.slice(start, end);
const data = JSON.parse(json);

let changed = 0;
const applied = new Set();
const log = [];
for (const cc in data) {
  for (const row of data[cc].c) {
    const key = cc + "|" + row[1];
    let next = null;
    if (Object.prototype.hasOwnProperty.call(FIXES, key)) {
      next = FIXES[key];
      applied.add(key);
    } else {
      for (const p of ADMIN_PREFIXES) {
        if (row[0].startsWith(p) && row[0].length > p.length + 1) {
          next = row[0].slice(p.length).trim();
          break;
        }
      }
    }
    if (next && next !== row[0]) {
      log.push(cc + ": " + row[0] + " → " + next + "  (" + row[1] + ")");
      row[0] = next;
      changed++;
    }
  }
}

const missing = Object.keys(FIXES).filter(k => !applied.has(k));
if (missing.length) {
  console.error("مفاتيح لم تُطابَق: " + JSON.stringify(missing));
  process.exit(1);
}

const out = src.slice(0, start) + JSON.stringify(data) + src.slice(end);
fs.writeFileSync(FILE, out);
console.log("changed rows: " + changed);
console.log(log.join("\n"));
