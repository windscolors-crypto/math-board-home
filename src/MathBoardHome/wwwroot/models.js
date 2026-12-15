/* 3D models for science lessons. Scanned specimens come from Smithsonian Open Access (CC0);
   the cells, the flower and the solar system are built here so their parts can carry Arabic names. */
import * as THREE from "three";
import { OrbitControls } from "./lib/three/OrbitControls.js";
import { GLTFLoader } from "./lib/three/GLTFLoader.js";
import { DRACOLoader } from "./lib/three/DRACOLoader.js";
import { mergeGeometries } from "./lib/three/BufferGeometryUtils.js";
import { ANATOMY, BODY_SYSTEMS, nameFor } from "./anatomy.js";
import { heartFlow, reflexArc, neuron, digestionStory } from "./motion.js";

// ================================================================ icons
const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  home: P('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  minus: P('<path d="M5 12h14"/>'),
  reset: P('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  spin: P('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
  cut: P('<path d="M4 20 20 4"/><path d="M14 4h6v6"/><circle cx="7" cy="7" r="3"/>'),
  drop: P('<path d="M12 2.7c-3.3 4.2-6 7.6-6 11.3a6 6 0 0 0 12 0c0-3.7-2.7-7.1-6-11.3z"/>'),
  play: P('<path d="M7 4v16l13-8z"/>'),
  pause: P('<path d="M8 4v16M16 4v16"/>'),
  prev: P('<path d="m9 6 6 6-6 6"/>'),
  next: P('<path d="m15 6-6 6 6 6"/>'),
  tag: P('<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
};
document.querySelectorAll("[data-i]").forEach((el) => { el.innerHTML = ICONS[el.dataset.i] || ""; });
const $ = (id) => document.getElementById(id);

// ================================================================ catalogue
const SI = "Smithsonian Open Access (CC0)";
const HRA = "NIH 3D / HuBMAP Human Reference Atlas (CC BY 4.0)";
const BODY_LESSON = "الثامن، العلوم: جسم الإنسان وصحته";
const MODELS = [
  { group: "الخلية", id: "animal-cell", name: "الخلية الحيوانية", color: "#F28B66", lesson: "التاسع، علوم حياتية: الأنسجة الحيوانية",
    desc: "مقطع في خلية حيوانية: الغشاء البلازمي شفاف لتظهر العضيات في الداخل.", build: animalCell, callouts: true },
  { group: "الخلية", id: "plant-cell", name: "الخلية النباتية", color: "#8BC34A", lesson: "التاسع، علوم حياتية: الأنسجة النباتية",
    desc: "تتميز عن الخلية الحيوانية بالجدار الخلوي والبلاستيدات الخضراء والفجوة العصارية الكبيرة.", build: plantCell, callouts: true },
  { group: "جسم الإنسان", id: "body", name: "أجهزة جسم الإنسان", color: "#E57373", lesson: BODY_LESSON,
    desc: "أعضاء جسم الإنسان في أماكنها الحقيقية. أظهري أو أخفي كل جهاز من الأزرار، والمسي أي عضو لتعرفي اسمه.",
    file: "body/body.glb", credit: HRA, anatomy: "BODY", merge: true, systems: true,
    labels: ["الدماغ", "القلب", "الرئتان", "الكبد", "الأمعاء الدقيقة", "الأمعاء الغليظة", "الكليتان", "المثانة", "الطحال", "العمود الفقري (الفقرات)", "عظام الحوض", "الحبل الشوكي"] },
  { group: "جسم الإنسان", id: "brain", name: "الدماغ", color: "#F0A08C", lesson: "الثامن، العلوم: الضبط والتنظيم",
    desc: "فصوص المخ والمخيخ وجذع الدماغ. شغّلي «مقطع» لترَي المهاد والبطينات وما في الداخل.",
    file: "body/brain.glb", credit: HRA, anatomy: "BRAIN", merge: true, view: [1, .25, .3],
    labels: ["الفص الجبهي", "الفص الجداري", "الفص الصدغي", "الفص القفوي", "المخيخ", "القنطرة (الجسر)", "النخاع المستطيل", "الجسم الثفني", "المهاد"] },
  { group: "جسم الإنسان", id: "eye", name: "العين", color: "#3D7FB8", lesson: "الثامن، العلوم: الضبط والتنظيم (أعضاء الحس)",
    desc: "العين اليمنى مكبّرة، مع العصب البصري والعضلات التي تحرّكها. شغّلي «مقطع» لترَي العدسة والشبكية.",
    file: "body/eye.glb", credit: HRA, anatomy: "EYE", view: [-.7, .3, 1],
    labels: ["القرنية", "القزحية", "البؤبؤ (الحدقة)", "العدسة", "الشبكية", "الصلبة", "المشيمية", "العصب البصري", "العضلة المستقيمة العلوية"] },
  { group: "جسم الإنسان", id: "heart", name: "القلب والأوعية الكبيرة", color: "#C8443E", lesson: BODY_LESSON + " (الجهاز الدوري)",
    desc: "حجرات القلب الأربع وصماماته والشرايين التاجية. الأحمر شرايين والأزرق أوردة. شغّلي «حركة الدم» لتتبّعي مسار الدم خطوة خطوة.",
    file: "body/heart.glb", credit: HRA, anatomy: "HEART", fit: 1.45, flow: true,
    labels: ["الأذين الأيمن", "الأذين الأيسر", "البطين الأيمن", "البطين الأيسر", "قوس الأبهر", "الوريد الأجوف العلوي", "الوريد الأجوف السفلي", "الجذع الرئوي (الشريان الرئوي)", "الأوردة الرئوية", "الشرايين التاجية"] },
  { group: "جسم الإنسان", id: "reflex", name: "الفعل المنعكس", color: "#F2B630", lesson: "الثامن، العلوم: الضبط والتنظيم",
    desc: "لماذا نسحب يدنا عن الشيء الساخن قبل أن نشعر بالألم؟ تابعي السيال العصبي خطوة خطوة.", build: reflexArc, motion: true, callouts: true, fit: 1.12 },
  { group: "جسم الإنسان", id: "neuron", name: "الخلية العصبية والسيال العصبي", color: "#B48FD9", lesson: "الثامن، العلوم: الضبط والتنظيم",
    desc: "أجزاء الخلية العصبية (العصبون)، وكيف ينتقل السيال العصبي فيها ثم إلى الخلية التالية.", build: neuron, motion: true, fit: 1.12 },
  { group: "جسم الإنسان", id: "respiratory", name: "الجهاز التنفسي", color: "#F0A7A7", lesson: BODY_LESSON + " (الجهاز التنفسي)",
    desc: "الحنجرة والقصبة الهوائية وتفرّعاتها، والرئتان بفصوصهما: ثلاثة في اليمنى واثنان في اليسرى.",
    file: "body/respiratory.glb", credit: HRA, anatomy: "RESPIRATORY",
    labels: ["الغضروف الدرقي (تفاحة آدم)", "القصبة الهوائية", "القصبة الرئيسية اليمنى", "القصبة الرئيسية اليسرى", "الفص العلوي للرئة اليمنى", "الفص الأوسط للرئة اليمنى", "الفص السفلي للرئة اليمنى", "الفص العلوي للرئة اليسرى", "الفص السفلي للرئة اليسرى"] },
  { group: "جسم الإنسان", id: "digestive", name: "الكبد والبنكرياس والأمعاء", color: "#D98A6C", lesson: BODY_LESSON + " (الجهاز الهضمي)",
    desc: "الكبد والمرارة والبنكرياس والأمعاء الدقيقة والغليظة. ملاحظة: المريء والمعدة غير موجودين في هذا المجسّم.",
    file: "body/digestive.glb", credit: HRA, anatomy: "DIGESTIVE",
    labels: ["الكبد", "المرارة (الحويصلة الصفراوية)", "البنكرياس", "الاثنا عشر", "الصائم", "اللفائفي", "القولون الصاعد", "القولون المستعرض", "القولون النازل", "الزائدة الدودية", "المستقيم"] },
  { group: "جسم الإنسان", id: "digestion", name: "رحلة اللقمة في الجهاز الهضمي", color: "#E0A050", lesson: BODY_LESSON + " (الجهاز الهضمي)",
    desc: "تابعي اللقمة من الفم إلى فتحة الشرج خطوة خطوة.",
    file: "body/digestion.glb", credit: HRA + " — الفم والمريء والمعدة مرسومة تقريبياً", anatomy: "DIGESTION", story: digestionStory,
    box: [[-.13, -.06, -.1], [.13, .76, .14]] },
  { group: "جسم الإنسان", id: "urinary", name: "الجهاز البولي", color: "#E3B04B", lesson: BODY_LESSON + " (الجهاز البولي)",
    desc: "الكليتان والحالبان والمثانة. شغّلي «مقطع» لترَي داخل الكلية: القشرة والأهرام الكلوية والحوض الكلوي.",
    file: "body/urinary.glb", credit: HRA, anatomy: "URINARY",
    labels: ["القشرة", "الهرم الكلوي (النخاع)", "الحوض الكلوي", "الحالب", "المثانة", "الإحليل (مجرى البول)", "الشريان الكلوي", "الوريد الكلوي"] },
  { group: "جسم الإنسان", id: "skeleton", name: "الهيكل العظمي", color: "#EEE6D2", lesson: BODY_LESSON + " (الجهاز الهيكلي)",
    desc: "الهيكل العظمي الكامل للإنسان: الجمجمة والعمود الفقري والقفص الصدري والأطراف.",
    file: "body/skeleton.glb", credit: "NIH 3D (CC BY 4.0)", bone: true },
  { group: "النبات", id: "flower", name: "تركيب الزهرة", color: "#E8A0B4", lesson: "العاشر، علوم حياتية: النباتات الوعائية البذرية",
    desc: "الأجزاء الذكرية (الأسدية) والأنثوية (الكربلة) حول التخت. أزيلت بتلتان ليظهر الداخل.", build: flower, callouts: true },
  { group: "النبات", id: "fern", name: "جذع سرخس شجري", color: "#4CAF50", lesson: "العاشر، علوم حياتية: النباتات الوعائية اللابذرية",
    desc: "قطعة من جذع سرخس شجري، وعليه آثار قواعد الأوراق (السعف) التي سقطت. السرخس نبات وعائي لا يُنتج بذوراً ويتكاثر بالأبواغ. (Cyathea furfuracea)", file: "fern.glb", credit: SI },
  { group: "اللافقاريات", id: "beetle", name: "خنفساء", color: "#C68B3E", lesson: "العاشر، علوم حياتية: اللافقاريات",
    desc: "من الحشرات (مفصليات الأرجل): جسم مقسّم إلى رأس وصدر وبطن، وستة أرجل مفصلية. (Psalidognathus superbus)", file: "beetle.glb", credit: SI },
  { group: "اللافقاريات", id: "crab", name: "سلطعون", color: "#E07B39", lesson: "العاشر، علوم حياتية: اللافقاريات",
    desc: "من القشريات (مفصليات الأرجل)، له هيكل خارجي صلب. (Lithodidae)", file: "crab.glb", credit: SI },
  { group: "اللافقاريات", id: "starfish", name: "نجم البحر", color: "#2F86C9", lesson: "العاشر، علوم حياتية: اللافقاريات",
    desc: "من شوكيات الجلد، جسمه متماثل شعاعياً بخمس أذرع. (Linckia laevigata)", file: "starfish.glb", credit: SI },
  { group: "الفقاريات", id: "fish", name: "سمكة النفّاخ الشوكية", color: "#16A3B8", lesson: "العاشر، علوم حياتية: الفقاريات",
    desc: "من الأسماك العظمية، تنفخ جسمها وتنتصب أشواكها للدفاع. (Diodon hystrix)", file: "fish.glb", credit: SI },
  { group: "الأحافير", id: "trilobite", name: "أحفورة ثلاثي الفصوص", color: "#A1887F", lesson: "السابع، العلوم: الأحافير",
    desc: "مفصلي أرجل بحري منقرض عاش قبل أكثر من 500 مليون سنة، وبقي أثره في الصخر. (Poliella prima)", file: "trilobite.glb", credit: SI },
  { group: "الأحافير", id: "mammoth", name: "هيكل الماموث الصوفي", color: "#8D6E63", lesson: "السابع، العلوم: التكيف والانقراض / الأحافير",
    desc: "ثديي منقرض تكيّف مع البرد بفرو كثيف ونابين طويلين، وانقرض قبل نحو 4000 سنة. (Mammuthus primigenius)", file: "mammoth.glb", credit: SI, rot: [-Math.PI / 2, 0, 0] },
  { group: "الفضاء", id: "solar", name: "المجموعة الشمسية", color: "#F2B630", lesson: "التاسع، علوم الأرض: النظام الشمسي / السادس: الفضاء والكون",
    desc: "الكواكب الثمانية تدور حول الشمس. الأحجام والمسافات ليست بالمقياس الحقيقي.", build: solarSystem },
];

// ================================================================ scene
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 200);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.2));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(3, 5, 4);
scene.add(key);
const fill = new THREE.DirectionalLight(0xbcd4ff, .6);
fill.position.set(-4, -2, -3);
scene.add(fill);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = .08;
controls.enablePan = false;
controls.rotateSpeed = .8;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };

