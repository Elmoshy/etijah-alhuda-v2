const quranDigits = new Intl.NumberFormat('ar-EG', { useGrouping: false });
let qtMode = "mushaf";

function initQuranPage() {
  if (document.getElementById("mushafUI").dataset.init) return;
  document.getElementById("mushafUI").dataset.init = "1";
  renderPageList(document.getElementById("mushafUI"));
  renderSurahList(document.getElementById("qListArea"));
  renderJuzList();
  renderAudioUI();
  updateGlobalBookmarkBtn();
  ensureQuranText().catch(() => { });
}
function switchQT(mode) {
  qtMode = mode;
  ["mushaf", "juz", "browse", "audio"].forEach(m => {
    document.getElementById("qt-" + m).style.display = m === mode ? "block" : "none";
    document.getElementById("tab-" + m).classList.toggle("active", m === mode);
  });
  updateGlobalBookmarkBtn();
}
function updateGlobalBookmarkBtn() {
  const wrap = document.getElementById("globalBmkWrap");
  if (!wrap) return;

  const marks = JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
  const firstKey = Object.keys(marks)[0];

  if (firstKey && (qtMode === "mushaf" || qtMode === "juz" || qtMode === "browse")) {
    wrap.style.display = "block";
  } else {
    wrap.style.display = "none";
  }
}
function jumpToLastBookmark() {
  const marks = JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
  const firstKey = Object.keys(marks)[0];
  if (firstKey) {
    const parts = firstKey.split(':');
    if (parts[0] === 'p') {
      loadPage(parseInt(parts[1]), { surah: Number(parts[2]), ayah: Number(parts[3]) });
    } else {
      loadSurah(parseInt(parts[0]), parts[1] ? parseInt(parts[1]) : 1);
    }
  }
}
function renderSurahList(wrap) {
  wrap.innerHTML = `<div class="mushaf-info">${quranDigits.format(SURAHS.length)} سورة</div>` +
    SURAHS.map(s => `
      <button type="button" class="surah-card" onclick="loadSurah(${s.n})">
        <div class="surah-num">${quranDigits.format(s.n)}</div>
        <div class="surah-info">
          <div class="surah-name">${s.ar}</div>
          <div class="surah-meta">${s.type} · ${quranDigits.format(s.ayahs)} آية</div>
        </div>
        <div class="surah-arrow"><svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg></div>
      </button>`).join("");
}

function renderPageList(wrap) {
  wrap.innerHTML = `<div class="page-finder">
    <div><h2>افتح صفحة من المصحف</h2><p>اكتب رقم الصفحة من ١ إلى ٦٠٤، أو تصفّح الفهرس.</p></div>
    <form id="pageFinder"><label for="pageNumber">رقم الصفحة</label><div class="page-field"><input id="pageNumber" type="number" inputmode="numeric" min="1" max="604" required placeholder="١"><button type="submit">افتح</button></div></form>
  </div><div id="pageGroups" class="page-groups"></div>`;
  wrap.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    loadPage(wrap.querySelector('input').valueAsNumber);
  });
  const groups = wrap.querySelector('#pageGroups');
  for (let first = 1; first <= 604; first += 30) {
    const last = Math.min(first + 29, 604);
    const group = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = `الصفحات ${quranDigits.format(first)} إلى ${quranDigits.format(last)}`;
    group.appendChild(summary);
    group.addEventListener('toggle', () => {
      if (!group.open || group.childElementCount > 1) return;
      const grid = document.createElement('div');
      grid.className = 'page-grid';
      for (let n = first; n <= last; n++) {
        const button = document.createElement('button');
        button.className = 'page-card';
        button.textContent = `صفحة ${quranDigits.format(n)}`;
        button.addEventListener('click', () => loadPage(n));
        grid.appendChild(button);
      }
      group.appendChild(grid);
    });
    groups.appendChild(group);
  }
}
function renderJuzList() {
  document.getElementById("juzListArea").innerHTML = JUZS.map(j => `
    <button type="button" class="juz-card" onclick="loadJuz(${j.n})">
      <div class="juz-num">${j.n}</div>
      <div class="juz-info">
        <div class="juz-name">${j.name}</div>
        <div class="juz-surahs">${j.surahs}</div>
      </div>
      <div class="juz-arrow"><svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg></div>
    </button>`).join("");
}

// ════════════════════════════════════════════════════
//  READER (text only — never HTML)
// ════════════════════════════════════════════════════
// كل آية في كتلة مستقلة: النص في عمود، ومدالية رقم الآية في عمود منفصل
// حتى لا تلتقي أبدًا بحروف النص، ويأخذ كل آية مساحتها وحدها.
function readerAyahRow(opts) {
  const bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
  const row = document.createElement('div');
  row.className = 'ayah-block' + (bookmarks[opts.bmkKey] ? ' bookmarked' : '');
  row.id = opts.rowId;
  const text = document.createElement('p');
  text.className = 'ayah-text';
  text.textContent = opts.text;
  const marker = document.createElement('button');
  marker.type = 'button';
  marker.className = 'ayah-marker';
  marker.textContent = quranDigits.format(opts.num);
  marker.setAttribute('aria-label', `علامة مرجعية للآية ${marker.textContent}`);
  marker.addEventListener('click', opts.onClickFn);
  row.append(text, marker);
  return row;
}
function makeReaderLeaf(wrap) {
  const leaf = document.createElement('article');
  leaf.className = 'mushaf-leaf';
  wrap.appendChild(leaf);
  return leaf;
}
function makeVerseFlow(leaf) {
  const flow = document.createElement('div');
  flow.className = 'verse-flow';
  leaf.appendChild(flow);
  return flow;
}
function readerSurahHeader(name) {
  const h = document.createElement("h2");
  h.className = "surah-header-reader";
  h.textContent = name;
  return h;
}

