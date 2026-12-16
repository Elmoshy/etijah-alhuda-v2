let qtMode = "mushaf";

function initQuranPage() {
  if (document.getElementById("mushafUI").dataset.init) return;
  document.getElementById("mushafUI").dataset.init = "1";
  renderPageList(document.getElementById("mushafUI"));
  renderSurahList(document.getElementById("qListArea"), false);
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
      loadPage(parseInt(parts[1]));
    } else {
      loadSurah(parseInt(parts[0]), parts[1] ? parseInt(parts[1]) : 1);
    }
  }
}
function renderSurahList(wrap, short) {
  wrap.innerHTML = `<div class="mushaf-info">114 سورة</div>` +
    SURAHS.map((s, i) => `
      <div class="surah-card anim-item" style="animation-delay:${(i % 20) * 0.03}s" onclick="loadSurah(${s.n})">
        <div class="surah-num">${s.n}</div>
        <div class="surah-info">
          <div class="surah-name">${s.ar}</div>
          <div class="surah-meta">${s.type} · ${s.ayahs} آية</div>
        </div>
        <div class="surah-arrow"><svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg></div>
      </div>`).join("");
}
function renderPageList(wrap) {
  let html = `<div class="mushaf-info">604 صفحة</div><div class="page-grid">`;
  for (let i = 1; i <= 604; i++) {
    html += `<div class="page-card anim-item" style="animation-delay:${(i % 20) * 0.02}s" onclick="loadPage(${i})">
        صفحة ${i}
      </div>`;
  }
  html += `</div>`;
  wrap.innerHTML = html;
}
function renderJuzList() {
  document.getElementById("juzListArea").innerHTML = JUZS.map((j, i) => `
    <div class="juz-card anim-item" style="animation-delay:${(i % 20) * 0.03}s" onclick="loadJuz(${j.n})">
      <div class="juz-num">${j.n}</div>
      <div class="juz-info">
        <div class="juz-name">${j.name}</div>
        <div class="juz-surahs">${j.surahs}</div>
      </div>
      <div class="juz-arrow"><svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg></div>
    </div>`).join("");
}

// ════════════════════════════════════════════════════
//  READER (text only — never HTML)
// ════════════════════════════════════════════════════
function readerAyahRow(opts) {
  // opts: { text, num, rowId, bmkKey, onClickFn }
  const fsize = localStorage.getItem('quran_fsize') || 24;
  const bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
  const isBmk = bookmarks[opts.bmkKey] ? "bookmarked" : "";

  const row = document.createElement("div");
  row.className = "ayah-row " + isBmk;
  row.id = opts.rowId;

  const num = document.createElement("div");
  num.className = "ayah-num";
  num.textContent = String(opts.num);

  const txt = document.createElement("div");
  txt.className = "ayah-text";
  txt.style.fontSize = fsize + "px";
  // النص يُدرج كـ text دائمًا، لا HTML
  txt.textContent = opts.text + " ﴿" + opts.num + "﴾";

  const actions = document.createElement("div");
  actions.className = "ayah-actions";
  const btn = document.createElement("button");
  btn.className = "ayah-btn";
  btn.title = "علامة مرجعية";
  const icon = document.createElement("i");
  icon.className = isBmk ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark";
  icon.id = "bki-" + opts.rowId.replace(/^ayah-/, "");
  btn.appendChild(icon);
  btn.addEventListener("click", opts.onClickFn);
  actions.appendChild(btn);

  row.appendChild(num);
  row.appendChild(txt);
  row.appendChild(actions);
  return row;
}

