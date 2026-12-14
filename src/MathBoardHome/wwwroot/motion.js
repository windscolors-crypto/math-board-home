/* Moving lessons for the 3D models: blood flowing through the heart, the reflex arc,
   and a nerve impulse travelling along a neuron. Each one is a "story": a few steps,
   each with a sentence the teacher reads, and an update(t, step, fraction, dt) that moves things. */
import * as THREE from "three";

const V = (a) => new THREE.Vector3(...a);
const path = (pts) => new THREE.CatmullRomCurve3(pts.map(V), false, "centripetal");
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(.25, "rgba(255,255,255,.7)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
/** A soft glowing dot, always drawn on top so it can be followed through walls. */
function glow(color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  s.renderOrder = 10;
  return s;
}
function spot(color, radius) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), new THREE.MeshBasicMaterial({ color, depthTest: false }));
  m.renderOrder = 11;
  return m;
}
const anchorAt = (parent, p) => { const o = new THREE.Object3D(); o.position.copy(p); parent.add(o); return o; };

// ================================================================ blood through the heart
/* Points in the heart model's own coordinates (metres, from the HuBMAP atlas), laid along
   the middle of each chamber and vessel. */
const HP = {
  ivc: [[-.022, .40, .004], [-.022, .435, .008], [-.021, .468, .034]],
  svc: [[-.031, .566, .022], [-.026, .535, .021], [-.023, .502, .031], [-.021, .48, .039]],
  raRv: [[-.021, .472, .038], [-.002, .460, .047], [.021, .452, .064], [.032, .444, .070]],
  rvPa: [[.032, .444, .070], [.025, .475, .062], [.018, .508, .043], [.014, .526, .023], [.014, .533, .010]],
  paL: [[.014, .533, .010], [.030, .531, -.002], [.042, .527, -.0095], [.056, .525, -.006]],
  paR: [[.014, .533, .010], [.002, .530, .010], [-.011, .5245, .007], [-.024, .520, .003]],
  pvLs: [[.046, .533, .012], [.0395, .5246, .0077], [.025, .510, .006], [.012, .497, .004]],
  pvLi: [[.042, .496, -.021], [.0325, .4947, -.0159], [.020, .496, -.004], [.012, .497, .004]],
  pvRs: [[-.037, .502, .007], [-.033, .4968, .0051], [-.012, .497, .004], [.012, .497, .004]],
  pvRi: [[-.031, .488, -.017], [-.0238, .4905, -.0132], [-.005, .495, -.004], [.012, .497, .004]],
  laLv: [[.012, .497, .004], [.0236, .4741, .0156], [.045, .4633, .040], [.055, .440, .050]],
  lvAo: [[.055, .440, .050], [.035, .465, .040], [.020, .483, .032], [.0093, .4965, .0282], [-.0036, .5194, .0283], [-.002, .540, .026], [.004, .562, .016]],
  arch: [[.004, .562, .016], [.010, .566, .000], [.013, .552, -.022], [.013, .530, -.030], [.0127, .4826, -.0277], [.013, .40, -.022]],
  brach: [[-.002, .560, .022], [-.0065, .570, .0225], [-.0206, .596, .024], [-.026, .605, .024]],
  carotid: [[.008, .566, .015], [.0097, .575, .0173], [.020, .610, .022], [.028, .680, .030]],
  subcl: [[.013, .563, .004], [.0157, .5748, .0045], [.022, .6007, .0074], [.026, .612, .009]],
  lungs: [[.056, .525, -.006], [.072, .531, -.004], [.074, .538, .008], [.060, .540, .016], [.046, .533, .012]],
  body: [[.013, .40, -.022], [.010, .375, -.016], [-.004, .368, -.008], [-.018, .375, -.002], [-.022, .40, .004]],
};
// [path, colour, fades in at the start, fades out at the end]
const STREAMS = [
  ["ivc", 0, 1, 0], ["svc", 0, 1, 0], ["raRv", 0, 0, 0], ["rvPa", 0, 0, 0], ["paL", 0, 0, 1], ["paR", 0, 0, 1],
  ["pvLs", 1, 1, 0], ["pvLi", 1, 1, 0], ["pvRs", 1, 1, 0], ["pvRi", 1, 1, 0], ["laLv", 1, 0, 0], ["lvAo", 1, 0, 0],
  ["arch", 1, 0, 1], ["brach", 1, 0, 1], ["carotid", 1, 0, 1], ["subcl", 1, 0, 1],
];
const POOR = new THREE.Color("#4D7CF0"), RICH = new THREE.Color("#F04545");
const HIDE_IN_FLOW = /التاجية|القلبية|الحليمية|الحاجز/;
const HIDE_NODES = /descending_aorta_b|inferior_vena_cava_b/;

const FLOW_STEPS = [
  { d: 4.5, p: ["ivc"], c: 0, text: "يعود الدم من الجسم فقيراً بالأكسجين عبر الوريدين الأجوفين إلى الأذين الأيمن.",
    show: ["الوريد الأجوف السفلي", "الوريد الأجوف العلوي", "الأذين الأيمن"] },
  { d: 3.5, p: ["raRv"], c: 0, text: "ينقبض الأذين الأيمن فيدفع الدم عبر الصمام الثلاثي الشرف إلى البطين الأيمن.",
    show: ["الأذين الأيمن", "الصمام الثلاثي الشرف", "البطين الأيمن"] },
  { d: 4.5, p: ["rvPa", "paL"], c: 0, text: "ينقبض البطين الأيمن فيدفع الدم عبر الصمام الرئوي إلى الشريان الرئوي، فيذهب الدم إلى الرئتين.",
    show: ["البطين الأيمن", "الصمام الرئوي", "الجذع الرئوي (الشريان الرئوي)"] },
  { d: 4.5, p: ["lungs"], c: [0, 1], text: "في الرئتين: يتخلّص الدم من ثاني أكسيد الكربون ويأخذ الأكسجين، فيصبح غنياً بالأكسجين.",
    show: ["الرئتان"] },
  { d: 3.5, p: ["pvLs"], c: 1, text: "يعود الدم الغني بالأكسجين عبر الأوردة الرئوية إلى الأذين الأيسر.",
    show: ["الأوردة الرئوية", "الأذين الأيسر"] },
  { d: 3.5, p: ["laLv"], c: 1, text: "ينقبض الأذين الأيسر فيدفع الدم عبر الصمام الثنائي الشرف (التاجي) إلى البطين الأيسر.",
    show: ["الأذين الأيسر", "الصمام الثنائي الشرف (التاجي)", "البطين الأيسر"] },
  { d: 6, p: ["lvAo", "arch"], c: 1, text: "ينقبض البطين الأيسر بقوة فيدفع الدم عبر الصمام الأبهري إلى الأبهر، أكبر شرايين الجسم، فيتوزّع على أنحاء الجسم.",
    show: ["البطين الأيسر", "الصمام الأبهري", "قوس الأبهر", "الأبهر النازل"] },
  { d: 4.5, p: ["body"], c: [1, 0], text: "في خلايا الجسم: تأخذ الخلايا الأكسجين وتعطي الدم ثاني أكسيد الكربون، فيعود الدم فقيراً بالأكسجين.",
    show: ["خلايا الجسم"] },
];