function readerBismillah() {
  const b = document.createElement("div");
  b.className = "bismillah";
  b.textContent = (typeof quranBasmala === "function") ? quranBasmala() : "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
  return b;
}

function readerMessage(text, cls) {
  const d = document.createElement("div");
  d.className = cls || "loader";
  d.textContent = text;
  return d;
}

function readerNavBtns(prevFn, prevLabel, nextFn, nextLabel) {
  const wrap = document.createElement("div");
  wrap.className = "surah-nav-btns";
  if (prevFn) {
    const b = document.createElement("button");
    b.className = "nav-btn-item prev";
    const i = document.createElement("i");
    i.className = "fa-solid fa-chevron-right";
    b.appendChild(i);
    b.appendChild(document.createTextNode(" " + prevLabel));
    b.addEventListener("click", prevFn);
    wrap.appendChild(b);
  }
  if (nextFn) {
    const b = document.createElement("button");
    b.className = "nav-btn-item next";
    b.appendChild(document.createTextNode(nextLabel + " "));
    const i = document.createElement("i");
    i.className = "fa-solid fa-chevron-left";
    b.appendChild(i);
    b.addEventListener("click", nextFn);
    wrap.appendChild(b);
  }
  return wrap;
}

let readerRevision = 0;
let readerReturnFocus = null;
let readerLastPage = null;
// الحجم الافتراضي يبدأ أصغر على الهاتف حتى يأخذ النص مساحة مريحة داخل الإطار
function defaultReaderSize() {
  return window.matchMedia('(max-width: 480px)').matches ? 28 : 33;
}
function openReader(title) {
  if (document.getElementById('qp-reader').style.display === 'none') readerReturnFocus = document.activeElement;
  document.getElementById('qp-main').style.display = 'none';
  document.getElementById('qp-reader').style.display = 'block';
  document.getElementById('rdrTitle').textContent = title;
  const wrap = document.getElementById('ayahWrap');
  wrap.replaceChildren();
  wrap.style.setProperty('--reader-size', (Number(localStorage.getItem('quran_fsize')) || defaultReaderSize()) + 'px');
  readerScrollTop();
  return wrap;
}

// الصفحة قد تُمرَّر عبر body لا عبر window، فنضبط الاثنين
function readerScrollTop() {
  try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e) { }
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
  if (document.documentElement) document.documentElement.scrollTop = 0;
}

async function scrollToAyah(el) {
  if (!el) return;
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  if (!el.isConnected) return;
  el.scrollIntoView({ behavior: "auto", block: "center" });
  highlightAyah(el);
  // تصحيح الموضع بعد استقرار الخطوط والتنسيق (قد يتغيّر الارتفاع بعد التحميل)
  setTimeout(() => {
    if (!document.body.contains(el)) return;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    if (r.top < vh * 0.1 || r.bottom > vh * 0.95) {
      el.scrollIntoView({ behavior: "auto", block: "center" });
    }
  }, 700);
}

function highlightAyah(el) {
  if (!el) return;
  el.classList.add('ayah-highlight');
  setTimeout(() => el.classList.remove('ayah-highlight'), 2600);
}

async function loadPage(pNum, bookmark) {
  if (!Number.isInteger(pNum) || pNum < 1 || pNum > 604) return;
  const revision = ++readerRevision;
  const wrap = openReader("صفحة " + quranDigits.format(pNum));
  wrap.appendChild(readerMessage("جاري تحميل الصفحة..."));

  try {
    await ensureQuranText();
    if (revision !== readerRevision) return;
    const ayahs = quranPageAyahs(pNum);
    if (!ayahs.length) throw new Error("empty page");

    wrap.replaceChildren();
    const leaf = makeReaderLeaf(wrap);
    let flow;
    let lastSurah = -1;
    ayahs.forEach(a => {
      if (a.sNum !== lastSurah) {
        leaf.appendChild(readerSurahHeader(a.sName));
        if (a.n === 1 && a.sNum !== 1 && a.sNum !== 9) leaf.appendChild(readerBismillah());
        flow = makeVerseFlow(leaf);
        lastSurah = a.sNum;
      }
      const rowId = `ayah-p-${pNum}-${a.sNum}-${a.n}`;
      flow.appendChild(readerAyahRow({
        text: a.text,
        num: a.n,
        rowId: rowId,
        bmkKey: `p:${pNum}:${a.sNum}:${a.n}`,
        onClickFn: () => toggleBkPage(pNum, a.sNum, a.n)
      }));
    });

    wrap.appendChild(readerNavBtns(
      pNum > 1 ? () => loadPage(pNum - 1) : null, "الصفحة السابقة",
      pNum < 604 ? () => loadPage(pNum + 1) : null, "الصفحة التالية"
    ));
    const target = bookmark && document.getElementById(`ayah-p-${pNum}-${bookmark.surah}-${bookmark.ayah}`);
    const direction = readerLastPage === null ? 1 : Math.sign(pNum - readerLastPage);
    readerLastPage = pNum;
    if (target) scrollToAyah(target);
    else { HudaMotion.readerTurn(leaf, direction || 1); readerScrollTop(); }

  } catch (err) {
    if (revision !== readerRevision) return;
    wrap.innerHTML = "";
    wrap.appendChild(readerMessage("⚠️ تعذّر عرض الصفحة", "error-msg"));
  }
}

