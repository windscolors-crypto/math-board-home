/* The globe: latitude and longitude, hemispheres, a "find the point" drill,
   and journeys (the voyages of discovery, Ibn Battuta) that move across it. */
import * as THREE from "three";
import { OrbitControls } from "./lib/three/OrbitControls.js";

const $ = (id) => document.getElementById(id);
const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const D = Math.PI / 180;

// ---------------------------------------------------------------- icons
const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  home: I('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
  plus: I('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  minus: I('<path d="M5 12h14"/>'),
  pin: I('<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>'),
  spin: I('<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>'),
  pause: I('<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>'),
  play: I('<path d="M6 4v16l14-8z"/>'),
  redo: I('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
};
const paint = (root = document) => root.querySelectorAll("[data-i]").forEach((el) => { el.innerHTML = ICONS[el.dataset.i] || ""; });
paint();
document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { location.href = "index.html"; }));

// ---------------------------------------------------------------- geometry helpers
/** latitude/longitude (degrees) -> a point on the globe (same mapping as three's sphere UVs) */
function toVec(lat, lon, r = 1, out = new THREE.Vector3()) {
  const phi = (lon + 180) * D, theta = (90 - lat) * D;
  return out.set(-Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r, Math.sin(phi) * Math.sin(theta) * r);
}
function toLatLon(v) {
  const n = v.clone().normalize();
  const lat = 90 - Math.acos(THREE.MathUtils.clamp(n.y, -1, 1)) / D;
  let lon = Math.atan2(n.z, -n.x) / D - 180;
  if (lon < -180) lon += 360;
  return [lat, lon];
}
const latText = (lat) => (Math.abs(lat) < .5 ? "٠° (خط الاستواء)" : ar(Math.round(Math.abs(lat))) + "° " + (lat > 0 ? "شمالاً" : "جنوباً"));
const lonText = (lon) => (Math.abs(lon) < .5 ? "٠° (غرينتش)" : Math.abs(Math.abs(lon) - 180) < .5 ? "١٨٠°" : ar(Math.round(Math.abs(lon))) + "° " + (lon > 0 ? "شرقاً" : "غرباً"));
function kmBetween([a1, o1], [a2, o2]) {
  const v1 = toVec(a1, o1), v2 = toVec(a2, o2);
  return Math.round(6371 * v1.angleTo(v2));
}

// ---------------------------------------------------------------- scene
const canvas = $("view"), stage = $("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, .01, 100);
camera.position.copy(toVec(25, 30, 3.6));
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.minDistance = 1.35;
controls.maxDistance = 6;
controls.rotateSpeed = .5;
scene.add(new THREE.AmbientLight(0xffffff, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
scene.add(sun);
const globe = new THREE.Group();
scene.add(globe);

// the map is painted once onto a canvas and wrapped round the sphere
const W = 4096, H = 2048;
const tex = document.createElement("canvas");
tex.width = W; tex.height = H;
const g = tex.getContext("2d");
const COUNTRY = window.WORLD;
const ARAB = new Set(["JO", "PS", "SY", "LB", "IQ", "SA", "KW", "BH", "QA", "AE", "OM", "YE", "EG", "SD", "LY", "TN", "DZ", "MA", "MR", "SO", "DJ", "KM"]);
const PALETTE = ["#E9D8A6", "#CFE3B5", "#F2C9A0", "#D9C8E6", "#F0D3C9", "#C9DDE8", "#E6E0B8", "#D6E8CF"];
function drawMap() {
  g.fillStyle = "#3A79A8";
  g.fillRect(0, 0, W, H);
  COUNTRY.forEach((c, k) => {
    g.beginPath();
    for (const poly of c.p) for (const ring of poly) {
      ring.forEach(([lon, lat], i) => {
        const x = (lon + 180) / 360 * W, y = (90 - lat) / 180 * H;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      });
      g.closePath();
    }
    g.fillStyle = c.a2 === "JO" ? "#F2B630" : ARAB.has(c.a2) ? "#F2D48A" : PALETTE[k % PALETTE.length];
    g.fill("evenodd");
    g.lineWidth = 1.4;
    g.strokeStyle = "rgba(70, 60, 50, .55)";
    g.stroke();
  });
}
drawMap();
const map = new THREE.CanvasTexture(tex);
map.colorSpace = THREE.SRGBColorSpace;
map.anisotropy = 4;
const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.MeshStandardMaterial({ map, roughness: .9 }));
globe.add(earth);

// ---------------------------------------------------------------- lines of latitude and longitude
function circleLat(lat, r = 1.003, n = 256) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(toVec(lat, -180 + 360 * i / n, r));
  return pts;
}
function circleLon(lon, r = 1.003, n = 128) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(toVec(-90 + 180 * i / n, lon, r));
  return pts;
}
const gridGroup = new THREE.Group();
{
  const segs = [];
  const push = (pts) => { for (let i = 0; i < pts.length - 1; i++) segs.push(pts[i], pts[i + 1]); };
  for (let lat = -80; lat <= 80; lat += 10) if (lat) push(circleLat(lat));
  for (let lon = -170; lon <= 180; lon += 10) if (lon) push(circleLon(lon));
  gridGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .32 })));
}
globe.add(gridGroup);