function readerSurahHeader(name) {
  const h = document.createElement("div");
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

function openReader(title) {
  document.getElementById("qp-main").style.display = "none";
  document.getElementById("qp-reader").style.display = "block";
  document.getElementById("rdrTitle").textContent = title;
  const wrap = document.getElementById("ayahWrap");
  wrap.innerHTML = "";
  return wrap;
}

// الصفحة قد تُمرَّر عبر body لا عبر window، فنضبط الاثنين
function readerScrollTop() {
  try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { }
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
  if (document.documentElement) document.documentElement.scrollTop = 0;
}

async function scrollToAyah(el) {
  if (!el) return;
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  el.scrollIntoView({ behavior: "smooth", block: "center" });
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
  el.style.transition = "background .4s";
  el.style.background = "rgba(201,168,84,.16)";
  setTimeout(() => { el.style.background = "transparent"; }, 2600);
}

async function loadPage(pNum) {
  if (pNum < 1 || pNum > 604) return;
  const wrap = openReader("صفحة " + pNum);
  wrap.appendChild(readerMessage("جاري تحميل الصفحة..."));

  try {
    await ensureQuranText();
    const ayahs = quranPageAyahs(pNum);
    if (!ayahs.length) throw new Error("empty page");

    wrap.innerHTML = "";
    let lastSurah = -1;
    ayahs.forEach(a => {
      if (a.sNum !== lastSurah) {
        wrap.appendChild(readerSurahHeader(a.sName));
        if (a.n === 1 && a.sNum !== 1 && a.sNum !== 9) wrap.appendChild(readerBismillah());
        lastSurah = a.sNum;
      }
      const rowId = `ayah-p-${pNum}-${a.sNum}-${a.n}`;
      wrap.appendChild(readerAyahRow({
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
    readerScrollTop();

  } catch (err) {
    wrap.innerHTML = "";
    wrap.appendChild(readerMessage("⚠️ تعذّر عرض الصفحة", "error-msg"));
  }
}

function toggleBkPage(pNum, sId, aNum) {
  let marks = JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
  const key = `p:${pNum}:${sId}:${aNum}`;
  const row = document.getElementById(`ayah-p-${pNum}-${sId}-${aNum}`);
  const icon = document.getElementById(`bki-p-${pNum}-${sId}-${aNum}`);

  if (marks[key]) {
    delete marks[key];
    if (row) row.classList.remove('bookmarked');
    if (icon) icon.className = "fa-regular fa-bookmark";
  } else {
    // Clear old
    Object.keys(marks).forEach(k => {
      const parts = k.split(':');
      let oldRow;
      if (parts[0] === 'p') oldRow = document.getElementById(`ayah-p-${parts[1]}-${parts[2]}-${parts[3]}`);
      else oldRow = document.getElementById(`ayah-${parts[0]}-${parts[1]}`);

      if (oldRow) oldRow.classList.remove('bookmarked');
      const allIcons = document.querySelectorAll('.ayah-btn i');
      allIcons.forEach(i => i.className = "fa-regular fa-bookmark");
    });
    marks = {};
    marks[key] = true;
    if (row) row.classList.add('bookmarked');
    if (icon) icon.className = "fa-solid fa-bookmark";
  }
  localStorage.setItem('quran_bookmarks', JSON.stringify(marks));
  updateGlobalBookmarkBtn();
}

// loadSurah(id, startAyah) — startAyah يُستخدم للانتقال إلى جزء معيّن
async function loadSurah(id, startAyah) {
  const s = SURAHS.find(x => x.n === id);
  if (!s) return;
  const wrap = openReader(s.ar);
  wrap.appendChild(readerMessage("جاري تحميل السورة..."));

  try {
    await ensureQuranText();
    const ayahs = quranSurahAyahs(id);
    if (!ayahs.length) throw new Error("no ayahs");

    wrap.innerHTML = "";
    if (id !== 1 && id !== 9) wrap.appendChild(readerBismillah());

    ayahs.forEach(a => {
      const rowId = `ayah-${id}-${a.n}`;
      wrap.appendChild(readerAyahRow({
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
    if (target) {
      setTimeout(() => scrollToAyah(target), 60);
    } else {
      setTimeout(readerScrollTop, 100);
    }

  } catch (err) {
    wrap.innerHTML = "";
    if (id !== 1 && id !== 9) wrap.appendChild(readerBismillah());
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
  let marks = JSON.parse(localStorage.getItem('quran_bookmarks') || '{}');
  const key = `${sId}:${aNum}`;
  const row = document.getElementById(`ayah-${sId}-${aNum}`);
  const icon = document.getElementById(`bki-${sId}-${aNum}`);

  if (marks[key]) {
    delete marks[key];
    if (row) row.classList.remove('bookmarked');
    if (icon) icon.className = "fa-regular fa-bookmark";
  } else {
    // Clear old bookmarks (Single Global Bookmark)
    Object.keys(marks).forEach(m => {
      const [oldSid, oldEnum] = m.split(':');
      const oldRow = document.getElementById(`ayah-${oldSid}-${oldEnum}`);
      const oldIcon = document.getElementById(`bki-${oldSid}-${oldEnum}`);
      if (oldRow) oldRow.classList.remove('bookmarked');
      if (oldIcon) oldIcon.className = "fa-regular fa-bookmark";
    });
    marks = {};
    marks[key] = true;
    if (row) row.classList.add('bookmarked');
    if (icon) icon.className = "fa-solid fa-bookmark";
  }
  localStorage.setItem('quran_bookmarks', JSON.stringify(marks));
  updateGlobalBookmarkBtn();
}

function closeReader() {
  document.getElementById("qp-main").style.display = "block";
  document.getElementById("qp-reader").style.display = "none";
}

function changeFontSize(delta) {
  let fsize = parseInt(localStorage.getItem('quran_fsize') || 24);
  fsize += delta;
  if (fsize < 16) fsize = 16;
  if (fsize > 48) fsize = 48;
  localStorage.setItem('quran_fsize', fsize);
  document.querySelectorAll(".ayah-text").forEach(el => el.style.fontSize = fsize + "px");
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