function toggleBkPage(pNum, sId, aNum) {
  setReaderBookmark(`p:${pNum}:${sId}:${aNum}`, `ayah-p-${pNum}-${sId}-${aNum}`);
}

// loadSurah(id, startAyah) — startAyah يُستخدم للانتقال إلى جزء معيّن
async function loadSurah(id, startAyah) {
  const s = SURAHS.find(x => x.n === id);
  if (!s) return;
  const revision = ++readerRevision;
  const wrap = openReader(s.ar);
  wrap.appendChild(readerMessage("جاري تحميل السورة..."));

  try {
    await ensureQuranText();
    if (revision !== readerRevision) return;
    const ayahs = quranSurahAyahs(id);
    if (!ayahs.length) throw new Error("no ayahs");

    wrap.replaceChildren();
    const leaf = makeReaderLeaf(wrap);
    leaf.appendChild(readerSurahHeader(s.ar));
    if (id !== 1 && id !== 9) leaf.appendChild(readerBismillah());
    const flow = makeVerseFlow(leaf);

    ayahs.forEach(a => {
      const rowId = `ayah-${id}-${a.n}`;
      flow.appendChild(readerAyahRow({
        text: a.text,
        num: a.n,
        rowId: rowId,
        bmkKey: `${id}:${a.n}`,
        onClickFn: () => toggleBk(id, a.n)
      }));
    });

    wrap.appendChild(readerNavBtns(
      id > 1 ? () => loadSurah(id - 1) : null, "السورة السابقة",
      id < 114 ? () => loadSurah(id + 1) : null, "السورة التالية"
    ));

    const target = startAyah && startAyah > 1 ? document.getElementById(`ayah-${id}-${startAyah}`) : null;
    if (target) scrollToAyah(target);
    else { HudaMotion.reader(leaf); readerScrollTop(); }

  } catch (err) {
    if (revision !== readerRevision) return;
    wrap.replaceChildren();
    wrap.appendChild(readerMessage("⚠️ تعذّر عرض السورة", "error-msg"));
  }
}

// الأجزاء: كل جزء يبدأ من سورة/آية محددة
function loadJuz(j) {
  const start = quranJuzStart(j);
  if (!start) return;
  loadSurah(start.surah, start.ayah);
}

function toggleBk(sId, aNum) {
  setReaderBookmark(`${sId}:${aNum}`, `ayah-${sId}-${aNum}`);
}
function setReaderBookmark(key, rowId) {
  const marks = JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
  const keep = !marks[key];
  document.querySelectorAll('.ayah-block.bookmarked').forEach(row => row.classList.remove('bookmarked'));
  document.getElementById(rowId)?.classList.toggle('bookmarked', keep);
  localStorage.setItem('quran_bookmarks', JSON.stringify(keep ? { [key]: true } : {}));
  updateGlobalBookmarkBtn();
}
function closeReader() {
  readerRevision++;
  readerLastPage = null;
  document.getElementById('qp-main').style.display = 'block';
  document.getElementById('qp-reader').style.display = 'none';
  document.getElementById('ayahWrap').replaceChildren();
  readerScrollTop();
  readerReturnFocus?.focus({ preventScroll: true });
}
function changeFontSize(delta) {
  const current = Number(localStorage.getItem('quran_fsize')) || defaultReaderSize();
  const size = Math.min(46, Math.max(20, current + delta));
  localStorage.setItem('quran_fsize', size);
  document.getElementById('ayahWrap').style.setProperty('--reader-size', size + 'px');
}
// ════════════════════════════════════════════════════
//  مشغّل التلاوة — وقت حقيقي، شريط تقدّم، وتنقّل
//  كل القيم تُقرأ من عنصر الصوت نفسه، لا من عدّاد منفصل.
//  عند انتهاء السورة ينتقل تلقائيًا إلى السورة التالية ويستمر
//  حتى آخر المصحف، ثم يتوقّف توقّفًا نظيفًا عند النهاية.
// ════════════════════════════════════════════════════
const LAST_SURAH = 114;

// ════════════════════════════════════════════════════
//  مدة التلاوة الحقيقية
//  بعض ملفات التلاوة تحمل في أوّلها ترويسة (Xing/Info) بأرقام
//  قديمة أو ناقصة، فيُبلّغ المتصفّح عن مدة أقصر من الملف الحقيقي:
//  الشريط يصل إلى نهايته والتلاوة ما زالت تعمل. لذلك نقيس المدة
//  من الملف نفسه (حجمه ومعدّل البتّ في إطاراته) ولا نثق بأي رقم
//  أصغر من ذلك، ثم نثبّتها على النهاية الحقيقية عند ended.
//  كل ما تعرضه الواجهة — الزمن، العرض، المقبض، والقفز — يقرأ
//  الرقم الواحد الذي تُعيده audioDuration().
// ════════════════════════════════════════════════════
const AUDIO_DUR = { derived: 0, bytes: 0, bitrate: 0, peak: 0, final: 0, probeToken: 0 };