const MAIN = [
  { name: "خط الاستواء (٠°)", lat: 0, color: "#E5534B" },
  { name: "مدار السرطان (٢٣٫٥° ش)", lat: 23.44, color: "#F2994A", dashed: true },
  { name: "مدار الجدي (٢٣٫٥° ج)", lat: -23.44, color: "#F2994A", dashed: true },
  { name: "الدائرة القطبية الشمالية", lat: 66.56, color: "#7FC8F0", dashed: true },
  { name: "الدائرة القطبية الجنوبية", lat: -66.56, color: "#7FC8F0", dashed: true },
  { name: "خط غرينتش (٠°)", lon: 0, color: "#F2B630" },
  { name: "خط ١٨٠°", lon: 180, color: "#B9A6F0", dashed: true },
];
const mainGroup = new THREE.Group();
for (const m of MAIN) {
  const pts = m.lat !== undefined ? circleLat(m.lat, 1.005) : circleLon(m.lon, 1.005);
  // a thin tube reads better than a 1-pixel line on a projector
  const curve = new THREE.CatmullRomCurve3(pts, m.lat !== undefined);
  const mat = new THREE.MeshBasicMaterial({ color: m.color, transparent: !!m.dashed, opacity: m.dashed ? .85 : 1 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, m.lat !== undefined ? 512 : 256, m.dashed ? .0035 : .005, 6, m.lat !== undefined), mat);
  mainGroup.add(tube);
}
globe.add(mainGroup);
$("legendLines").innerHTML = MAIN.filter((m) => !/الجنوبية|الجدي/.test(m.name))
  .map((m) => `<div><i style="--c:${m.color}"></i>${m.name.replace(/ \(.*\)/, "").replace("الشمالية", "الشمالية والجنوبية").replace("مدار السرطان", "مدارا السرطان والجدي")}</div>`).join("");

// hemispheres, shaded on request
const hemis = {
  N: new THREE.Mesh(new THREE.SphereGeometry(1.008, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3D8BFF, transparent: true, opacity: .28, depthWrite: false })),
  S: new THREE.Mesh(new THREE.SphereGeometry(1.008, 96, 48, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFF8A3D, transparent: true, opacity: .28, depthWrite: false })),
  E: new THREE.Mesh(new THREE.SphereGeometry(1.008, 96, 48, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0x3D8BFF, transparent: true, opacity: .28, depthWrite: false })),
  Wst: new THREE.Mesh(new THREE.SphereGeometry(1.008, 96, 48, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xFF8A3D, transparent: true, opacity: .28, depthWrite: false })),
};
Object.values(hemis).forEach((m) => { m.visible = false; globe.add(m); });

// ---------------------------------------------------------------- labels
const labelsEl = $("labels");
let labels = [];
function addLabel(text, lat, lon, cls = "", color) {
  const el = document.createElement("div");
  el.className = "label " + cls;
  el.textContent = text;
  if (color) el.style.setProperty("--c", color);
  labelsEl.appendChild(el);
  const l = { el, lat, lon, pos: toVec(lat, lon, 1.01), cls };
  labels.push(l);
  return l;
}
function removeLabel(l) { l.el.remove(); labels = labels.filter((x) => x !== l); }
function moveLabel(l, lat, lon) { l.lat = lat; l.lon = lon; toVec(lat, lon, 1.01, l.pos); }

