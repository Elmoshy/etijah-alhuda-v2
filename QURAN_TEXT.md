# نص القرآن الكريم في هذا المستودع

## المصدر

نص القرآن الكامل محفوظ داخل المستودع في الملف:

```
js/quran-uthmani.js
```

وهو **نسخة حرفية غير معدَّلة** من نص تنزيل العثماني:

- **المصدر:** Tanzil Project — <https://tanzil.net/download/>
- **الإصدار:** Tanzil Quran Text (Uthmani, Version 1.1)
- **الرخصة:** Creative Commons Attribution 3.0
- **شروط الاستخدام (من المصدر):** يُسمح بنسخ النص وتوزيعه حرفيًا، ولا يُسمح بتغييره. يجب ذكر المصدر (Tanzil Project) مع رابط إلى tanzil.net، وإبقاء إشعار حقوق النشر في كل نسخة.

إشعار حقوق النشر الكامل مضمَّن كما هو في رأس الملف `js/quran-uthmani.js`، وهو أيضًا مكرَّر في هذا المستند أدناه.

الملف يحتوي كذلك على:

- `window.QURAN_TEXT` — الآيات، ١١٤ سورة، ٦٢٣٦ آية.
- `window.QURAN_JUZ_START` — بداية كل جزء من الثلاثين جزءًا (سورة، آية).
- `window.QURAN_PAGE_START` — بداية كل صفحة من صفحات المصحف الـ٦٠٤.

بيانات الأجزاء والصفحات مأخوذة من ملف البيانات الوصفية الرسمي لتنزيل (`quran-data.js`، <https://tanzil.net/res/text/metadata/quran-data.js>)، وهو مرخَّص تحت Creative Commons Attribution 3.0.

## التحقق

تم التحقق من النص بعد التنزيل آليًا:

- ١١٤ سورة، بأرقام آيات متصلة من ١ إلى آخر السورة بلا فجوات.
- مجموع الآيات ٦٢٣٦، وعدد آيات كل سورة مطابق لجدول السور المعتمد في التطبيق (`js/data.js`) ولمعروف المصحف.
- ٣٠ بداية جزء و٦٠٤ بداية صفحة، متزايدة بلا تكرار، وأول جزء = (١:١)، والجزء الثاني = (٢:١٤٢)، وآخر صفحة = (١١٢:١).
- مقارنة عيّنات من الآيات (الفاتحة، البقرة ٢٥٥، الإخلاص، الناس وغيرها) مع مصدرين آخرين مستقلين في وقت البناء.

## ملاحظة عن العرض

البسملة في أول كل سورة (ما عدا الفاتحة والتوبة) تُعرض كعنوان مستقل أعلى السورة كما في المصحف، ويُعرض نص الآية الأولى بعدها. النص المخزَّن في الملف يبقى كما هو تمامًا دون أي تعديل؛ الفصل يحدث في العرض فقط.

---

## إشعار حقوق النشر كما ورد في المصدر

```
# PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK
#====================================================================
#
#  Tanzil Quran Text (Uthmani, Version 1.1)
#  Copyright (C) 2007-2026 Tanzil Project
#  License: Creative Commons Attribution 3.0
#
#  This copy of the Quran text is carefully produced, highly
#  verified and continuously monitored by a group of specialists
#  at Tanzil Project.
#
#  TERMS OF USE:
#
#  - Permission is granted to copy and distribute verbatim copies
#    of this text, but CHANGING IT IS NOT ALLOWED.
#
#  - This Quran text can be used in any website or application,
#    provided that its source (Tanzil Project) is clearly indicated,
#    and a link is made to tanzil.net to enable users to keep
#    track of changes.
#
#  - This copyright notice shall be included in all verbatim copies
#    of the text, and shall be reproduced appropriately in all files
#    derived from or containing substantial portion of this text.
#
#  Please check updates at: http://tanzil.net/updates/
#
#====================================================================
```