const MP3_BITRATES = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],   // MPEG-1 Layer III
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]        // MPEG-2/2.5 Layer III
};
const MP3_RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

// إطار MP3 صالح عند الموضع i؟ نُعيد معدّل البتّ والعيّنة وطول الإطار
function mp3Frame(buf, i) {
  if (i + 4 > buf.length) return null;
  if (buf[i] !== 0xFF || (buf[i + 1] & 0xE0) !== 0xE0) return null;
  const version = (buf[i + 1] >> 3) & 3;      // 3 = MPEG-1، 2 = MPEG-2، 0 = MPEG-2.5، 1 محجوز
  const layer = (buf[i + 1] >> 1) & 3;        // 1 = Layer III
  if (version === 1 || layer !== 1) return null;
  const brIdx = (buf[i + 2] >> 4) & 0xF;
  const srIdx = (buf[i + 2] >> 2) & 3;
  const pad = (buf[i + 2] >> 1) & 1;
  if (brIdx === 0 || brIdx === 15 || srIdx === 3) return null;
  const bitrate = (version === 3 ? MP3_BITRATES[1] : MP3_BITRATES[2])[brIdx];
  const sampleRate = MP3_RATES[version][srIdx];
  if (!bitrate || !sampleRate) return null;
  const samples = version === 3 ? 1152 : 576;
  return { bitrate, sampleRate, length: Math.floor(samples / 8 * bitrate * 1000 / sampleRate) + pad };
}

function bytesIndexOf(buf, text) {
  const n = text.length;
  for (let i = 0; i + n <= buf.length; i++) {
    let hit = true;
    for (let k = 0; k < n; k++) { if (buf[i + k] !== text.charCodeAt(k)) { hit = false; break; } }
    if (hit) return i;
  }
  return -1;
}

// معدّل بتّ ثابت؟ نقرأ الإطارات الأولى ونتأكّد أنها متساوية (CBR)
function mp3CbrBitrate(buf, from) {
  let i = from, first = null, count = 0;
  while (i < buf.length - 4 && count < 6) {
    const frame = mp3Frame(buf, i);
    if (!frame) {
      if (!count) { i++; continue; }          // ما زلنا في الترويسة/الحشو
      break;
    }
    if (!first) first = frame;
    else if (frame.bitrate !== first.bitrate || frame.sampleRate !== first.sampleRate) return 0;
    count++;
    i += frame.length;
  }
  return count >= 4 && first ? first.bitrate : 0;
}

// نقيس المدة من بايتات الملف: الحجم الكامل من HEAD، ومعدّل البتّ من إطاراته الأولى.
// يعمل على الشبكة وأيضًا على النسخة المحفوظة (عامل الخدمة يخدم الطلب من الكاش).
async function probeAudioDuration(url) {
  if (!url) return;
  const token = ++AUDIO_DUR.probeToken;
  try {
    const [headRes, rangeRes] = await Promise.allSettled([
      fetch(url, { method: "HEAD", cache: "no-store" }),
      fetch(url, { headers: { Range: "bytes=0-8191" }, cache: "no-store" })
    ]);
    let total = 0;
    if (headRes.status === "fulfilled" && headRes.value) {
      total = Number(headRes.value.headers.get("Content-Length")) || 0;
    }
    if (!total && rangeRes.status === "fulfilled" && rangeRes.value) {
      // Content-Range لا يُكشف للـ JS إلا إذا سمحت به الجهة، لكنه موجود أحيانًا
      total = Number((/\/(\d+)\s*$/.exec(rangeRes.value.headers.get("Content-Range") || "") || [])[1]) || 0;
    }
    if (!total && typeof savedAudio === "function") {
      const saved = savedAudio(AUDIO.surah, AUDIO.reciter);
      if (saved && saved.bytes) total = saved.bytes;       // دون إنترنت: حجم النسخة المحفوظة
    }
    if (token !== AUDIO_DUR.probeToken) return;
    if (total < 65536) return;                             // حجم غير معقول لسورة كاملة
    if (rangeRes.status !== "fulfilled" || !rangeRes.value || !rangeRes.value.ok) return;
    const buf = new Uint8Array(await rangeRes.value.arrayBuffer());
    if (token !== AUDIO_DUR.probeToken) return;
    let id3 = 0;
    if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33 && buf.length > 10) {
      id3 = 10 + (((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f));
    }
    if (bytesIndexOf(buf, "Xing") >= 0) return;            // معدّل بتّ متغيّر: لا نخمّن من الحجم
    const bitrate = mp3CbrBitrate(buf, Math.min(id3, buf.length - 1));
    if (!bitrate) return;
    AUDIO_DUR.bytes = total;
    AUDIO_DUR.bitrate = bitrate;
    AUDIO_DUR.derived = (total * 8) / (bitrate * 1000);
    paintAudio();
  } catch (e) { }
}