const CITIES = [
  ["عمّان", 31.95, 35.93], ["مكة المكرمة", 21.42, 39.83], ["القاهرة", 30.04, 31.24], ["لندن (غرينتش)", 51.48, 0], ["نيويورك", 40.71, -74.0],
  ["طوكيو", 35.68, 139.69], ["سيدني", -33.87, 151.21], ["ريو دي جانيرو", -22.91, -43.17], ["كيب تاون", -33.92, 18.42],
  ["موسكو", 55.76, 37.62], ["بكين", 39.9, 116.4], ["نيودلهي", 28.61, 77.21], ["الرباط", 34.02, -6.84], ["جاكرتا", -6.2, 106.85],
];
const cityLabels = CITIES.map(([n, lat, lon]) => addLabel(n, lat, lon, "city"));
const cityDots = new THREE.Group();
for (const [, lat, lon] of CITIES) {
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.006, 10, 8), new THREE.MeshBasicMaterial({ color: 0xC2412D }));
  toVec(lat, lon, 1.004, dot.position);
  cityDots.add(dot);
}
globe.add(cityDots);

// country names: the larger countries, and every Arab country
function ringArea(r) { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(a / 2); }
function ringCentroid(r) {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < r.length - 1; i++) { const f = r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; a += f; x += (r[i][0] + r[i + 1][0]) * f; y += (r[i][1] + r[i + 1][1]) * f; }
  return a ? [y / (3 * a), x / (3 * a)] : [r[0][1], r[0][0]];
}
const countryLabels = [];
for (const c of COUNTRY) {
  const big = c.p.map((p) => p[0]).sort((a, b) => ringArea(b) - ringArea(a))[0];
  if (!big) continue;
  const area = ringArea(big) * Math.cos(ringCentroid(big)[0] * D);
  c.area = area;
  if (area < 60 && !ARAB.has(c.a2)) continue;
  let [lat, lon] = ringCentroid(big);
  if (c.a2 === "US") { lat = 39; lon = -98; }
  if (c.a2 === "CA") { lat = 58; lon = -105; }
  if (c.a2 === "RU") { lat = 62; lon = 95; }
  if (c.a2 === "NO") { lat = 62; lon = 9; }
  countryLabels.push(addLabel(c.ar, lat, lon, "country"));
}

// line names, placed each frame on the side that faces the class
const lineLabels = MAIN.filter((m) => m.lat !== undefined).map((m) => ({ m, l: addLabel(m.name, m.lat, 0, "line", m.color) }));
const merLabels = MAIN.filter((m) => m.lon !== undefined).map((m) => ({ m, l: addLabel(m.name, 0, m.lon, "line", m.color) }));
// degree numbers along the equator and along the meridian in front
const degLon = [], degLat = [];
for (let lon = -150; lon <= 180; lon += 30) if (lon) degLon.push(addLabel(lonText(lon).replace(" (غرينتش)", ""), 0, lon, "deg"));
for (let lat = -60; lat <= 60; lat += 30) if (lat) degLat.push({ lat, l: addLabel(latText(lat), lat, 0, "deg") });

// ---------------------------------------------------------------- options
const opt = { grid: true, main: true, cities: true, names: false, hemi: "none" };
function applyOptions() {
  gridGroup.visible = opt.grid;
  mainGroup.visible = opt.main;
  cityDots.visible = opt.cities;
  hemis.N.visible = hemis.S.visible = opt.hemi === "ns";
  hemis.E.visible = hemis.Wst.visible = opt.hemi === "ew";
  $("legendLines").hidden = !opt.main;
}
$("optGrid").addEventListener("change", (e) => { opt.grid = e.target.checked; applyOptions(); });
$("optMain").addEventListener("change", (e) => { opt.main = e.target.checked; applyOptions(); });
$("optCities").addEventListener("change", (e) => { opt.cities = e.target.checked; applyOptions(); });
$("optNames").addEventListener("change", (e) => { opt.names = e.target.checked; applyOptions(); });
document.querySelectorAll("#hemi button").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll("#hemi button").forEach((x) => x.classList.toggle("on", x === b));
  opt.hemi = b.dataset.h;
  applyOptions();
}));
const hemiLabels = [
  addLabel("نصف الكرة الشمالي", 45, 0, "hemi"), addLabel("نصف الكرة الجنوبي", -45, 0, "hemi"),
  addLabel("نصف الكرة الشرقي", 15, 90, "hemi"), addLabel("نصف الكرة الغربي", 15, -90, "hemi"),
];
applyOptions();