/** Turns the loaded heart (`model`, in atlas coordinates) into a flowing-blood lesson. */
export function heartFlow(model, ctx) {
  const group = new THREE.Group();
  model.add(group);

  // see-through walls; small vessels on the heart's surface step aside
  const saved = [];
  const byName = new Map();
  model.traverse((o) => {
    const part = o.userData.part;
    if (!o.isMesh || !part) return;
    const m = o.material;
    saved.push([o, o.visible, m.transparent, m.opacity, m.depthWrite]);
    if (!byName.has(part.ar)) byName.set(part.ar, []);
    byName.get(part.ar).push(o);
    let named = o, lower = false;
    while (named && named !== model) { if (HIDE_NODES.test(named.name)) lower = true; named = named.parent; }
    if (HIDE_IN_FLOW.test(part.ar) || lower) { o.visible = false; return; }
    const valve = /الصمام/.test(part.ar);
    m.transparent = true;
    m.opacity = valve ? .9 : .22;
    m.depthWrite = valve;
    m.needsUpdate = true;
  });

  // a stream of blood cells along every vessel
  const curves = Object.fromEntries(Object.entries(HP).map(([k, pts]) => [k, path(pts)]));
  const cellGeo = new THREE.SphereGeometry(.0017, 10, 8);
  const streams = [];
  const meshes = [POOR, RICH].map((c) => new THREE.InstancedMesh(cellGeo, new THREE.MeshBasicMaterial({ color: c }), 600));
  meshes.forEach((m) => { m.count = 0; m.frustumCulled = false; group.add(m); });
  for (const [k, colour, fadeIn, fadeOut] of STREAMS) {
    const len = curves[k].getLength();
    const n = Math.max(6, Math.round(len / .0042));
    streams.push({ curve: curves[k], len, n, colour, fadeIn, fadeOut, phase: Math.random() });
  }

  // the one cell the class follows
  const tracer = spot(0xffffff, .0034);
  const halo = glow(0xffffff, .02);
  group.add(tracer, halo);
  const stepCurves = FLOW_STEPS.map((s) => path(s.p.flatMap((k, i) => (i ? HP[k].slice(1) : HP[k]))));

  // names that appear only while their step is on
  const lungAnchor = anchorAt(group, V([.075, .536, .004]));
  const bodyAnchor = anchorAt(group, V([-.004, .366, -.008]));
  const lungGlow = glow(0xF29AAE, .045); lungGlow.position.copy(lungAnchor.position); group.add(lungGlow);
  const bodyGlow = glow(0xF2C56B, .04); bodyGlow.position.copy(bodyAnchor.position); group.add(bodyGlow);
  const flowLabels = new Map();
  const box = new THREE.Box3(), tmpBox = new THREE.Box3();
  model.updateMatrixWorld(true);
  const names = new Set(FLOW_STEPS.flatMap((s) => s.show));
  for (const name of names) {
    let obj;
    if (name === "الرئتان") obj = lungAnchor;
    else if (name === "خلايا الجسم") obj = bodyAnchor;
    else {
      const list = byName.get(name);
      if (!list) continue;
      box.makeEmpty();
      list.forEach((o) => box.union(tmpBox.setFromObject(o)));
      obj = new THREE.Object3D();
      group.worldToLocal(obj.position.copy(box.getCenter(new THREE.Vector3())));
      group.add(obj);
    }
    flowLabels.set(name, ctx.addLabel(name, obj));
  }
  ctx.setOtherLabels(false);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const colour = new THREE.Color();
  let clock = 0;
  return {
    steps: FLOW_STEPS,
    update(t, i, f, dt) {
      clock += dt;
      // the heart beats about once a second; blood rushes on each beat
      const beat = Math.pow(Math.max(0, Math.sin(clock * Math.PI * 2 * 1.1)), 2);
      const push = .35 + .9 * beat;
      const counts = [0, 0];
      for (const s of streams) {
        s.phase = (s.phase + dt * push * .028 / s.len) % 1;
        for (let k = 0; k < s.n; k++) {
          const u = (s.phase + k / s.n) % 1;
          let a = 1;
          if (s.fadeIn) a = Math.min(a, u / .15);
          if (s.fadeOut) a = Math.min(a, (1 - u) / .15);
          s.curve.getPointAt(u, pos);
          scl.setScalar(Math.max(.05, a));
          m4.compose(pos, q, scl);
          const mesh = meshes[s.colour];
          if (counts[s.colour] < 600) mesh.setMatrixAt(counts[s.colour]++, m4);
        }
      }
      meshes.forEach((m, k) => { m.count = counts[k]; m.instanceMatrix.needsUpdate = true; });

      const step = FLOW_STEPS[i];
      const u = smooth(clamp01(f * 1.08));
      stepCurves[i].getPointAt(u, tracer.position);
      halo.position.copy(tracer.position);
      if (Array.isArray(step.c)) colour.copy(step.c[0] ? RICH : POOR).lerp(step.c[1] ? RICH : POOR, smooth(clamp01((f - .25) / .5)));
      else colour.copy(step.c ? RICH : POOR);
      tracer.material.color.copy(colour).lerp(new THREE.Color(0xffffff), .25);
      halo.material.color.copy(colour);
      halo.scale.setScalar(.018 + .006 * Math.sin(clock * 8));
      lungGlow.material.opacity = i === 3 ? .55 + .3 * Math.sin(clock * 4) : .18;
      bodyGlow.material.opacity = i === 7 ? .55 + .3 * Math.sin(clock * 4) : .18;

      // parts of this step light up, and only their names show
      const lit = new Set(step.show);
      for (const [name, list] of byName) {
        const on = lit.has(name);
        for (const o of list) o.material.emissive.copy(o.material.color).multiplyScalar(on ? .35 + .25 * beat : 0);
      }
      for (const [name, l] of flowLabels) l.hiddenBySystem = !lit.has(name);
    },
    stop() {
      for (const [o, visible, transparent, opacity, depthWrite] of saved) {
        o.visible = visible;
        Object.assign(o.material, { transparent, opacity, depthWrite });
        o.material.emissive.setHex(0);
        o.material.needsUpdate = true;
      }
      flowLabels.forEach((l) => ctx.removeLabel(l));
      ctx.setOtherLabels(true);
      model.remove(group);
      group.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    },
  };
}