function resetAudioDuration() {
  AUDIO_DUR.derived = 0;
  AUDIO_DUR.bytes = 0;
  AUDIO_DUR.bitrate = 0;
  AUDIO_DUR.peak = 0;
  AUDIO_DUR.final = 0;
  AUDIO_DUR.probeToken++;
}

// ما يعلنه المتصفّح؛ Infinity أو NaN قبل استقرار البيانات الوصفية ليست مدة
function audioReportedDuration() {
  const a = AUDIO.audio;
  const d = a && a.duration;
  return (typeof d === "number" && isFinite(d) && d > 0) ? d : 0;
}

// المدة الواحدة التي تستخدمها الواجهة كلها
function audioDuration() {
  if (AUDIO_DUR.final > 0) return AUDIO_DUR.final;
  let d = audioReportedDuration();
  if (AUDIO_DUR.derived > 0 && AUDIO_DUR.derived > d * 1.02) d = AUDIO_DUR.derived;  // المتصفّح يبلّغ أقل من الحقيقة
  if (AUDIO_DUR.peak > d) d = AUDIO_DUR.peak;                                        // التلاوة تجاوزت الرقم المُعلن
  return (isFinite(d) && d > 0) ? d : 0;
}

function audioEl() {
  if (!AUDIO.audio) {
    const a = new Audio();
    a.preload = "metadata";
    a.setAttribute("playsinline", "");
    bindAudio(a);
    AUDIO.audio = a;
  }
  return AUDIO.audio;
}

function bindAudio(a) {
  ["loadedmetadata", "durationchange", "timeupdate", "progress", "play", "playing",
    "pause", "waiting", "canplay", "seeking", "seeked", "stalled", "ended", "error", "emptied"]
    .forEach(ev => a.addEventListener(ev, paintAudio));
  a.addEventListener("ended", onAudioEnded);
  a.addEventListener("canplay", () => { AUDIO.error = null; clearLoadWatch(); });
  a.addEventListener("playing", () => { AUDIO.error = null; clearLoadWatch(); });
  a.addEventListener("loadedmetadata", () => { if (isFinite(a.duration) && a.duration > 0) clearLoadWatch(); });
  // iOS: قد يبقى duration = Infinity حتى يُطلب الموضع؛ نطلبه مرة واحدة ليعرف الطول الحقيقي
  a.addEventListener("durationchange", () => {
    if (a.duration === Infinity && !AUDIO.durationFix) {
      AUDIO.durationFix = true;
      try {
        a.currentTime = 1e7;
        setTimeout(() => {
          try { if (isFinite(a.duration)) a.currentTime = 0; } catch (e) { }
          AUDIO.durationFix = false;
          paintAudio();
        }, 120);
      } catch (e) { AUDIO.durationFix = false; }
    }
  });
  a.addEventListener("error", () => {
    AUDIO.error = "load";
    clearLoadWatch();
    paintAudio();
  });
}

// 0:07 — 12:34 — 1:02:03
function fmtClock(sec) {
  if (!isFinite(sec) || sec < 0) return "--:--";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(s).padStart(2, "0");
}

function clearLoadWatch() {
  if (AUDIO.loadTimer) { clearTimeout(AUDIO.loadTimer); AUDIO.loadTimer = null; }
}

// شبكة بطيئة: نطمئن المستخدم بدل بقاء الشاشة صامتة، ثم نعلن الفشل بعد مهلة معقولة
function startLoadWatch(n) {
  clearLoadWatch();
  const a = audioEl();
  const srcAtStart = a.currentSrc;
  AUDIO.loadTimer = setTimeout(() => {
    if (AUDIO.surah !== n) return;
    if (a.readyState >= 3) return;
    if (a.currentSrc && a.currentSrc !== srcAtStart && a.readyState >= 2) return;
    if (a.error) { AUDIO.error = "load"; paintAudio(); return; }
    AUDIO.slow = true;
    paintAudio();
  }, 9000);
}

