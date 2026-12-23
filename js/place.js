// Everything around the house: palms, trees, grass, and the neighbourhood along the shore.
import * as THREE from 'three';
import { mat, box, foliage, shadowed } from './materials.js';

const rnd = (() => { let s = 11; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

// A bunch of quads: leaves(list of {p, along, side, shade, n}) -> geometry
function leafGeometry(leaves) {
  const pos = [], nor = [], col = [], idx = [];
  for (const { p, along, side, shade, n } of leaves) {
    const i = pos.length / 3;
    const corners = [p.clone().addScaledVector(side, -0.25), p.clone().addScaledVector(side, 0.25),
      p.clone().addScaledVector(along, 0.55).add(side), p.clone().addScaledVector(along, 0.55).sub(side), p.clone().add(along)];
    for (const c of corners) { pos.push(c.x, c.y, c.z); nor.push(n.x, n.y, n.z); col.push(shade, shade, shade); }
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 3, i + 2, i + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function palmCrown() {
  const leaves = [], V = THREE.Vector3;
  for (let f = 0; f < 21; f++) {
    const a = f * 2.4, tier = f / 21, len = 2.5 + rnd() * 0.7, rise = 2.1 - tier * 2.6;
    const out = new V(Math.cos(a), 0, Math.sin(a)), across = new V(-out.z, 0, out.x);
    const at = (t) => out.clone().multiplyScalar(t * len).setY(rise * t - (1.6 + tier) * t * t);
    for (let s = 1; s <= 24; s++) {
      const t = s / 24, p = at(t), dir = at(t + 0.02).sub(p).normalize();
      const l = 0.78 * Math.sin(Math.PI * (0.12 + t * 0.82));
      for (const k of [-1, 1]) {
        const along = across.clone().multiplyScalar(k).addScaledVector(dir, 0.75).setY(dir.y - 0.45).normalize().multiplyScalar(l);
        leaves.push({ p, along, side: dir.clone().multiplyScalar(0.032), shade: 0.5 + rnd() * 0.35 + (1 - tier) * 0.2, n: new V(across.x * k * 0.35 + out.x * 0.3, 0.9, across.z * k * 0.35 + out.z * 0.3).normalize() });
      }
    }
  }
  return leafGeometry(leaves);
}

function treeCrown(count) {
  const V = THREE.Vector3, leaves = [];
  const blobs = Array.from({ length: 9 }, (_, i) => ({ c: new V(Math.cos(i * 2.4) * 0.55 * (i / 9 + 0.3), (rnd() - 0.4) * 0.8, Math.sin(i * 2.4) * 0.55 * (i / 9 + 0.3)), r: 0.38 + rnd() * 0.22 }));
  for (let i = 0; i < count; i++) {
    const b = blobs[i % blobs.length];
    const n = new V(rnd() - 0.5, rnd() - 0.38, rnd() - 0.5).normalize();
    const p = b.c.clone().addScaledVector(n, b.r * (0.72 + rnd() * 0.4));
    const along = new V(rnd() - 0.5, rnd() - 0.7, rnd() - 0.5).addScaledVector(n, 0.5).normalize().multiplyScalar(0.2);
    const side = new V().crossVectors(along, n).normalize().multiplyScalar(0.055);
    leaves.push({ p, along, side, shade: 0.35 + (p.y + 0.8) * 0.4 + rnd() * 0.2, n: p.clone().multiplyScalar(0.7).add(n).normalize() });
  }
  return leafGeometry(leaves);
}

const inRect = (x, z, x0, x1, z0, z1) => x > x0 && x < x1 && z > z0 && z < z1;

export function buildLand(scene, rich) {
  const o = new THREE.Object3D(), tint = new THREE.Color();
  const instanced = (geo, m, n, each, cast = true) => {
    const mesh = new THREE.InstancedMesh(geo, m, n);
    for (let i = 0; i < n; i++) {
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
      tint.set('#ffffff');
      each(o, i, tint);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, tint);
    }
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const ground = (m, w, d, x, y, z) => {
    const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv, s = m.userData.metres || 1;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / s, uv.getY(i) * d / s);
    const p = new THREE.Mesh(g, m);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    p.receiveShadow = true;
    scene.add(p);
    return p;
  };

  ground(mat.grass, 1000, 522, 0, -0.02, -239);
  ground(mat.sand, 1000, 22, 0, -0.62, 32.6).rotation.x = -Math.PI / 2 + 0.055;
  ground(mat.sand, 23, 13.4, 0, 0.004, 0.5); // the cleared plot
  ground(mat.sand, 27, 9.6, 0, 0.004, 11.6);
  // Pool shell, seen before the water arrives
  ground(mat.asphalt, 1000, 7, 0, 0.02, -48);
  ground(mat.asphalt, 4, 40, -16, 0.015, -26);
  instanced(new THREE.BoxGeometry(3, 0.01, 0.14), mat.linen, 80, (p, i) => p.position.set(-320 + i * 8, 0.03, -48), false);

  // Palms
  const palms = [[-15, 3, 8], [-17.5, -4, 9.5], [14.5, -3, 8.5], [16.5, 5, 7], [-13.5, -9, 9], [-4, -11, 10], [6, -12, 8.5], [13, -10, 10], [21, 0, 9], [-22, 7, 7.5], [23, 13, 8]];
  for (let i = 0; i < 34; i++) palms.push([(i < 17 ? -1 : 1) * (30 + rnd() * 150), 6 + rnd() * 13, 6 + rnd() * 5]);
  const lean = palms.map(() => [(rnd() - 0.5) * 0.22, rnd() * 6]);
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.19, 1, 9, 22);
  { const p = trunkGeo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (Math.round((p.getY(i) + 0.5) * 22) % 2) * 0.1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } trunkGeo.translate(0, 0.5, 0); trunkGeo.computeVertexNormals(); }
  instanced(trunkGeo, mat.bark, palms.length, (p, i) => { p.position.set(palms[i][0], 0, palms[i][1]); p.rotation.set(0, lean[i][1], lean[i][0]); p.scale.y = palms[i][2]; });
  const top = new THREE.Vector3();
  instanced(palmCrown(), foliage('#7f9a4c', 0.012), palms.length, (p, i, c) => {
    top.set(0, palms[i][2], 0).applyEuler(new THREE.Euler(0, lean[i][1], lean[i][0]));
    p.position.set(palms[i][0] + top.x, top.y, palms[i][1] + top.z);
    p.rotation.set(0, lean[i][1], lean[i][0]);
    p.scale.setScalar(0.95 + rnd() * 0.25);
    c.setHSL(0.2 + rnd() * 0.06, 0.25, 0.75);
  });

  // Trees, keeping clear of the road, the plot and the places people go
  const spots = [];
  const want = rich ? 760 : 330;
  while (spots.length < want) {
    const near = spots.length < want * 0.45;
    const x = (rnd() - 0.5) * (near ? 190 : 640), z = near ? -17 - rnd() * 60 : -56 - rnd() * 210;
    if (Math.abs(z + 48) < 8 || inRect(x, z, -20, -12, -48, 0) || inRect(x, z, 46, 132, -42, 26) || inRect(x, z, 118, 186, -104, -54)) continue;
    spots.push([x, z]);
  }
  for (let i = 0; i < 26; i++) spots.push([50 + rnd() * 80, -40 + rnd() * 34]);
  // Close trees get full crowns and shadows; distant ones are lighter.
  const isNear = ([x, z]) => z > -58 && Math.abs(x) < 95;
  const leafMat = foliage('#6d8547', 0.012);
  const crowns = (list, leaves, cast) => instanced(treeCrown(leaves), leafMat, list.length, (p, i, c) => {
    const s = 2.3 + rnd() * 2.2;
    p.position.set(list[i][0], s * 1.05 + 0.8, list[i][1]);
    p.scale.set(s * 1.15, s, s * 1.15);
    p.rotation.y = rnd() * 6;
    c.setHSL(0.19 + rnd() * 0.09, 0.3, 0.55 + rnd() * 0.3);
  }, cast);
  crowns(spots.filter(isNear), rich ? 420 : 200, true);
  crowns(spots.filter((s) => !isNear(s)), rich ? 130 : 80, false);
  instanced(new THREE.IcosahedronGeometry(0.62, 1), new THREE.MeshStandardMaterial({ color: '#3c5224', roughness: 1 }), spots.length, (p, i) => {
    p.position.set(spots[i][0], 3.5, spots[i][1]); p.scale.set(2.6, 2.1, 2.6);
  }, false);
  instanced(new THREE.CylinderGeometry(0.12, 0.2, 3, 6), mat.bark, spots.length, (p, i) => p.position.set(spots[i][0], 1.4, spots[i][1]), false);

  // Grass around the house
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.02, 0, 0, 0.02, 0, 0, 0.05, 0.2, 0.05, 0.03, 0, -0.03, 0.06, 0, 0, -0.05, 0.16, -0.04], 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  blade.setAttribute('color', new THREE.Float32BufferAttribute([0.35, 0.35, 0.35, 0.35, 0.35, 0.35, 1, 1, 1, 0.35, 0.35, 0.35, 0.35, 0.35, 0.35, 1, 1, 1], 3));
  instanced(blade, foliage('#8fa152', 0.12), rich ? 52000 : 14000, (p, i, c) => {
    let x, z;
    do { x = (rnd() - 0.5) * 74; z = -20 + rnd() * 41; } while (inRect(x, z, -13.2, 13.2, -6.4, 16.4) || inRect(x, z, -18.2, -13.8, -48, -5));
    p.position.set(x, -0.02, z);
    p.rotation.y = rnd() * 6;
    p.scale.setScalar(0.7 + rnd() * 0.9);
    c.setHSL(0.17 + rnd() * 0.07, 0.35, 0.6 + rnd() * 0.25);
  }, false);

  // --- Neighbourhood
  const hood = new THREE.Group();
  scene.add(hood);
  const hip = (parent, m, w, h, d, x, y, z) => {
    const r = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), m);
    r.scale.set(w, h, d);
    r.position.set(x, y + h / 2, z);
    parent.add(shadowed(r));
  };
  const walls = ['#e8ddc6', '#cfd9d6', '#e3c9a6', '#d9b9a4', '#eeeae0'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
    const h = new THREE.Group(), w = 5.5 + rnd() * 2.5, d = 5 + rnd() * 2;
    h.position.set(56 + i * 11 + rnd() * 3, 0, -10 - r * 11 - rnd() * 2);
    h.rotation.y = (rnd() - 0.5) * 0.3;
    box(h, walls[(i + r * 2) % 5], w, 3, d, 0, 1.5, 0);
    box(h, mat.timber, 1, 2.1, 0.1, -w * 0.2, 1.05, d / 2 + 0.03);
    box(h, mat.lamp, 1.1, 1, 0.08, w * 0.22, 1.7, d / 2 + 0.03);
    hip(h, mat.terracotta, w + 1.6, 1.9, d + 1.6, 0, 3, 0);
    hood.add(h);
  }
  // Cafe on the beach
  const cafe = new THREE.Group();
  cafe.position.set(62, 0, 13);
  box(cafe, mat.timber, 12, 0.3, 8, 0, 0.3, 0);
  for (const x of [-4.4, 0, 4.4]) for (const z of [-3, 3]) box(cafe, mat.timber, 0.16, 2.8, 0.16, x, 1.8, z);
  hip(cafe, mat.thatch, 12.5, 2.8, 9, 0, 3, 0);
  box(cafe, mat.tile, 6, 1.1, 0.8, 0, 1, -2.4);
  box(cafe, mat.lamp, 9, 0.05, 0.05, 0, 2.95, 3.1);
  for (const [x, z] of [[-3.4, 0.6], [0, 1.2], [3.4, 0.4]]) {
    box(cafe, mat.timber, 1, 0.06, 1, x, 1.2, z);
    box(cafe, mat.dark, 0.08, 0.75, 0.08, x, 0.82, z);
    for (const s of [-0.9, 0.9]) box(cafe, mat.indigo, 0.42, 0.45, 0.42, x + s, 0.68, z);
  }
  hood.add(cafe);
  for (const [x, z] of [[72, 18], [77, 16.5]]) {
    const u = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.6, 10), x > 74 ? mat.terracotta : mat.linen);
    u.position.set(x, 2.5, z);
    hood.add(shadowed(u));
    box(hood, mat.timber, 0.07, 2.4, 0.07, x, 1.2, z);
  }
  // Fishing boats drawn up on the sand
  const hull = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const paints = ['#2f6f8f', '#c2492f', '#e0a93b', '#35705a', '#e8e1d0'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide }));
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Group(), m = new THREE.Mesh(hull, paints[i % 5]);
    m.scale.set(0.95, 1, 4);
    b.add(shadowed(m));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40).rotateX(Math.PI / 2), paints[(i + 2) % 5]);
    rim.scale.set(0.95, 1, 4);
    b.add(shadowed(rim));
    for (const z of [-1.6, 0, 1.6]) box(b, mat.timber, 1.5, 0.06, 0.35, 0, -0.18, z);
    b.position.set(82 + i * 5.2 + rnd() * 2, 0.55, 24.5 + rnd() * 3);
    b.rotation.set(0.03, (rnd() - 0.5) * 0.5, 0.12);
    hood.add(b);
  }
  // School: two arcaded storeys around a playing field
  const school = new THREE.Group();
  school.position.set(150, 0, -80);
  const cream = walls[0];
  const arm = (w, d, x, z, face) => {
    for (const y of [0, 3.4]) {
      box(school, cream, w, 3.2, d, x, y + 1.6, z);
      box(school, mat.terracotta, w + 2.4, 0.22, d + 2.4, x, y + 3.3, z);
      const n = Math.floor((face === 'z' ? w : d) / 3);
      for (let i = 0; i <= n; i++) {
        const t = -(face === 'z' ? w : d) / 2 + i * 3;
        if (face === 'z') { box(school, cream, 0.3, 3.2, 0.3, x + t, y + 1.6, z + d / 2 + 1); if (i < n) box(school, mat.dark, 1.5, 1.4, 0.06, x + t + 1.5, y + 1.9, z + d / 2 + 0.02); }
        else { box(school, cream, 0.3, 3.2, 0.3, x - w / 2 - 1, y + 1.6, z + t); if (i < n) box(school, mat.dark, 0.06, 1.4, 1.5, x - w / 2 - 0.02, y + 1.9, z + t + 1.5); }
      }
    }
  };
  arm(42, 8, 0, -14, 'z');
  arm(8, 20, 19, 2, 'x');
  hood.add(school);
  ground(mat.sand, 34, 20, 146, 0.03, -78);
  for (const x of [131, 161]) { box(hood, mat.linen, 0.12, 2.4, 0.12, x, 1.2, -81); box(hood, mat.linen, 0.12, 2.4, 0.12, x, 1.2, -75); box(hood, mat.linen, 0.12, 0.12, 6, x, 2.4, -78); }
  // IT corridor on the skyline
  const tinted = new THREE.MeshStandardMaterial({ color: '#53707f', roughness: 0.12, metalness: 0.55 });
  for (let i = 0; i < 9; i++) {
    const h = 16 + rnd() * 26;
    const x = 175 + i * 17, z = -205 - rnd() * 60;
    box(hood, i % 2 ? mat.concrete : mat.plaster, 12, h, 12, x, h / 2, z);
    for (let k = 1; k < h / 3.4; k++) box(hood, tinted, 12.3, 2.75, 12.3, x, k * 3.4, z);
    for (let k = 0; k < 4; k++) box(hood, mat.plaster, 0.35, h, 0.35, x - 5.1 + k * 3.4, h / 2, z + 6.2);
  }
  // Traffic
  const cars = [];
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    box(c, paints[(i * 2) % 5], 4, 0.75, 1.7, 0, 0.65, 0);
    box(c, mat.dark, 2.1, 0.6, 1.5, -0.2, 1.3, 0);
    for (const x of [-1.2, 1.2]) for (const z of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14).rotateX(Math.PI / 2), mat.asphalt); w.position.set(x, 0.32, z); c.add(w); }
    const dir = i % 2 ? 1 : -1;
    c.position.set(-150 + i * 43, 0.02, -48 - dir * 1.75);
    c.rotation.y = dir > 0 ? 0 : Math.PI;
    hood.add(c);
    cars.push({ c, dir, from: c.position.x });
  }
  return { hood, drive: (t) => cars.forEach((k) => { k.c.position.x = ((k.from + k.dir * t * 9 + 5300) % 530 + 530) % 530 - 265; }) };
}