// ================================================================ shared bits for the nerve lessons
const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .5, metalness: 0 }, o));
function tube(pts, radius, material, segs = 80) {
  return new THREE.Mesh(new THREE.TubeGeometry(path(pts), segs, radius, 10, false), material);
}
/** A capsule from a to b. `flat` squashes it (for the hand). */
function limb(a, b, r, material, flat = 1) {
  const A = V(a), B = V(b), dir = B.clone().sub(A);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, dir.length(), 8, 20), material);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.scale.set(flat, 1, 1);
  return m;
}
function nerveLight(material, on, base) {
  material.emissive.copy(base).multiplyScalar(on ? .9 : .12);
}

// ================================================================ the reflex arc
export function reflexArc(ctx) {
  const g = new THREE.Group();
  const add = (o) => (g.add(o), o);

  // spinal cord: see-through white matter around the grey "butterfly"
  const cordY = .3, cordH = 3.2;
  add(new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, cordH, 48, 1, true),
    mat("#F1E8D8", { transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }))).position.y = cordY;
  const cap = add(new THREE.Mesh(new THREE.CircleGeometry(.55, 48), mat("#F1E8D8", { transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide })));
  cap.rotation.x = -Math.PI / 2; cap.position.y = cordY + cordH / 2;
  const half = [[.0, .12], [.12, .15], [.25, .32], [.33, .44], [.39, .41], [.30, .22], [.24, .06], [.31, -.02], [.37, -.12], [.39, -.28], [.29, -.37], [.16, -.31], [.08, -.16], [0, -.12]];
  const shape = new THREE.Shape();
  half.forEach(([x, y], k) => (k ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  [...half].reverse().forEach(([x, y]) => shape.lineTo(-x, y));
  const grey = new THREE.ExtrudeGeometry(shape, { depth: cordH - .02, bevelEnabled: false, curveSegments: 4 });
  grey.rotateX(-Math.PI / 2);
  add(new THREE.Mesh(grey, mat("#A3949A", { transparent: true, opacity: .8 }))).position.y = cordY - cordH / 2 + .01;

  // the arm: shoulder, upper arm, and a forearm that bends at the elbow
  const skin = mat("#F0C3A0", { transparent: true, opacity: .62, depthWrite: false, emissive: new THREE.Color("#3A2418") });
  const elbow = V([2.6, -1.3, 0]);
  add(limb([2.4, .3, 0], [2.6, -1.3, 0], .27, skin));
  add(new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 16), skin)).position.set(2.4, .32, 0);
  const forearm = add(new THREE.Group());
  forearm.position.copy(elbow);
  const local = (p) => V(p).sub(elbow).toArray();
  forearm.add(limb(local([2.6, -1.3, 0]), local([4.2, -1.28, .1]), .21, skin));
  forearm.add(limb(local([4.2, -1.3, .1]), local([4.95, -1.36, .14]), .19, skin, .5));
  forearm.add(new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 14), skin));
  const biceps = add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat("#C0504D")));
  biceps.position.set(2.53, -.52, .17);
  const bicepsRest = new THREE.Vector3(.17, .44, .17);
  biceps.scale.copy(bicepsRest);

  // a candle under the hand
  add(new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .4, 24), mat("#F4F1EA"))).position.set(4.55, -2.27, .14);
  const flame = add(new THREE.Mesh(new THREE.ConeGeometry(.09, .32, 20), new THREE.MeshBasicMaterial({ color: 0xFFB13B })));
  flame.position.set(4.55, -1.88, .14);
  const flameGlow = add(glow(0xFF8A2A, .9));
  flameGlow.position.copy(flame.position);

  // nerves
  const SENS = "#4D8FE8", MOTOR = "#E5533D", INTER = "#F2B630";
  const sensForearm = [[4.85, -1.36, .16], [4.2, -1.28, .12], [3.4, -1.27, .05], [2.6, -1.3, -.05]];
  const sensUpper = [[2.6, -1.3, -.05], [2.52, -.5, -.08], [2.42, .25, -.08], [2.1, .3, -.08], [1.7, .1, -.12], [1.4, 0, -.25], [1.05, 0, -.42], [.7, 0, -.45], [.36, 0, -.38], [.2, 0, -.2]];
  const inter = [[.2, 0, -.2], [.12, 0, -.02], [.2, 0, .15], [.32, 0, .24]];
  const motor = [[.32, 0, .24], [.8, 0, .32], [1.4, 0, .22], [1.75, .12, .1], [2.12, .32, .08], [2.4, .2, .1], [2.48, -.3, .18], [2.52, -.5, .3]];
  const toBrain = [[.2, 0, -.2], [.16, .4, -.26], [.12, 1.2, -.26], [.1, 1.95, -.26]];
  const sMat = mat(SENS), mMat = mat(MOTOR), iMat = mat(INTER), bMat = mat("#B48FD9", { transparent: true, opacity: .75 });
  forearm.add(tube(sensForearm.map(local), .035, sMat));
  add(tube(sensUpper, .035, sMat));
  add(tube(inter, .03, iMat, 30));
  add(tube(motor, .035, mMat));
  add(tube(toBrain, .025, bMat, 30));
  add(new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), sMat)).position.set(1.05, 0, -.42);
  add(new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), mMat)).position.set(.32, 0, .24);
  add(new THREE.Mesh(new THREE.SphereGeometry(.065, 16, 12), iMat)).position.set(.12, 0, -.02);
  const receptor = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), mat(SENS));
  receptor.position.set(...local([4.85, -1.36, .16]));
  forearm.add(receptor);

  const sensPath = path([...sensForearm, ...sensUpper.slice(1)]);
  const interPath = path(inter), motorPath = path(motor), brainPath = path(toBrain);
  const pulse = add(spot(0xffffff, .06)), pulseGlow = add(glow(0xffffff, .5));

  ctx.addLabel("مصدر حرارة", flame);
  ctx.addLabel("مستقبِل حسي في الجلد", receptor);
  ctx.addLabel("العصبون الحسي", anchorAt(g, V([1.9, .22, -.1])));
  ctx.addLabel("الحبل الشوكي", anchorAt(g, V([-.5, 1.3, 0])));
  ctx.addLabel("المادة الرمادية", anchorAt(g, V([-.3, -.6, .1])));
  ctx.addLabel("العصبون الموصل (البيني)", anchorAt(g, V([.12, 0, -.02])));
  ctx.addLabel("العصبون الحركي", anchorAt(g, V([1.1, 0, .3])));
  ctx.addLabel("العضلة ذات الرأسين", biceps);
  ctx.addLabel("إلى الدماغ", anchorAt(g, V([.1, 1.9, -.26])));

  let clock = 0;
  const base = { s: new THREE.Color(SENS), m: new THREE.Color(MOTOR), i: new THREE.Color(INTER), b: new THREE.Color("#B48FD9") };
  g.userData.story = {
    steps: [
      { d: 3.5, text: "المنبّه: تقترب اليد من مصدر حرارة، فتحسّ بها المستقبلات الحسية في الجلد." },
      { d: 4, text: "ينتقل السيال العصبي في العصبون الحسي من اليد إلى الحبل الشوكي." },
      { d: 3, text: "في المادة الرمادية من الحبل الشوكي ينقل العصبون الموصل (البيني) السيال إلى العصبون الحركي، دون انتظار الدماغ." },
      { d: 3.5, text: "ينتقل السيال في العصبون الحركي من الحبل الشوكي إلى العضلة." },
      { d: 3.5, text: "تنقبض العضلة ذات الرأسين، فتُسحب اليد بعيداً عن الحرارة." },
      { d: 5, text: "بعد ذلك يصل السيال إلى الدماغ فنشعر بالألم. لهذا يحدث الفعل المنعكس بسرعة كبيرة، قبل أن نفكّر فيه." },
    ],
    update(t, i, f, dt) {
      clock += dt;
      flame.scale.set(1 + .08 * Math.sin(clock * 13), 1 + .15 * Math.sin(clock * 9), 1);
      flameGlow.scale.setScalar(.85 + .1 * Math.sin(clock * 11));
      const u = smooth(clamp01(f * 1.1));
      let where = null;
      if (i === 0) where = receptor.getWorldPosition(new THREE.Vector3());
      else if (i === 1) where = sensPath.getPointAt(u);
      else if (i === 2) where = interPath.getPointAt(u);
      else if (i === 3) where = motorPath.getPointAt(u);
      else if (i === 5) where = brainPath.getPointAt(clamp01(u * 1.3));
      pulse.visible = pulseGlow.visible = !!where && !(i === 5 && u > .75);
      if (where) {
        g.worldToLocal(where);
        pulse.position.copy(where);
        pulseGlow.position.copy(where);
        pulseGlow.scale.setScalar(.45 + .12 * Math.sin(clock * 10));
      }
      receptor.scale.setScalar(i === 0 ? 1 + .35 * Math.sin(clock * 10) : 1);
      nerveLight(sMat, i === 0 || i === 1, base.s);
      nerveLight(iMat, i === 2, base.i);
      nerveLight(mMat, i === 3 || i === 4, base.m);
      nerveLight(bMat, i === 5, base.b);
      // the muscle pulls, the forearm lifts; it settles back before the story starts again
      let pull = 0;
      if (i === 4) pull = smooth(clamp01(f / .5));
      else if (i === 5) pull = 1 - smooth(clamp01((f - .7) / .3));
      forearm.rotation.z = pull * .85;
      biceps.scale.set(bicepsRest.x * (1 + .4 * pull), bicepsRest.y * (1 - .15 * pull), bicepsRest.z * (1 + .4 * pull));
    },
  };
  return g;
}

