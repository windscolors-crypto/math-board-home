/* Jordan map: tap a governorate to learn about it; quiz mode asks the class to find one. */
(() => {
  "use strict";
  const GEO = window.JORDAN_GEO;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const P = ([lon, lat]) => [(lon - GEO.proj.LON0) * GEO.proj.K, (GEO.proj.LAT1 - lat) * 100];

  const REGIONS = {
    north: ["إقليم الشمال", "#7CC08A"],
    middle: ["إقليم الوسط", "#E8C36A"],
    south: ["إقليم الجنوب", "#E39A7A"],
  };
  // capital: [name, lon, lat]; grade: the «رحلة في وطني» lesson that visits it
  const GOVS = {
    "JO-AM": { name: "العاصمة (عمّان)", short: "العاصمة", capital: ["عمّان", 35.93, 31.95], region: "middle", isCapital: true,
      sights: ["قلعة عمّان (جبل القلعة)", "المدرج الروماني", "قصر المشتى", "سبيل الحوريات"] },
    "JO-IR": { name: "إربد", capital: ["إربد", 35.85, 32.556], region: "north",
      sights: ["أم قيس (جدارا)", "طبقة فحل (بيلا)", "نهر اليرموك", "سهل حوران"] },
    "JO-AZ": { name: "الزرقاء", capital: ["الزرقاء", 36.088, 32.072], region: "middle", grade: 7,
      sights: ["قصير عمرة", "قلعة الأزرق", "محمية الأزرق المائية", "المدينة الصناعية ومصفاة البترول"] },
    "JO-MA": { name: "المفرق", capital: ["المفرق", 36.208, 32.343], region: "north", grade: 6,
      sights: ["أم الجمال", "قصر برقع", "البادية الشمالية", "أكبر محافظات الشمال مساحةً"] },
    "JO-BA": { name: "البلقاء", capital: ["السلط", 35.727, 32.039], region: "middle", grade: 6,
      sights: ["مدينة السلط (موقع تراث عالمي)", "المغطس (موقع عماد السيد المسيح)", "وادي الأردن (الأغوار)", "الشاطئ الشمالي للبحر الميت"] },
    "JO-MD": { name: "مأدبا", capital: ["مأدبا", 35.794, 31.716], region: "middle", grade: 8,
      sights: ["خريطة مأدبا الفسيفسائية", "جبل نيبو", "قلعة مكاور", "حمامات ماعين"] },
    "JO-JA": { name: "جرش", capital: ["جرش", 35.899, 32.281], region: "north", grade: 7,
      sights: ["مدينة جرش الأثرية (جراسا)", "مهرجان جرش للثقافة والفنون", "غابات دبين"] },
    "JO-AJ": { name: "عجلون", capital: ["عجلون", 35.752, 32.333], region: "north", grade: 8,
      sights: ["قلعة عجلون (قلعة الربض)", "محمية غابات عجلون", "تلفريك عجلون"] },
    "JO-KA": { name: "الكرك", capital: ["الكرك", 35.705, 31.185], region: "south", grade: 7,
      sights: ["قلعة الكرك", "مؤتة ومقامات الصحابة", "غور الصافي والبحر الميت"] },
    "JO-AT": { name: "الطفيلة", capital: ["الطفيلة", 35.605, 30.837], region: "south", grade: 8,
      sights: ["محمية ضانا للمحيط الحيوي", "حمامات عفرا", "قلعة الطفيلة"] },
    "JO-MN": { name: "معان", capital: ["معان", 35.734, 30.196], region: "south",
      sights: ["البتراء (إحدى عجائب الدنيا السبع الجديدة)", "قلعة الشوبك", "أكبر محافظات الأردن مساحةً"] },
    "JO-AQ": { name: "العقبة", capital: ["العقبة", 35.007, 29.532], region: "south", grade: 6,
      sights: ["ميناء العقبة، منفذ الأردن البحري الوحيد", "وادي رم", "قلعة العقبة", "الشعاب المرجانية في البحر الأحمر"] },
  };
  // where a name sits when the shape's centre is a poor spot
  const NAME_AT = { "JO-AJ": [35.68, 32.36], "JO-JA": [35.93, 32.24], "JO-BA": [35.6, 31.9], "JO-MD": [35.75, 31.62], "JO-IR": [35.82, 32.6], "JO-KA": [35.72, 31.27], "JO-AT": [35.62, 30.92], "JO-AM": [36.25, 31.62], "JO-MN": [36.55, 30.25], "JO-MA": [37.7, 32.25], "JO-AZ": [36.75, 31.95], "JO-AQ": [35.35, 29.75] };
  const GRADES = { 6: "السادس", 7: "السابع", 8: "الثامن" };

  // ---------------------------------------------------------------- icons
  const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    home: I('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
    tag: I('<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>'),
    next: I('<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>'),
    redo: I('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
  };
  document.querySelectorAll("[data-i]").forEach((el) => { el.innerHTML = ICONS[el.dataset.i] || ""; });
  document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { location.href = "index.html"; }));

  // ---------------------------------------------------------------- drawing
  const svg = $("map");
  const el = (tag, attrs, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  };
  const pts = (list) => list.map((c) => P(c).map((v) => v.toFixed(1)).join(",")).join(" ");
  for (const k of ["EG", "PS", "LB", "SY", "IQ", "SA"]) el("path", { d: GEO.land[k], class: "nb" });
  el("path", { d: GEO.land.JO, class: "jo-under" });

  const shapes = {};
  const gLayer = el("g", {});
  for (const [iso, g] of Object.entries(GOVS)) {
    const s = el("path", { d: GEO.iso[iso].d, class: "gov", "data-iso": iso }, gLayer);
    s.addEventListener("click", () => tap(iso));
    shapes[iso] = s;
  }
  // water drawn over the land: the Dead Sea, Lake Tiberias and the Jordan River
  el("polyline", { class: "river", points: pts([[35.57, 32.70], [35.585, 32.55], [35.56, 32.38], [35.555, 32.2], [35.545, 32.0], [35.555, 31.85], [35.56, 31.77]]) });
  el("polygon", { class: "water", points: pts([[35.53, 31.78], [35.585, 31.74], [35.59, 31.62], [35.575, 31.47], [35.565, 31.36], [35.545, 31.24], [35.50, 31.12], [35.44, 31.10], [35.405, 31.2], [35.39, 31.33], [35.39, 31.47], [35.42, 31.6], [35.47, 31.74]]) });
  el("ellipse", { class: "water", cx: P([35.59, 32.82])[0], cy: P([35.59, 32.82])[1], rx: 4.5, ry: 9 });
  const label = (text, at, cls, dy = 0) => { const [x, y] = P(at); const t = el("text", { x, y: y + dy, class: cls }); t.textContent = text; return t; };
  label("البحر الميت", [35.18, 31.45], "water-name");
  label("نهر الأردن", [35.3, 32.3], "water-name");
  label("خليج العقبة", [34.93, 29.12], "water-name");
  label("البحر المتوسط", [34.86, 32.75], "water-name");
  label("سوريا", [36.9, 33.25], "nb-name");
  label("العراق", [39.25, 33.45], "nb-name");
  label("السعودية", [38.2, 29.6], "nb-name");
  label("فلسطين", [35.05, 31.0], "nb-name");
  label("لبنان", [35.55, 33.4], "nb-name");
  label("مصر", [34.8, 29.5], "nb-name");

  const names = el("g", {});
  for (const [iso, g] of Object.entries(GOVS)) {
    const [cx, cy] = NAME_AT[iso] ? P(NAME_AT[iso]) : GEO.iso[iso].c;
    const small = ["JO-JA", "JO-AJ", "JO-BA", "JO-MD", "JO-AT", "JO-KA", "JO-IR"].includes(iso);
    const t = el("text", { x: cx, y: cy, class: "gov-name" }, names);
    if (small) t.style.fontSize = ["JO-JA", "JO-AJ"].includes(iso) ? "6.5px" : "8.5px";
    t.textContent = g.short || g.name;
    // the capital town of each governorate
    const [x, y] = P(g.capital.slice(1));
    el("circle", { cx: x, cy: y, r: g.isCapital ? 3.2 : 2, class: "city" + (g.isCapital ? " capital" : "") }, names);
    // the town's name only where it differs from the governorate's
    if (g.capital[0] !== g.name) {
      const c = el("text", { x: x + 4, y: y + 2.5, class: "city-name", "text-anchor": "end" }, names);
      c.textContent = g.capital[0];
    }
  }

  // ---------------------------------------------------------------- colours
  let colorBy = "region";
  let grade = 0;
  const areas = Object.values(GEO.iso).map((v) => v.area);
  const maxLog = Math.log(Math.max(...areas)), minLog = Math.log(Math.min(...areas));
  const areaColor = (a) => {
    const k = (Math.log(a) - minLog) / (maxLog - minLog);
    const c1 = [244, 230, 190], c2 = [176, 92, 40];
    return `rgb(${c1.map((v, i) => Math.round(v + (c2[i] - v) * k)).join(",")})`;
  };
  function paint() {
    for (const [iso, s] of Object.entries(shapes)) {
      const g = GOVS[iso];
      s.style.fill = colorBy === "region" ? REGIONS[g.region][1] : areaColor(GEO.iso[iso].area);
      s.classList.toggle("dim", !!grade && g.grade !== grade && mode === "explore");
    }
    const lg = $("legend");
    lg.replaceChildren();
    if (colorBy === "region") {
      for (const [n, c] of Object.values(REGIONS)) lg.insertAdjacentHTML("beforeend", `<span><i style="--c:${c}"></i>${n}</span>`);
    } else {
      lg.insertAdjacentHTML("beforeend", `<span><i style="--c:${areaColor(Math.min(...areas))}"></i>مساحة أصغر</span><span><i style="--c:${areaColor(Math.max(...areas))}"></i>مساحة أكبر</span>`);
    }
  }
  const chip = (parent, text, on, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (on ? " on" : "");
    b.textContent = text;
    b.addEventListener("click", () => { parent.querySelectorAll(".chip:not(.toggle)").forEach((c) => c.classList.remove("on")); b.classList.add("on"); fn(); });
    parent.appendChild(b);
  };
  chip($("grades"), "الكل", true, () => { grade = 0; paint(); });
  for (const [g, n] of Object.entries(GRADES)) chip($("grades"), n, false, () => { grade = +g; paint(); });
  chip($("colorBy"), "الإقليم", true, () => { colorBy = "region"; paint(); });
  chip($("colorBy"), "المساحة", false, () => { colorBy = "area"; paint(); });
  $("colorBy").appendChild($("names"));
  $("names").addEventListener("click", () => {
    const on = !$("names").classList.toggle("on");
    svg.classList.toggle("hide-names", on);
  });

  // ---------------------------------------------------------------- explore
  let picked = null;
  function show(iso) {
    if (picked) shapes[picked].classList.remove("on");
    picked = iso;
    shapes[iso].classList.add("on");
    gLayer.appendChild(shapes[iso]); // bring the outline to the front
    const g = GOVS[iso], area = GEO.iso[iso].area;
    const rounded = area > 2000 ? Math.round(area / 100) * 100 : Math.round(area / 10) * 10;
    const card = $("card");
    card.innerHTML = "";
    const h = document.createElement("h2");
    h.innerHTML = `<i style="--c:${REGIONS[g.region][1]}"></i>`;
    h.append("محافظة " + g.name.replace(/ \(.*\)/, ""));
    card.appendChild(h);
    if (g.grade) {
      const b = document.createElement("span");
      b.className = "badge";
      b.textContent = "درس «رحلة في وطني»، الصف " + GRADES[g.grade];
      card.appendChild(b);
    }
    const dl = document.createElement("dl");
    for (const [k, v] of [["مركزها", g.capital[0]], ["الإقليم", REGIONS[g.region][0]], ["المساحة", "نحو " + ar(rounded.toLocaleString("en").replace(/,/g, "٬")) + " كم²"]]) {
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      dl.append(dt, dd);
    }
    card.appendChild(dl);
    const h3 = document.createElement("h3");
    h3.textContent = "من معالمها";
    const ul = document.createElement("ul");
    for (const s of g.sights) { const li = document.createElement("li"); li.textContent = s; ul.appendChild(li); }
    card.append(h3, ul);
  }

  // ---------------------------------------------------------------- quiz
  let mode = "explore";
  let target = null, good = 0, tries = 0, order = [], locked = false;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function nextQuestion() {
    Object.values(shapes).forEach((s) => s.classList.remove("ok", "bad", "on"));
    if (!order.length) order = shuffle(Object.keys(GOVS));
    target = order.pop();
    locked = false;
    $("ask").innerHTML = "";
    $("ask").append("أين محافظة ");
    const b = document.createElement("b");
    b.textContent = GOVS[target].name.replace(/ \(.*\)/, "");
    $("ask").append(b, "؟");
    $("result").textContent = "المسيها على الخريطة.";
    $("result").className = "result";
  }
  function answer(iso) {
    if (locked) return;
    tries++;
    if (iso === target) {
      good++;
      locked = true;
      shapes[iso].classList.add("ok");
      $("result").textContent = "أحسنتِ! مركزها " + GOVS[iso].capital[0] + ".";
      $("result").className = "result ok";
      setTimeout(nextQuestion, 1800);
    } else {
      shapes[iso].classList.add("bad");
      $("result").textContent = "هذه محافظة " + GOVS[iso].name.replace(/ \(.*\)/, "") + ". حاولي مرة أخرى.";
      $("result").className = "result bad";
      setTimeout(() => shapes[iso].classList.remove("bad"), 1200);
    }
    $("good").textContent = ar(good);
    $("tries").textContent = ar(tries);
  }
  function setMode(m) {
    mode = m;
    $("modeExplore").classList.toggle("on", m === "explore");
    $("modeQuiz").classList.toggle("on", m === "quiz");
    $("explore").hidden = m !== "explore";
    $("quiz").hidden = m !== "quiz";
    // names would give the answer away
    svg.classList.toggle("hide-names", m === "quiz" || !$("names").classList.contains("on"));
    if (picked) { shapes[picked].classList.remove("on"); picked = null; }
    paint();
    if (m === "quiz") { good = tries = 0; $("good").textContent = $("tries").textContent = ar(0); order = []; nextQuestion(); }
    else { Object.values(shapes).forEach((s) => s.classList.remove("ok", "bad")); $("card").innerHTML = '<p class="empty">المسي أي محافظة لتظهر معلوماتها</p>'; }
  }
  $("modeExplore").addEventListener("click", () => setMode("explore"));
  $("modeQuiz").addEventListener("click", () => setMode("quiz"));
  $("skip").addEventListener("click", nextQuestion);
  $("restart").addEventListener("click", () => setMode("quiz"));

  function tap(iso) { if (mode === "quiz") answer(iso); else show(iso); }
  paint();
  window.__jordan = { tap, setMode };
})();
