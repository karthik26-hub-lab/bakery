import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mat, clock } from './materials.js';
import { buildVilla, buildCourt, buildTower, setBuild } from './house.js';
import { buildLand } from './place.js';
import { sky, makeDome, makeSea, makePool } from './sky.js';
import { sunAt, sunWindows } from './sun.js';
import { play, tuneSea } from './sound.js';

const CONTACT_EMAIL = 'hello@example.com'; // Replace with the real enquiry address.

// One entry per chapter, in page order. real: 'now' uses the visitor's clock, 'pick' the sunlight controls.
const KEYS = [
  { real: 'now', build: 1, cam: [-20, 3.4, 28], look: [-1, 4, 0] },
  { time: 420, build: 0, cam: [-18, 12, 25], look: [0, 1.2, 3], top: '#6b8bb0', low: '#f3c9ab', sun: '#ffd0a0', power: 4.2, fill: 1.5, lamp: 0 },
  { time: 580, build: 0.55, cam: [-20, 11, 20], look: [2, 2.8, 0], top: '#3f7fb0', low: '#c9dbe0', sun: '#ffeed2', power: 3.4, fill: 0.95, lamp: 0 },
  { time: 715, build: 1, cam: [13.5, 1.8, 18.5], look: [-0.5, 3.1, 0], top: '#2f77ae', low: '#bcd9e4', sun: '#fff6e8', power: 3.7, fill: 1, lamp: 0 },
  { time: 960, build: 1, cam: [-6, 1.75, 4.4], look: [2, 1.35, -2.4], top: '#3f76a3', low: '#dccfb8', sun: '#ffdfae', power: 1.7, fill: 0.95, lamp: 0.25 },
  { time: 1095, build: 1, cam: [0.2, 1.75, -4], look: [3, 1.35, 6], top: '#4a527e', low: '#eea18c', sun: '#ff9f6e', power: 1.2, fill: 0.75, lamp: 0.5 },
  { time: 1290, build: 1, cam: [-16.5, 2.6, 24], look: [-3, 3.5, 0], top: '#081022', low: '#263a57', sun: '#8fa9d8', power: 0.5, dir: [-0.5, 0.8, 0.7], fill: 0.3, lamp: 1 },
  { time: 1860, build: 1, cam: [50, 5.5, 31], look: [80, 1.6, 14], top: '#4b7ba3', low: '#ecc9a4', sun: '#ffcf9c', power: 3.2, fill: 0.9, lamp: 0.15 },
  { time: 1935, build: 1, cam: [106, 24, -32], look: [168, 9, -92], top: '#3b7aab', low: '#cddde0', sun: '#fff0d8', power: 3.6, fill: 1, lamp: 0 },
  { real: 'pick', build: 1, cam: [-13.5, 5.2, 23], look: [-3.5, 2.6, 1] },
];
// Extra points so the camera uses the open glass and clears the trees.
const PATH = [
  ...KEYS.map((k, u) => ({ u, cam: k.cam, look: k.look })),
  { u: 3.6, cam: [-5.6, 1.8, 12], look: [-1.5, 1.9, 0] },
  { u: 4.5, cam: [-3.4, 1.75, 0.6], look: [4, 1.4, 0.4] },
  { u: 5.4, cam: [-5.4, 1.75, 1.6], look: [-5.6, 1.9, 13] },
  { u: 5.65, cam: [-6.4, 1.9, 13], look: [-6, 2.4, 3] },
  { u: 6.5, cam: [12, 17, 47], look: [30, 2, 4] },
  { u: 8.5, cam: [52, 40, 34], look: [20, 0, -14] },
].sort((a, b) => a.u - b.u);
const STUDY = KEYS.length - 1;

// Sky by real sun altitude in degrees.
const SKY = [
  { alt: -16, top: '#081022', low: '#263a57', sun: '#8fa9d8', power: 0.5, fill: 0.3, lamp: 1, night: 1 },
  { alt: -7, top: '#23325a', low: '#8a7490', sun: '#8fa9d8', power: 0.15, fill: 0.42, lamp: 0.95, night: 0.4 },
  { alt: 0, top: '#46608a', low: '#e8a08a', sun: '#ff9d6a', power: 0.4, fill: 0.7, lamp: 0.6, night: 0 },
  { alt: 8, top: '#4b7ba3', low: '#ecc9a4', sun: '#ffc48f', power: 2.9, fill: 0.85, lamp: 0.2, night: 0 },
  { alt: 28, top: '#3b7aab', low: '#c6dae0', sun: '#fff0d8', power: 3.6, fill: 1, lamp: 0, night: 0 },
  { alt: 90, top: '#2c73ab', low: '#bcd9e4', sun: '#fff8ee', power: 3.8, fill: 1.05, lamp: 0, night: 0 },
];