// ================================================================ a neuron and its synapse
export function neuron(ctx) {
  const g = new THREE.Group();
  const add = (o) => (g.add(o), o);
  const rand = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  const somaMat = mat("#B48FD9", { transparent: true, opacity: .8 });
  const nextMat = mat("#9C7CC4", { transparent: true, opacity: .55, depthWrite: false });

  // cell body with its nucleus
  const somaGeo = new THREE.IcosahedronGeometry(.55, 4);
  const pa = somaGeo.attributes.position, pv = new THREE.Vector3();
  for (let k = 0; k < pa.count; k++) {
    pv.fromBufferAttribute(pa, k);
    pv.multiplyScalar(1 + .08 * Math.sin(pv.x * 9) * Math.cos(pv.y * 7));
    pa.setXYZ(k, pv.x, pv.y, pv.z);
  }
  somaGeo.computeVertexNormals();
  const soma = add(new THREE.Mesh(somaGeo, somaMat));
  soma.position.set(-2.3, 0, 0);
  const nucleus = add(new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), mat("#5B3A8A")));
  nucleus.position.set(-2.35, .05, .1);

  // branching dendrites, the first of them is where the impulse arrives
  const dendrites = [];
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * .55 + (k / 6) * Math.PI * .9 + (rand() - .5) * .2;
    const tilt = (rand() - .5) * 1.1;
    const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), tilt).normalize();
    const start = V([-2.3, 0, 0]).addScaledVector(dir, .45);
    const mid = start.clone().addScaledVector(dir, .7).add(V([(rand() - .5) * .3, (rand() - .5) * .3, 0]));
    const end = mid.clone().addScaledVector(dir, .6).add(V([(rand() - .5) * .4, (rand() - .5) * .4, 0]));
    const pts = [start, mid, end].map((p) => p.toArray());
    dendrites.push(pts);
    add(tube(pts, .06, somaMat, 24));
    for (let b = 0; b < 2; b++) {
      const side = new THREE.Vector3(-dir.y, dir.x, 0).multiplyScalar(b ? .45 : -.45);
      add(tube([mid.toArray(), mid.clone().addScaledVector(dir, .35).add(side).toArray(), mid.clone().addScaledVector(dir, .6).addScaledVector(side, 1.5).toArray()], .035, somaMat, 16));
    }
  }
  const firstDendrite = path([...dendrites[3]].reverse().concat([[-2.3, 0, 0]]));

  // axon, wrapped in myelin with gaps (nodes of Ranvier)
  const axonPts = [[-1.85, 0, 0], [-1.55, .03, 0], [-.6, .08, 0], [.5, -.06, 0], [1.5, .05, 0], [2.25, 0, 0]];
  add(tube([[-1.9, 0, 0], [-1.75, 0, 0], [-1.55, .02, 0]], .16, somaMat, 8));
  const axonMat = mat("#B48FD9");
  add(tube(axonPts, .085, axonMat, 120));
  const axon = path(axonPts);
  const myelinMat = mat("#F4EBD0", { transparent: true, opacity: .92 });
  const nodes = [];
  const n0 = .1, n1 = .93, count = 5;
  for (let k = 0; k <= count; k++) nodes.push(n0 + (k / count) * (n1 - n0));
  for (let k = 0; k < count; k++) {
    const a = axon.getPointAt(nodes[k] + .012), b = axon.getPointAt(nodes[k + 1] - .012);
    const len = a.distanceTo(b);
    const sheath = add(new THREE.Mesh(new THREE.CapsuleGeometry(.2, Math.max(.05, len - .4), 6, 20), myelinMat));
    sheath.position.copy(a).add(b).multiplyScalar(.5);
    sheath.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  }

  // axon terminals, and the next cell just across the gap
  const tips = [[2.95, .55, .1], [3.05, .18, -.15], [3.05, -.2, .12], [2.9, -.58, -.05]];
  const terminals = tips.map((tp) => path([[2.2, 0, 0], [2.5, tp[1] * .4, tp[2] * .4], tp]));
  tips.forEach((tp, k) => {
    add(new THREE.Mesh(new THREE.TubeGeometry(terminals[k], 24, .045, 8, false), axonMat));
    add(new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), axonMat)).position.set(...tp);
  });
  const next = add(new THREE.Mesh(new THREE.SphereGeometry(.5, 28, 20), nextMat));
  next.position.set(4.45, 0, 0);
  tips.forEach((tp) => add(tube([[tp[0] + .42, tp[1] * 1.02, tp[2]], [3.75, tp[1] * .7, tp[2] * .6], [4.1, tp[1] * .3, 0]], .06, nextMat, 16)));

  // chemical messengers that cross the gap
  const transmitters = [];
  const tMat = new THREE.MeshBasicMaterial({ color: 0x6BE38C });
  for (let k = 0; k < 28; k++) {
    const m = add(new THREE.Mesh(new THREE.SphereGeometry(.028, 8, 6), tMat));
    m.userData = { tip: tips[k % 4], delay: rand() * .5, off: V([0, (rand() - .5) * .16, (rand() - .5) * .16]) };
    m.visible = false;
    transmitters.push(m);
  }

  const pulse = add(spot(0xffffff, .09)), pulseGlow = add(glow(0xFFE36B, .7));
  const extra = tips.map(() => { const s = add(spot(0xffffff, .06)); const h = add(glow(0xFFE36B, .45)); return [s, h]; });

  const down = new THREE.Vector3();
  ctx.addLabel("الزوائد الشجيرية", anchorAt(g, V(dendrites[1][2])));
  ctx.addLabel("جسم الخلية", anchorAt(g, V([-2.3, -.5, .2])), down, true);
  ctx.addLabel("النواة", nucleus);
  ctx.addLabel("المحور", anchorAt(g, axon.getPointAt(nodes[1] + .005)));
  ctx.addLabel("غمد المايلين", anchorAt(g, axon.getPointAt((nodes[1] + nodes[2]) / 2).add(V([0, -.2, 0]))), down, true);
  ctx.addLabel("عقدة رانفير", anchorAt(g, axon.getPointAt(nodes[4])));
  ctx.addLabel("النهايات العصبية", anchorAt(g, V(tips[0])));
  ctx.addLabel("التشابك العصبي", anchorAt(g, V([3.2, -.62, 0])), down, true, 5);
  ctx.addLabel("الخلية التالية", anchorAt(g, V([4.5, -.5, 0])), down, true);

  let clock = 0;
  const glowBase = new THREE.Color("#FFE36B");
  g.userData.story = {
    steps: [
      { d: 3, text: "تستقبل الزوائد الشجيرية السيال العصبي من خلية عصبية أخرى أو من مستقبِل حسي." },
      { d: 2.5, text: "ينتقل السيال إلى جسم الخلية، وفيه النواة، ثم إلى بداية المحور." },
      { d: 4.5, text: "ينتقل السيال على المحور قافزاً من عقدة رانفير إلى التي تليها، لأن غمد المايلين عازل؛ لذلك يكون انتقاله سريعاً." },
      { d: 2, text: "يصل السيال إلى النهايات العصبية في طرف المحور." },
      { d: 5, text: "عند التشابك العصبي تُطلق النهايات نواقل كيميائية تعبر فراغاً صغيراً إلى الخلية التالية، فينتقل السيال إليها." },
    ],
    update(t, i, f, dt) {
      clock += dt;
      const u = smooth(clamp01(f * 1.1));
      let where = null;
      if (i === 0) where = firstDendrite.getPointAt(u);
      else if (i === 1) where = V([-2.3, 0, 0]).lerp(axon.getPointAt(nodes[0]), u);
      else if (i === 2) {
        // jumps: rests on each node, then hops to the next one
        const hops = count, x = clamp01(f * 1.05) * hops, k = Math.min(hops - 1, Math.floor(x)), frac = x - k;
        const hop = smooth(clamp01((frac - .55) / .45));
        where = axon.getPointAt(nodes[k] + (nodes[k + 1] - nodes[k]) * hop);
        if (hop > 0 && hop < 1) where.y += Math.sin(hop * Math.PI) * .28;
      } else if (i === 3) where = axon.getPointAt(nodes[count] + (1 - nodes[count]) * u);
      pulse.visible = pulseGlow.visible = !!where;
      if (where) { pulse.position.copy(where); pulseGlow.position.copy(where); pulseGlow.scale.setScalar(.65 + .15 * Math.sin(clock * 10)); }
      extra.forEach(([s, h], k) => {
        const on = i === 3 || (i === 4 && f < .2);
        s.visible = h.visible = on;
        if (on) { const p = terminals[k].getPointAt(i === 3 ? u : 1); s.position.copy(p); h.position.copy(p); }
      });
      somaMat.emissive.copy(glowBase).multiplyScalar(i <= 1 ? .25 + .15 * Math.sin(clock * 8) : 0);
      axonMat.emissive.copy(glowBase).multiplyScalar(i === 2 || i === 3 ? .2 : 0);
      for (const m of transmitters) {
        const local = (f - m.userData.delay * .6) / .4;
        m.visible = i === 4 && local > 0 && local < 1;
        if (m.visible) m.position.set(...m.userData.tip).add(m.userData.off).add(V([.12 + local * .28, 0, 0]));
      }
      nextMat.emissive.copy(glowBase).multiplyScalar(i === 4 && f > .65 ? .35 + .2 * Math.sin(clock * 8) : 0);
    },
  };
  return g;
}

