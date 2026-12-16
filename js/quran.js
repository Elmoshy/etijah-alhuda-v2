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
  wrap.innerHTML = `<div class="mushaf-info">114 سورة</div>` +
    SURAHS.map(s => `
      <button type="button" class="surah-card" onclick="loadSurah(${s.n})">
        <div class="surah-num">${s.n}</div>
        <div class="surah-info">
          <div class="surah-name">${s.ar}</div>
          <div class="surah-meta">${s.type} · ${s.ayahs} آية</div>
        </div>
        <div class="surah-arrow"><svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg></div>
      </button>`).join("");
}
const quranDigits = new Intl.NumberFormat('ar-EG', { useGrouping: false });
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
function readerAyahRow(opts) {
  const bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
  const row = document.createElement('span');
  row.className = 'ayah-row' + (bookmarks[opts.bmkKey] ? ' bookmarked' : '');
  row.id = opts.rowId;
  const text = document.createElement('span');
  text.className = 'ayah-text';
  text.textContent = opts.text;
  const marker = document.createElement('button');
  marker.type = 'button';
  marker.className = 'ayah-marker';
  marker.textContent = quranDigits.format(opts.num);
  marker.setAttribute('aria-label', `علامة مرجعية للآية ${marker.textContent}`);
  marker.addEventListener('click', opts.onClickFn);
  row.append(text, ' ', marker, ' ');
  return row;
}
function makeReaderLeaf(wrap) {
  const leaf = document.createElement('article');
  leaf.className = 'mushaf-leaf';
  wrap.appendChild(leaf);
  return leaf;
}
function makeVerseFlow(leaf) {
  const flow = document.createElement('p');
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
  return window.matchMedia('(max-width: 480px)').matches ? 27 : 32;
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
  document.querySelectorAll('.ayah-row.bookmarked').forEach(row => row.classList.remove('bookmarked'));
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
function renderAudioUI() {
  const wrap = document.getElementById("audioQuranUI");
  const selR = AUDIO.reciter || RECITERS[0].id;
  wrap.innerHTML = `
    <div class="audio-player" id="audioPlayerCard">
      <div class="player-info">
        <div class="player-reciter" id="pReciter">${RECITERS.find(r => r.id === selR)?.name || ""}</div>
        <div class="player-surah" id="pSurah">اختر سورة</div>
      </div>
      <div class="player-controls">
        <button class="player-btn" onclick="toggleAutoplay()" title="التشغيل التلقائي"><i class="${AUDIO.autoplay ? 'fa-solid fa-rotate' : 'fa-solid fa-arrow-right-long'}" id="pAutoIcon" style="color:${AUDIO.autoplay ? 'var(--ac)' : 'var(--tx3)'}"></i></button>
        <button class="player-btn" onclick="audioPrev()" title="السابق"><i class="fa-solid fa-backward-step"></i></button>
        <button class="player-btn player-main" id="pPlayBtn" onclick="toggleAudioPlay()"><i class="fa-solid fa-play" id="pPlayIcon"></i></button>
        <button class="player-btn" onclick="audioNext()" title="التالي"><i class="fa-solid fa-forward-step"></i></button>
        <button class="player-btn" onclick="downloadCurrentStur()" title="تحميل السورة"><i class="fa-solid fa-download"></i></button>
      </div>
      <div class="player-progress">
        <span id="pCurTime">0:00</span>
        <input type="range" id="pSeek" value="0" min="0" max="100" oninput="seekAudio(this.value)">
        <span id="pDurTime">0:00</span>
      </div>
    </div>
    <div class="reciters-section">
      <div class="audio-section-title" style="font-size:12px;font-weight:800;color:var(--ac);margin-bottom:8px;padding:0">القرّاء</div>
      <div class="reciters-grid">${RECITERS.map((r, i) => `<div class="reciter-card anim-item ${r.id === selR ? 'selected' : ''}" style="animation-delay:${(i % 10) * 0.03}s" onclick="selectReciter('${r.id}')"><div class="reciter-name">${r.name}</div></div>`).join("")}</div>
    </div>
    <div class="audio-section-title" style="font-size:12px;font-weight:800;color:var(--ac);padding:8px 14px 6px">السور</div>
    <div class="audio-list">${SURAHS.map((s, i) => `
      <div class="audio-item anim-item ${AUDIO.surah === s.n ? 'now-playing' : ''}" style="animation-delay:${(i % 20) * 0.03}s" id="as-${s.n}" onclick="playAudioSurah(${s.n})">
        <div class="audio-n">${s.n}</div>
        <div class="audio-name">${s.ar}</div>
        <div class="audio-play-icon"><i class="fa-solid fa-play"></i></div>
      </div>`).join("")}</div>`;
}

function selectReciter(id) {
  AUDIO.reciter = id;
  document.querySelectorAll(".reciter-card").forEach(c => c.classList.toggle("selected", c.onclick?.toString().includes(`'${id}'`)));
  renderAudioUI();
  if (AUDIO.surah) playAudioSurah(AUDIO.surah);
}

function playAudioSurah(n) {
  const reciter = RECITERS.find(r => r.id === (AUDIO.reciter || RECITERS[0].id));
  if (!reciter) return;
  AUDIO.surah = n;
  let filename;
  if (reciter.fmt === 0) {
    filename = n + ".mp3";
  } else {
    filename = String(n).padStart(reciter.fmt, "0") + ".mp3";
  }
  const url = reciter.server + filename;
  if (!AUDIO.audio) {
    AUDIO.audio = new Audio();
  } else {
    AUDIO.audio.pause();
    AUDIO.audio.onended = null;
    AUDIO.audio.ontimeupdate = null;
  }
  AUDIO.audio.src = url;
  AUDIO.audio.load();
  AUDIO.audio.play().catch(e => console.warn("Audio play failed:", e));
  AUDIO.playing = true;
  const surahName = SURAHS.find(s => s.n === n)?.ar || "";
  const pSurah = document.getElementById("pSurah");
  const pReciter = document.getElementById("pReciter");
  const pPlayIcon = document.getElementById("pPlayIcon");
  if (pSurah) pSurah.textContent = surahName;
  if (pReciter) pReciter.textContent = reciter.name;
  if (pPlayIcon) pPlayIcon.className = 'fa-solid fa-pause';
  // highlight in list
  document.querySelectorAll(".audio-item").forEach(el => el.classList.remove("now-playing"));
  const el = document.getElementById("as-" + n);
  if (el) { el.classList.add("now-playing"); el.scrollIntoView({ block: "nearest" }); }
  AUDIO.audio.ontimeupdate = () => {
    const d = AUDIO.audio.duration || 0, c = AUDIO.audio.currentTime;
    const pCur = document.getElementById("pCurTime");
    const pDur = document.getElementById("pDurTime");
    const pSeek = document.getElementById("pSeek");
    if (pCur) pCur.textContent = fmtDur(c);
    if (pDur) pDur.textContent = fmtDur(d);
    if (d && pSeek) pSeek.value = (c / d) * 100;
  };
  AUDIO.audio.onended = () => {
    if (AUDIO.autoplay) {
      if (AUDIO.surah < 114) playAudioSurah(AUDIO.surah + 1);
    } else {
      AUDIO.playing = false;
      if (pPlayIcon) pPlayIcon.className = "fa-solid fa-play";
    }
  };
  AUDIO.audio.onerror = (e) => {
    console.warn("Audio error for surah", n, e);
    // Try next surah if current fails
    if (AUDIO.autoplay && AUDIO.surah < 114) setTimeout(() => playAudioSurah(AUDIO.surah + 1), 1000);
  };
}
function toggleAudioPlay() {
  if (!AUDIO.audio) return;
  if (AUDIO.playing) { AUDIO.audio.pause(); AUDIO.playing = false; const i = document.getElementById("pPlayIcon"); if (i) i.className = "fa-solid fa-play"; }
  else { AUDIO.audio.play(); AUDIO.playing = true; const i = document.getElementById("pPlayIcon"); if (i) i.className = "fa-solid fa-pause"; }
}
function audioNext() { if (AUDIO.surah && AUDIO.surah < 114) playAudioSurah(AUDIO.surah + 1); }
function audioPrev() { if (AUDIO.surah > 1) playAudioSurah(AUDIO.surah - 1); }
function seekAudio(v) { if (AUDIO.audio && AUDIO.audio.duration) AUDIO.audio.currentTime = (v / 100) * AUDIO.audio.duration; }
function fmtDur(s) { return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`; }

function toggleAutoplay() {
  AUDIO.autoplay = !AUDIO.autoplay;
  const icon = document.getElementById("pAutoIcon");
  if (icon) {
    icon.className = AUDIO.autoplay ? 'fa-solid fa-rotate' : 'fa-solid fa-arrow-right-long';
    icon.style.color = AUDIO.autoplay ? 'var(--ac)' : 'var(--tx3)';
  }
}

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