const $ = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('#scene'), journey = $('#journey'), chapters = all('.chapter');
const timeEl = $('#time'), dayEl = $('#day'), minuteEl = $('#minute'), hourEl = $('#hour');
const headlines = all('#journey h1, #journey h2');
const pins = all('.pin').map((el) => ({ el, at: new THREE.Vector3(...el.dataset.at.split(',').map(Number)), chapter: +el.dataset.chapter }));
const clamp = THREE.MathUtils.clamp;
const smooth = (t) => t * t * (3 - 2 * t);
const hhmm = (m) => { const t = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const today = new Date();
const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

// Scroll position -> chapter index with fraction.
let stops = [];
function measure() { stops = chapters.map((c, i) => (i ? c.offsetTop + (c.offsetHeight - innerHeight) / 2 : 0)); }
function chapterAt(y) {
  for (let i = 0; i < stops.length - 1; i++) {
    if (y < stops[i + 1]) return i + clamp((y - stops[i]) / (stops[i + 1] - stops[i]), 0, 1);
  }
  return stops.length - 1;
}

function start() {
  // ?quality=high or ?quality=low skips the automatic choice.
  const asked = new URLSearchParams(location.search).get('quality');
  const small = Math.min(screen.width, screen.height) < 700;
  let tier = asked === 'low' || (small && asked !== 'high') ? 1 : 0; // 0 full effects, 1 direct render, 2 also lower resolution
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ffffff', 60, 420);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1100);
  const dome = makeDome();
  scene.add(dome);
  const seaMesh = makeSea();
  seaMesh.position.set(0, -0.75, 414);
  scene.add(seaMesh);

  let dirty = true;
  const land = buildLand(scene, tier === 0);
  const villa = buildVilla(() => { dirty = true; });
  scene.add(villa.root);
  const pool = makePool(small ? 256 : 768);
  const mirror = pool.onBeforeRender;
  scene.add(pool);

  // The sky lights the scene through a small environment map, refreshed when it changes colour.
  const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene();
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(600, 32).rotateX(-Math.PI / 2).translate(0, -8, 0), new THREE.MeshBasicMaterial());
  envScene.add(makeDome(), envGround);
  const envKey = new THREE.Color(9, 9, 9);
  let env;
  function refreshEnv() {
    const l = sky.low.value, t = sky.top.value;
    if (Math.abs(envKey.r - l.r) + Math.abs(envKey.g - t.g) + Math.abs(envKey.b - l.b) < 0.025) return;
    envKey.setRGB(l.r, t.g, l.b);
    envGround.material.color.copy(l).lerp(t, 0.3).multiplyScalar(0.55);
    const next = pmrem.fromScene(envScene, 0, 0.1, 1000);
    env?.dispose();
    env = next;
    scene.environment = env.texture;
  }

  const hemi = new THREE.HemisphereLight('#ffffff', '#a3937a', 1);
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 2.5;
  const cover = sun.shadow.camera;
  Object.assign(cover, { near: 1, far: 260 });
  scene.add(hemi, sun, sun.target);

  // Effects: contact shadows, a little bloom on lamps
  let composer, ao;
  function makeComposer() {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    ao = new GTAOPass(scene, camera, 4, 4);
    ao.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12, distanceFallOff: 1 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    const base = ao.overrideVisibility.bind(ao);
    ao.overrideVisibility = () => { // see-through and leafy things would leave false shadows
      base();
      scene.traverse((o) => { if (o.isMesh && (o === dome || o === pool || o === seaMesh || o.material === mat.glass || o.material === mat.curtain || (o.isInstancedMesh && o.material.vertexColors))) o.visible = false; });
    };
    composer.addPass(ao);
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.16, 0.5, 2));
    composer.addPass(new OutputPass());
  }
  function applyTier() {
    if (tier === 0 && !composer) makeComposer();
    pool.onBeforeRender = tier < 2 ? mirror : () => {};
    pool.material.uniforms.mirror.value = tier < 2 ? 1 : 0;
  }

  const curve = (key) => new THREE.CatmullRomCurve3(PATH.map((k) => new THREE.Vector3(...k[key])), false, 'centripetal');
  const camCurve = curve('cam'), lookCurve = curve('look');
  const pathT = (u) => {
    for (let i = 0; i < PATH.length - 1; i++) {
      if (u <= PATH[i + 1].u) return (i + (u - PATH[i].u) / (PATH[i + 1].u - PATH[i].u)) / (PATH.length - 1);
    }
    return 1;
  };

  const va = new THREE.Vector3(), target = new THREE.Vector3(), cc = new THREE.Color();
  const blank = () => ({ top: new THREE.Color(), low: new THREE.Color(), sun: new THREE.Color(), dir: new THREE.Vector3(), power: 0, fill: 0, lamp: 0, night: 0, time: 0 });
  const COLORS = ['top', 'low', 'sun'], NUMS = ['power', 'fill', 'lamp', 'night', 'time'];
  function between(out, a, b, f) {
    COLORS.forEach((k) => out[k].set(a[k]).lerp(cc.set(b[k]), f));
    NUMS.forEach((k) => { const from = a[k] ?? 0; out[k] = from + ((b[k] ?? 0) - from) * f; });
    return out;
  }
  let studyDate = today;
  function realMood(out, date, minutes) {
    const s = sunAt(date, minutes), alt = clamp(s.altitude, SKY[0].alt, 90);
    const i = clamp(SKY.findIndex((k) => k.alt >= alt) - 1, 0, SKY.length - 2);
    between(out, SKY[i], SKY[i + 1], (alt - SKY[i].alt) / (SKY[i + 1].alt - SKY[i].alt));
    out.time = minutes;
    // Below the horizon the directional light stands in for the moon.
    if (s.altitude > -1) out.dir.copy(s.dir); else out.dir.set(-0.5, 0.8, 0.7).normalize();
  }
  // Daytime chapters use today's real sun, held just above the horizon at dusk. Night has a fixed moon.
  const storyDir = (out, k) => {
    if (k.dir) out.set(...k.dir);
    else { out.copy(sunAt(today, k.time % 1440).dir); out.y = Math.max(out.y, 0.1); }
    out.normalize();
  };
  const moods = KEYS.map((k) => {
    const m = blank();
    if (!k.real) { between(m, k, k, 0); storyDir(m.dir, k); m.night = k.dir ? 1 : 0; }
    return m;
  });
  const mood = blank();

  function setMood(u) {
    if (u < 1) realMood(moods[0], today, nowMinutes());
    if (u > STUDY - 1) realMood(moods[STUDY], studyDate, +minuteEl.value);
    const i = Math.min(Math.floor(u), STUDY - 1), f = smooth(u - i);
    between(mood, moods[i], moods[i + 1], f);
    mood.dir.copy(moods[i].dir).lerp(moods[i + 1].dir, f).normalize();
    if (i === STUDY - 1) mood.time = f < 0.5 ? moods[i].time : moods[STUDY].time;
    sky.top.value.copy(mood.top);
    sky.low.value.copy(mood.low);
    sky.sunCol.value.copy(mood.sun).multiplyScalar(clamp(mood.power / 2, 0, 1));
    sky.sunDir.value.copy(mood.dir);
    sky.night.value = mood.night;
    sun.color.copy(mood.sun);
    sun.intensity = mood.power * 1.25;
    hemi.color.copy(mood.low).lerp(cc.set('#ffffff'), 0.5);
    hemi.intensity = mood.fill * 0.55;
    scene.environmentIntensity = 0.9;
    renderer.toneMappingExposure = 0.82 + 0.3 * mood.night;
    scene.fog.color.copy(mood.low);
    mat.lamp.emissiveIntensity = mood.lamp * 3;
    pool.material.uniforms.glow.value = mood.night * 0.55 + mood.lamp * 0.1;
    villa.lights.forEach((l) => { l.intensity = l.userData.power * mood.lamp; });
    const build = KEYS[i].build + (KEYS[i + 1].build - KEYS[i].build) * f;
    setBuild(build);
    pool.visible = build > 0.6;
    timeEl.textContent = hhmm(u < 0.02 ? Math.round(mood.time) : Math.round(mood.time / 5) * 5);
    refreshEnv();
  }

  // Which hours direct sun reaches two spots, tested against the finished structure.
  const blockers = [];
  villa.root.traverse((m) => { if (m.isMesh && ![mat.glass, mat.lamp, mat.curtain].includes(m.material)) blockers.push(m); });
  const spots = { sofa: new THREE.Vector3(3.4, 0.75, 0.3), pool: new THREE.Vector3(-3, 0.3, 12.6) };
  function readLight() {
    setBuild(2);
    villa.root.updateMatrixWorld(true);
    for (const [name, point] of Object.entries(spots)) {
      const w = sunWindows(studyDate, point, blockers);
      $(`[data-spot="${name}"]`).textContent = w.length ? w.map(([a, b]) => `${hhmm(a)} to ${hhmm(b)}`).join(', ') : 'None that day';
    }
  }

  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    lean.tx = e.clientX / innerWidth * 2 - 1;
    lean.ty = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });

  function setCamera(u) {
    const t = pathT(u);
    camCurve.getPoint(t, camera.position);
    lookCurve.getPoint(t, target);
    const inside = 1 - smooth(clamp((camera.position.z - 3) / 5, 0, 1)) * (u < 6.2 ? 1 : 0) - (u >= 6.2 ? 1 : 0);
    tuneSea(inside, mood.night);
    // Portrait screens see less width, so step back when outside.
    const narrow = clamp(1.25 - camera.aspect, 0, 0.8) * (1 - inside);
    camera.position.lerp(va.copy(target), -narrow * 0.6);
    // A slow breath, plus a small lean toward the pointer.
    if (!reduced) {
      const amount = 1 - 0.75 * inside, b = clock.value;
      camera.position.x += (Math.sin(b * 0.31) * 0.12 + lean.x * 0.5) * amount;
      camera.position.y += (Math.sin(b * 0.52) * 0.09 - lean.y * 0.25) * amount;
    }
    camera.position.y = Math.max(camera.position.y, 1.4);
    camera.lookAt(target);
    // Keep the house clear of the words: sideways on wide screens, upward on tall ones.
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const side = [0.14, 0.12, -0.1, 0, 0, 0, 0.13, 0.06, -0.08, 0.15];
    const i = Math.min(Math.floor(u), STUDY - 1), s = side[i] + (side[i + 1] - side[i]) * smooth(u - i);
    if (w > h) camera.setViewOffset(w, h, -w * s, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * (0.05 + 0.1 * (1 - inside)), w, h);
    camera.updateMatrixWorld();

    // Shadows follow the camera: tight around the house, wide over the neighbourhood.
    const away = u > 6.5 && u < 8.7;
    const half = away ? 62 : 27;
    sun.target.position.set(away ? target.x : 0, 0, away ? target.z : 4);
    sun.position.copy(mood.dir).multiplyScalar(away ? 130 : 80).add(sun.target.position);
    if (cover.right !== half) { cover.left = cover.bottom = -half; cover.right = cover.top = half; cover.updateProjectionMatrix(); }

    for (const p of pins) {
      const show = 1 - smooth(clamp(Math.abs(u - p.chapter) * 2.6 - 0.35, 0, 1));
      va.copy(p.at).project(camera);
      const visible = show > 0.02 && va.z < 1 && Math.abs(va.x) < 1 && Math.abs(va.y) < 1;
      p.el.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) continue;
      p.el.style.opacity = show;
      p.el.style.transform = `translate(-50%,-100%) translate(${(va.x + 1) / 2 * w}px,${(1 - va.y) / 2 * h}px)`;
    }
  }

  function draw() {
    if (tier === 0) composer.render(); else renderer.render(scene, camera);
  }
  function resize() {
    applyTier();
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, [1.5, 1.4, 1][tier]));
    renderer.setSize(w, h, false);
    if (tier === 0) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    camera.aspect = w / h;
    camera.fov = w < h ? 54 : 42;
    camera.updateProjectionMatrix();
    measure();
    dirty = true;
  }

  // Listing pictures are photographed from the models in the same light.
  function photographHomes() {
    const W = 960, H = 640, out = document.createElement('canvas'), cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 1100);
    out.width = W; out.height = H;
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.shadowMap.autoUpdate = true;
    cover.left = cover.bottom = -27; cover.right = cover.top = 27; cover.updateProjectionMatrix();
    sun.target.position.set(0, 0, 4);
    const shot = (id, u, pos, look, model) => {
      cam.fov = id === 'tower' ? 44 : 34;
      cam.updateProjectionMatrix();
      setMood(u);
      setBuild(1);
      sun.position.copy(mood.dir).multiplyScalar(80).add(sun.target.position);
      villa.root.visible = pool.visible = !model;
      if (model) scene.add(model);
      cam.position.set(...pos);
      cam.lookAt(...look);
      renderer.render(scene, cam);
      out.getContext('2d').drawImage(canvas, 0, 0, W, H);
      $(`[data-home="${id}"]`).src = out.toDataURL('image/jpeg', 0.88);
      if (model) scene.remove(model);
      villa.root.visible = pool.visible = true;
    };
    shot('villa', 7, [-21, 4, 30], [0, 3, 2]);
    shot('court', 2, [-14, 10.5, 25], [0, 1.4, 0.6], buildCourt());
    sun.target.position.y = 16;
    shot('tower', 8, [-27, 9, 58], [0, 21, 0], buildTower());
    sun.target.position.y = 0;
    resize();
  }

  const pickDay = () => {
    if (!dayEl.value) return;
    studyDate = new Date(`${dayEl.value}T12:00`);
    readLight();
    dirty = true;
  };
  const pickMinute = () => { hourEl.textContent = hhmm(+minuteEl.value); dirty = true; };
  dayEl.addEventListener('change', pickDay);
  minuteEl.addEventListener('input', pickMinute);
  pickDay();
  pickMinute();
  resize();
  addEventListener('resize', resize);
  document.fonts?.ready.then(() => { measure(); dirty = true; });

  let wantPhotos = false;
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); wantPhotos = true; } }, { rootMargin: '150% 0px' }).observe($('#homes'));

  let u = chapterAt(scrollY), last = 0, slow = 0, frames = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const gap = now - last, dt = Math.min(gap / 1000, 0.1);
    last = now;
    if (wantPhotos) { wantPhotos = false; photographHomes(); } // before the draw below, so no odd frame shows
    if (scrollY > journey.offsetHeight) return; // canvas is fully covered
    // Step down if this machine cannot keep up.
    if (!asked && tier < 2 && !document.hidden && gap < 1000 && ++frames > 40) {
      slow += gap > 34 ? 1 : 0;
      if (frames > 100) { if (slow > 36) { tier++; resize(); } frames = 0; slow = 0; }
    }
    const goal = chapterAt(scrollY), moving = Math.abs(goal - u) > 0.0004;
    if (reduced && !moving && !dirty) return;
    u = reduced || !moving ? goal : u + (goal - u) * (1 - Math.exp(-dt * 4.5));
    if (!reduced) {
      clock.value += dt;
      lean.x += (lean.tx - lean.x) * dt * 2;
      lean.y += (lean.ty - lean.y) * dt * 2;
      villa.swing.rotation.x = Math.sin(clock.value * 1.1) * 0.05;
      if (u > 6.3 && u < 8.9) land.drive(clock.value);
    }
    renderer.shadowMap.autoUpdate = moving || dirty || (u > 6.5 && u < 8.7);
    dirty = false;
    setMood(u);
    setCamera(u);
    draw();
    document.body.classList.add('ready');
  }
  requestAnimationFrame(frame);
}