// ================================================================ the journey of a bite of food
/* Points in the body model's own coordinates (metres, HuBMAP atlas: y up, the body faces +z,
   the body's left is +x). The atlas has no mouth, oesophagus or stomach, so those are built
   here in their real places; everything from the duodenum on is the atlas's own organs. */
const GP = {
  swallow: [[0, .717, .082], [0, .716, .058], [0, .711, .036], [0, .697, .023]],
  gullet: [[0, .697, .023], [0, .675, .02], [-.001, .649, .02], [-.004, .60, .002], [-.005, .547, -.025],
    [-.006, .50, -.03], [0, .455, -.025], [.012, .425, -.005], [.02, .408, .013], [.025, .40, .025]],
  stomach: [[.025, .40, .025], [.05, .423, .02], [.073, .398, .034], [.071, .362, .05], [.05, .337, .064],
    [.026, .336, .07], [.008, .346, .064]],
  duodenum: [[.008, .346, .064], [-.003, .354, .057], [-.02, .353, .045], [-.035, .351, .034], [-.036, .33, .024],
    [-.035, .311, .023], [-.036, .30, .021], [-.031, .294, .024], [-.008, .291, .03], [.015, .291, .035],
    [.03, .315, .037], [.042, .341, .038]],
  small: [[.042, .341, .038], [.06, .347, .039], [.072, .322, .042], [.078, .292, .048], [.059, .263, .068],
    [.042, .237, .073], [.055, .212, .06], [.07, .172, .069], [.035, .15, .06], [.007, .119, .03],
    [-.008, .144, .042], [-.023, .177, .053], [-.0445, .1745, .061]],
  large: [[-.0445, .1745, .061], [-.066, .15, .068], [-.08, .165, .058], [-.091, .19, .049], [-.092, .25, .047],
    [-.096, .313, .046], [-.073, .319, .053], [-.05, .30, .08], [-.024, .284, .089], [.007, .291, .101],
    [.036, .306, .102], [.066, .336, .085], [.088, .354, .073], [.116, .376, .051], [.108, .40, .027],
    [.106, .38, .007], [.103, .339, .016], [.117, .284, .009], [.107, .235, .017], [.099, .186, .024],
    [.087, .135, .059], [.071, .092, .065], [.048, .083, .057], [.01, .075, .05], [-.035, .092, .039],
    [-.02, .10, 0], [-.002, .10, -.034]],
  rectum: [[-.002, .10, -.034], [0, .076, -.047], [.001, .053, -.064], [-.002, .027, -.063], [.002, -.001, -.057],
    [.001, -.026, -.073], [0, -.048, -.082]],
};
const FOOD = new THREE.Color("#C98B4B"), CHYME = new THREE.Color("#E0C25A"), WASTE = new THREE.Color("#7A4E2D");

