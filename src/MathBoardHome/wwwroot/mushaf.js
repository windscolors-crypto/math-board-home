// Tajweed mushaf, offline. Text and tajweed marks: Quran.com's text_uthmani_tajweed (via
// react-native-quran-tajweed, MIT). Lines per page: the Madinah 1441H layout (quran-qcf4, MIT).
// Font: Amiri Quran (OFL). Audio (optional, online): per-ayah files from everyayah.com.
(() => {
  "use strict";
  const D = window.MUSHAF;
  const $ = (id) => document.getElementById(id);
  const AR = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const store = {
    get(k, f) { try { const v = localStorage.getItem("mbh.mushaf." + k); return v == null ? f : JSON.parse(v); } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem("mbh.mushaf." + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  // ---------- icons (Lucide, ISC) ----------
  const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    home: P('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
    list: P('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    layers: P('<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>'),
    palette: P('<circle cx="13.5" cy="6.5" r="1.2"/><circle cx="17.5" cy="10.5" r="1.2"/><circle cx="8.5" cy="7.5" r="1.2"/><circle cx="6.5" cy="12.5" r="1.2"/><path d="M12 2a10 10 0 0 0 0 20c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H16a6 6 0 0 0 6-6C22 6 17.5 2 12 2z"/>'),
    info: P('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'),
    book: P('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
    play: P('<path d="M6 3v18l15-9z"/>'),
    stop: P('<rect x="5" y="5" width="14" height="14" rx="2"/>'),
    settings: P('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
    x: P('<path d="M18 6 6 18M6 6l12 12"/>'),
    left: P('<path d="m15 18-6-6 6-6"/>'),
    right: P('<path d="m9 18 6-6-6-6"/>'),
  };
  const paintIcons = (root) => root.querySelectorAll("[data-i]").forEach((e) => { e.innerHTML = ICONS[e.dataset.i] || ""; });
  paintIcons(document);

  // ---------- indexes ----------
  const JUZ = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
  const juzOf = (p) => { let j = 1; JUZ.forEach((s, i) => { if (p >= s) j = i + 1; }); return j; };
  const keyPage = new Map();   // "2:255" -> page
  const ayahCount = {};        // surah -> number of ayahs
  D.pages.forEach((pg, i) => pg.forEach((ln) => {
    if (!Array.isArray(ln)) return;
    ln.forEach(([k]) => {
      if (!keyPage.has(k)) keyPage.set(k, i + 1);
      const [s, a] = k.split(":").map(Number);
      if (!ayahCount[s] || a > ayahCount[s]) ayahCount[s] = a;
    });
  }));
  const surahName = (s) => "سورة " + D.surahs[s][1];
  const firstKey = (p) => { for (const ln of D.pages[p - 1]) if (Array.isArray(ln) && ln.length) return ln[0][0]; return null; };
  const basmala = D.pages[0][1].filter((t) => t[1] !== 0);

  // ---------- state ----------
  let page = Math.min(604, Math.max(1, store.get("page", 1)));
  let mode = store.get("mode", null);      // "two" | "one" | "zoom"
  let selected = null;                      // ayah key
  const body = document.body;
  body.classList.toggle("colors", store.get("colors", true));
  body.classList.toggle("tafkhim", store.get("tafkhim", false));

  // ---------- rendering ----------
  function wordEl(key, segs) {
    const w = document.createElement("span");
    w.className = "w"; w.dataset.k = key;
    for (const s of segs) {
      if (typeof s === "string") w.append(s);
      else { const c = document.createElement("span"); c.className = "c" + s[1]; c.textContent = s[0]; w.append(c); }
    }
    return w;
  }
  function endEl(key) {
    const e = document.createElement("span");
    e.className = "end"; e.dataset.k = key; e.textContent = AR(key.split(":")[1]);
    return e;
  }
  function pageEl(p) {
    const el = document.createElement("article");
    el.className = "page"; el.dataset.p = p;
    const k = firstKey(p);
    const head = document.createElement("div"); head.className = "head";
    head.innerHTML = `<span>${k ? surahName(+k.split(":")[0]) : ""}</span><span>الجزء ${AR(juzOf(p))}</span>`;
    const frame = document.createElement("div"); frame.className = "frame";
    const lines = document.createElement("div"); lines.className = "lines";
    const data = D.pages[p - 1];
    lines.style.setProperty("--rows", data.length);
    if (p <= 2) lines.classList.add("short");
    for (const ln of data) {
      const d = document.createElement("div");
      if (!Array.isArray(ln) && ln.h) { d.className = "sura"; d.textContent = surahName(ln.h); }
      else if (!Array.isArray(ln)) { d.className = "line basm"; basmala.forEach(([key, s]) => d.append(wordEl("", s))); }
      else {
        d.className = "line";
        ln.forEach(([key, s]) => d.append(s === 0 ? endEl(key) : wordEl(key, s)));
      }
      lines.append(d);
    }
    frame.append(lines);
    const foot = document.createElement("div"); foot.className = "foot"; foot.textContent = AR(p);
    el.append(head, frame, foot);
    return el;
  }

  // size the text to the page, then justify full lines and centre short ones
  function fit(el) {
    const lines = el.querySelector(".lines");
    const rows = lines.querySelectorAll(":scope > div").length;
    const h = lines.clientHeight / (el.dataset.p <= 2 ? 11 : rows);
    const fs = h * 0.6;
    el.style.setProperty("--fs", fs + "px");
    el.style.setProperty("--hs", Math.max(12, fs * 0.5) + "px");
    const width = lines.clientWidth;
    lines.querySelectorAll(".line").forEach((l) => {
      l.style.fontSize = "";
      l.classList.add("center");
      l.style.width = "max-content";
      const natural = l.getBoundingClientRect().width;
      l.style.width = "";
      if (natural > width) l.style.fontSize = (fs * width / natural * 0.985) + "px";
      const short = el.dataset.p <= 2 || l.classList.contains("basm") || natural < width * 0.8;
      l.classList.toggle("center", short);
    });
    if (selected) mark(selected);
  }

  const spread = $("spread");
  const stage = $("stage");
  function twoFits() {
    const h = stage.clientHeight - 20;
    return stage.clientWidth - 140 >= 2 * 0.68 * h + 10;
  }
  function effMode() { return mode === "two" && !twoFits() ? "one" : (mode || (twoFits() ? "two" : "one")); }

  function render() {
    const m = effMode();
    spread.className = "spread" + (m === "two" ? " two" : "");
    stage.style.overflowY = m === "zoom" ? "auto" : "hidden";
    stage.style.alignItems = m === "zoom" ? "flex-start" : "center";
    spread.innerHTML = "";
    let ps = [page];
    if (m === "two") { const odd = page % 2 ? page : page - 1; ps = [odd, odd + 1].filter((x) => x <= 604); }
    ps.forEach((p) => spread.append(pageEl(p)));
    if (m === "zoom") {
      spread.style.height = "auto";
      spread.querySelectorAll(".page").forEach((pg) => { const w = Math.min(stage.clientWidth - 160, 1400); pg.style.width = w + "px"; pg.style.height = w / 0.68 + "px"; });
      stage.scrollTop = 0;
    } else spread.style.height = "";
    requestAnimationFrame(() => spread.querySelectorAll(".page").forEach(fit));
    $("pageNo").textContent = AR(page);
    const labels = { two: "صفحتان", one: "صفحة واحدة", zoom: "تكبير" };
    $("modeLbl").textContent = labels[m];
    store.set("page", page);
  }

  function go(p) {
    p = Math.min(604, Math.max(1, p));
    if (effMode() === "two") { const odd = p % 2 ? p : p - 1; const cur = page % 2 ? page : page - 1; if (odd === cur) { page = p; $("pageNo").textContent = AR(page); store.set("page", page); return; } }
    page = p; render();
  }
  const step = () => (effMode() === "two" ? 2 : 1);
  function nextPage() { const s = step(); go(s === 2 ? (page % 2 ? page : page - 1) + 2 : page + 1); }
  function prevPage() { const s = step(); go(s === 2 ? (page % 2 ? page : page - 1) - 2 : page - 1); }
  $("next").addEventListener("click", nextPage);
  $("prev").addEventListener("click", prevPage);
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.key === "ArrowLeft" || e.key === "PageDown") nextPage();
    if (e.key === "ArrowRight" || e.key === "PageUp") prevPage();
  });
  // swipe like turning an Arabic book: drag to the right for the next page
  let sx = null, sy = 0;
  stage.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
  stage.addEventListener("pointerup", (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.5) { dx > 0 ? nextPage() : prevPage(); swiped = true; setTimeout(() => { swiped = false; }, 50); }
  });
  let swiped = false;
  window.addEventListener("resize", () => render());

  // ---------- choosing an ayah ----------
  function mark(key) {
    spread.querySelectorAll(".on").forEach((e) => e.classList.remove("on"));
    if (key) spread.querySelectorAll(`[data-k="${key}"]`).forEach((e) => e.classList.add("on"));
  }
  function select(key, scroll) {
    selected = key;
    if (!key) { mark(null); $("ayahMenu").hidden = true; return; }
    const p = keyPage.get(key);
    if (p && !spread.querySelector(`.page[data-p="${p}"]`)) go(p);
    mark(key);
    const [s, a] = key.split(":");
    $("ayahName").textContent = `${surahName(+s)} – الآية ${AR(a)}`;
    $("ayahMenu").hidden = false;
    $("playHere").hidden = playing;
    if (scroll) { const el = spread.querySelector(`[data-k="${key}"]`); if (el && effMode() === "zoom") el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  spread.addEventListener("click", (e) => {
    if (swiped) return;
    const w = e.target.closest("[data-k]");
    if (!w || !w.dataset.k) return;
    if (playing) { startAt(w.dataset.k); return; }
    select(selected === w.dataset.k ? null : w.dataset.k);
  });
  $("ayahClose").addEventListener("click", () => select(null));
  $("playHere").addEventListener("click", () => startAt(selected));

  // ---------- dialogs ----------
  function open(id) { $(id).hidden = false; }
  document.querySelectorAll(".layer").forEach((l) => l.addEventListener("click", (e) => { if (e.target === l || e.target.closest("[data-close]")) l.hidden = true; }));
  document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { stop(); location.href = "index.html"; }));

  // surahs
  const sg = $("surahGrid");
  for (let s = 1; s <= 114; s++) {
    const b = document.createElement("button"); b.type = "button"; b.dataset.s = s;
    b.dataset.find = D.surahs[s][1] + " " + s + " " + AR(s);
    b.innerHTML = `<i>${AR(s)}</i>${D.surahs[s][1]}<small>ص ${AR(D.surahs[s][0])}</small>`;
    b.addEventListener("click", () => { $("dlgSurahs").hidden = true; go(D.surahs[s][0]); select(null); });
    sg.append(b);
  }
  const norm = (t) => t.replace(/[ً-ْٰ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  $("surahFind").addEventListener("input", (e) => { const q = norm(e.target.value.trim()); sg.querySelectorAll("button").forEach((b) => { b.hidden = q && !norm(b.dataset.find).includes(q); }); });
  $("openSurahs").addEventListener("click", () => {
    const k = firstKey(page); const cur = k ? +k.split(":")[0] : 1;
    sg.querySelectorAll("button").forEach((b) => b.classList.toggle("cur", +b.dataset.s === cur));
    $("surahFind").value = ""; sg.querySelectorAll("button").forEach((b) => { b.hidden = false; });
    open("dlgSurahs");
    const c = sg.querySelector(".cur"); if (c) c.scrollIntoView({ block: "center" });
  });
  // juz
  const jg = $("juzGrid");
  JUZ.forEach((p, i) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = "الجزء " + AR(i + 1);
    b.addEventListener("click", () => { $("dlgJuz").hidden = true; go(p); select(null); });
    jg.append(b);
  });
  $("openJuz").addEventListener("click", () => { jg.querySelectorAll("button").forEach((b, i) => b.classList.toggle("cur", i + 1 === juzOf(page))); open("dlgJuz"); });
  // page pad
  let padVal = "";
  const pad = $("pad");
  ["7", "8", "9", "4", "5", "6", "1", "2", "3", "⌫", "0", "C"].forEach((k) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = /\d/.test(k) ? AR(k) : k === "C" ? "مسح" : "⌫";
    b.addEventListener("click", () => {
      if (k === "⌫") padVal = padVal.slice(0, -1); else if (k === "C") padVal = ""; else if (padVal.length < 3) padVal = (padVal + k).replace(/^0+/, "");
      $("padOut").textContent = padVal ? AR(padVal) : "…";
    });
    pad.append(b);
  });
  $("openPage").addEventListener("click", () => { padVal = ""; $("padOut").textContent = "…"; open("dlgPage"); });
  $("padGo").addEventListener("click", () => { const n = parseInt(padVal, 10); if (n >= 1 && n <= 604) { $("dlgPage").hidden = true; go(n); select(null); } else toast("اكتبي رقماً من ١ إلى ٦٠٤"); });

  // colours
  const LEGEND = [
    ["c1", "مد لازم", "٦ حركات", "ٱلضَّآلِّينَ"],
    ["c2", "مد واجب متصل", "٤ أو ٥ حركات", "ٱلسَّمَآءِ"],
    ["c3", "مد جائز (منفصل، عارض للسكون)", "٢ أو ٤ أو ٦ حركات", "ٱلرَّحِيمِ"],
    ["c4", "مد طبيعي", "حركتان", "مَـٰلِكِ"],
    ["cn", "غنّة، إخفاء، إقلاب، إدغام بغنّة", "حركتان", "إِنَّ"],
    ["cq", "قلقلة", "", "أَحَدٌ"],
    ["cg", "ما لا يُلفظ: همزة وصل، لام شمسية، إدغام", "", "ٱلشَّمْسِ"],
    ["ct", "تفخيم (اختياري)", "", "ٱلصِّرَٰطَ"],
  ];
  const lg = $("legend");
  LEGEND.forEach(([c, name, len]) => {
    const li = document.createElement("li");
    li.innerHTML = `<i style="background:var(--${c})"></i><span>${name}${len ? ` <small>${len}</small>` : ""}</span>`;
    lg.append(li);
  });
  $("openLegend").addEventListener("click", () => open("dlgLegend"));
  const tColors = $("tColors");
  tColors.classList.toggle("on", body.classList.contains("colors"));
  tColors.addEventListener("click", () => { const on = body.classList.toggle("colors"); tColors.classList.toggle("on", on); store.set("colors", on); });
  $("tTafkhim").checked = body.classList.contains("tafkhim");
  $("tTafkhim").addEventListener("change", (e) => { body.classList.toggle("tafkhim", e.target.checked); store.set("tafkhim", e.target.checked); });
  $("tSpread").addEventListener("click", () => {
    const order = twoFits() ? ["two", "one", "zoom"] : ["one", "zoom"];
    mode = order[(order.indexOf(effMode()) + 1) % order.length];
    store.set("mode", mode); render();
  });

  // ---------- audio ----------
  const RECITERS = [
    { id: "Husary_Muallim_128kbps", name: "الحصري المعلم" },
    { id: "Husary_128kbps", name: "الحصري مرتّل" },
    { id: "Minshawy_Murattal_128kbps", name: "المنشاوي مرتّل" },
    { id: "Alafasy_128kbps", name: "مشاري العفاسي" },
  ];
  let reciter = store.get("reciter", RECITERS[0].id);
  if (!RECITERS.some((r) => r.id === reciter)) reciter = RECITERS[0].id;
  let repeat = store.get("repeat", 1);
  let echo = store.get("echo", false);
  const rc = $("reciters");
  RECITERS.forEach((r) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = r.name; b.dataset.id = r.id;
    b.addEventListener("click", () => { reciter = r.id; store.set("reciter", reciter); paintAudio(); });
    rc.append(b);
  });
  const rp = $("repeats");
  [1, 2, 3, 5].forEach((n) => {
    const b = document.createElement("button"); b.type = "button"; b.dataset.n = n; b.textContent = n === 1 ? "مرة واحدة" : AR(n) + " مرات";
    b.addEventListener("click", () => { repeat = n; store.set("repeat", n); paintAudio(); });
    rp.append(b);
  });
  $("tEcho").checked = echo;
  $("tEcho").addEventListener("change", (e) => { echo = e.target.checked; store.set("echo", echo); });
  function paintAudio() {
    rc.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.id === reciter));
    rp.querySelectorAll("button").forEach((b) => b.classList.toggle("on", +b.dataset.n === repeat));
    $("audioLbl").textContent = RECITERS.find((r) => r.id === reciter).name + (repeat > 1 ? " ×" + AR(repeat) : "");
  }
  paintAudio();
  $("openAudio").addEventListener("click", () => open("dlgAudio"));

  const audio = new Audio();
  audio.preload = "auto";
  let playing = false, cur = null, left = 0, gapTimer = 0, introDone = true, failed = 0;
  const pad3 = (n) => String(n).padStart(3, "0");
  const url = (s, a) => `https://everyayah.com/data/${reciter}/${pad3(s)}${pad3(a)}.mp3`;
  function nextKey(k) {
    let [s, a] = k.split(":").map(Number);
    if (a < ayahCount[s]) return `${s}:${a + 1}`;
    return s < 114 ? `${s + 1}:1` : null;
  }
  function setPlayUi() {
    $("play").querySelector("[data-i]").dataset.i = playing ? "stop" : "play";
    paintIcons($("play"));
    $("playLbl").textContent = playing ? "إيقاف" : "استماع";
    $("playHere").hidden = playing;
  }
  function stop() {
    playing = false; clearTimeout(gapTimer); audio.pause(); audio.removeAttribute("src");
    setPlayUi();
  }
  function playCurrent() {
    const [s, a] = cur.split(":").map(Number);
    if (!introDone) audio.src = url(1, 1);          // basmala before the first ayah of a surah
    else { select(cur, true); audio.src = url(s, a); }
    audio.play().catch(onFail);
  }
  function startAt(key) {
    if (!key) key = firstKey(effMode() === "two" ? (page % 2 ? page : page - 1) : page);
    clearTimeout(gapTimer);
    playing = true; failed = 0; cur = key; left = repeat;
    const [s, a] = key.split(":").map(Number);
    introDone = !(a === 1 && s !== 1 && s !== 9);
    setPlayUi(); playCurrent();
  }
  function onFail() {
    if (!playing) return;
    if (!navigator.onLine) { toast("الاستماع يحتاج اتصالاً بالإنترنت"); stop(); return; }
    if (reciter === "Husary_Muallim_128kbps" && failed === 0) {
      failed++; reciter = "Husary_128kbps"; paintAudio();
      toast("تسجيل «الحصري المعلم» لم يعمل، شغّلتُ «الحصري مرتّل»");
      playCurrent(); return;
    }
    toast("تعذّر تشغيل الصوت. تأكدي من الإنترنت"); stop();
  }
  audio.addEventListener("error", onFail);
  audio.addEventListener("ended", () => {
    if (!playing) return;
    if (!introDone) { introDone = true; playCurrent(); return; }
    const wait = echo ? Math.min(25000, (audio.duration || 4) * 1000 + 800) : 250;
    gapTimer = setTimeout(() => {
      if (!playing) return;
      left--;
      if (left > 0) { playCurrent(); return; }
      const n = nextKey(cur);
      if (!n) { stop(); return; }
      const [s, a] = n.split(":").map(Number);
      cur = n; left = repeat; introDone = !(a === 1 && s !== 9);
      playCurrent();
    }, wait);
  });
  $("play").addEventListener("click", () => { if (playing) stop(); else startAt(selected); });

  // ---------- toast ----------
  let tt = 0;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 3500); }

  document.fonts.load('30px "Amiri Quran"', "بِسْمِ").finally(render);
  window.__mushaf = { go, select, startAt, get page() { return page; } };
})();