const draco = new DRACOLoader();
draco.setDecoderPath("./lib/three/draco/");
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);

let root = null;           // the model on stage
let labels = [];           // { el, obj, offset }
let tickers = [];          // per-frame animations of the current model
let showNames = true;
let autoSpin = false;

function resize() {
  const r = canvas.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height);
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);

function clear() {
  if (root) {
    scene.remove(root);
    root.traverse((o) => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach((m) => m.dispose?.()); });
  }
  root = null;
  stopStory();
  labels.forEach((l) => { l.el.remove(); l.line?.remove(); });
  labels = [];
  tickers = [];
  pickable = [];
  picked = null;
  $("pick").hidden = true;
}

/** Frames the model: centred at the origin, camera far enough to see it whole. */
function frame(obj, distanceFactor = 1.6, view = null, fitBox = false) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  obj.position.sub(center);
  const radius = Math.max(size.x, size.y, size.z) / 2 || 1;
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  // fitBox: fill the stage's width and height with the model, leaving a margin for its names
  const dist = fitBox
    ? Math.max(size.y / 2 / tv, size.x / 2 / (tv * camera.aspect)) * distanceFactor + size.z / 2
    : (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * distanceFactor * .62;
  camera.near = dist / 100;
  camera.far = dist * 100;
  camera.updateProjectionMatrix();
  home.position = view ? new THREE.Vector3(...view).setLength(dist) : new THREE.Vector3(0, radius * .35, dist);
  home.dist = dist;
  camera.position.copy(home.position);
  controls.target.set(0, 0, 0);
  controls.minDistance = dist * .25;
  controls.maxDistance = dist * 3;
  controls.update();
}
const home = { position: new THREE.Vector3(0, 0, 5), dist: 5 };