const DIGEST_STEPS = [
  { d: 7, path: null, focus: [[0, .716, .07], .085], text: "في الفم: تقطع الأسنان الطعام وتطحنه (هضم ميكانيكي)، ويبدأ اللعاب بهضم النشا (هضم كيميائي)، ويشكّل اللسان اللقمة.",
    show: ["الأسنان", "اللسان", "الغدد اللعابية"] },
  { d: 4.5, path: "swallow", focus: [[0, .695, .045], .1], text: "البلع: يدفع اللسان اللقمة إلى البلعوم، ويُغلق لسان المزمار القصبة الهوائية حتى لا يدخلها الطعام.",
    show: ["البلعوم", "لسان المزمار", "القصبة الهوائية"] },
  { d: 6, path: "gullet", focus: [[0, .55, .0], .36], text: "في المريء: تنقبض عضلاته خلف اللقمة وترتخي أمامها (الحركة الدودية)، فتنتقل اللقمة إلى المعدة.",
    show: ["المريء"] },
  { d: 8, path: null, focus: [[.04, .38, .04], .15], text: "في المعدة: تخلط عضلاتها الطعام بالعصارة المعدية (حمض الهيدروكلوريك وإنزيم الببسين الذي يهضم البروتين)، فيصبح سائلاً كثيفاً اسمه الكيموس.",
    show: ["المعدة"] },
  { d: 7, path: "duodenum", focus: [[-.005, .33, .04], .15], text: "في الاثني عشر: تصبّ العصارة الصفراوية من الكبد والمرارة (تفتّت الدهون)، والعصارة البنكرياسية من البنكرياس، فيستمر الهضم.",
    show: ["الاثنا عشر", "الكبد", "المرارة (الحويصلة الصفراوية)", "البنكرياس"] },
  { d: 9, path: "small", focus: [[.015, .245, .05], .26], text: "في الصائم واللفائفي: يكتمل الهضم، وتمتص الخملات الغذاء المهضوم إلى الدم ليصل إلى خلايا الجسم.",
    show: ["الصائم", "اللفائفي"] },
  { d: 10, path: "large", focus: [[.01, .245, .045], .37], text: "في الأمعاء الغليظة (القولون): يُمتص الماء والأملاح، فتتماسك بقايا الطعام غير المهضومة وتتكوّن الفضلات.",
    show: ["القولون الصاعد", "القولون المستعرض", "القولون النازل", "الأعور", "الزائدة الدودية"] },
  { d: 5.5, path: "rectum", focus: [[0, .03, -.04], .2], text: "تُخزَّن الفضلات في المستقيم، ثم تخرج من الجسم عبر فتحة الشرج.",
    show: ["المستقيم", "فتحة الشرج"] },
];

/** A soft tube along a curve whose thickness can change every frame (for the squeezing gullet
    and the churning stomach). radius(s) gets the position along the tube, 0..1. */