// ---------------------------------------------------------------- camera moves
let fly = null;
function flyTo(lat, lon, dist = camera.position.length()) {
  const from = camera.position.clone();
  globe.updateMatrixWorld(true);
  const to = toVec(lat, lon, dist).applyMatrix4(new THREE.Matrix4().extractRotation(globe.matrixWorld));
  fly = { t: 0, from, to, d0: from.length(), d1: dist };
}
let spinning = false;
$("spin").addEventListener("click", () => { spinning = !spinning; $("spin").classList.toggle("on", spinning); });
$("toJordan").addEventListener("click", () => flyTo(31.2, 36.5, 2.1));
const zoom = (k) => { const d = THREE.MathUtils.clamp(camera.position.length() * k, controls.minDistance, controls.maxDistance); camera.position.setLength(d); };
$("zoomIn").addEventListener("click", () => zoom(.8));
$("zoomOut").addEventListener("click", () => zoom(1.25));

// ---------------------------------------------------------------- tapping the globe
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitAt(x, y) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObject(earth)[0];
  return h ? toLatLon(globe.worldToLocal(h.point.clone())) : null;
}
function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function countryAt(lat, lon) {
  for (const c of COUNTRY) for (const poly of c.p) {
    if (!inRing(lon, lat, poly[0])) continue;
    if (poly.slice(1).some((h) => inRing(lon, lat, h))) continue;
    return c;
  }
  return null;
}
const pinMesh = new THREE.Mesh(new THREE.SphereGeometry(.012, 14, 10), new THREE.MeshBasicMaterial({ color: 0xC2412D }));
pinMesh.visible = false;
globe.add(pinMesh);
const targetMesh = new THREE.Mesh(new THREE.SphereGeometry(.012, 14, 10), new THREE.MeshBasicMaterial({ color: 0x2E7D57 }));
targetMesh.visible = false;
globe.add(targetMesh);
let pinLabel = null, targetLabel = null;

let mode = "explore";
let down = null;
canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener("pointerup", (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  const quick = performance.now() - down.t < 600;
  down = null;
  if (moved > 10 || !quick) return;
  const ll = hitAt(e.clientX, e.clientY);
  if (!ll) return;
  if (mode === "explore") explore(ll);
  else if (mode === "quiz") answer(ll);
});

function placePin(lat, lon, text) {
  toVec(lat, lon, 1.006, pinMesh.position);
  pinMesh.visible = true;
  if (!pinLabel) pinLabel = addLabel(text, lat, lon, "pin");
  pinLabel.el.textContent = text;
  moveLabel(pinLabel, lat, lon);
}
function explore([lat, lon]) {
  const c = countryAt(lat, lon);
  placePin(lat, lon, c ? c.ar : "بحر / محيط");
  $("cardHint").hidden = true;
  $("cardBody").hidden = false;
  $("cCountry").textContent = c ? c.ar : "مسطّح مائي";
  $("cLat").textContent = latText(lat);
  $("cLon").textContent = lonText(lon);
  $("cHemi").textContent = (lat >= 0 ? "الشمالي" : "الجنوبي") + " و" + (lon >= 0 ? "الشرقي" : "الغربي");
}