function addLabel(text, obj, offset = new THREE.Vector3(), below = false, stem = 0) {
  const el = document.createElement("div");
  el.className = below ? "label below" : "label";
  if (stem) el.style.setProperty("--stem", `calc(var(--u) * ${stem})`);
  el.textContent = text;
  el.hidden = !showNames;
  $("labels").appendChild(el);
  const entry = { el, obj, offset, below };
  labels.push(entry);
  return entry;
}
function removeLabel(entry) {
  entry.el.remove();
  entry.line?.remove();
  labels = labels.filter((l) => l !== entry);
}
const motionCtx = {
  addLabel,
  removeLabel,
  // hides (or brings back) the model's own names while a story shows its own
  // glides the camera to a point of the model (its own coordinates), showing `height` of it
  focus(model, p, height) {
    const target = model.localToWorld(new THREE.Vector3(...p));
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(height / 2 / tv, height * .6 / (tv * camera.aspect)) * 1.25;
    const dir = camera.position.clone().sub(controls.target).normalize();
    focusAnim = { t: 0, fromT: controls.target.clone(), toT: target, fromP: camera.position.clone(), toP: target.clone().addScaledVector(dir, dist) };
  },
  setOtherLabels(on) { for (const l of labels) if (!on || l.storyHidden) { l.hiddenBySystem = !on; l.storyHidden = !on; } },
};

let focusAnim = null;
function focusTick(dt) {
  if (!focusAnim) return;
  focusAnim.t = Math.min(1, focusAnim.t + dt / 1.2);
  const k = focusAnim.t * focusAnim.t * (3 - 2 * focusAnim.t);
  controls.target.lerpVectors(focusAnim.fromT, focusAnim.toT, k);
  camera.position.lerpVectors(focusAnim.fromP, focusAnim.toP, k);
  if (focusAnim.t >= 1) focusAnim = null;
}

const tmp = new THREE.Vector3();
const lines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
lines.setAttribute("class", "lines");
$("labels").appendChild(lines);

/* Body models have many parts close together, so their names stand in two columns
   beside the model, each joined to its part by a thin line. */