function sweep(curve, material, n, m) {
  const frames = curve.computeFrenetFrames(n, false);
  const centres = [];
  for (let k = 0; k <= n; k++) centres.push(curve.getPointAt(k / n));
  const pos = new Float32Array((n + 1) * (m + 1) * 3);
  const idx = [];
  for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) {
    const a = k * (m + 1) + j, b = a + m + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.shape = (radius) => {
    let p = 0;
    for (let k = 0; k <= n; k++) {
      const r = radius(k / n), c = centres[k], N = frames.normals[Math.min(k, n - 1)], B = frames.binormals[Math.min(k, n - 1)];
      for (let j = 0; j <= m; j++) {
        const a = (j / m) * Math.PI * 2, cs = Math.cos(a) * r, sn = Math.sin(a) * r;
        pos[p++] = c.x + cs * N.x + sn * B.x;
        pos[p++] = c.y + cs * N.y + sn * B.y;
        pos[p++] = c.z + cs * N.z + sn * B.z;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return mesh;
}
const bump = (x, w) => Math.exp(-(x / w) * (x / w));

export function digestionStory(model, ctx) {
  const group = new THREE.Group();
  model.add(group);
  const add = (o) => (group.add(o), o);

  // the atlas organs turn see-through; the ones of each step come forward
  const saved = [];
  const byName = new Map();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    const part = o.userData.part;
    if (!o.isMesh || !part) return;
    const m = o.material;
    saved.push([o, m.transparent, m.opacity, m.depthWrite]);
    if (part.system === "skin") return;
    if (!byName.has(part.ar)) byName.set(part.ar, []);
    byName.get(part.ar).push(o);
    m.transparent = true;
    m.opacity = .3;
    m.depthWrite = false;
    m.needsUpdate = true;
  });

  // ---- the mouth: tongue, two rows of teeth, and the salivary glands
  const flesh = mat("#E58C8C", { emissive: new THREE.Color("#3A1414") });
  const tongue = add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), flesh));
  tongue.scale.set(.019, .0065, .031);
  tongue.position.set(0, .7135, .078);
  const toothMat = mat("#FBF7EA", { emissive: new THREE.Color("#2A2A26") });
  const toothGeo = new THREE.BoxGeometry(.0042, .0062, .0042);
  const upper = add(new THREE.Group()), lower = add(new THREE.Group());
  for (const [row, y] of [[upper, .7225], [lower, .7155]]) {
    for (let k = 0; k < 14; k++) {
      const a = (k / 13 - .5) * Math.PI * 1.12;
      const t = new THREE.Mesh(toothGeo, toothMat);
      t.position.set(.0215 * Math.sin(a), y, .089 + .027 * Math.cos(a));
      t.rotation.y = a;
      row.add(t);
    }
  }
  const glandMat = mat("#EBC872", { emissive: new THREE.Color("#3A2E10") });
  const glands = [];
  for (const sx of [-1, 1]) {
    for (const [p, s] of [[[.043, .728, .058], [.009, .016, .012]], [[.029, .703, .076], [.009, .006, .012]], [[.011, .707, .098], [.005, .0035, .009]]]) {
      const g = add(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), glandMat));
      g.scale.set(...s);
      g.position.set(sx * p[0], p[1], p[2]);
      glands.push(g);
    }
  }
  // drops of saliva running from each gland into the mouth
  const saliva = glands.map((g) => {
    const d = add(spot(0x7FC8F0, .0016));
    d.userData.from = g.position.clone();
    d.userData.to = new THREE.Vector3(g.position.x * .3, .716, .086);
    return d;
  });
  // bits of food that gather into one soft ball
  const crumbs = [];
  for (let k = 0; k < 9; k++) {
    const c = add(new THREE.Mesh(new THREE.SphereGeometry(.0028, 10, 8), mat("#C98B4B")));
    const a = k / 9 * Math.PI * 2;
    c.userData.home = new THREE.Vector3(.016 * Math.cos(a), .7175 + .002 * Math.sin(a * 3), .084 + .014 * Math.sin(a));
    crumbs.push(c);
  }

  // ---- throat and gullet, built as a tube that squeezes behind the bite
  const gulletCurve = path(GP.gullet);
  const gullet = add(sweep(gulletCurve, mat("#E7A48C", { transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color("#301810") }), 140, 18));
  const gulletLen = gulletCurve.getLength();
  const gulletBase = (s) => (s < .12 ? .0105 - .035 * s : .0065) + (s > .93 ? (s - .93) * .08 : 0);
  gullet.shape(gulletBase);

  // ---- the stomach: a J-shaped bag, wide at the top and narrow at its exit (the pylorus)
  const stomachCurve = path(GP.stomach);
  const stomachMat = mat("#EE9C86", { transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color("#3A1A12") });
  const stomach = add(sweep(stomachCurve, stomachMat, 90, 24));
  const stomachBase = (s) => {
    const r = s < .12 ? .009 + .17 * s : s < .3 ? .03 + .02 * (s - .12) : s < .62 ? .034 - .03 * (s - .3) : .0245 - .052 * (s - .62);
    return Math.max(.0065, r);
  };
  stomach.shape(stomachBase);
  // juice drops in the stomach wall
  const acid = [];
  for (let k = 0; k < 26; k++) {
    const d = add(spot(0xB6E05A, .0014));
    d.userData.s = Math.random();
    d.userData.a = Math.random() * Math.PI * 2;
    acid.push(d);
  }

  // ---- bile and pancreatic juice running to their opening in the duodenum
  const ampulla = V([-.035, .311, .023]);
  const bilePath = path([[-.076, .354, .059], [-.062, .352, .045], [-.045, .352, .028], [-.035, .34, .018], [-.03, .325, .019], [-.035, .311, .023]]);
  const pancPath = path([[.051, .361, -.013], [.03, .35, .0], [.005, .338, .018], [-.018, .329, .024], [-.035, .311, .023]]);
  const juice = [];
  for (const [curve, colour] of [[bilePath, 0x5BC85B], [pancPath, 0xF2D25A]]) {
    for (let k = 0; k < 10; k++) {
      const d = add(spot(colour, .0017));
      d.userData.curve = curve;
      d.userData.u = k / 10;
      juice.push(d);
    }
  }

  // ---- what leaves the gut: food into the blood (small intestine), water (large intestine)
  const leaving = [];
  for (let k = 0; k < 40; k++) {
    const d = add(spot(0xF05A5A, .0014));
    d.visible = false;
    d.userData.life = 0;
    leaving.push(d);
  }

  // ---- the bite itself, with a glow so it can be followed through the organs
  const bolus = add(spot(0xffffff, 1));
  bolus.scale.setScalar(.0075);
  const halo = add(glow(0xFFE0A0, .03));
  const curves = Object.fromEntries(Object.entries(GP).map(([k, p]) => [k, path(p)]));

  // ---- names: each step shows only its own
  const where = {
    "الأسنان": [.019, .725, .1], "اللسان": [0, .7135, .09], "الغدد اللعابية": [.043, .728, .058],
    "البلعوم": [0, .708, .03], "المريء": [-.005, .56, -.022], "المعدة": [.068, .38, .045], "فتحة الشرج": [0, -.046, -.08],
  };
  const stepLabels = new Map();
  const box = new THREE.Box3(), tmpBox = new THREE.Box3();
  for (const name of new Set(DIGEST_STEPS.flatMap((s) => s.show))) {
    let obj;
    if (where[name]) obj = anchorAt(group, V(where[name]));
    else {
      const list = byName.get(name);
      if (!list) continue;
      box.makeEmpty();
      list.forEach((o) => box.union(tmpBox.setFromObject(o)));
      obj = new THREE.Object3D();
      group.worldToLocal(obj.position.copy(box.getCenter(new THREE.Vector3())));
      group.add(obj);
    }
    stepLabels.set(name, ctx.addLabel(name, obj));
  }
  ctx.setOtherLabels(false);

  // the epiglottis tips down over the windpipe while swallowing
  const lid = (byName.get("لسان المزمار") || []).map((o) => {
    const pivot = o.parent.worldToLocal(model.localToWorld(V([-.003, .672, .04])));
    return { o, pivot, base: o.matrix.clone() };
  });
  lid.forEach(({ o }) => { o.matrixAutoUpdate = false; });
  const rot = new THREE.Matrix4(), tr = new THREE.Matrix4(), back = new THREE.Matrix4();

  const colour = new THREE.Color();
  let clock = 0, lastStep = -1;
  return {
    steps: DIGEST_STEPS,
    update(t, i, f, dt) {
      clock += dt;
      const step = DIGEST_STEPS[i];
      if (i !== lastStep) { lastStep = i; ctx.focus?.(model, step.focus[0], step.focus[1]); }
      const u = smooth(clamp01(f * 1.08));

      // mouth: chewing, saliva, crumbs coming together
      const chew = i === 0 && f < .75 ? Math.max(0, Math.sin(clock * 9)) : 0;
      lower.position.y = -.0045 * chew;
      tongue.position.y = .7135 - .003 * chew + (i === 1 ? .003 * Math.sin(Math.PI * clamp01(f * 2)) : 0);
      saliva.forEach((d, k) => {
        d.visible = i === 0;
        const p = (clock * .7 + k / saliva.length) % 1;
        d.position.lerpVectors(d.userData.from, d.userData.to, p);
      });
      const gather = i === 0 ? smooth(clamp01((f - .25) / .55)) : 1;
      crumbs.forEach((c) => {
        c.visible = i === 0 && gather < .98;
        c.position.copy(c.userData.home).lerp(V(GP.swallow[0]), gather);
        c.position.y += .002 * chew;
      });

      // where the bite is, its size and colour
      let p = new THREE.Vector3(), size = .0075;
      colour.copy(FOOD);
      if (i === 0) { p.set(...GP.swallow[0]); size = .0075 * gather; }
      else if (i === 3) {
        // round and round inside the stomach, then out through the pylorus
        const stir = clamp01(f / .8);
        const s = f < .8 ? .35 + .22 * Math.sin(stir * Math.PI * 4) : .55 + .45 * smooth((f - .8) / .2);
        stomachCurve.getPointAt(Math.min(1, s), p);
        const k = clamp01(f / .7);
        colour.lerpColors(FOOD, CHYME, k);
        size = .0075 - .002 * k;
      } else {
        curves[step.path].getPointAt(u, p);
        if (i >= 4) { colour.copy(CHYME); size = .0055 - (i === 5 ? .0015 * u : 0); }
        if (i === 5) size = .0055 - .0015 * u;
        if (i === 6) { colour.lerpColors(CHYME, WASTE, u); size = .004 + .0015 * u; }
        if (i === 7) { colour.copy(WASTE); size = .0055; }
      }
      bolus.position.copy(p);
      bolus.scale.setScalar(Math.max(.0001, size));
      bolus.material.color.copy(colour);
      halo.position.copy(p);
      halo.material.color.copy(colour).lerp(new THREE.Color(0xffffff), .35);
      halo.scale.setScalar(size > .001 ? (i <= 1 ? .012 : .028) + .004 * Math.sin(clock * 7) : .0001);

      // the gullet squeezes behind the bite and widens around it
      let along = -1;
      if (i === 2) along = u;
      else if (i === 1) along = -.05 + .07 * u;
      gullet.shape(along < -.02 ? gulletBase : (s) => {
        const d = (s - along) * gulletLen;
        return gulletBase(s) * (1 + .85 * bump(d, .012) - .45 * bump(d + .03, .012));
      });
      // the stomach churns in waves
      const churn = i === 3 ? 1 : 0;
      stomach.shape(churn ? (s) => stomachBase(s) * (1 + .07 * Math.sin(s * 22 - clock * 5)) : stomachBase);
      stomachMat.emissive.setHex(i === 3 ? 0x5A2418 : 0x3A1A12);
      acid.forEach((d) => {
        d.visible = i === 3;
        if (!d.visible) return;
        const s = .1 + .75 * ((d.userData.s + clock * .05) % 1);
        stomachCurve.getPointAt(s, d.position);
        const r = stomachBase(s) * .85, a = d.userData.a + clock * .8;
        d.position.x += r * Math.cos(a) * .7;
        d.position.y += r * Math.sin(a) * .7;
      });

      // the epiglottis
      const tip = i === 1 ? Math.sin(Math.PI * clamp01((f - .1) / .75)) : 0;
      for (const { o, pivot, base } of lid) {
        tr.makeTranslation(pivot.x, pivot.y, pivot.z);
        back.makeTranslation(-pivot.x, -pivot.y, -pivot.z);
        rot.makeRotationX(1.1 * tip);
        o.matrix.copy(tr).multiply(rot).multiply(back).multiply(base);
        o.matrixWorldNeedsUpdate = true;
      }

      // bile and pancreatic juice
      juice.forEach((d) => {
        d.visible = i === 4;
        if (!d.visible) return;
        d.userData.curve.getPointAt((d.userData.u + clock * .18) % 1, d.position);
      });

      // food into the blood, water out of the colon
      const emit = i === 5 || i === 6;
      for (const d of leaving) {
        if (d.userData.life > 0) {
          d.userData.life -= dt;
          d.position.addScaledVector(d.userData.v, dt);
          d.visible = d.userData.life > 0;
        } else if (emit && Math.random() < dt * 3) {
          d.position.copy(p);
          d.userData.v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).setLength(.018);
          d.userData.life = 1.1;
          d.material.color.setHex(i === 5 ? 0xF05A5A : 0x5AA8F0);
          d.visible = true;
        } else d.visible = false;
      }

      // this step's organs light up, and only their names show
      const lit = new Set(step.show);
      for (const [name, list] of byName) {
        const on = lit.has(name);
        for (const o of list) {
          o.material.opacity = on ? .85 : .2;
          o.material.emissive.copy(o.material.color).multiplyScalar(on ? .25 + .1 * Math.sin(clock * 4) : 0);
        }
      }
      const glowOn = (o, on) => o.material.emissive.copy(o.material.color).multiplyScalar(on ? .2 + .12 * Math.sin(clock * 4) : .02);
      glowOn(tongue, lit.has("اللسان"));
      glandMat.emissive.setHex(lit.has("الغدد اللعابية") ? 0x6A5420 : 0x2A2010);
      gullet.material.emissive.setHex(i === 1 || i === 2 ? 0x5A2A18 : 0x301810);
      for (const [name, l] of stepLabels) l.hiddenBySystem = !lit.has(name);
    },
    stop() {
      for (const [o, transparent, opacity, depthWrite] of saved) {
        Object.assign(o.material, { transparent, opacity, depthWrite });
        o.material.emissive.setHex(0);
        o.material.needsUpdate = true;
      }
      lid.forEach(({ o, base }) => { o.matrix.copy(base); o.matrixAutoUpdate = true; o.matrix.decompose(o.position, o.quaternion, o.scale); });
      stepLabels.forEach((l) => ctx.removeLabel(l));
      ctx.setOtherLabels(true);
      model.remove(group);
      group.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    },
  };
}
