/* 3D models for science lessons. Scanned specimens come from Smithsonian Open Access (CC0);
   the cells, the flower and the solar system are built here so their parts can carry Arabic names. */
import * as THREE from "three";
import { OrbitControls } from "./lib/three/OrbitControls.js";
import { GLTFLoader } from "./lib/three/GLTFLoader.js";
import { DRACOLoader } from "./lib/three/DRACOLoader.js";

// ================================================================ icons
const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  home: P('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  minus: P('<path d="M5 12h14"/>'),
  reset: P('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  spin: P('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
  tag: P('<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
};
document.querySelectorAll("[data-i]").forEach((el) => { el.innerHTML = ICONS[el.dataset.i] || ""; });
const $ = (id) => document.getElementById(id);

// ================================================================ catalogue
const SI = "Smithsonian Open Access (CC0)";
const MODELS = [
  { group: "الخلية", id: "animal-cell", name: "الخلية الحيوانية", color: "#F28B66", lesson: "التاسع، علوم حياتية: الأنسجة الحيوانية",
    desc: "مقطع في خلية حيوانية: الغشاء البلازمي شفاف لتظهر العضيات في الداخل.", build: animalCell },
  { group: "الخلية", id: "plant-cell", name: "الخلية النباتية", color: "#8BC34A", lesson: "التاسع، علوم حياتية: الأنسجة النباتية",
    desc: "تتميز عن الخلية الحيوانية بالجدار الخلوي والبلاستيدات الخضراء والفجوة العصارية الكبيرة.", build: plantCell },
  { group: "النبات", id: "flower", name: "تركيب الزهرة", color: "#E8A0B4", lesson: "العاشر، علوم حياتية: النباتات الوعائية البذرية",
    desc: "الأجزاء الذكرية (الأسدية) والأنثوية (الكربلة) حول التخت. أزيلت بتلتان ليظهر الداخل.", build: flower },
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
  const r = $("stage").getBoundingClientRect();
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
  labels.forEach((l) => l.el.remove());
  labels = [];
  tickers = [];
}

/** Frames the model: centred at the origin, camera far enough to see it whole. */
function frame(obj, distanceFactor = 1.6) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  obj.position.sub(center);
  const radius = Math.max(size.x, size.y, size.z) / 2 || 1;
  const dist = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * distanceFactor * .62;
  camera.near = dist / 100;
  camera.far = dist * 100;
  camera.updateProjectionMatrix();
  home.position = new THREE.Vector3(0, radius * .35, dist);
  home.dist = dist;
  camera.position.copy(home.position);
  controls.target.set(0, 0, 0);
  controls.minDistance = dist * .25;
  controls.maxDistance = dist * 3;
  controls.update();
}
const home = { position: new THREE.Vector3(0, 0, 5), dist: 5 };

function addLabel(text, obj, offset = new THREE.Vector3()) {
  const el = document.createElement("div");
  el.className = "label";
  el.textContent = text;
  el.hidden = !showNames;
  $("labels").appendChild(el);
  labels.push({ el, obj, offset });
}

const tmp = new THREE.Vector3();
function placeLabels() {
  const r = canvas.getBoundingClientRect();
  const camDir = new THREE.Vector3();
  camera.getWorldDirection(camDir);
  for (const l of labels) {
    l.obj.getWorldPosition(tmp).add(l.offset);
    const toPoint = tmp.clone().sub(camera.position);
    const behind = toPoint.normalize().dot(camDir) < 0;
    tmp.project(camera);
    const x = (tmp.x * .5 + .5) * r.width, y = (-tmp.y * .5 + .5) * r.height;
    l.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, calc(-100% - 10px))`;
    l.el.style.display = behind || !showNames ? "none" : "";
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
  if (autoSpin && root) root.rotation.y += dt * .35;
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

// ================================================================ loading a model
let currentId = null;
async function show(m) {
  if (currentId === m.id) return;
  currentId = m.id;
  document.querySelectorAll(".item").forEach((b) => b.classList.toggle("on", b.dataset.id === m.id));
  clear();
  $("title").textContent = m.name;
  $("lesson").textContent = m.lesson;
  $("desc").textContent = m.desc;
  $("credit").textContent = m.credit ? "3D: " + m.credit : "";
  try {
    if (m.build) {
      root = m.build();
      scene.add(root);
      frame(root, m.id === "solar" ? 1.15 : m.id === "plant-cell" ? 2 : 1.6);
      if (m.id === "solar") { home.position.set(0, home.dist * .75, home.dist * .75); camera.position.copy(home.position); }
    } else {
      $("loading").hidden = false;
      const gltf = await loader.loadAsync("models/" + m.file);
      if (currentId !== m.id) return;
      root = new THREE.Group();
      if (m.rot) gltf.scene.rotation.set(...m.rot);
      root.add(gltf.scene);
      scene.add(root);
      frame(root);
    }
  } catch (err) {
    $("desc").textContent = "تعذّر تحميل هذا المجسّم.";
    console.error(err);
  } finally {
    $("loading").hidden = true;
  }
}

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
$("names").classList.add("on");
$("names").addEventListener("click", () => { showNames = !showNames; $("names").classList.toggle("on", showNames); });
document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { location.href = "index.html"; }));
document.addEventListener("contextmenu", (e) => e.preventDefault());

// the hint goes away once the teacher has touched the model
canvas.addEventListener("pointerdown", () => document.querySelector(".hint")?.remove(), { once: true });

resize();
const wanted = new URLSearchParams(location.search).get("m");
show(MODELS.find((m) => m.id === wanted) || MODELS[0]);
window.__models = { show: (id) => show(MODELS.find((m) => m.id === id)) };
