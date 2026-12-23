// The house and its two sister listings. Units are metres; +z is east (the sea), +x north, y = 0 ground.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mat, box as plainBox, shadowed } from './materials.js';

// Every part remembers when it arrives during the build (0 to 1) and how.
const parts = [];
let stage = null;
function register(o, how) {
  if (stage) parts.push({ o, how, at: stage.at + (stage.n++ % stage.of) / stage.of * stage.span, y: o.position.y, h: o.userData.h || 0 });
  return o;
}
function box(parent, m, w, h, d, x, y, z, how) {
  const b = plainBox(parent, m, w, h, d, x, y, z);
  b.userData.h = h;
  return register(b, how || (h > 1.2 ? 'grow' : 'drop'));
}
const during = (at, span, of) => { stage = { at, span, of, n: 0 }; };

export function setBuild(b) {
  for (const p of parts) {
    const k = Math.min(Math.max((b - p.at) / 0.12, 0), 1), e = 1 - (1 - k) ** 3;
    p.o.visible = k > 0;
    if (!p.o.visible) continue;
    if (p.how === 'grow') {
      p.o.scale.y = Math.max(e, 0.001);
      p.o.position.y = p.y - p.h / 2 * (1 - e);
    } else p.o.position.y = p.y + (1 - e) * (p.how === 'fall' ? 9 : 2.2);
  }
}

function curtain(parent, x, z, w, h, y) {
  const g = new THREE.PlaneGeometry(w, h, 48, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34 / w) * 0.07);
  g.computeVertexNormals();
  const c = new THREE.Mesh(g, mat.curtain);
  c.position.set(x, y, z);
  parent.add(shadowed(c));
  register(c, 'drop');
}