function paintAudio() {
  const a = AUDIO.audio;
  const cur = document.getElementById("pCurTime");
  const dur = document.getElementById("pDurTime");
  const seek = document.getElementById("pSeek");
  const status = document.getElementById("pStatus");
  const icon = document.getElementById("pPlayIcon");
  if (!cur && !dur && !seek && !icon) {           // الواجهة ليست مفتوحة
    if (a) AUDIO.playing = !!(a.currentSrc && !a.paused && !a.ended);
    return;
  }

  const now = a ? (a.currentTime || 0) : 0;
  // أمان: لو تجاوز التشغيل الرقم المُعلن (ترويسة ناقصة) نرفع الإجمالي بدل أن يبقى الشريط ممتلئًا
  if (a && !AUDIO_DUR.final && !AUDIO.durationFix && a.readyState >= 2 && isFinite(now) && now > AUDIO_DUR.peak) AUDIO_DUR.peak = now;
  const known = audioDuration();
  const hasSrc = !!(a && a.currentSrc);
  const atEnd = !!(a && a.ended && known);
  const shownNow = atEnd ? known : now;           // عند النهاية يبقى المؤشّر على الطول الكامل

  if (cur) cur.textContent = hasSrc || AUDIO.surah ? fmtClock(shownNow) : "0:00";
  if (dur) dur.textContent = known ? fmtClock(known) : (hasSrc ? "--:--" : "0:00");

  if (seek) {
    if (known) {
      seek.disabled = false;
      seek.max = String(Math.round(known));
      if (!AUDIO.dragging) seek.value = String(Math.min(Math.round(shownNow), Math.round(known)));
    } else {
      seek.disabled = true;
      seek.max = "0";
      if (!AUDIO.dragging) seek.value = "0";
    }
    const pct = known ? Math.max(0, Math.min(100, (shownNow / known) * 100)) : 0;
    const card = document.getElementById("audioPlayerCard");
    if (card) card.style.setProperty("--seek-pct", pct.toFixed(2) + "%");
  }

  const isPlaying = !!(a && !a.paused && !a.ended);
  if (icon) icon.className = isPlaying ? "fa-solid fa-pause" : "fa-solid fa-play";
  const main = document.getElementById("pPlayBtn");
  if (main) main.setAttribute("aria-label", isPlaying ? "إيقاف مؤقت" : "تشغيل");

  if (status) {
    let msg = "";
    let isErr = false;
    if (!hasSrc && !AUDIO.surah) msg = "اختر سورة للاستماع";
    else if (AUDIO.error || (a && a.error)) { msg = "تعذّر تحميل التلاوة — اضغط التشغيل للمحاولة مرة أخرى"; isErr = true; }
    else if (a && a.ended) msg = AUDIO.surah >= LAST_SURAH ? "تمّت التلاوة إلى آخر المصحف" : "انتهت التلاوة";
    else if (a && a.readyState < 3 && !a.paused) msg = AUDIO.slow ? "جارٍ التحميل… الشبكة بطيئة" : "جارٍ التحميل…";
    else if (a && a.paused && AUDIO.pausedByUser && !AUDIO.dragging) msg = "";
    status.textContent = msg;
    status.hidden = !msg;
    status.classList.toggle("is-error", isErr);
  }
  AUDIO.playing = isPlaying;
}

// تحديث هادئ كل نصف ثانية حتى لا يتوقّف الوقت بين أحداث timeupdate
setInterval(() => {
  if (AUDIO.audio && !AUDIO.audio.paused && !document.hidden) paintAudio();
}, 500);

function renderAudioUI() {
  const wrap = document.getElementById("audioQuranUI");
  if (!wrap) return;
  const selR = AUDIO.reciter || RECITERS[0].id;
  wrap.innerHTML = `
    <div class="audio-player" id="audioPlayerCard">
      <div class="player-info">
        <div class="player-reciter" id="pReciter">${RECITERS.find(r => r.id === selR)?.name || ""}</div>
        <div class="player-surah" id="pSurah">${AUDIO.surah ? (SURAHS.find(s => s.n === AUDIO.surah)?.ar || "") : "اختر سورة"}</div>
      </div>
      <div class="player-controls">
        <button class="player-btn" onclick="audioPrev()" title="السابق" aria-label="السورة السابقة"><i class="fa-solid fa-backward-step"></i></button>
        <button class="player-btn player-main" id="pPlayBtn" onclick="toggleAudioPlay()" aria-label="تشغيل"><i class="fa-solid fa-play" id="pPlayIcon"></i></button>
        <button class="player-btn" onclick="audioNext()" title="التالي" aria-label="السورة التالية"><i class="fa-solid fa-forward-step"></i></button>
        <button class="player-btn" onclick="downloadCurrentStur()" title="تحميل السورة" aria-label="تحميل السورة"><i class="fa-solid fa-download"></i></button>
      </div>
      <div class="player-progress">
        <input type="range" id="pSeek" value="0" min="0" max="0" step="1" dir="ltr"
          aria-label="موضع التلاوة"
          oninput="seekAudioInput(this.value)"
          onchange="seekAudioCommit(this.value)"
          onpointerdown="AUDIO.dragging=true"
          onpointerup="AUDIO.dragging=false"
          onpointercancel="AUDIO.dragging=false">
        <div class="player-times">
          <span id="pCurTime" class="t-now" dir="ltr">0:00</span>
          <span id="pDurTime" class="t-total" dir="ltr">0:00</span>
        </div>
      </div>
      <div class="player-status" id="pStatus" role="status" aria-live="polite" hidden></div>
    </div>
    <div class="reciters-section">
      <div class="audio-section-title" style="font-size:12px;font-weight:800;color:var(--ac);margin-bottom:8px;padding:0">القرّاء</div>
      <div class="reciters-list">${RECITERS.map((r, i) => `
        <button type="button" class="reciter-row anim-item ${r.id === selR ? 'selected' : ''}" style="animation-delay:${(i % 10) * 0.03}s" onclick="selectReciter('${r.id}')" aria-pressed="${r.id === selR}">
          <span class="reciter-num"><i class="fa-solid fa-headphones"></i></span>
          <span class="reciter-name">${r.name}</span>
          <span class="reciter-check"><i class="fa-solid fa-check"></i></span>
        </button>`).join("")}</div>
    </div>
    <div class="audio-section-title" style="font-size:12px;font-weight:800;color:var(--ac);padding:8px 14px 6px">السور</div>
    <div class="audio-list">${SURAHS.map((s, i) => `
      <button type="button" class="audio-item anim-item ${AUDIO.surah === s.n ? 'now-playing' : ''}" style="animation-delay:${(i % 20) * 0.03}s" id="as-${s.n}" onclick="playAudioSurah(${s.n})">
        <span class="audio-n">${quranDigits.format(s.n)}</span>
        <span class="audio-name">${s.ar}</span>
        <span class="audio-play-icon"><i class="fa-solid fa-play"></i></span>
      </button>`).join("")}</div>`;
  paintAudio();
  markNowPlaying();
}

