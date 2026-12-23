import * as THREE from 'three';

const loader = new THREE.TextureLoader();
export const clock = { value: 0 }; // seconds; drives everything that sways

// metres: how much surface one texture tile covers. grain: run V along the longest edge.
function surface(name, metres, roughness, { grain = false, normal = 1, ...extra } = {}) {
  const tex = (file, srgb) => {
    const t = loader.load(`textures/${file}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const m = new THREE.MeshStandardMaterial({
    map: tex(name, true), normalMap: tex(`${name}-n`), roughness, normalScale: new THREE.Vector2(normal, normal), ...extra,
  });
  m.userData = { metres, grain };
  return m;
}
const plain = (color, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

export const mat = {
  stone: surface('stone', 2.4, 0.66, { normal: 0.6 }),
  timber: surface('wood', 1.6, 0.55, { grain: true, normal: 0.6 }),
  plaster: surface('plaster', 3, 0.92),
  concrete: surface('concrete', 2.4, 0.82),
  tile: surface('tile', 0.6, 0.35, { normal: 0.5 }),
  rug: surface('rug', 1.8, 1),
  grass: surface('grass', 7, 1),
  sand: surface('sand', 6, 1),
  dark: plain('#24282b', 0.42, { metalness: 0.6 }),
  brass: plain('#b08a4c', 0.32, { metalness: 0.9 }),
  linen: plain('#e6dfd1', 1),
  indigo: plain('#2f4763', 1),
  curtain: plain('#f1ebdf', 1, { side: THREE.DoubleSide, transparent: true, opacity: 0.82 }),
  indoor: plain('#3c5361', 0.08, { metalness: 0.5 }),
  shrub: plain('#4c6a30', 1),
  ceramic: plain('#d8d2c4', 0.35),
  asphalt: plain('#4b4d4f', 0.95),
  terracotta: plain('#a4593c', 0.9),
  thatch: plain('#9b8154', 1),
  bark: plain('#83705a', 1),
  glass: new THREE.MeshStandardMaterial({ color: '#cfe0e2', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.09, depthWrite: false, envMapIntensity: 1.6 }),
  lamp: new THREE.MeshStandardMaterial({ color: '#fff4e2', emissive: '#ffbd74', emissiveIntensity: 0 }),
};

// Foliage moves with the sea breeze. Instances sway more the higher they are.
export function foliage(color, sway) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uClock = clock;
    s.vertexShader = `uniform float uClock;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 at = instanceMatrix[3].xyz;
        float gust = sin(uClock*.9 + at.x*.21 + at.z*.13) + .4*sin(uClock*2.3 + at.x + position.x*2.);
        transformed.x += gust*${sway.toFixed(3)}*length(position);
        transformed.y += gust*${(sway * 0.4).toFixed(3)}*length(position.xz);
      #endif`);
  };
  return m;
}

export function shadowed(mesh) {
  const see = mesh.material === mat.glass || mesh.material === mat.lamp;
  mesh.castShadow = !see && mesh.material !== mat.curtain;
  mesh.receiveShadow = !see;
  return mesh;
}

// A box whose texture is laid out in metres, so grain and joints keep their real size.
export function box(parent, m, w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  const { metres, grain } = m.userData;
  if (metres) {
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    const ox = (x * 0.37 + z * 0.61) % 1, oy = (y * 0.53 + z * 0.29) % 1;
    for (let i = 0; i < 24; i++) {
      const [fw, fh] = dims[i >> 2];
      const a = uv.getX(i) * fw / metres + ox, b = uv.getY(i) * fh / metres + oy;
      if (grain && fw > fh) uv.setXY(i, b, a); else uv.setXY(i, a, b);
    }
  }
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(x, y, z);
  parent.add(shadowed(mesh));
  return mesh;
}