export function buildVilla(onModel) {
  const root = new THREE.Group();

  // Ground works
  during(0.02, 0.1, 6);
  box(root, mat.stone, 22, 0.3, 13, 0, 0.15, 0.5);
  box(root, mat.stone, 26, 0.24, 3.4, 0, 0.12, 8.6);
  box(root, mat.stone, 26, 0.24, 1.2, 0, 0.12, 15.6);
  box(root, mat.stone, 3, 0.24, 4.8, -11.5, 0.12, 12.6);
  box(root, mat.stone, 9, 0.24, 4.8, 8.5, 0.12, 12.6);
  box(root, mat.tile, 7.2, 0.012, 4.6, -6.2, 0.304, -2.5);

  // Columns, then the two walls the frame leans on
  during(0.16, 0.12, 9);
  for (const x of [-9.6, -2.6, 0.3, 3.1, 5.9, 9.6]) box(root, mat.dark, 0.13, 3.1, 0.13, x, 1.85, 5);
  box(root, mat.concrete, 0.3, 3.1, 10, 10, 1.85, 0);
  box(root, mat.plaster, 20, 3.1, 0.3, 0, 1.85, -5);
  box(root, mat.plaster, 0.3, 3.1, 5, -10, 1.85, -2.5);

  // Upper slab and rooms
  during(0.32, 0.03, 2);
  box(root, mat.concrete, 21, 0.35, 11.4, 0, 3.58, 0.5, 'fall');
  box(root, mat.concrete, 15.3, 0.2, 11.7, 2.5, 3.83, 1.8, 'fall');
  during(0.44, 0.1, 5);
  box(root, mat.plaster, 15, 3, 0.3, 2.5, 5.4, -3.8);
  box(root, mat.plaster, 0.3, 3, 11.5, 10, 5.4, 1.8);
  box(root, mat.plaster, 0.3, 3, 11.5, -5, 5.4, 1.8);
  box(root, mat.plaster, 0.2, 3, 9, 2.7, 5.4, 0.7);
  box(root, mat.plaster, 7, 3, 0.2, -1.3, 5.4, -0.6);
  during(0.7, 0.04, 3);
  box(root, mat.plaster, 16.6, 0.3, 13, 2.5, 7.05, 1.8, 'fall');
  box(root, mat.timber, 16.4, 0.06, 12.8, 2.5, 6.87, 1.8, 'fall');
  box(root, mat.dark, 5, 0.06, 3, 5, 7.24, -1, 'fall');

  // Glass and timber screen
  during(0.58, 0.1, 10);
  for (const x of [-1.15, 1.7, 4.5, 7.75]) box(root, mat.glass, x > 7 ? 3.6 : 2.7, 3.1, 0.03, x, 1.85, 5);
  box(root, mat.glass, 2.6, 3.1, 0.03, -1.05, 1.85, 5.1);
  for (const x of [-3.1, 0.6, 4.4, 8.1]) {
    box(root, mat.glass, 3.6, 2.8, 0.03, x, 5.4, 5.8);
    box(root, mat.dark, 0.06, 2.8, 0.09, x + 1.85, 5.4, 5.8);
  }
  box(root, mat.glass, 7.4, 1, 0.03, -1.2, 4.45, 7.4);
  box(root, mat.dark, 7.4, 0.04, 0.06, -1.2, 4.97, 7.4);
  for (let i = 0; i < 38; i++) box(root, mat.timber, 0.05, 2.75, 0.16, 2.85 + i * 0.187, 5.35, 7.25);

  // Kitchen, stair and fittings
  during(0.76, 0.12, 14);
  for (let i = 0; i < 5; i++) box(root, mat.timber, 1.19, 2.5, 0.6, -8.4 + i * 1.2, 1.56, -4.5, 'drop');
  box(root, mat.dark, 3, 0.62, 0.04, -5.6, 1.62, -4.19);
  box(root, mat.concrete, 3.6, 0.86, 1, -5.8, 0.74, -2.2);
  box(root, mat.ceramic, 3.8, 0.05, 1.15, -5.8, 1.2, -2.2);
  for (let i = 0; i < 12; i++) box(root, mat.timber, 0.36, 0.07, 1.2, 9.5 - i * 0.33, 0.55 + i * 0.26, -4.2);
  box(root, mat.dark, 0.05, 0.05, 1.2, 9.5, 0.34, -4.2);
  curtain(root, -9, 4.7, 1.1, 3, 1.85);
  curtain(root, 9.2, 4.7, 1.2, 3, 1.85);
  curtain(root, 5.4, 5.4, 1.4, 2.7, 5.35);
  curtain(root, -4.2, 5.4, 1.2, 2.7, 5.35);

  // Furniture
  during(0.8, 0.08, 20);
  box(root, mat.rug, 5.4, 0.025, 3.6, 3.4, 0.313, 1);
  box(root, mat.timber, 1.7, 0.07, 0.8, 3.4, 0.66, 1.3);
  for (const x of [2.75, 4.05]) box(root, mat.dark, 0.05, 0.32, 0.6, x, 0.47, 1.3);
  box(root, mat.linen, 0.34, 0.04, 0.24, 3.1, 0.715, 1.3).rotation.y = 0.3;
  box(root, mat.indigo, 0.3, 0.035, 0.22, 3.1, 0.75, 1.3).rotation.y = 0.1;
  box(root, mat.timber, 1.1, 0.06, 2.9, -1.2, 1.05, -1.6);
  for (const z of [-2.7, -0.5]) box(root, mat.dark, 0.8, 0.72, 0.05, -1.2, 0.67, z);
  const lathe = (m, pts, x, y, z) => {
    const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 32), m);
    o.position.set(x, y, z);
    root.add(shadowed(o));
    return register(o, 'drop');
  };
  const bowl = [[0.02, 0], [0.1, 0], [0.2, 0.09], [0.22, 0.13], [0.2, 0.13], [0.1, 0.03], [0, 0.02]];
  lathe(mat.ceramic, bowl, -1.2, 1.08, -1.5);
  lathe(mat.terracotta, bowl, 3.8, 0.695, 1.25);
  lathe(mat.brass, bowl, -5, 1.225, -2.2);
  const jar = [[0, 0], [0.14, 0], [0.24, 0.2], [0.24, 0.4], [0.12, 0.58], [0.14, 0.64], [0.1, 0.64], [0.08, 0.56]];
  lathe(mat.terracotta, jar, 8.9, 0.3, 4).scale.setScalar(1.3);
  lathe(mat.ceramic, jar, 8.3, 0.3, 4.35);
  // Picture: the horizon, in three bands
  box(root, mat.timber, 2.1, 1.5, 0.05, 3.4, 2.1, -4.82, 'drop');
  box(root, mat.indigo, 2, 0.55, 0.06, 3.4, 1.68, -4.81);
  box(root, mat.linen, 2, 0.8, 0.06, 3.4, 2.4, -4.81);
  box(root, mat.terracotta, 2, 0.05, 0.065, 3.4, 1.98, -4.81);
  for (const [x, z] of [[-1.3, 2.4], [6.4, 0.2]]) {
    box(root, mat.timber, 2.5, 0.3, 2.4, x, 4.1, z);
    box(root, mat.linen, 2.2, 0.26, 2.15, x, 4.38, z + 0.08);
    box(root, mat.indigo, 2.24, 0.06, 0.9, x, 4.53, z + 0.7);
    box(root, mat.timber, 2.7, 1.1, 0.08, x, 4.5, z - 1.22);
    for (const s of [-0.55, 0.55]) box(root, mat.linen, 0.8, 0.16, 0.45, x + s, 4.6, z - 0.75);
  }
  for (const x of [6.4, 9.4]) {
    box(root, mat.timber, 0.75, 0.07, 1.95, x, 0.52, 12.4);
    box(root, mat.linen, 0.68, 0.1, 1.85, x, 0.6, 12.4);
    for (const z of [11.6, 13.2]) box(root, mat.dark, 0.66, 0.27, 0.05, x, 0.36, z);
  }
  // Oonjal: the swing a Tamil house keeps in its front room
  const swing = new THREE.Group();
  swing.position.set(7.6, 3.38, 2.6);
  plainBox(swing, mat.timber, 0.6, 0.07, 1.8, 0, -2.45, 0);
  for (const x of [-0.24, 0.24]) for (const z of [-0.82, 0.82]) plainBox(swing, mat.brass, 0.022, 2.45, 0.022, x, -1.22, z);
  root.add(swing);
  register(swing, 'drop');

  // Lamps glow with the time of day
  during(0.88, 0, 1);
  for (const x of [-7.5, -4.2, 1.8, 5]) box(root, mat.lamp, 0.16, 0.02, 0.16, x, 3.395, x < 0 ? -2.4 : 0.6);
  box(root, mat.lamp, 16, 0.02, 0.04, 0, 3.395, 6.1);
  box(root, mat.lamp, 14, 0.02, 0.04, 2.5, 6.83, 7.9);
  for (const z of [-2.3, -1.6, -0.9]) {
    box(root, mat.dark, 0.012, 1.1, 0.012, -1.2, 2.85, z);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), mat.lamp);
    s.position.set(-1.2, 2.25, z);
    root.add(s);
    register(s, 'drop');
  }

  const lights = [];
  const spot = (x, y, z, power, angle = 0.95) => {
    const l = new THREE.SpotLight('#ffc07e', 0, 11, angle, 0.9, 1.6);
    l.position.set(x, y, z);
    l.target.position.set(x, y - 3, z - 0.4);
    l.userData.power = power;
    root.add(l, l.target);
    lights.push(l);
  };
  spot(-5.8, 3.3, -1.8, 42);
  spot(-1.2, 2.2, -1.6, 20, 1.1);
  spot(3.6, 3.3, 0.6, 46);
  spot(-1.2, 6.7, 2.6, 26);
  spot(6.4, 6.7, 2, 26);
  const bounce = new THREE.PointLight('#ffb978', 0, 16, 1.4);
  bounce.position.set(0.5, 1.7, 1.2);
  bounce.userData.power = 5;
  root.add(bounce);
  lights.push(bounce);

  // Scanned furniture arrives when it has downloaded
  const gltf = new GLTFLoader();
  // Load embedded textures as images, not fetch(): strict hosts block fetching blob: URLs.
  gltf.register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'image-textures' }; });
  const place = (file, spots) => gltf.load(`models/${file}.glb`, ({ scene }) => {
    spots.forEach(([x, y, z, turn, size]) => {
      const o = scene.clone();
      o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
      o.position.set(x, y, z);
      o.rotation.y = turn;
      o.scale.setScalar(size);
      root.add(o);
      during(0.84, 0, 1);
      register(o, 'drop');
    });
    onModel();
  }, undefined, (e) => console.warn(`Could not load ${file}`, e));
  place('sofa', [[3.4, 0.32, -0.75, 0, 1.15]]);
  place('chair', [
    [1.2, 0.32, 2.2, Math.PI * 0.72, 1.2],
    ...[-2.4, -1.6, -0.8].flatMap((z) => [[-2.05, 0.3, z, Math.PI / 2, 1.12], [-0.35, 0.3, z, -Math.PI / 2, 1.12]]),
  ]);
  place('plant', [[6.6, 0.3, -1.6, 1, 1.5], [-9.1, 0.3, 3.4, 2.4, 1.6], [-8.6, 0.24, 8.4, 4, 1.7], [-4.2, 3.93, 6.6, 0, 1.2]]);
  stage = null;
  return { root, lights, swing };
}