function markNowPlaying() {
  document.querySelectorAll(".audio-item").forEach(el => el.classList.remove("now-playing"));
  if (!AUDIO.surah) return;
  const item = document.getElementById("as-" + AUDIO.surah);
  if (item) item.classList.add("now-playing");
}

function selectReciter(id) {
  const wasPlaying = !!(AUDIO.audio && !AUDIO.audio.paused && !AUDIO.audio.ended);
  AUDIO.reciter = id;
  document.querySelectorAll(".reciter-row").forEach(el => { el.classList.remove("selected"); el.setAttribute("aria-pressed", "false"); });
  const idx = RECITERS.findIndex(r => r.id === id);
  const card = document.querySelectorAll(".reciter-row")[idx];
  if (card) { card.classList.add("selected"); card.setAttribute("aria-pressed", "true"); }
  const pReciter = document.getElementById("pReciter");
  if (pReciter) pReciter.textContent = RECITERS[idx]?.name || "";
  if (!AUDIO.surah) return;
  // القارئ الجديد يبدأ من أول السورة؛ يكمل التشغيل فقط إن كان يعمل قبل التبديل
  playAudioSurah(AUDIO.surah, { play: wasPlaying });
}

function audioUrlFor(n) {
  const reciter = RECITERS.find(r => r.id === (AUDIO.reciter || RECITERS[0].id)) || RECITERS[0];
  const filename = reciter.fmt === 0 ? n + ".mp3" : String(n).padStart(reciter.fmt, "0") + ".mp3";
  return reciter.server + filename;
}

function playAudioSurah(n, opts) {
  const options = opts || {};
  const shouldPlay = options.play !== false;
  n = Math.max(1, Math.min(LAST_SURAH, Number(n) || 1));
  const reciter = RECITERS.find(r => r.id === (AUDIO.reciter || RECITERS[0].id)) || RECITERS[0];
  if (!AUDIO.reciter) AUDIO.reciter = reciter.id;   // القارئ الافتراضي يصبح الحالي حتى يطابق مفتاح الحفظ
  const a = audioEl();
  AUDIO.surah = n;
  AUDIO.error = null;
  AUDIO.slow = false;
  AUDIO.dragging = false;
  AUDIO.pausedByUser = false;

  const pSurah = document.getElementById("pSurah");
  const pReciter = document.getElementById("pReciter");
  const pStatus = document.getElementById("pStatus");
  if (pSurah) pSurah.textContent = SURAHS.find(s => s.n === n)?.ar || "";
  if (pReciter) pReciter.textContent = reciter.name;
  if (pStatus) { pStatus.textContent = "جارٍ التحميل…"; pStatus.hidden = false; pStatus.classList.remove("is-error"); }

  const cur = document.getElementById("pCurTime");
  const dur = document.getElementById("pDurTime");
  const seek = document.getElementById("pSeek");
  const icon = document.getElementById("pPlayIcon");
  if (cur) cur.textContent = "0:00";
  if (dur) dur.textContent = "--:--";
  if (seek) { seek.max = "0"; seek.value = "0"; seek.disabled = true; }
  const card = document.getElementById("audioPlayerCard");
  if (card) card.style.setProperty("--seek-pct", "0%");
  if (icon) icon.className = shouldPlay ? "fa-solid fa-pause" : "fa-solid fa-play";

  resetAudioDuration();
  a.pause();
  a.src = audioUrlFor(n);
  a.load();
  probeAudioDuration(a.src);
  startLoadWatch(n);

  if (shouldPlay) {
    const p = a.play();
    if (p && p.catch) p.catch(err => {
      // رفض التشغيل قبل تفاعل المستخدم ليس خطأ تحميل
      if (err && (err.name === "NotAllowedError" || err.name === "AbortError")) {
        if (err.name === "NotAllowedError") {
          AUDIO.playing = false;
          if (pStatus) { pStatus.textContent = "اضغط زر التشغيل للاستماع"; pStatus.hidden = false; }
        }
        paintAudio();
      }
    });
  }

  // حفظ تلقائي للاستماع دون إنترنت — في الخلفية، لا يعطّل التشغيل
  try {
    if (typeof saveAudioOffline === "function") {
      saveAudioOffline(n, reciter.id, a.src, { announce: false });
    }
  } catch (e) { }

  markNowPlaying();
  if (typeof renderSurahSavedMarks === "function") renderSurahSavedMarks();
  const item = document.getElementById("as-" + n);
  const audioVisible = document.getElementById("qt-audio")?.style.display !== "none"
    && document.getElementById("page-quran")?.classList.contains("active");
  if (item && audioVisible) item.scrollIntoView({ block: "nearest" });
  paintAudio();
}