function onScroll() {
  document.body.classList.toggle('past', scrollY > journey.offsetHeight - 80);
  if (reduced) return;
  for (const h of headlines) { // each headline breathes wider near the middle of the screen
    const r = h.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    const off = clamp(Math.abs(r.top + r.height / 2 - innerHeight * 0.5) / (innerHeight * 0.55), 0, 1);
    h.style.setProperty('--w', (120 - 45 * smooth(off)).toFixed(1));
  }
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Sound: one button for the sea, one for each listing.
const soundButtons = all('[data-sound]');
soundButtons.forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  soundButtons.forEach((x) => x.setAttribute('aria-pressed', String(on && x === b)));
  play(on ? b.dataset.sound : null);
}));

const form = $('#form');
all('[data-pick]').forEach((a) => a.addEventListener('click', () => { form.home.value = a.dataset.pick; }));
$('#visit').addEventListener('click', () => {
  form.date.value = dayEl.value;
  form.time.value = hhmm(+minuteEl.value);
  form.home.value = 'Kadal House';
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const body = `Name: ${d.get('name')}\nPhone: ${d.get('phone')}\nHome: ${d.get('home')}\nDate: ${d.get('date') || 'Any'}\nTime: ${d.get('time') || 'Any'}`;
  location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Viewing: ${d.get('home')}`)}&body=${encodeURIComponent(body)}`;
  $('#status').textContent = `Nothing is sent until you press send in your email app. If it did not open, write to ${CONTACT_EMAIL}.`;
});

dayEl.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
$('#greeting').textContent = `It is ${hhmm(nowMinutes())} where you are, so this is the house at ${hhmm(nowMinutes())}.`;
measure();
try {
  start();
} catch (err) {
  // No WebGL: the page still reads as a normal site over the CSS gradient.
  console.warn('3D view unavailable', err);
  all('.homes img, .pin').forEach((i) => { i.style.visibility = 'hidden'; });
  $('#study').hidden = true;
}
