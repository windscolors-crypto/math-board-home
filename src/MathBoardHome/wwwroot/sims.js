/* Science simulations by grade and lesson (Jordanian curriculum, 2nd term, grades 6–10).
   Every simulation is a PhET HTML file in /sims, Arabic, working without internet. */
(() => {
  "use strict";

  const SIMS = {
    "waves-intro": "مقدمة للموجات",
    "wave-on-a-string": "موجة على وتر",
    "sound-waves": "الموجات الصوتية",
    "energy-forms-and-changes": "أشكال الطاقة وتحولاتها",
    "acid-base-solutions": "محاليل حمض-قاعدة",
    "ph-scale": "مقياس pH",
    "bending-light": "انحناء الضوء",
    "geometric-optics": "هندسة البصريات",
    "balloons-and-static-electricity": "البالونات والكهرباء الساكنة",
    "circuit-construction-kit-dc": "بناء الدارة الكهربائية",
    "natural-selection": "الانتخاب الطبيعي",
    "states-of-matter": "حالات المادة",
    "build-a-molecule": "بناء جزيء",
    "balancing-chemical-equations": "موازنة المعادلات الكيميائية",
    "reactants-products-and-leftovers": "المتفاعلات والنواتج والفائض",
    "magnets-and-electromagnets": "المغناطيسات والمغناطيسات الكهربائية",
    "faradays-electromagnetic-lab": "مختبر فاراداي الكهرومغناطيسي",
    "gravity-and-orbits": "الجاذبية والأفلاك",
    "my-solar-system": "نظامي الشمسي",
    "greenhouse-effect": "الاحتباس الحراري",
    "under-pressure": "تحت الضغط",
    "density": "الكثافة",
    "buoyancy": "الطفو",
    "gravity-force-lab": "معمل قوة الجذب",
    "forces-and-motion-basics": "القوى والحركة",
    "friction": "الاحتكاك",
    "wave-interference": "تداخل الموجات",
  };

  // grade -> subjects -> lessons (only lessons that have a simulation)
  const GRADES = [
    { id: "6", name: "السادس", subjects: [{ name: "العلوم", lessons: [
      ["الصوت", "الموجات", ["waves-intro", "wave-on-a-string"]],
      ["الصوت", "الصوت والسمع", ["sound-waves"]],
      ["الحرارة", "الحرارة وطرائق انتقالها", ["energy-forms-and-changes"]],
      ["الحرارة", "الحرارة في حياتنا", ["energy-forms-and-changes"]],
    ] }] },
    { id: "7", name: "السابع", subjects: [{ name: "العلوم", lessons: [
      ["الحموض والقواعد", "خصائص الحموض والقواعد", ["acid-base-solutions"]],
      ["الحموض والقواعد", "الكواشف والرقم الهيدروجيني", ["ph-scale"]],
      ["الضوء", "الضوء: مفهومه وخصائصه", ["bending-light"]],
      ["الضوء", "تطبيقات على انعكاس الضوء", ["geometric-optics"]],
      ["الكهرباء", "الكهرباء الساكنة", ["balloons-and-static-electricity"]],
      ["الكهرباء", "الكهرباء المتحركة", ["circuit-construction-kit-dc"]],
      ["السلوك والتكيف", "التكيف والانقراض", ["natural-selection"]],
    ] }] },
    { id: "8", name: "الثامن", subjects: [{ name: "العلوم", lessons: [
      ["الحرارة", "درجة الحرارة وتدريجات قياسها", ["states-of-matter"]],
      ["الحرارة", "الحرارة والمادة", ["states-of-matter", "energy-forms-and-changes"]],
      ["الروابط والتفاعلات الكيميائية", "الروابط الكيميائية", ["build-a-molecule"]],
      ["الروابط والتفاعلات الكيميائية", "التفاعلات الكيميائية", ["balancing-chemical-equations", "reactants-products-and-leftovers"]],
      ["المغناطيسية", "المجال المغناطيسي", ["magnets-and-electromagnets", "faradays-electromagnetic-lab"]],
      ["المغناطيسية", "الكهرمغناطيسية", ["faradays-electromagnetic-lab", "magnets-and-electromagnets"]],
      ["علوم الطقس والفضاء", "استكشاف الفضاء", ["gravity-and-orbits"]],
    ] }] },
    { id: "9", name: "التاسع", subjects: [
      { name: "الفيزياء", lessons: [
        ["ميكانيكا الموائع", "المائع الساكن", ["under-pressure", "density", "buoyancy"]],
        ["ميكانيكا الموائع", "قياس الضغط", ["under-pressure"]],
        ["انكسار الضوء وتطبيقاته", "انكسار الضوء", ["bending-light"]],
        ["انكسار الضوء وتطبيقاته", "تطبيقات وظواهر بصرية", ["bending-light"]],
        ["انكسار الضوء وتطبيقاته", "العدسات الرقيقة", ["geometric-optics"]],
      ] },
      { name: "علوم الأرض والبيئة", lessons: [
        ["النظام الشمسي", "نشأة النظام الشمسي", ["my-solar-system", "gravity-and-orbits"]],
        ["النظام الشمسي", "مكونات النظام الشمسي", ["my-solar-system", "gravity-and-orbits"]],
        ["الغلاف الجوي", "خصائص الغلاف الجوي", ["greenhouse-effect"]],
        ["الغلاف الجوي", "تسخين الغلاف الجوي", ["greenhouse-effect", "energy-forms-and-changes"]],
      ] },
    ] },
    { id: "10", name: "العاشر", subjects: [
      { name: "الفيزياء", lessons: [
        ["تطبيقات على قوانين نيوتن", "الوزن وقانون الجذب العام", ["gravity-force-lab"]],
        ["تطبيقات على قوانين نيوتن", "تطبيقات على القوى", ["forces-and-motion-basics", "friction"]],
        ["تطبيقات على قوانين نيوتن", "القوة المركزية", ["gravity-and-orbits", "my-solar-system"]],
        ["الموائع", "الموائع الساكنة", ["under-pressure", "buoyancy"]],
        ["الحركة الموجية", "الموجات وصفاتها", ["wave-on-a-string", "waves-intro"]],
        ["الحركة الموجية", "خصائص الحركة الموجية", ["wave-interference"]],
      ] },
      { name: "الكيمياء", lessons: [
        ["التفاعلات والحسابات الكيميائية", "التفاعلات الكيميائية", ["balancing-chemical-equations"]],
        ["التفاعلات والحسابات الكيميائية", "الحسابات الكيميائية", ["reactants-products-and-leftovers"]],
      ] },
      { name: "علوم الأرض والبيئة", lessons: [
        ["المحيطات", "خصائص مياه المحيطات", ["density"]],
        ["المحيطات", "أمواج المحيط", ["waves-intro"]],
      ] },
    ] },
  ];

  // ---------------------------------------------------------------- icons
  const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    home: P('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
    back: P('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
    play: P('<path d="m7 4 13 8-13 8z"/>'),
  };
  document.querySelectorAll("[data-i]").forEach((el) => { el.innerHTML = ICONS[el.dataset.i] || ""; });

  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  // ---------------------------------------------------------------- grade list
  let grade = store.get("sims.grade") || "6";
  function renderGrades() {
    const nav = $("grades");
    nav.textContent = "";
    GRADES.forEach((g) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "grade" + (g.id === grade ? " on" : "");
      b.textContent = "الصف " + g.name;
      b.addEventListener("click", () => { grade = g.id; store.set("sims.grade", grade); renderGrades(); renderLessons(); });
      nav.appendChild(b);
    });
  }

  function renderLessons() {
    const box = $("lessons");
    box.textContent = "";
    box.scrollTop = 0;
    const g = GRADES.find((x) => x.id === grade) || GRADES[0];
    g.subjects.forEach((subj) => {
      if (g.subjects.length > 1) {
        const h = document.createElement("h2");
        h.className = "subject";
        h.textContent = subj.name;
        box.appendChild(h);
      }
      subj.lessons.forEach(([unit, lesson, sims]) => {
        const row = document.createElement("section");
        row.className = "lesson";
        const head = document.createElement("div");
        head.className = "lesson-head";
        head.innerHTML = "<b></b><small></small>";
        head.querySelector("b").textContent = lesson;
        head.querySelector("small").textContent = "وحدة " + unit;
        const cards = document.createElement("div");
        cards.className = "cards";
        sims.forEach((slug) => {
          const c = document.createElement("button");
          c.type = "button";
          c.className = "card";
          c.innerHTML = `<img alt="" loading="lazy"><span></span>`;
          c.querySelector("img").src = `sims/img/${slug}.png`;
          c.querySelector("span").textContent = SIMS[slug];
          c.addEventListener("click", () => openSim(slug, lesson));
          cards.appendChild(c);
        });
        row.append(head, cards);
        box.appendChild(row);
      });
    });
  }

  // ---------------------------------------------------------------- player
  function openSim(slug, lesson) {
    $("playerTitle").textContent = `${SIMS[slug]} — ${lesson}`;
    $("frame").src = `sims/${slug}.html`;
    $("browse").hidden = true;
    $("player").hidden = false;
  }
  function closeSim() {
    $("frame").src = "about:blank";
    $("player").hidden = true;
    $("browse").hidden = false;
  }
  $("backToList").addEventListener("click", closeSim);
  document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { location.href = "index.html"; }));
  document.addEventListener("contextmenu", (e) => e.preventDefault());

  renderGrades();
  renderLessons();
  window.__sims = { openSim, GRADES };
})();