// نهاية السورة: تتوقّف التلاوة وقوفًا نظيفًا — الوقت يبقى على الطول الكامل والزر يعود إلى "تشغيل"
function onAudioEnded() {
  const a = AUDIO.audio;
  const n = AUDIO.surah || 0;
  // النهاية الحقيقية للتلاوة: نثبّت الإجمالي على آخر موضع فعلي
  if (a && isFinite(a.currentTime) && a.currentTime > 0) AUDIO_DUR.final = a.currentTime;
  AUDIO.playing = false;
  AUDIO.pausedByUser = false;
  clearTimeout(AUDIO.nextTimer);
  if (a) { try { a.pause(); } catch (e) { } }
  paintAudio();
  const status = document.getElementById("pStatus");
  if (status) {
    status.textContent = n >= LAST_SURAH ? "تمّت التلاوة إلى آخر المصحف" : "انتهت التلاوة";
    status.hidden = false;
    status.classList.remove("is-error");
  }
  const icon = document.getElementById("pPlayIcon");
  if (icon) icon.className = "fa-solid fa-play";
  const main = document.getElementById("pPlayBtn");
  if (main) main.setAttribute("aria-label", "إعادة التشغيل");
}

function toggleAudioPlay() {
  const a = audioEl();
  AUDIO.pausedByUser = false;
  if (AUDIO.error || a.error || !a.currentSrc) {
    playAudioSurah(AUDIO.surah || 1, { play: true });
    return;
  }
  if (a.ended) {
    // إعادة تشغيل السورة نفسها من البداية بدل الوقوف على النهاية
    playAudioSurah(AUDIO.surah || 1, { play: true });
    return;
  }
  if (a.paused) {
    const p = a.play();
    if (p && p.catch) p.catch(() => { });
  } else {
    AUDIO.pausedByUser = true;
    clearTimeout(AUDIO.nextTimer);
    a.pause();
  }
  paintAudio();
}

function audioNext() { if (!AUDIO.surah || AUDIO.surah < LAST_SURAH) playAudioSurah((AUDIO.surah || 0) + 1); }
function audioPrev() { if (AUDIO.surah && AUDIO.surah > 1) playAudioSurah(AUDIO.surah - 1); }

// أثناء السحب: نعرض الوقت المتوقّع فقط، ولا نقفز في الصوت
function seekAudioInput(v) {
  const a = AUDIO.audio;
  AUDIO.dragging = true;
  const cur = document.getElementById("pCurTime");
  if (cur) cur.textContent = fmtClock(Number(v));
  const total = audioDuration();
  if (a && total) {
    const card = document.getElementById("audioPlayerCard");
    if (card) card.style.setProperty("--seek-pct", ((Number(v) / total) * 100).toFixed(2) + "%");
  }
}

// عند الإفلات: ننقل الموضع فعلًا
function seekAudioCommit(v) {
  const a = audioEl();
  const target = Number(v);
  AUDIO.dragging = false;
  const total = audioDuration();
  if (!total || a.readyState < 1) { paintAudio(); return; }
  const clamped = Math.max(0, Math.min(target, total - 0.25));
  const wasPlaying = !a.paused && !a.ended;
  try {
    a.currentTime = clamped;
  } catch (e) { }
  // السحب أثناء التشغيل يكمل التشغيل، والسحب أثناء التوقّف يبقى متوقّفًا
  if (wasPlaying && a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => { }); }
  paintAudio();
}

// توافق مع النداء القديم (نسبة مئوية)
function seekAudio(v) {
  const a = AUDIO.audio;
  const total = audioDuration();
  if (!a || !total) return;
  a.currentTime = (Number(v) / 100) * total;
  paintAudio();
}

function fmtDur(s) { return fmtClock(s); }

// شبكة أمان: إن ضاع إصبع المستخدم خارج الشريط لا يبقى الشريط مجمّدًا
["pointerup", "pointercancel", "touchend", "mouseup"].forEach(ev => window.addEventListener(ev, () => {
  if (!AUDIO.dragging) return;
  setTimeout(() => { if (AUDIO.dragging) { AUDIO.dragging = false; paintAudio(); } }, 300);
}, { passive: true }));


async function downloadCurrentStur() {
  if (!AUDIO.surah) return alert("الرجاء اختيار سورة أولاً");
  const reciter = RECITERS.find(r => r.id === (AUDIO.reciter || RECITERS[0].id));
  if (!reciter) return;

  let filename = reciter.fmt === 0 ? AUDIO.surah + ".mp3" : String(AUDIO.surah).padStart(reciter.fmt, "0") + ".mp3";
  const url = reciter.server + filename;

  const surahName = SURAHS.find(s => s.n === AUDIO.surah)?.ar || "";
  const saveName = `سورة ${surahName} - ${reciter.name}.mp3`;

  try {
    const icon = document.querySelector('.fa-download');
    if (icon) icon.className = "fa-solid fa-spinner fa-spin";

    const response = await fetch(url);
    if (!response.ok) throw new Error('Network response was not ok');
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = saveName;
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    }, 100);

    if (icon) icon.className = "fa-solid fa-download";

  } catch (err) {
    console.error("Download failed, relying on fallback: ", err);
    alert('عذراً، حدث خطأ أثناء التحميل. قد يكون بسبب قيود الخادم.');
    const icon = document.querySelector('.fa-spinner');
    if (icon) icon.className = "fa-solid fa-download";

    const a = document.createElement("a");
    a.href = url;
    a.download = saveName;
    a.target = "_blank";
    a.click();
  }
}
