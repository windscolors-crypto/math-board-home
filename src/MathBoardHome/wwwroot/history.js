/* Historical maps: the teacher picks a topic, then steps through its timeline. Each step
   cross-fades the areas each power held and draws the step's places, battles and routes. */
(() => {
  "use strict";
  const { TOPICS, PIECES, OWNERS, RIVERS } = window.HISTORY;
  const WORLD = window.WORLD;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const GRADES = { 6: "السادس", 7: "السابع", 8: "الثامن", 9: "التاسع" };
  const RIVER_PARTS = { nile: ["nile", "nile2", "nile_up"] };
  const RIVER_NAMES = { nile: "نهر النيل", tigris: "دجلة", euphrates: "الفرات", jordan: "نهر الأردن", guad: "الوادي الكبير" };

  // ---------------------------------------------------------------- icons
  const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    home: I('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
    tag: I('<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>'),
    play: I('<path d="M7 4v16l13-8z" fill="currentColor"/>'),
    pause: I('<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/>'),
    right: I('<path d="m9 18 6-6-6-6"/>'),
    left: I('<path d="m15 18-6-6 6-6"/>'),
    image: I('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'),
    mic: I('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>'),
    stop: I('<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'),
    volume: I('<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.7"/>'),
    trash: I('<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
    x: I('<path d="M18 6 6 18M6 6l12 12"/>'),
  };
  const icons = (root = document) => root.querySelectorAll("[data-i]").forEach((el) => { el.innerHTML = ICONS[el.dataset.i] || ""; });
  icons();
  document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { location.href = "index.html"; }));

  // ---------------------------------------------------------------- svg helpers
  const svg = $("map");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.style.direction = "ltr";
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const wbox = WORLD.map((c) => {
    let x0 = 180, y0 = 90, x1 = -180, y1 = -90;
    for (const poly of c.p) for (const [x, y] of poly[0]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  });

  let topic = null, P = null, step = -1, layers = null, vb = null, playTimer = 0, anim = 0;
  let marks = new Map(), pieces = new Map(), ownerGroups = {};

  function build(t) {
    topic = t;
    cancelAnimationFrame(anim);
    svg.replaceChildren();
    marks = new Map(); pieces = new Map(); ownerGroups = {};
    const [a, b, c, d] = t.view;
    const lonC = (a + c) / 2, cs = Math.cos(((b + d) / 2) * Math.PI / 180);
    P = ([lon, lat]) => [(lon - lonC) * cs * 10, -lat * 10];
    const ex = (c - a) * .9, ey = (d - b) * .9;
    const tol = Math.max(.02, (c - a) / 2200);
    const ring = (r) => {
      let out = "", last = null;
      r.forEach((pt, i) => {
        if (last && i < r.length - 1 && Math.abs(pt[0] - last[0]) < tol && Math.abs(pt[1] - last[1]) < tol) return;
        const [x, y] = P(pt);
        out += (out ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
        last = pt;
      });
      return out + "Z";
    };
    let land = "";
    const shown = [];
    WORLD.forEach((cn, i) => {
      const [x0, y0, x1, y1] = wbox[i];
      if (x1 < a - ex || x0 > c + ex || y1 < b - ey || y0 > d + ey) return;
      let dd = "";
      for (const poly of cn.p) for (const r of poly) dd += ring(r);
      land += dd;
      shown.push([cn, i]);
    });
    const defs = el("defs", {}, svg);
    const clip = el("clipPath", { id: "landClip" }, defs);
    el("path", { d: land }, clip);
    el("rect", { x: -1e5, y: -1e5, width: 2e5, height: 2e5, fill: "#9CC3D6" }, svg);
    el("path", { d: land, class: "land" }, svg);
    t.areaLayer = el("g", { "clip-path": "url(#landClip)" }, svg);
    el("path", { d: land, class: "borders" }, svg);
    t.riverLayer = el("g", {}, svg);
    t.modernLayer = el("g", { class: "modern-names" + (modernOn ? "" : " off") }, svg);
    t.routeLayer = el("g", {}, svg);
    t.markLayer = el("g", {}, svg);
    // today's country names (off unless the teacher asks), for countries big enough in this view
    for (const [cn] of shown) {
      let best = null, bestA = 0;
      for (const poly of cn.p) {
        const r = poly[0];
        let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
        for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const A = (x1 - x0) * (y1 - y0);
        if (A > bestA) { bestA = A; best = [x0, y0, x1, y1]; }
      }
      if (!best || (best[2] - best[0]) < (c - a) * .045) continue;
      const at = [(best[0] + best[2]) / 2, (best[1] + best[3]) / 2];
      if (at[0] < a || at[0] > c || at[1] < b || at[1] > d) continue;
      addText(t.modernLayer, at, cn.ar, "lbl-modern");
    }
    vb = null;
    renderTimeline();
    setStep(0, true);
  }

  function addText(parent, at, text, cls) {
    const [x, y] = P(at);
    const g = el("g", { class: "mark" }, parent);
    g.style.transform = `translate(${x}px, ${y}px) scale(var(--k))`;
    const tx = el("text", { class: cls, "text-anchor": "middle", y: 5 }, g);
    tx.textContent = text;
    return g;
  }

  // ---------------------------------------------------------------- layers
  function makeMark(key, L) {
    const t = topic;
    if (L.t === "river") {
      const g = el("g", { class: "mark" }, t.riverLayer);
      for (const part of RIVER_PARTS[L.id] || [L.id]) el("path", { class: "river", d: "M" + RIVERS[part].map((p) => P(p).map((v) => v.toFixed(1)).join(",")).join("L") }, g);
      return g;
    }
    if (L.t === "route") return makeRoute(L);
    if (L.t === "lake") {
      const g = el("g", { class: "mark" }, t.riverLayer);
      const pts = RIVERS[L.id].map(P);
      el("path", { class: "lake", d: "M" + pts.map((p) => p.map((v) => v.toFixed(2)).join(",")).join("L") + "Z" }, g);
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const lg = el("g", {}, g);
      lg.style.transform = `translate(${cx}px, ${cy}px) scale(var(--k))`;
      const tx = el("text", { class: "lbl-sea", "text-anchor": "end", x: -12, y: 5 }, lg);
      tx.textContent = L.name;
      return g;
    }
    const [x, y] = P(L.at);
    const g = el("g", { class: "mark" }, t.markLayer);
    g.style.transform = `translate(${x}px, ${y}px) scale(var(--k))`;
    if (L.t === "label") {
      const tx = el("text", { class: "lbl-" + L.cls, "text-anchor": "middle", y: 5 }, g);
      tx.textContent = L.name;
      return g;
    }
    if (L.t === "city") {
      if (L.cap) el("circle", { class: "cap-ring", r: 10 }, g);
      el("circle", { class: "dot" + (L.cap ? " cap" : ""), r: L.small ? 4.5 : 6 }, g);
    } else {
      el("circle", { class: "battle-bg", r: 10 }, g);
      el("path", { class: "battle-x", d: "M-5,-5L5,5M5,-5L-5,5" }, g);
    }
    const side = L.side || "l", lines = [L.name, L.sub].filter(Boolean);
    const anchor = side === "l" ? "end" : side === "r" ? "start" : "middle";
    const dx = side === "l" ? -14 : side === "r" ? 14 : 0;
    let y0 = side === "t" ? -16 - (lines.length - 1) * 16 : side === "b" ? 28 : (lines.length > 1 ? -2 : 6);
    lines.forEach((s, i) => {
      const tx = el("text", { class: i ? "sub" : "name" + (L.small ? " small" : ""), "text-anchor": anchor, x: dx, y: y0 + i * 17 }, g);
      tx.textContent = s;
    });
    return g;
  }

  function makeRoute(L) {
    const t = topic;
    const pts = L.pts.map(P);
    // a gentle curve through the points
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      if (i < pts.length - 1) {
        const mx = (x1 + pts[i + 1][0]) / 2, my = (y1 + pts[i + 1][1]) / 2;
        d += `Q${x1.toFixed(1)},${y1.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
      } else d += `L${x1.toFixed(1)},${y1.toFixed(1)}`;
      void x0; void y0;
    }
    const g = el("g", { class: "mark" }, t.routeLayer);
    const path = el("path", { class: "route" + (L.dash ? " dash" : ""), d }, g);
    const [ex, ey] = pts[pts.length - 1], [px, py] = pts[pts.length - 2];
    const ang = Math.atan2(ey - py, ex - px) * 180 / Math.PI;
    const head = el("g", {}, g);
    head.style.transform = `translate(${ex}px, ${ey}px) rotate(${ang}deg) scale(var(--k))`;
    el("polygon", { class: "route-head", points: "3,0 -12,-8 -12,8" }, head);
    const dot = el("circle", { class: "traveller" }, g);
    const len = path.getTotalLength();
    const m = el("animateMotion", { dur: Math.min(7, Math.max(2.6, len / 60)).toFixed(1) + "s", repeatCount: "indefinite", path: d }, dot);
    void m;
    g._path = path;
    g._len = len;
    g._dash = !!L.dash;
    return g;
  }

  function setStep(i, instant = false) {
    const t = topic;
    i = Math.max(0, Math.min(t.steps.length - 1, i));
    const s = t.steps[i];
    step = i;
    // ---- areas
    const want = new Set();
    for (const [o, list] of Object.entries(s.areas || {})) for (const p of list) want.add(o + ":" + p);
    for (const [k, node] of pieces) {
      if (want.has(k)) continue;
      pieces.delete(k);
      node.classList.add("gone");
      setTimeout(() => node.remove(), 950);
    }
    for (const k of want) {
      if (pieces.has(k)) continue;
      const [o, p] = k.split(":");
      if (!ownerGroups[o]) ownerGroups[o] = el("g", { opacity: .55, fill: OWNERS[o][1] }, t.areaLayer);
      const node = el("path", { class: "piece" + (instant ? "" : " gone"), d: "M" + PIECES[p].map((q) => P(q).map((v) => v.toFixed(1)).join(",")).join("L") + "Z" }, ownerGroups[o]);
      pieces.set(k, node);
      if (!instant) requestAnimationFrame(() => requestAnimationFrame(() => node.classList.remove("gone")));
    }
    // ---- marks
    const keys = new Set([...t.base, ...s.show]);
    for (const [k, node] of marks) {
      if (keys.has(k)) { node.classList.remove("enter"); continue; }
      marks.delete(k);
      node.classList.add("gone");
      setTimeout(() => node.remove(), 650);
    }
    for (const k of keys) {
      if (marks.has(k)) continue;
      const L = t.L[k];
      const node = makeMark(k, L);
      marks.set(k, node);
      if (!t.base.includes(k)) {
        node.classList.add("enter");
        if (node._path && !node._dash) drawIn(node);
      }
    }
    // ---- legend, card, timeline, view
    const owners = Object.keys(s.areas || {});
    $("legend").innerHTML = owners.map((o) => `<span><i style="--c:${OWNERS[o][1]}"></i>${OWNERS[o][0]}</span>`).join("");
    $("unit").textContent = t.unit;
    $("date").textContent = s.date;
    $("stepTitle").textContent = s.title;
    $("text").textContent = s.text;
    $("card").scrollTop = 0;
    document.querySelectorAll(".step").forEach((b, j) => { b.classList.toggle("on", j === i); b.classList.toggle("done", j < i); });
    $("fill").style.width = t.steps.length > 1 ? (i / (t.steps.length - 1)) * 100 + "%" : "0";
    $("prev").disabled = i === 0;
    $("next").disabled = i === t.steps.length - 1;
    flyTo(s.view || t.view, instant);
    document.dispatchEvent(new CustomEvent("hist-step", { detail: { key: t.id + ":" + i } }));
  }

  function drawIn(g) {
    const p = g._path, L = g._len;
    p.style.strokeDasharray = `${L} ${L}`;
    p.style.strokeDashoffset = L;
    const a = p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1600, easing: "ease-in-out", fill: "forwards" });
    a.onfinish = () => { p.style.strokeDasharray = ""; p.style.strokeDashoffset = ""; a.cancel(); };
  }

  // ---------------------------------------------------------------- view
  function boxOf(v) {
    const [x0, y1] = P([v[0], v[1]]), [x1, y0] = P([v[2], v[3]]);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function applyView(v) {
    vb = v;
    svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
    const W = svg.clientWidth || 1, H = svg.clientHeight || 1;
    const upp = Math.max(v.w / W, v.h / H);
    const f = Math.min(1.55, Math.max(.85, W / 820));
    svg.style.setProperty("--k", (upp * f).toFixed(5));
  }
  function flyTo(view, instant) {
    const to = boxOf(view);
    cancelAnimationFrame(anim);
    if (instant || !vb) { applyView(to); return; }
    const from = { ...vb }, t0 = performance.now(), D = 1100;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      applyView({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e });
      if (k < 1) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => { if (vb) applyView(vb); }).observe(svg);

  // ---------------------------------------------------------------- UI
  function renderTimeline() {
    const tr = $("track");
    tr.querySelectorAll(".step").forEach((b) => b.remove());
    topic.steps.forEach((s, j) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "step";
      b.innerHTML = `<b>${ar(j + 1)}</b><span>${s.y}</span>`;
      b.addEventListener("click", () => { stopPlay(); setStep(j); });
      tr.appendChild(b);
    });
  }

  let grade = 6;
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };
  function renderGrades() {
    const g = $("grades");
    g.replaceChildren();
    for (const [n, name] of Object.entries(GRADES)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "grade" + (+n === grade ? " on" : "");
      b.textContent = name;
      b.addEventListener("click", () => { grade = +n; renderGrades(); open(TOPICS.find((t) => t.g === grade).id); });
      g.appendChild(b);
    }
  }
  function renderTopics() {
    const box = $("topics");
    box.replaceChildren();
    for (const t of TOPICS.filter((t) => t.g === grade)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "topic" + (t === topic ? " on" : "");
      b.textContent = t.name;
      b.addEventListener("click", () => open(t.id));
      box.appendChild(b);
    }
  }
  function open(id) {
    const t = TOPICS.find((x) => x.id === id) || TOPICS[0];
    stopPlay();
    grade = t.g;
    store.set("history.topic", t.id);
    renderGrades();
    build(t);
    renderTopics();
  }

  function stopPlay() {
    clearTimeout(playTimer);
    playTimer = 0;
    if (window.__histMedia) window.__histMedia.stopAudio();
    const b = $("play");
    b.querySelector("[data-i]").dataset.i = "play";
    b.setAttribute("aria-label", "تشغيل");
    icons(b);
  }
  $("play").addEventListener("click", () => {
    if (playTimer) { stopPlay(); return; }
    if (step >= topic.steps.length - 1) setStep(0);
    const b = $("play");
    b.querySelector("[data-i]").dataset.i = "pause";
    b.setAttribute("aria-label", "إيقاف");
    icons(b);
    // with the teacher's recording the next step waits for it to end; otherwise 9 seconds
    const run = async () => {
      const m = window.__histMedia;
      const said = m ? await m.narrate(topic.id + ":" + step) : false;
      if (!playTimer) return;
      playTimer = setTimeout(() => {
        if (!playTimer) return;
        if (step >= topic.steps.length - 1) { stopPlay(); return; }
        setStep(step + 1);
        run();
      }, said ? 1500 : 9000);
    };
    playTimer = -1;
    run();
  });
  window.__histIcons = icons;
  $("prev").addEventListener("click", () => { stopPlay(); setStep(step - 1); });
  $("next").addEventListener("click", () => { stopPlay(); setStep(step + 1); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { stopPlay(); setStep(step + 1); }
    if (e.key === "ArrowRight") { stopPlay(); setStep(step - 1); }
  });
  let modernOn = false;
  $("modern").addEventListener("click", () => {
    modernOn = !modernOn;
    $("modern").classList.toggle("on", modernOn);
    topic.modernLayer.classList.toggle("off", !modernOn);
  });

  window.__hist = { open, go: (i) => setStep(i, true), get step() { return step; }, get topic() { return topic && topic.id; } };
  open(store.get("history.topic") || "dawn");
})();
