// ═══════════════════════════════════════════════════════════════
//  إضافة المدن المصرية الكبرى الناقصة إلى js/cities_data.js
//  القائمة الأصلية جاءت من Wikidata وفيها 26 مدينة فقط، بلا الجيزة
//  ولا الزقازيق ولا بلبيس ولا المنصورة ولا عواصم المحافظات الكبرى.
//
//  الإحداثيات: مركز المدينة من OpenStreetMap/Nominatim (featureType=city)،
//  والمنطقة الزمنية لكل مدن مصر: Africa/Cairo.
//  الشكل: [الاسم العربي، الاسم الإنجليزي، خط العرض، خط الطول، المنطقة الزمنية]
//
//  التشغيل:  node tools/add_eg_cities.js   (لا يكرّر مدينة موجودة)
// ═══════════════════════════════════════════════════════════════
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "..", "js", "cities_data.js");

// [عربي، إنجليزي، خط العرض، خط الطول] — مرتبة تنازليًا بالسكان تقريبًا
const EG_CITIES = [
  ["الجيزة", "Giza", 29.9871, 31.2118],
  ["المنصورة", "Mansoura", 31.0376, 31.3865],
  ["المحلة الكبرى", "El Mahalla El Kubra", 30.9724, 31.1683],
  ["الزقازيق", "Zagazig", 30.5853, 31.5035],
  ["الفيوم", "Fayoum", 29.3074, 30.8400],
  ["أسيوط", "Asyut", 27.1833, 31.1854],
  ["الإسماعيلية", "Ismailia", 30.6044, 32.2771],
  ["بلبيس", "Bilbeis", 30.4188, 31.5646],
  ["سوهاج", "Sohag", 26.5477, 31.6993],
  ["المنيا", "Minya", 28.0893, 30.7571],
  ["بني سويف", "Beni Suef", 29.0730, 31.0983],
  ["الغردقة", "Hurghada", 27.2226, 33.8307],
  ["العريش", "El Arish", 31.1236, 33.7984],
  ["بنها", "Banha", 30.4625, 31.1841],
  ["كفر الشيخ", "Kafr El Sheikh", 31.1089, 30.9427],
  ["شبين الكوم", "Shibin El Kom", 30.5545, 31.0098],
  ["مرسى مطروح", "Marsa Matruh", 31.3529, 27.2395],
  ["شرم الشيخ", "Sharm El Sheikh", 27.8644, 34.2954]
];

const TZ = "Africa/Cairo";

const src = fs.readFileSync(FILE, "utf8");
const marker = "const WORLD_CITIES = ";
const start = src.indexOf(marker) + marker.length;
const end = src.indexOf(";\n", start);
if (start < marker.length || end < 0) throw new Error("WORLD_CITIES not found");
const data = JSON.parse(src.slice(start, end));

// تصحيح اسم دولة: ملديف ← المالديف
let countryFixed = 0;
if (data.MV && data.MV.a === "ملديف") {
  data.MV.a = "المالديف";
  countryFixed = 1;
}

const eg = data.EG.c;
const have = new Set(eg.map(r => r[1]));
let added = 0;
const log = [];
for (const [ar, en, lat, lon] of EG_CITIES) {
  if (have.has(en)) continue;                    // موجودة بالفعل
  if (eg.some(r => r[0] === ar)) continue;       // الاسم العربي مستخدم بالفعل
  eg.push([ar, en, Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4, TZ]);
  have.add(en);
  added++;
  log.push("+ " + ar + " / " + en);
}

fs.writeFileSync(FILE, src.slice(0, start) + JSON.stringify(data) + src.slice(end));
console.log("added: " + added + " (EG now " + eg.length + " cities), country labels fixed: " + countryFixed);
console.log(log.join("\n"));