function placeCallouts() {
  const r = canvas.getBoundingClientRect();
  const camDir = new THREE.Vector3();
  camera.getWorldDirection(camDir);
  // the model's outline on screen
  const box = new THREE.Box3().setFromObject(root);
  let minX = Infinity, maxX = -Infinity;
  for (let i = 0; i < 8; i++) {
    tmp.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
    const x = (tmp.x * .5 + .5) * r.width;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
  }
  const cx = (minX + maxX) / 2;
  const gap = r.width * .03;
  const sysW = $("systems").hidden ? 0 : $("systems").getBoundingClientRect().width + r.width * .02;
  const cols = { left: [], right: [] };
  const hint = document.querySelector(".hint");
  const hintTop = hint && hint.offsetParent ? hint.getBoundingClientRect().top : Infinity;
  const bottom = Math.min($("controls").getBoundingClientRect().top, hintTop) - r.top - 10;
  for (const l of labels) {
    const visible = showNames && !l.hiddenBySystem;
    l.obj.getWorldPosition(tmp);
    const behind = tmp.clone().sub(camera.position).dot(camDir) < 0;
    tmp.project(camera);
    l.px = (tmp.x * .5 + .5) * r.width; l.py = (-tmp.y * .5 + .5) * r.height;
    l.el.classList.add("callout");
    if (!visible || behind) { l.el.style.display = "none"; l.line?.setAttribute("visibility", "hidden"); continue; }
    l.el.style.display = "";
    (l.px < cx ? cols.left : cols.right).push(l);
  }
  const widest = (list) => list.reduce((w, l) => Math.max(w, l.el.offsetWidth), 0);
  const leftX = Math.max(sysW + widest(cols.left) + 12, Math.min(minX - gap, cx - r.width * .12));
  const rightX = Math.min(r.width - widest(cols.right) - 12, Math.max(maxX + gap, cx + r.width * .12));
  for (const [side, list] of Object.entries(cols)) {
    list.sort((a, b) => a.py - b.py);
    const h = (list[0]?.el.offsetHeight || 30) + 6;
    let y = h / 2;
    for (const l of list) { l.y = Math.max(l.py, y); y = l.y + h; }
    // pull the column back up if it ran past the bottom
    let next = bottom - h / 2 + h;
    for (let i = list.length - 1; i >= 0; i--) { list[i].y = Math.min(list[i].y, next - h); next = list[i].y; }
    for (const l of list) {
      const x = side === "left" ? leftX : rightX;
      l.el.style.transform = `translate(${x}px, ${l.y}px) translate(${side === "left" ? "-100%" : "0"}, -50%)`;
      if (!l.line) { l.line = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); lines.appendChild(l.line); }
      const ex = side === "left" ? x + 4 : x - 4;
      l.line.setAttribute("points", `${ex},${l.y} ${ex + (side === "left" ? 14 : -14)},${l.y} ${l.px},${l.py}`);
      l.line.setAttribute("visibility", "visible");
      l.el.classList.remove("behind");
    }
  }
  lines.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
}