export function buildCourt() {
  const g = new THREE.Group();
  const roofMat = mat.terracotta;
  plainBox(g, mat.stone, 21, 0.3, 17, 0, 0.15, 0);
  // Sloping roofs fall inward to the open court
  const wing = (w, d, x, z, tiltX, tiltZ) => {
    plainBox(g, mat.plaster, w, 2.9, d, x, 1.75, z);
    const r = plainBox(g, roofMat, w + 1.6, 0.16, d + 1.9, x, 3.55, z);
    r.rotation.set(tiltX, 0, tiltZ);
    const run = Math.abs(tiltX) > 0 ? w + 1.6 : d + 1.9;
    for (let i = 0; i < run / 0.3; i++) {
      const rib = plainBox(r, roofMat, tiltX ? 0.1 : w + 1.6, 0.07, tiltX ? d + 1.9 : 0.1, 0, 0.1, 0);
      if (tiltX) rib.position.x = -run / 2 + i * 0.3 + 0.1; else rib.position.z = -run / 2 + i * 0.3 + 0.1;
    }
  };
  wing(18, 4, 0, -5.5, 0.2, 0);
  wing(4, 8, -7.4, 0.5, 0, -0.2);
  wing(4, 8, 7.4, 0.5, 0, 0.2);
  for (let i = 0; i < 7; i++) plainBox(g, mat.timber, 0.2, 2.7, 0.2, -4.2 + i * 1.4, 1.65, -2.7);
  for (const x of [-7.4, 7.4]) {
    plainBox(g, mat.timber, 2.6, 2.3, 0.1, x, 1.5, 4.52);
    plainBox(g, mat.lamp, 2.3, 2, 0.12, x, 1.5, 4.53);
    for (const o of [-0.4, 0.4]) plainBox(g, mat.dark, 0.05, 2, 0.14, x + o, 1.5, 4.54);
  }
  plainBox(g, mat.lamp, 7, 2, 0.1, 0, 1.4, -3.46);
  plainBox(g, mat.tile, 8.4, 0.03, 6, 0, 0.32, 1);
  plainBox(g, mat.concrete, 2.4, 0.4, 2.4, 0, 0.5, 1);
  plainBox(g, mat.indigo, 2, 0.02, 2, 0, 0.71, 1);
  return g;
}