// ---------------------------------------------------------------- the drill
let target = null, good = 0, asked = 0, answered = false;
function newQuestion() {
  if (targetLabel) { removeLabel(targetLabel); targetLabel = null; }
  targetMesh.visible = false;
  pinMesh.visible = false;
  if (pinLabel) { removeLabel(pinLabel); pinLabel = null; }
  // whole tens of degrees, mostly on land so a country can be named afterwards
  for (let k = 0; k < 60; k++) {
    const lat = (Math.floor(Math.random() * 13) - 5) * 10, lon = (Math.floor(Math.random() * 36) - 17) * 10;
    target = [lat, lon];
    if (countryAt(lat, lon) || k > 40) break;
  }
  answered = false;
  asked++;
  $("qAsk").textContent = "المسي النقطة: " + latText(target[0]) + "، " + lonText(target[1]);
  $("qResult").textContent = "";
  $("qResult").className = "result";
  $("qScore").textContent = "صح " + ar(good) + " من " + ar(asked - 1);
}
function answer([lat, lon]) {
  if (answered) return;
  answered = true;
  placePin(lat, lon, "لمستِ هنا");
  const km = kmBetween([lat, lon], target);
  toVec(target[0], target[1], 1.006, targetMesh.position);
  targetMesh.visible = true;
  const c = countryAt(target[0], target[1]);
  targetLabel = addLabel("النقطة المطلوبة" + (c ? " (" + c.ar + ")" : ""), target[0], target[1], "target");
  const r = $("qResult");
  const near = "، على بُعد نحو " + ar(Math.round(km / 100) * 100) + " كم.";
  if (km < 600) { good++; r.textContent = "أحسنتِ! إجابة صحيحة" + (km > 150 ? near : "."); r.className = "result good"; }
  else if (km < 1800) { r.textContent = "قريبة" + near; r.className = "result near"; }
  else { r.textContent = "بعيدة" + near; r.className = "result far"; }
  $("qScore").textContent = "صح " + ar(good) + " من " + ar(asked);
}
$("qNext").addEventListener("click", newQuestion);

// ---------------------------------------------------------------- journeys
/* Waypoints are [lon, lat]; a stop with words pauses there. Routes are drawn
   approximately, from the usual textbook maps. */