function placeLabels() {
  if ((currentModel?.anatomy || currentModel?.callouts) && root) return placeCallouts();
  const r = canvas.getBoundingClientRect();
  const camDir = new THREE.Vector3();
  camera.getWorldDirection(camDir);
  for (const l of labels) {
    l.obj.getWorldPosition(tmp).add(l.offset);
    const toPoint = tmp.clone().sub(camera.position);
    const behind = toPoint.normalize().dot(camDir) < 0;
    tmp.project(camera);
    const x = (tmp.x * .5 + .5) * r.width, y = (-tmp.y * .5 + .5) * r.height;
    l.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, ${l.below ? "var(--stem, 10px)" : "calc(-100% - var(--stem, 10px))"})`;
    l.el.style.display = behind || !showNames || l.hiddenBySystem ? "none" : "";
    // dim labels whose part is on the far side of the model
    const depthSide = l.obj.getWorldPosition(new THREE.Vector3()).sub(controls.target).dot(camera.position.clone().sub(controls.target).normalize());
    l.el.classList.toggle("behind", depthSide < -0.05 * home.dist);
  }
}

let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000);
  last = now;
  tickers.forEach((t) => t(dt));
  storyTick(dt);
  focusTick(dt);
  if (autoSpin && root) root.rotation.y += dt * .35;
  if (cutOn) { camera.getWorldDirection(clipPlane.normal); clipPlane.constant = -clipPlane.normal.dot(controls.target); }
  controls.update();
  renderer.render(scene, camera);
  placeLabels();
});

// ================================================================ materials
const mat = (color, opts = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .55, metalness: 0 }, opts));
const glass = (color, opacity = .25) => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: .3, transmission: 0, depthWrite: false, side: THREE.DoubleSide });
const mesh = (geo, material, pos = [0, 0, 0]) => { const m = new THREE.Mesh(geo, material); m.position.set(...pos); return m; };
const anchor = (parent, pos) => { const o = new THREE.Object3D(); o.position.set(...pos); parent.add(o); return o; };
const rnd = (a, b) => a + Math.random() * (b - a);
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function mitochondrion(len = .55) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CapsuleGeometry(.14, len, 8, 16), mat(0xE8833A)));
  const inner = new THREE.Mesh(new THREE.TorusKnotGeometry(.07, .02, 48, 6, 2, 5), mat(0xF6C177));
  inner.scale.set(len * 1.6, .9, .9);
  inner.rotation.z = Math.PI / 2;
  g.add(inner);
  return g;
}
function golgi() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const disc = new THREE.Mesh(new THREE.TorusGeometry(.32 - i * .02, .05, 8, 32, Math.PI * 1.2), mat(0x7E57C2));
    disc.position.y = i * .11;
    disc.rotation.x = Math.PI / 2;
    g.add(disc);
  }
  return g;
}
function erRibbon(radius, color) {
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 1.4;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(i * .7) * .12, Math.sin(a) * radius));
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .045, 8, false), mat(color));
}

// ================================================================ built models
function animalCell() {
  const g = new THREE.Group();
  const r = seeded(7);
  const membrane = mesh(new THREE.SphereGeometry(2, 64, 48), glass(0xF8B4A0, .22));
  membrane.scale.set(1.15, .9, 1);
  g.add(membrane);
  const nucleus = mesh(new THREE.SphereGeometry(.62, 48, 32), glass(0x5C6BC0, .65), [-.2, .05, 0]);
  g.add(nucleus);
  const nucleolus = mesh(new THREE.SphereGeometry(.22, 24, 16), mat(0x283593), [-.1, .12, .1]);
  g.add(nucleolus);
  const rough = erRibbon(.95, 0x4FC3F7); rough.position.set(-.2, 0, 0); g.add(rough);
  for (let i = 0; i < 70; i++) {  // ribosomes on and around the rough ER
    const a = r() * Math.PI * 1.4, rad = .95 + rnd(-.06, .06);
    g.add(mesh(new THREE.SphereGeometry(.028, 6, 6), mat(0x263238), [-.2 + Math.cos(a) * rad, rnd(-.15, .15), Math.sin(a) * rad]));
  }
  const smooth = erRibbon(1.25, 0x80DEEA); smooth.position.set(-.1, -.35, 0); smooth.rotation.y = 2.2; g.add(smooth);
  const gol = golgi(); gol.position.set(1.05, .2, -.3); gol.rotation.z = .4; g.add(gol);
  const mitos = [];
  [[1.2, -.5, .5], [-1.3, -.4, .6], [.6, .8, .7], [-.9, .7, -.6], [1.4, .3, -.6]].forEach((p, i) => {
    const m = mitochondrion(.45 + (i % 3) * .1); m.position.set(...p); m.rotation.set(r() * 3, r() * 3, r() * 3); g.add(m); mitos.push(m);
  });
  const lyso = [];
  [[.9, -.9, -.2], [-.6, -.9, .2], [.2, -.7, -.9]].forEach((p) => { const l = mesh(new THREE.SphereGeometry(.15, 20, 16), mat(0xEC407A), p); g.add(l); lyso.push(l); });
  const centro = new THREE.Group();
  for (let i = 0; i < 2; i++) { const c = mesh(new THREE.CylinderGeometry(.06, .06, .3, 12), mat(0x9E9D24)); c.rotation.z = i * Math.PI / 2; centro.add(c); }
  centro.position.set(.55, .55, .2); g.add(centro);

  addLabel("الغشاء البلازمي", anchor(g, [0, 1.8, .2]));
  addLabel("النواة", nucleus, new THREE.Vector3(0, .62, 0));
  addLabel("النوية", nucleolus, new THREE.Vector3(.15, -.05, .2));
  addLabel("الشبكة الإندوبلازمية الخشنة", anchor(g, [-1.25, .25, .3]));
  addLabel("الشبكة الإندوبلازمية الملساء", anchor(g, [-.2, -.95, 1.0]));
  addLabel("جهاز غولجي", anchor(g, [1.55, .55, -.3]));
  addLabel("الميتوكندريا", mitos[0], new THREE.Vector3(.15, -.2, 0));
  addLabel("الجسم المحلل", lyso[0], new THREE.Vector3(.25, -.25, 0));
  addLabel("الجسم المركزي", centro, new THREE.Vector3(-.05, -.25, .1));
  addLabel("السيتوبلازم", anchor(g, [-1.6, -.9, .9]));
  return g;
}

function plantCell() {
  const g = new THREE.Group();
  const W = 3.6, H = 2.4, D = 2.4;
  const wall = mesh(new THREE.BoxGeometry(W, H, D), glass(0x7CB342, .2));
  g.add(wall);
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, D)), new THREE.LineBasicMaterial({ color: 0x558B2F })));
  const membrane = mesh(new THREE.BoxGeometry(W - .18, H - .18, D - .18), glass(0xC5E1A5, .12));
  g.add(membrane);
  const vacuole = mesh(new THREE.SphereGeometry(1, 48, 32), glass(0x4FC3F7, .35), [.2, 0, 0]);
  vacuole.scale.set(1.25, .85, .85);
  g.add(vacuole);
  const nucleus = mesh(new THREE.SphereGeometry(.38, 40, 28), glass(0x5C6BC0, .7), [-1.25, .55, .4]);
  g.add(nucleus);
  g.add(mesh(new THREE.SphereGeometry(.13, 20, 16), mat(0x283593), [-1.2, .6, .5]));
  const chloros = [];
  [[-1.3, -.6, .6], [1.35, .75, .5], [1.4, -.7, -.5], [-.4, .9, -.7], [.5, -.95, .7], [-1.35, -.4, -.7]].forEach((p, i) => {
    const c = new THREE.Group();
    const body = mesh(new THREE.SphereGeometry(.26, 28, 20), mat(0x43A047));
    body.scale.set(1.6, .7, 1);
    c.add(body);
    for (let k = -2; k <= 2; k++) c.add(mesh(new THREE.CylinderGeometry(.07, .07, .1, 12), mat(0x1B5E20), [k * .12, 0, 0]));
    c.position.set(...p);
    c.rotation.set(i, i * .7, 0);
    g.add(c);
    chloros.push(c);
  });
  const mito = mitochondrion(.4); mito.position.set(-.6, -.85, -.6); g.add(mito);
  addLabel("الجدار الخلوي", anchor(g, [W / 2 - .05, H / 2 - .05, D / 2]));
  addLabel("الغشاء البلازمي", anchor(g, [-W / 2 + .2, -H / 2 + .1, D / 2 - .1]));
  addLabel("الفجوة العصارية", vacuole, new THREE.Vector3(0, .5, .3));
  addLabel("النواة", nucleus, new THREE.Vector3(0, .38, 0));
  addLabel("البلاستيدات الخضراء", chloros[1]);
  addLabel("الميتوكندريا", mito);
  addLabel("السيتوبلازم", anchor(g, [-.9, -.2, 1]));
  return g;
}

function flower() {
  const g = new THREE.Group();
  const stem = mesh(new THREE.CylinderGeometry(.08, .1, 1.2, 16), mat(0x558B2F), [0, -1, 0]);
  g.add(stem);
  const receptacle = mesh(new THREE.SphereGeometry(.32, 24, 16), mat(0x7CB342), [0, -.35, 0]);
  receptacle.scale.set(1, .6, 1);
  g.add(receptacle);
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(.55, .4, .5, 1.3, 0, 1.6);
  petalShape.bezierCurveTo(-.5, 1.3, -.55, .4, 0, 0);
  const petalGeo = new THREE.ShapeGeometry(petalShape, 16);
  const sepals = [], petals = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const s = new THREE.Mesh(petalGeo, mat(0x689F38, { side: THREE.DoubleSide }));
    s.scale.setScalar(.6);
    s.position.set(0, -.4, 0);
    s.rotation.set(-1.9, 0, 0, "YXZ");
    s.rotation.y = a + .6;
    g.add(s); sepals.push(s);
    if (i === 0 || i === 1) continue; // two petals removed to show the inside
    const p = new THREE.Mesh(petalGeo, mat(0xF06292, { side: THREE.DoubleSide }));
    p.position.set(0, -.3, 0);
    p.rotation.set(-.85, 0, 0, "YXZ");
    p.rotation.y = a;
    g.add(p); petals.push(p);
  }
  // carpel: ovary, style, stigma
  const ovary = mesh(new THREE.SphereGeometry(.26, 28, 20), glass(0xAED581, .6), [0, -.1, 0]);
  ovary.scale.set(1, 1.2, 1);
  g.add(ovary);
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.SphereGeometry(.05, 12, 10), mat(0xFFF59D), [Math.cos(i * 1.6) * .1, -.15 + (i % 2) * .12, Math.sin(i * 1.6) * .1]));
  const style = mesh(new THREE.CylinderGeometry(.035, .05, .9, 12), mat(0x9CCC65), [0, .55, 0]);
  g.add(style);
  const stigma = mesh(new THREE.SphereGeometry(.1, 20, 16), mat(0x33691E), [0, 1.02, 0]);
  stigma.scale.set(1.4, .6, 1.4);
  g.add(stigma);
  // stamens: filament + anther
  let anther0 = null, filament0 = null;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + .3;
    const fil = new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, .8, 8), mat(0xFFF9C4));
    fil.position.set(Math.cos(a) * .32, .25, Math.sin(a) * .32);
    fil.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35);
    g.add(fil);
    const anth = mesh(new THREE.CapsuleGeometry(.045, .12, 6, 10), mat(0xFFB300), [Math.cos(a) * .46, .64, Math.sin(a) * .46]);
    g.add(anth);
    if (i === 1) { anther0 = anth; filament0 = fil; }
  }
  addLabel("البتلة", anchor(g, [-.85, .65, .6]));
  addLabel("السبلة", anchor(g, [.85, -.75, .5]));
  addLabel("الميسم", stigma, new THREE.Vector3(0, .1, 0));
  addLabel("القلم", anchor(g, [.03, .6, .05]));
  addLabel("المبيض والبويضات", anchor(g, [-.2, -.05, .3]));
  addLabel("المتك", anther0, new THREE.Vector3(.05, .05, 0));
  addLabel("الخيط", anchor(g, [.45, .25, .2]));
  addLabel("التخت", anchor(g, [.3, -.45, .3]));
  addLabel("الساق", stem, new THREE.Vector3(0, -.3, 0));
  return g;
}

function solarSystem() {
  const g = new THREE.Group();
  const sun = mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ color: 0xFFC107 }));
  g.add(sun);
  g.add(new THREE.PointLight(0xffffff, 40, 0, 1.4));
  const planets = [
    ["عطارد", .14, 1.8, 0x9E9E9E, 4.1], ["الزهرة", .24, 2.5, 0xE6C07B, 1.6], ["الأرض", .26, 3.3, 0x2F86C9, 1],
    ["المريخ", .19, 4.1, 0xD8572A, .53], ["المشتري", .62, 5.4, 0xD9A066, .084], ["زحل", .52, 6.9, 0xE8D08A, .034],
    ["أورانوس", .38, 8.1, 0x7FD6E0, .012], ["نبتون", .37, 9.2, 0x4062BB, .006],
  ];
  planets.forEach(([name, size, dist, color, speed], i) => {
    const orbit = new THREE.Mesh(new THREE.RingGeometry(dist - .01, dist + .01, 128), new THREE.MeshBasicMaterial({ color: 0x9FB6C8, side: THREE.DoubleSide, transparent: true, opacity: .35 }));
    orbit.rotation.x = -Math.PI / 2;
    g.add(orbit);
    const pivot = new THREE.Object3D();
    pivot.rotation.y = i * 1.3;
    g.add(pivot);
    const planet = mesh(new THREE.SphereGeometry(size, 32, 24), mat(color, { roughness: .8 }), [dist, 0, 0]);
    pivot.add(planet);
    if (name === "زحل") {
      const ring = new THREE.Mesh(new THREE.RingGeometry(size * 1.3, size * 2.1, 64), new THREE.MeshStandardMaterial({ color: 0xD8C38A, side: THREE.DoubleSide, transparent: true, opacity: .8 }));
      ring.rotation.x = -Math.PI / 2.4;
      planet.add(ring);
    }
    if (name === "الأرض") {
      const moon = mesh(new THREE.SphereGeometry(.07, 16, 12), mat(0xCFD8DC), [.45, 0, 0]);
      planet.add(moon);
    }
    addLabel(name, planet, new THREE.Vector3(0, size + .05, 0));
    tickers.push((dt) => { pivot.rotation.y += dt * speed * .6; planet.rotation.y += dt; });
  });
  addLabel("الشمس", sun, new THREE.Vector3(0, 1.05, 0));
  return g;
}

// ================================================================ human-body models
let pickable = [];         // meshes the teacher can touch to see their names
let picked = null;
let systemsState = {};
const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
let cutOn = false;

/** Turns a loaded anatomy scene into coloured, touchable parts with Arabic names. */
function prepareAnatomy(scene3d, m) {
  const rules = ANATOMY[m.anatomy];
  scene3d.updateMatrixWorld(true);
  const parts = new Map();   // Arabic name -> { info, geos, meshes }
  scene3d.traverse((o) => {
    if (!o.isMesh) return;
    const info = nameFor(rules, o, scene3d) || { ar: "", color: "#CCCCCC" };
    if (info.hide) { o.visible = false; return; }
    const geo = o.geometry;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    let entry = parts.get(info.ar);
    if (!entry) parts.set(info.ar, entry = { info, geos: [], meshes: [] });
    entry.meshes.push(o);
    if (m.merge) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", geo.attributes.position);
      g.setAttribute("normal", geo.attributes.normal);
      if (geo.index) g.setIndex(geo.index);
      g.applyMatrix4(o.matrixWorld);
      entry.geos.push(g.index ? g : g);
    }
  });

  const out = new THREE.Group();
  const makeMat = (info) => {
    const skin = info.system === "skin";
    return new THREE.MeshStandardMaterial({
      color: info.color, roughness: .55, metalness: 0, side: THREE.DoubleSide,
      transparent: skin || info.opacity < 1, opacity: skin ? .14 : info.opacity ?? 1, depthWrite: !(skin || info.opacity < 1), clippingPlanes: [clipPlane], clipShadows: false,
    });
  };
  for (const [ar, entry] of parts) {
    if (m.merge) {
      const indexed = entry.geos.filter((g) => g.index), plain = entry.geos.filter((g) => !g.index);
      for (const list of [indexed, plain]) {
        if (!list.length) continue;
        const merged = mergeGeometries(list, false);
        if (!merged) continue;
        const mesh = new THREE.Mesh(merged, makeMat(entry.info));
        mesh.userData.part = entry.info;
        if (entry.info.system === "skin") mesh.renderOrder = 2;
        out.add(mesh);
      }
    } else {
      for (const o of entry.meshes) {
        o.material = makeMat(entry.info);
        o.userData.part = entry.info;
      }
    }
  }
  if (!m.merge) out.add(scene3d);
  out.traverse((o) => { if (o.isMesh && o.userData.part && o.userData.part.system !== "skin") pickable.push(o); });

  // labels sit on the middle of each named part
  const box = new THREE.Box3(), tmpBox = new THREE.Box3();
  out.updateMatrixWorld(true);
  for (const text of m.labels || []) {
    box.makeEmpty();
    out.traverse((o) => { if (o.isMesh && o.userData.part?.ar === text) { tmpBox.setFromObject(o); box.union(tmpBox); } });
    if (box.isEmpty()) continue;
    const c = box.getCenter(new THREE.Vector3());
    const a = new THREE.Object3D();
    a.position.copy(c);
    a.userData.labelFor = text;
    out.add(a);
    addLabel(text, a);
  }
  return out;
}

function prepareBones(scene3d) {
  const bone = new THREE.MeshStandardMaterial({ color: 0xEDE3CC, roughness: .6, metalness: 0, side: THREE.DoubleSide, clippingPlanes: [clipPlane] });
  scene3d.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    o.material = bone;
  });
  return scene3d;
}

function renderSystems(m) {
  const bar = $("systems");
  bar.innerHTML = "";
  bar.hidden = !m.systems;
  if (!m.systems) return;
  systemsState = {};
  for (const sys of BODY_SYSTEMS) {
    systemsState[sys.id] = true;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sys on";
    b.innerHTML = `<i style="--c:${sys.color}"></i><span></span>`;
    b.querySelector("span").textContent = sys.name;
    b.addEventListener("click", () => {
      systemsState[sys.id] = !systemsState[sys.id];
      b.classList.toggle("on", systemsState[sys.id]);
      applySystems();
    });
    bar.appendChild(b);
  }
  applySystems();
}
function applySystems() {
  if (!root) return;
  const shown = new Set();
  root.traverse((o) => {
    const sys = o.userData.part?.system;
    if (o.isMesh && sys) { o.visible = systemsState[sys] !== false; if (o.visible) shown.add(o.userData.part.ar); }
  });
  for (const l of labels) l.hiddenBySystem = !shown.has(l.obj.userData.labelFor);
  if (picked && !picked.visible) unpick();
}

function unpick() {
  if (picked) picked.material.emissive.setHex(0x000000);
  picked = null;
  $("pick").hidden = true;
}
function pickAt(clientX, clientY) {
  if (!pickable.length) return;
  const r = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(pickable.filter((o) => o.visible && (function v(x) { return !x || (x.visible && v(x.parent)); })(o.parent)), false)
    .filter((h) => !cutOn || clipPlane.distanceToPoint(h.point) >= 0);
  unpick();
  if (!hits.length) return;
  picked = hits[0].object;
  picked.material.emissive.setHex(0x3a3a3a);
  const info = picked.userData.part;
  $("pickName").textContent = info.ar;
  const sys = BODY_SYSTEMS.find((s) => s.id === info.system);
  $("pickSys").textContent = sys && currentModel?.systems ? sys.name : "";
  $("pickDot").style.background = info.color;
  $("pick").hidden = false;
}
let downAt = null;
canvas.addEventListener("pointerdown", (e) => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener("pointerup", (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  if (moved < 10 && performance.now() - downAt.t < 600) pickAt(e.clientX, e.clientY);
  downAt = null;
});

// ================================================================ loading a model
let currentModel = null;
let currentId = null;
async function show(m) {
  if (currentId === m.id) return;
  currentId = m.id;
  currentModel = m;
  document.querySelectorAll(".item").forEach((b) => b.classList.toggle("on", b.dataset.id === m.id));
  clear();
  $("title").textContent = m.name;
  $("lesson").textContent = m.lesson;
  $("desc").textContent = m.desc;
  $("credit").textContent = m.credit ? "3D: " + m.credit : "";
  renderSystems(m);
  document.querySelector(".hint")?.toggleAttribute("hidden", !!(m.anatomy || m.motion));
  $("flow").hidden = !m.flow;
  $("cut").hidden = !(m.anatomy || m.bone);
  setCut(false);
  try {
    if (m.build) {
      root = m.build(motionCtx);
      scene.add(root);
      if (root.userData.story) startStory(root.userData.story);
      frame(root, m.fit || (m.id === "solar" ? 1.15 : m.id === "plant-cell" ? 2 : 1.6), null, !!m.motion);
      if (m.id === "solar") { home.position.set(0, home.dist * .75, home.dist * .75); camera.position.copy(home.position); }
    } else {
      $("loading").hidden = false;
      const gltf = await loader.loadAsync("models/" + m.file);
      if (currentId !== m.id) return;
      root = new THREE.Group();
      if (m.rot) gltf.scene.rotation.set(...m.rot);
      if (m.anatomy) root.add(prepareAnatomy(gltf.scene, m));
      else if (m.bone) root.add(prepareBones(gltf.scene));
      else root.add(gltf.scene);
      scene.add(root);
      if (m.box) {
        // frame only part of the model (the trunk and head, not the legs)
        const b = new THREE.Box3(new THREE.Vector3(...m.box[0]), new THREE.Vector3(...m.box[1]));
        const holder = new THREE.Mesh(new THREE.BoxGeometry(...b.getSize(new THREE.Vector3()).toArray()));
        b.getCenter(holder.position);
        const c = b.getCenter(new THREE.Vector3());
        frame(holder, m.fit || 1.15, m.view, true);
        root.position.sub(c);
      } else frame(root, m.fit || (m.anatomy || m.bone ? 1.9 : 1.6), m.view);
      if (m.story) startStory(m.story(root.children[0], motionCtx));
    }
  } catch (err) {
    $("desc").textContent = "تعذّر تحميل هذا المجسّم.";
    console.error(err);
  } finally {
    $("loading").hidden = true;
  }
}

// ================================================================ stories (things that move, step by step)
let story = null;
function startStory(s) {
  stopStory();
  story = s;
  s.t = 0; s.i = -1; s.speed = 1; s.playing = true;
  s.starts = [];
  let acc = 0;
  for (const st of s.steps) { s.starts.push(acc); acc += st.d; }
  s.total = acc;
  $("story").hidden = false;
  $("storyText").hidden = false;
  $("stage").classList.add("storying");
  resize();
  setPlaying(true);
  $("storySlow").classList.remove("on");
}
function stopStory() {
  if (!story) return;
  story.stop?.();
  story = null;
  $("story").hidden = true;
  $("storyText").hidden = true;
  $("stage").classList.remove("storying");
  resize();
  focusAnim = null;
  if ($("flow").classList.contains("on")) { camera.position.copy(home.position); controls.target.set(0, 0, 0); }
  $("flow").classList.remove("on");
}
function goStep(k) {
  if (!story) return;
  story.t = story.starts[(k + story.steps.length) % story.steps.length] + .001;
}
function setPlaying(on) {
  story.playing = on;
  $("storyPlay").innerHTML = ICONS[on ? "pause" : "play"];
  $("storyPlay").setAttribute("aria-label", on ? "إيقاف مؤقت" : "تشغيل");
}
function storyTick(dt) {
  if (!story) return;
  const step = story.playing ? dt * story.speed : 0;
  story.t = (story.t + step) % story.total;
  let i = story.steps.length - 1;
  while (i > 0 && story.starts[i] > story.t) i--;
  if (i !== story.i) {
    story.i = i;
    const num = document.createElement("b");
    const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
    num.textContent = ar(i + 1) + " من " + ar(story.steps.length);
    $("storyText").replaceChildren(num, story.steps[i].text);
  }
  story.update(story.t, i, (story.t - story.starts[i]) / story.steps[i].d, step);
}
$("storyPlay").addEventListener("click", () => story && setPlaying(!story.playing));
$("storyPrev").addEventListener("click", () => story && goStep(story.i - 1));
$("storyNext").addEventListener("click", () => story && goStep(story.i + 1));
$("storySlow").addEventListener("click", () => {
  if (!story) return;
  story.speed = story.speed === 1 ? .5 : 1;
  $("storySlow").classList.toggle("on", story.speed !== 1);
});
$("flow").addEventListener("click", () => {
  if (story) return stopStory();
  const model = root?.children[0];
  if (!model || currentModel?.id !== "heart") return;
  setCut(false);
  startStory(heartFlow(model, motionCtx));
  // come closer to the heart: frame only what stays visible during the flow
  const box = new THREE.Box3(), part = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (o.isMesh && o.visible && o.userData.part) box.union(part.setFromObject(o)); });
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(size.y / 2 / tv, size.x / 2 / (tv * camera.aspect)) * 1.15 + size.z / 2;
  const dir = camera.position.clone().sub(controls.target).normalize();
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(dir, dist);
  $("flow").classList.add("on");
});

// ================================================================ list and controls
const list = $("list");
let lastGroup = "";
MODELS.forEach((m) => {
  if (m.group !== lastGroup) {
    const h = document.createElement("div");
    h.className = "group";
    h.textContent = m.group;
    list.appendChild(h);
    lastGroup = m.group;
  }
  const b = document.createElement("button");
  b.type = "button";
  b.className = "item";
  b.dataset.id = m.id;
  b.innerHTML = `<i style="--c:${m.color}"></i><span></span>`;
  b.querySelector("span").textContent = m.name;
  b.addEventListener("click", () => show(m));
  list.appendChild(b);
});

const zoom = (k) => {
  const dir = camera.position.clone().sub(controls.target);
  const len = THREE.MathUtils.clamp(dir.length() * k, controls.minDistance, controls.maxDistance);
  camera.position.copy(controls.target).add(dir.setLength(len));
};
$("zoomIn").addEventListener("click", () => zoom(.8));
$("zoomOut").addEventListener("click", () => zoom(1.25));
$("reset").addEventListener("click", () => { camera.position.copy(home.position); controls.target.set(0, 0, 0); if (root) root.rotation.set(0, 0, 0); });
$("spin").addEventListener("click", () => { autoSpin = !autoSpin; $("spin").classList.toggle("on", autoSpin); });
function setCut(on) {
  cutOn = on;
  renderer.localClippingEnabled = on;
  $("cut").classList.toggle("on", on);
}
$("cut").addEventListener("click", () => setCut(!cutOn));
$("names").classList.add("on");
$("names").addEventListener("click", () => { showNames = !showNames; $("names").classList.toggle("on", showNames); });
document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { location.href = "index.html"; }));
document.addEventListener("contextmenu", (e) => e.preventDefault());

// the hint goes away once the teacher has touched the model
canvas.addEventListener("pointerdown", () => document.querySelector(".hint")?.remove(), { once: true });

resize();
const wanted = new URLSearchParams(location.search).get("m");
show(MODELS.find((m) => m.id === wanted) || MODELS[0]);
window.__models = { show: (id) => show(MODELS.find((m) => m.id === id)), step: (k) => goStep(k) };
