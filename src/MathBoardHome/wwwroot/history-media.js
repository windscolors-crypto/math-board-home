/* Historical maps: the teacher's own pictures and voice for each step. They are kept on this
   board only, in the browser's IndexedDB (no network). Key: "<topic>:<step>". */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const DB = "mbh-history-media", STORE = "steps";
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  async function get(key) {
    try {
      const d = await db();
      return await new Promise((res, rej) => { const q = d.transaction(STORE).objectStore(STORE).get(key); q.onsuccess = () => res(q.result || { images: [], audio: null }); q.onerror = () => rej(q.error); });
    } catch (e) { return { images: [], audio: null }; }
  }
  async function put(key, val) {
    const d = await db();
    await new Promise((res, rej) => { const t = d.transaction(STORE, "readwrite"); t.objectStore(STORE).put(val, key); t.oncomplete = res; t.onerror = () => rej(t.error); });
  }

  let key = null, data = { images: [], audio: null }, urls = [];
  const audio = new Audio();
  let audioUrl = null;

  let tt = 0;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 3500); }
  function confirmBox(msg) {
    return new Promise((res) => {
      $("confirmMsg").textContent = msg; $("confirm").hidden = false;
      const done = (v) => { $("confirm").hidden = true; $("confirmYes").onclick = $("confirmNo").onclick = null; res(v); };
      $("confirmYes").onclick = () => done(true); $("confirmNo").onclick = () => done(false);
    });
  }

  function paint() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    const th = $("thumbs"); th.innerHTML = "";
    data.images.forEach((blob, i) => {
      const u = URL.createObjectURL(blob); urls.push(u);
      const b = document.createElement("button"); b.type = "button"; b.className = "thumb";
      b.innerHTML = `<img src="${u}" alt="">`;
      b.addEventListener("click", () => openImage(i));
      th.append(b);
    });
    th.hidden = !data.images.length;
    $("listen").hidden = !data.audio;
    $("delRec").hidden = !data.audio || recording;
    $("recLbl").textContent = recording ? "أوقفي" : data.audio ? "أعيدي" : "سجّلي صوتك";
    if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
  }
  async function load(k) {
    if (recording) stopRec(false);
    stopAudio();
    key = k; data = await get(k);
    if (k !== key) return;
    paint();
  }
  document.addEventListener("hist-step", (e) => load(e.detail.key));

  // ---------------- pictures
  $("addImg").addEventListener("click", () => $("imgFile").click());
  $("imgFile").addEventListener("change", async (e) => {
    const files = [...e.target.files]; e.target.value = "";
    if (!files.length || !key) return;
    const k = key;
    for (const f of files) {
      try { data.images.push(await shrink(f)); } catch (err) { toast("تعذّر فتح الصورة «" + f.name + "»"); }
    }
    try { await put(k, data); } catch (err) { toast("تعذّر حفظ الصورة"); return; }
    if (k === key) paint();
    toast(files.length > 1 ? "أُضيفت الصور لهذه الخطوة" : "أُضيفت الصورة لهذه الخطوة");
  });
  // keep pictures light: longest side 1600 px, JPEG
  function shrink(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error("decode")); };
      img.src = u;
    });
  }
  let shown = -1;
  function openImage(i) { shown = i; $("lbImg").src = urls[i]; $("lightbox").hidden = false; }
  $("lbClose").addEventListener("click", () => { $("lightbox").hidden = true; });
  $("lightbox").addEventListener("click", (e) => { if (e.target === $("lightbox") || e.target === $("lbImg")) $("lightbox").hidden = true; });
  $("lbDel").addEventListener("click", async () => {
    if (!(await confirmBox("تحذفين هذه الصورة من هذه الخطوة؟"))) return;
    data.images.splice(shown, 1);
    try { await put(key, data); } catch (err) { toast("تعذّر الحذف"); }
    $("lightbox").hidden = true; paint();
  });

  // ---------------- voice
  let recording = false, rec = null, chunks = [], stream = null, recStart = 0, recTick = 0;
  async function startRec() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast("التسجيل غير متاح على هذا الجهاز"); return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (err) { toast("لم أجد ميكروفوناً. وصّلي ميكروفوناً بالجهاز ثم جرّبي مرة ثانية"); return; }
    stopAudio();
    chunks = [];
    rec = new MediaRecorder(stream);
    const k = key;
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (!rec._keep || !chunks.length) return;
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      const d = k === key ? data : await get(k);
      d.audio = blob;
      try { await put(k, d); toast("حُفظ التسجيل لهذه الخطوة"); } catch (err) { toast("تعذّر حفظ التسجيل"); }
      if (k === key) paint();
    };
    rec._keep = true;
    rec.start();
    recording = true; recStart = Date.now();
    $("rec").classList.add("live");
    recTick = setInterval(() => {
      const s = Math.floor((Date.now() - recStart) / 1000);
      $("recLbl").textContent = "أوقفي " + String(Math.floor(s / 60)) + ":" + String(s % 60).padStart(2, "0");
      if (s >= 300) stopRec(true);       // five minutes at most
    }, 500);
    paint();
    $("recLbl").textContent = "أوقفي 0:00";
  }
  function stopRec(keep) {
    clearInterval(recTick);
    recording = false;
    $("rec").classList.remove("live");
    if (rec && rec.state !== "inactive") { rec._keep = keep; rec.stop(); }
    paint();
  }
  $("rec").addEventListener("click", async () => {
    if (recording) { stopRec(true); return; }
    if (data.audio && !(await confirmBox("يوجد تسجيل لهذه الخطوة. تسجّلين بدلاً منه؟"))) return;
    startRec();
  });
  $("delRec").addEventListener("click", async () => {
    if (!(await confirmBox("تحذفين تسجيل هذه الخطوة؟"))) return;
    stopAudio();
    data.audio = null;
    try { await put(key, data); } catch (err) { toast("تعذّر الحذف"); }
    paint();
  });

  let ending = null;
  function stopAudio() {
    audio.pause();
    $("listen").classList.remove("on"); $("listenLbl").textContent = "استمعي";
    if (ending) { const f = ending; ending = null; f(false); }
  }
  function play() {
    if (!data.audio) return Promise.resolve(false);
    stopAudio();
    if (!audioUrl) audioUrl = URL.createObjectURL(data.audio);
    audio.src = audioUrl; audio.currentTime = 0;
    $("listen").classList.add("on"); $("listenLbl").textContent = "إيقاف";
    return new Promise((res) => {
      ending = res;
      audio.play().catch(() => { toast("تعذّر تشغيل التسجيل"); stopAudio(); });
    });
  }
  audio.addEventListener("ended", () => {
    $("listen").classList.remove("on"); $("listenLbl").textContent = "استمعي";
    if (ending) { const f = ending; ending = null; f(true); }
  });
  $("listen").addEventListener("click", () => { if (!audio.paused) stopAudio(); else play(); });

  window.__histMedia = {
    stopAudio,
    // used by the timeline's play button: wait for this step's recording, if it has one
    async narrate(k) { if (k !== key) await load(k); return play(); },
  };
  if (window.__histIcons) window.__histIcons(document.getElementById("media").parentNode.parentNode.parentNode);
  if (window.__hist && window.__hist.topic) load(window.__hist.topic + ":" + window.__hist.step);
})();