const TRIPS = [
  { id: "columbus", name: "كولومبوس", when: "١٤٩٢م", color: "#E5534B", stops: [
    [-6.9, 37.2, "<b>آب ١٤٩٢م:</b> أبحر كريستوفر كولومبوس بثلاث سفن من ميناء بالوس في إسبانيا، يريد الوصول إلى الهند غرباً."],
    [-17.1, 28.1, "توقّف في جزر الكناري ليتزوّد بالماء والمؤن، ثم اتجه غرباً في المحيط الأطلسي."],
    [-40, 26.5], [-60, 25.5],
    [-74.5, 24.05, "<b>تشرين الأول ١٤٩٢م:</b> وصل إلى جزر البهاما، وظنّ أنه بلغ جزر الهند، فسُمّي سكانها «الهنود»."],
    [-77.5, 21.6], [-72.3, 19.8, "ثم وصل إلى كوبا وجزيرة هيسبانيولا. لقد وصل الأوروبيون إلى قارتي أمريكا."],
  ] },
  { id: "gama", name: "فاسكو دا غاما", when: "١٤٩٧–١٤٩٨م", color: "#2E7D57", stops: [
    [-9.14, 38.7, "<b>تموز ١٤٩٧م:</b> انطلق فاسكو دا غاما من لشبونة في البرتغال ليصل إلى الهند بحراً."],
    [-23.5, 15.0, "مرّ بجزر الرأس الأخضر قرب ساحل إفريقيا الغربي."],
    [-27, -5], [-26, -25], [5, -34],
    [18.47, -34.6, "دار حول <b>رأس الرجاء الصالح</b> في جنوب إفريقيا، فانتقل من المحيط الأطلسي إلى المحيط الهندي."],
    [24, -35], [33, -31], [37, -24],
    [40.73, -15.03, "صعد بمحاذاة ساحل إفريقيا الشرقي، ومرّ بموزمبيق وممباسا."],
    [40.12, -3.22, "في ماليندي استعان بمرشد بحري خبير بطرق المحيط الهندي."],
    [60, 6],
    [75.78, 11.25, "<b>أيار ١٤٩٨م:</b> وصل إلى كاليكوت في الهند، فصار للبرتغاليين طريق بحري إلى الهند حول إفريقيا."],
  ] },
  { id: "magellan", name: "ماجلان وإلكانو", when: "١٥١٩–١٥٢٢م", color: "#7B3FD1", stops: [
    [-6.35, 36.78, "<b>أيلول ١٥١٩م:</b> أبحر فرديناند ماجلان بخمس سفن من إسبانيا، يريد الوصول إلى جزر التوابل غرباً."],
    [-16, 28], [-33, -6],
    [-43.2, -22.95, "عبر المحيط الأطلسي وتوقّف في خليج ريو دي جانيرو في البرازيل."],
    [-55, -36], [-67.7, -49.3, "اتجه جنوباً بمحاذاة ساحل أمريكا الجنوبية، وقضى الشتاء في باتاغونيا."],
    [-70.9, -53.4, "عبر المضيق الذي سُمّي باسمه (<b>مضيق ماجلان</b>) إلى محيط هادئ سمّاه «المحيط الهادئ»."],
    [-80, -42], [-110, -22], [-150, -6], [170, 9],
    [144.8, 13.4, "عبر المحيط الهادئ في أكثر من ثلاثة أشهر، وعانى البحارة الجوع والمرض، حتى وصلوا جزيرة غوام."],
    [123.97, 10.3, "<b>١٥٢١م:</b> قُتل ماجلان في جزيرة ماكتان في الفلبين، فقاد إلكانو ما بقي من البحارة."],
    [127.4, 0.7, "وصلوا إلى جزر الملوك (جزر التوابل) وحمّلوا السفينة بالقرنفل."],
    [124.5, -9.6], [100, -25], [60, -38],
    [18.47, -35, "عادوا غرباً عبر المحيط الهندي، وداروا حول رأس الرجاء الصالح."],
    [-5, -10], [-23.5, 15],
    [-6.35, 36.78, "<b>أيلول ١٥٢٢م:</b> عادت سفينة واحدة إلى إسبانيا. كانت أول رحلة تدور حول الأرض، فأثبتت أنها كروية."],
  ] },
  { id: "battuta", name: "ابن بطوطة", when: "١٣٢٥–١٣٥٤م", color: "#B26A00", stops: [
    [-5.8, 35.77, "<b>١٣٢٥م:</b> خرج ابن بطوطة من طنجة في المغرب قاصداً الحج، وعمره نحو ٢١ سنة."],
    [10.18, 36.8, "سار براً عبر تلمسان وتونس."],
    [29.92, 31.2, "زار الإسكندرية والقاهرة في مصر."],
    [35.23, 31.78, "ثم بلاد الشام: القدس ودمشق."], [36.3, 33.5],
    [39.6, 24.47], [39.83, 21.42, "أدّى فريضة الحج في مكة المكرمة."],
    [44.4, 33.3, "زار العراق وبلاد فارس، ثم عاد إلى مكة."], [39.83, 21.42],
    [45.0, 12.8], [45.34, 2.04], [39.5, -8.9, "أبحر على ساحل شرق إفريقيا حتى كلوة."],
    [58.5, 23.6], [32.5, 37.9, "زار بلاد الأناضول (تركيا اليوم)."], [34, 45], [47, 46.5],
    [28.97, 41.0, "زار القسطنطينية."], [47, 46.5],
    [64.4, 39.8, "عبر آسيا الوسطى: بخارى وسمرقند."], [67, 39.65], [69, 35],
    [77.2, 28.6, "وصل إلى دلهي، وعمل قاضياً عند سلطان الهند سنوات."],
    [75.8, 11.25], [73.5, 4.2, "عمل قاضياً في جزر المالديف."],
    [79.9, 6.9], [91.8, 22.3], [98, 4.5],
    [118.6, 24.9, "وصل إلى الصين، إلى ميناء «الزيتون» (تشيوانتشو)."],
    [98, 4.5], [75.8, 11.25], [56.3, 27.1], [44.4, 33.3], [36.3, 33.5], [31.24, 30.04], [10.18, 36.8],
    [-5.0, 34.03, "<b>١٣٤٩م:</b> عاد إلى فاس في المغرب بعد نحو ٢٤ سنة من السفر."],
    [-4.3, 31.3], [-4.9, 23.6], [-7.0, 17.3],
    [-8.6, 12.0, "<b>١٣٥٢م:</b> عبر الصحراء الكبرى إلى مملكة مالي في غرب إفريقيا."],
    [-3.0, 16.77], [-4.3, 31.3],
    [-5.0, 34.03, "عاد إلى فاس، وأملى رحلته فدُوّنت في كتاب «تحفة النظار في غرائب الأمصار وعجائب الأسفار»."],
  ] },
];
const tripGroup = new THREE.Group();
globe.add(tripGroup);
let trip = null;
function buildTrip(t) {
  tripGroup.clear();
  // a smooth path along great circles between the stops, lifted slightly off the map
  const pts = [], stopAt = [];
  t.stops.forEach(([lon, lat, words], i) => {
    if (i) {
      const [plon, plat] = t.stops[i - 1];
      const a = toVec(plat, plon), b = toVec(lat, lon);
      const ang = a.angleTo(b);
      const n = Math.max(2, Math.ceil(ang / (1.5 * D)));
      for (let k = 1; k <= n; k++) {
        const q = new THREE.Quaternion().setFromUnitVectors(a, b);
        const v = a.clone().applyQuaternion(new THREE.Quaternion().slerp(q, k / n));
        pts.push(v.setLength(1.008));
      }
    } else pts.push(toVec(lat, lon, 1.008));
    if (words) stopAt.push({ index: pts.length - 1, words, lat, lon });
  });
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
  // a tube, drawn a little more each frame (its triangles are stored segment by segment)
  const RAD = 6;
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0), pts.length - 1, .0045, RAD, false);
  geo.setDrawRange(0, 0);
  const line = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: t.color }));
  const ghost = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: t.color, transparent: true, opacity: .25 }));
  const ship = new THREE.Mesh(new THREE.SphereGeometry(.016, 16, 12), new THREE.MeshBasicMaterial({ color: t.color }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshBasicMaterial({ color: t.color, transparent: true, opacity: .3, depthWrite: false }));
  tripGroup.add(ghost, line, ship, halo);
  return { t, pts, lens, total: lens[lens.length - 1], stopAt, geo, ship, halo, s: 0, wait: 0, next: 0, playing: true, stopLabels: [] };
}
function clearTripLabels() { if (trip) trip.stopLabels.forEach(removeLabel); }
function startTrip(t) {
  clearTripLabels();
  trip = buildTrip(t);
  document.querySelectorAll("#tripList button").forEach((b) => b.classList.toggle("on", b.dataset.id === t.id));
  $("tripText").innerHTML = "";
  setTripPlaying(true);
  const [lon, lat] = t.stops[0];
  flyTo(lat, lon, 2.6);
}
function setTripPlaying(on) {
  if (!trip) return;
  trip.playing = on;
  $("tripPlay").innerHTML = `<span data-i="${on ? "pause" : "play"}"></span>${on ? "إيقاف" : "تشغيل"}`;
  paint($("tripPlay"));
}
const shipAt = new THREE.Vector3();
function tripTick(dt) {
  if (!trip || mode !== "trips") return;
  const T = trip;
  if (T.playing) {
    if (T.wait > 0) T.wait -= dt;
    else {
      const speed = .32; // globe radii per second
      const nextStop = T.stopAt[T.next];
      const limit = nextStop ? T.lens[nextStop.index] : T.total;
      T.s = Math.min(limit, T.s + speed * dt);
      if (nextStop && T.s >= limit) {
        $("tripText").innerHTML = nextStop.words;
        T.stopLabels.push(addLabel(ar(T.next + 1), nextStop.lat, nextStop.lon, "stop", T.t.color));
        T.next++;
        T.wait = 3.6;
      }
    }
  }
  // the ship's place along the path
  let i = 1;
  while (i < T.lens.length - 1 && T.lens[i] < T.s) i++;
  const k = (T.s - T.lens[i - 1]) / Math.max(1e-6, T.lens[i] - T.lens[i - 1]);
  shipAt.lerpVectors(T.pts[i - 1], T.pts[Math.min(i, T.pts.length - 1)], THREE.MathUtils.clamp(k, 0, 1));
  T.ship.position.copy(shipAt);
  T.halo.position.copy(shipAt);
  T.halo.scale.setScalar(1 + .25 * Math.sin(performance.now() / 180));
  T.geo.setDrawRange(0, Math.floor(Math.max(0, i - 1 + THREE.MathUtils.clamp(k, 0, 1)) * 6) * 6);
  // the camera keeps the ship in view
  if (!fly && !dragging) {
    const want = shipAt.clone().applyMatrix4(globe.matrixWorld).setLength(camera.position.length());
    camera.position.lerp(want, Math.min(1, dt * .9)).setLength(want.length());
  }
}
const list = $("tripList");
for (const t of TRIPS) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.id = t.id;
  b.style.setProperty("--c", t.color);
  b.innerHTML = `<i></i><span></span>`;
  b.querySelector("span").innerHTML = `${t.name}<small>${t.when}</small>`;
  b.addEventListener("click", () => startTrip(t));
  list.appendChild(b);
}
$("tripPlay").addEventListener("click", () => setTripPlaying(!trip?.playing));
$("tripAgain").addEventListener("click", () => trip && startTrip(trip.t));
let dragging = false;
controls.addEventListener("start", () => { dragging = true; });
controls.addEventListener("end", () => { dragging = false; });