// A twelve-storey block of flats: stilt parking, two homes a floor, deep balconies, water tank on the roof.
export function buildTower() {
  const g = new THREE.Group(), FLOOR = 3.1, BASE = 3.6, floors = 12, top = BASE + floors * FLOOR;
  plainBox(g, mat.stone, 30, 0.3, 24, 0, 0.15, 0);
  for (const x of [-8.6, -4.4, 0, 4.4, 8.6]) for (const z of [-5, 0, 5]) plainBox(g, mat.concrete, 0.6, BASE, 0.6, x, BASE / 2, z);
  plainBox(g, mat.timber, 5, 2.8, 0.2, 0, 1.7, 3);
  plainBox(g, mat.lamp, 2, 2.3, 0.1, 0, 1.45, 3.12);
  plainBox(g, mat.plaster, 18.4, top - BASE, 10, 0, (top + BASE) / 2, -0.6);
  plainBox(g, mat.concrete, 2.2, top - BASE + 1.4, 0.7, 0, (top + BASE) / 2 + 0.7, 4.5); // stair shaft
  for (let i = 0; i < floors; i++) {
    const y = BASE + i * FLOOR;
    plainBox(g, mat.lamp, 0.5, 1.1, 0.06, 0, y + 1.7, 4.87);
    for (const s of [-1, 1]) {
      const cx = s * 5.9, lit = (i * 7 + (s > 0 ? 3 : 0)) % 5 === 0;
      plainBox(g, mat.dark, 5.4, 2.5, 0.12, cx, y + 1.45, 4.42);
      for (let k = 0; k < 4; k++) plainBox(g, lit ? mat.lamp : mat.indoor, 1.24, 2.3, 0.06, cx - 2 + k * 1.33, y + 1.45, 4.49);
      if ((i + (s > 0)) % 3 !== 1) plainBox(g, mat.linen, 0.6, 2.25, 0.05, cx - s * 2.2, y + 1.45, 4.53);
      plainBox(g, mat.plaster, 6.6, 0.22, 2.6, cx, y + 0.02, 5.6);
      plainBox(g, mat.timber, 6.3, 0.04, 2.3, cx, y - 0.11, 5.6);
      plainBox(g, mat.glass, 6.4, 1, 0.03, cx, y + 0.65, 6.82);
      plainBox(g, mat.dark, 6.4, 0.05, 0.07, cx, y + 1.17, 6.82);
      plainBox(g, mat.glass, 0.03, 1, 2.3, cx + s * 3.2, y + 0.65, 5.65);
      plainBox(g, mat.dark, 0.07, 0.05, 2.3, cx + s * 3.2, y + 1.17, 5.65);
      for (let k = 0; k < 7; k++) plainBox(g, mat.timber, 0.06, FLOOR - 0.2, 0.16, cx + s * (1.75 + k * 0.22), y + FLOOR / 2, 6.7);
      if ((i * 5 + (s > 0 ? 2 : 0)) % 3 === 0) {
        plainBox(g, mat.terracotta, 0.42, 0.45, 0.42, cx - s * 2.6, y + 0.36, 6.2);
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), mat.shrub);
        bush.position.set(cx - s * 2.6, y + 0.9, 6.2);
        g.add(shadowed(bush));
      }
      for (const z of [-3.6, 0.4]) { // side windows under their chajja
        plainBox(g, mat.indoor, 0.08, 1.4, 1.7, s * 9.22, y + 1.6, z);
        plainBox(g, mat.dark, 0.1, 1.4, 0.06, s * 9.23, y + 1.6, z);
        plainBox(g, mat.concrete, 0.7, 0.1, 2.1, s * 9.5, y + 2.42, z);
      }
    }
  }
  plainBox(g, mat.plaster, 19, 0.3, 11, 0, top + 0.1, -0.4);
  for (const s of [-1, 1]) {
    plainBox(g, mat.plaster, 0.2, 1, 11, s * 9.4, top + 0.7, -0.4);
    plainBox(g, mat.plaster, 7.8, 1, 0.2, s * 5.5, top + 0.7, 5);
  }
  plainBox(g, mat.concrete, 5, 2.8, 4, 0, top + 1.6, -1.5);
  return g;
}
