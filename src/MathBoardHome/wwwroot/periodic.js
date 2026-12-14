/* Periodic table with a Bohr model for each element (electrons per shell: K, L, M, N, O, P, Q). */
(() => {
  "use strict";

  const EL = window.ELEMENTS;
  const CATS = {
    alkali:     ["فلزات قلوية", "#F28B66"],
    alkaline:   ["فلزات قلوية ترابية", "#F5C26B"],
    transition: ["فلزات انتقالية", "#E8A0B4"],
    post:       ["فلزات أخرى", "#9FC5E8"],
    metalloid:  ["أشباه فلزات", "#8FD3B0"],
    nonmetal:   ["لافلزات", "#B6E36B"],
    halogen:    ["هالوجينات", "#5FD1D6"],
    noble:      ["غازات نبيلة", "#B9A6F0"],
    lanthanide: ["لانثانيدات", "#F2A7D8"],
    actinide:   ["أكتينيدات", "#D7B8F5"],
  };
  const SHELLS = ["K", "L", "M", "N", "O", "P", "Q"];
  const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const arList = (a) => a.map(ar).join("، ");

  // ---------------------------------------------------------------- icons
  const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    home: P('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
    x: P('<path d="M18 6 6 18M6 6l12 12"/>'),
    next: P('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
    prev: P('<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>'),
  };
  document.querySelectorAll("[data-i]").forEach((el) => { el.innerHTML = ICONS[el.dataset.i] || ""; });
  const $ = (id) => document.getElementById(id);

  // ---------------------------------------------------------------- table
  function place(e) {
    if (e.z >= 57 && e.z <= 71) return [9, 3 + (e.z - 57)];
    if (e.z >= 89 && e.z <= 103) return [10, 3 + (e.z - 89)];
    return [e.p, e.g];
  }
  const table = $("ptable");
  EL.forEach((e) => {
    const [row, col] = place(e);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "el";
    b.style.gridRow = row;
    b.style.gridColumn = col;
    b.style.setProperty("--c", (CATS[e.c] || ["", "#ccc"])[1]);
    b.innerHTML = `<small>${e.z}</small><b>${e.s}</b><span>${e.ar}</span>`;
    b.setAttribute("aria-label", e.ar);
    b.addEventListener("click", () => open(e.z));
    table.appendChild(b);
  });
  [[6, "57–71"], [7, "89–103"]].forEach(([row, text]) => {
    const d = document.createElement("div");
    d.className = "el gap";
    d.style.gridRow = row;
    d.style.gridColumn = 3;
    d.textContent = text;
    table.appendChild(d);
  });
  const legend = $("legend");
  Object.values(CATS).forEach(([name, color]) => {
    const li = document.createElement("li");
    li.innerHTML = `<i style="background:${color}"></i>${name}`;
    legend.appendChild(li);
  });

  // ---------------------------------------------------------------- Bohr model
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (name, attrs, parent) => {
    const el = document.createElementNS(NS, name);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    parent.appendChild(el);
    return el;
  };
  function drawBohr(e) {
    const svg = $("bohr");
    svg.textContent = "";
    const n = e.sh.length;
    const rNucleus = 46;
    const step = Math.min(44, (280 - rNucleus - 18) / n);
    const color = (CATS[e.c] || ["", "#ccc"])[1];

    svgEl("circle", { cx: 0, cy: 0, r: rNucleus, fill: color, stroke: "#17324A", "stroke-width": 3 }, svg);
    const A = Math.round(e.m || 0);
    const t1 = svgEl("text", { x: 0, y: -8, class: "nuc" }, svg);
    t1.textContent = `p = ${e.z}`;
    const t2 = svgEl("text", { x: 0, y: 20, class: "nuc" }, svg);
    t2.textContent = `n = ${Math.max(0, A - e.z)}`;

    e.sh.forEach((count, i) => {
      const r = rNucleus + 18 + step * (i + 1);
      svgEl("circle", { cx: 0, cy: 0, r, class: "orbit" }, svg);
      const g = svgEl("g", { class: "shell", style: `--dur:${18 + i * 7}s; --dir:${i % 2 ? -1 : 1}` }, svg);
      const dot = count > 18 ? 5 : count > 8 ? 7 : 10;
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2 - Math.PI / 2;
        svgEl("circle", { cx: r * Math.cos(a), cy: r * Math.sin(a), r: dot, class: "electron" }, g);
      }
      // shell letter and count on the left side, outside the dots
      const lbl = svgEl("text", { x: -r, y: -6, class: "shell-label" }, svg);
      lbl.textContent = `${SHELLS[i]}`;
    });
  }

  let current = 1;
  function open(z) {
    current = z;
    const e = EL[z - 1];
    const [catName, color] = CATS[e.c] || [e.c, "#ccc"];
    $("elTile").style.setProperty("--c", color);
    $("elTile").innerHTML = `<small>${e.z}</small><b>${e.s}</b>`;
    $("elName").textContent = e.ar;
    $("elEn").textContent = e.en;
    const valence = e.sh[e.sh.length - 1];
    const rows = [
      ["العدد الذري", ar(e.z)],
      ["الكتلة الذرية", e.m ? ar(String(Math.round(e.m * 100) / 100)).replace(".", "٫") : "—"],
      ["التوزيع الإلكتروني", `<span dir="ltr">${e.sh.map((c, i) => SHELLS[i] + ":" + ar(c)).join("  ")}</span><br><b>${arList(e.sh)}</b>`],
      ["إلكترونات المدار الأخير", ar(valence)],
      ["الدورة / المجموعة", `${ar(e.p)} / ${e.g ? ar(e.g) : "—"}`],
      ["النوع", catName],
      ["البروتونات / النيوترونات", `${ar(e.z)} / ${ar(Math.max(0, Math.round(e.m || 0) - e.z))}`],
    ];
    $("elFacts").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
    drawBohr(e);
    $("prevEl").disabled = z <= 1;
    $("nextEl").disabled = z >= EL.length;
    $("detail").hidden = false;
  }
  $("prevEl").addEventListener("click", () => current > 1 && open(current - 1));
  $("nextEl").addEventListener("click", () => current < EL.length && open(current + 1));
  $("detail").addEventListener("click", (e) => {
    if (e.target.id === "detail" || e.target.closest("[data-close]")) $("detail").hidden = true;
  });
  document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { location.href = "index.html"; }));
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  window.__pt = { open };
})();