// ---------------------------------------------------------------- modes
function setMode(m) {
  mode = m;
  document.querySelectorAll("#modes button").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
  $("cardHint").hidden = m !== "explore" || !$("cardBody").hidden;
  $("cardBody").hidden = m !== "explore" || $("cardBody").hidden;
  $("quizBody").hidden = m !== "quiz";
  $("tripsBody").hidden = m !== "trips";
  document.querySelector(".opts").hidden = m !== "explore";
  pinMesh.visible = false;
  if (pinLabel) { removeLabel(pinLabel); pinLabel = null; }
  if (targetLabel) { removeLabel(targetLabel); targetLabel = null; }
  targetMesh.visible = false;
  tripGroup.visible = m === "trips";
  if (m !== "trips") { clearTripLabels(); trip = null; tripGroup.clear(); $("tripText").innerHTML = ""; document.querySelectorAll("#tripList button").forEach((b) => b.classList.remove("on")); }
  if (m === "explore") { $("cardHint").hidden = false; $("cardBody").hidden = true; }
  if (m === "quiz") { good = 0; asked = 0; newQuestion(); }
  if (m === "trips") { $("tripText").textContent = "اختاري رحلة لتتحرّك على الكرة، وتظهر محطاتها واحدة بعد أخرى."; setTripPlaying(true); }
}
document.querySelectorAll("#modes button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));

// ---------------------------------------------------------------- each frame
function resize() {
  const r = stage.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const v = new THREE.Vector3(), n = new THREE.Vector3(), camDir = new THREE.Vector3();
function placeLabels() {
  const r = canvas.getBoundingClientRect();
  camDir.copy(camera.position).normalize();
  const [camLat, camLon] = toLatLon(globe.worldToLocal(camera.position.clone()));
  for (const { m, l } of lineLabels) moveLabel(l, m.lat, camLon - 18);
  for (const { m, l } of merLabels) moveLabel(l, camLat > 0 ? Math.min(camLat + 22, 75) : Math.max(camLat - 22, -75), m.lon);
  for (const d of degLat) moveLabel(d.l, d.lat, camLon + 12);
  for (const l of labels) {
    let show = true;
    if (l.cls === "city") show = opt.cities;
    else if (l.cls === "country") show = opt.names;
    else if (l.cls === "line") show = opt.main;
    else if (l.cls === "deg") show = opt.grid;
    else if (l.cls === "hemi") show = opt.hemi !== "none" && (opt.hemi === "ns" ? /الشمالي|الجنوبي/ : /الشرقي|الغربي/).test(l.el.textContent);
    v.copy(l.pos).applyMatrix4(globe.matrixWorld);
    n.copy(v).normalize();
    const facing = n.dot(camDir);
    if (!show || facing < .2) { l.el.style.display = "none"; continue; }
    v.project(camera);
    const x = (v.x * .5 + .5) * r.width, y = (-v.y * .5 + .5) * r.height;
    l.el.style.display = "";
    l.el.style.opacity = facing < .35 ? (facing - .2) / .15 : 1;
    l.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, ${/city|pin|target|stop/.test(l.cls) ? "calc(-100% - 8px)" : "-50%"})`;
  }
}

let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000);
  last = now;
  if (spinning && !dragging) globe.rotation.y += dt * .12;
  if (fly) {
    fly.t = Math.min(1, fly.t + dt / 1.4);
    const k = fly.t * fly.t * (3 - 2 * fly.t);
    const dir = fly.from.clone().normalize().lerp(fly.to.clone().normalize(), k).normalize();
    camera.position.copy(dir.multiplyScalar(THREE.MathUtils.lerp(fly.d0, fly.d1, k)));
    if (fly.t >= 1) fly = null;
  }
  tripTick(dt);
  controls.update();
  sun.position.copy(camera.position).add(new THREE.Vector3(1, 1.5, 0));
  renderer.render(scene, camera);
  placeLabels();
});

window.__globe = { setMode, startTrip: (id) => startTrip(TRIPS.find((t) => t.id === id)), explore, flyTo, answer, opt, applyOptions, trip: () => trip };
