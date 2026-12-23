import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { clock } from './materials.js';

export const sky = {
  top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, night: { value: 0 }, time: clock,
  sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() },
};
const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

export function makeDome() {
  return new THREE.Mesh(new THREE.SphereGeometry(700, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: sky,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, low, sunDir, sunCol; uniform float night, time; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9,78.2,37.7)))*43758.5); }
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(7.1,3.7); a*=.5; } return s; }
      void main(){ vec3 n = normalize(d);
        vec3 c = mix(low, top, pow(clamp(n.y*1.5,0.,1.), .6));
        float s = max(dot(n,sunDir),0.);
        c += sunCol*(pow(s,8.)*.16 + pow(s,1400.)*6.)*(1.-night);
        vec3 g = n*170.; vec3 cell = floor(g);
        c += step(.997, h(cell))*smoothstep(.45,.05,length(fract(g)-.5))*night*smoothstep(.05,.35,n.y)*1.4;
        if(n.y>.0){ vec2 p = n.xz/(n.y+.12)*vec2(.9,1.5)+time*.004;
          float k = smoothstep(.5,.86,fbm(p+fbm(p*1.7)*.5))*smoothstep(.0,.2,n.y);
          vec3 lit = mix(low*1.06, vec3(1.), .32*(1.-night)) + sunCol*(.05+.35*pow(s,5.))*(1.-night);
          c = mix(c, lit*(1.-.72*night), k*.6); }
        gl_FragColor = vec4(c,1.);
        ${END} }`,
  }));
}

const WAVES = `vec2 waves(vec2 p, float t){ vec2 g = vec2(0.);
  for(int i=0;i<7;i++){ float f = float(i); float a = f*1.9+.4+sin(f*3.3); vec2 k = vec2(cos(a),sin(a))*(1.+f*.85);
    g += k*cos(dot(p,k)+t*(.7+f*.24)+f*2.1)*.05/(1.+f*.42); } return g; }`;

export function makeSea() {
  return new THREE.Mesh(new THREE.PlaneGeometry(1600, 760).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: sky,
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: `uniform vec3 top, low, sunDir, sunCol; uniform float time, night; varying vec3 w;
      ${WAVES}
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec3 toCam = cameraPosition-w; float dist = length(toCam); vec3 v = toCam/dist;
        vec2 g = waves(w.xz*.55,time) + waves(w.zx*1.7+3.,time*1.3)*.5; g *= 1./(1.+dist*.014);
        vec3 n = normalize(vec3(-g.x,1.,-g.y));
        float fr = .03+.97*pow(1.-max(dot(n,v),0.),5.);
        vec3 r = reflect(-v,n); vec3 sk = mix(low, top, pow(clamp(r.y*1.5,0.,1.),.6));
        float shore = w.z-35.5;
        vec3 tint = mix(vec3(.10,.30,.31), vec3(.015,.10,.15), smoothstep(0.,38.,shore));
        vec3 light = (top+low)*.5+sunCol*.25*(1.-night);
        vec3 c = mix(tint*light*1.15, sk, clamp(fr,0.,1.));
        c += sunCol*pow(max(dot(r,sunDir),0.),260.)*mix(2.2,.5,night);
        float nz = vn(w.xz*vec2(.35,.9)+time*.12), fine = vn(w.xz*3.1-time*.2);
        float f = 0.;
        for(int i=0;i<3;i++){ float at = mod(float(i)*6.-time*.9, 18.); float x = shore-at-nz*3.2; f += smoothstep(1.5,0.,x)*smoothstep(-.35,0.,x)*(1.-at/18.); }
        c = mix(c, vec3(.92)*light*1.3, clamp(f,0.,1.)*smoothstep(.25,.75,fine+.22));
        c = mix(c, low, smoothstep(120.,620.,dist));
        gl_FragColor = vec4(c,1.);
        ${END} }`,
  }));
}

// The pool mirrors the real scene.
export function makePool(size) {
  const pool = new Reflector(new THREE.PlaneGeometry(14, 4.8), {
    textureWidth: size, textureHeight: size, clipBias: 0.003,
    shader: {
      name: 'Pool',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, glow: { value: 0 }, mirror: { value: 1 }, sun: { value: 1 } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 w; void main(){ vUv = textureMatrix*vec4(position,1.); vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 top, low, sunDir, sunCol; uniform float time, night, glow, mirror, sun; varying vec4 vUv; varying vec3 w;
        ${WAVES}
        void main(){ vec3 v = normalize(cameraPosition-w); vec2 g = waves(w.xz*2.1,time*.8)*.32;
          vec3 n = normalize(vec3(-g.x,1.,-g.y));
          float fr = .05+.95*pow(1.-max(dot(n,v),0.),4.);
          vec2 q = w.xz - v.xz/max(v.y,.2)*1.1 + g*1.3;
          vec2 e = abs(fract(q*2.5)-.5); float line = smoothstep(.44,.49,max(e.x,e.y));
          float ca = pow(1.-abs(sin(q.x*3.+sin(q.y*2.7+time)*1.4)*sin(q.y*3.4+sin(q.x*2.1-time*.8)*1.5)),7.);
          vec3 light = (top+low)*.55+sunCol*.4*sun*(1.-night);
          vec3 body = mix(vec3(.13,.46,.48), vec3(.07,.33,.38), line)*(light+glow*vec3(.7,.9,.85)) + ca*sunCol*.13*sun*(1.-night);
          vec3 r = reflect(-v,n); vec3 sk = mix(low, top, pow(clamp(r.y*1.5,0.,1.),.6));
          vec4 uv = vUv; uv.xy += g*uv.w*.22;
          vec3 re = mix(sk, texture2DProj(tDiffuse, uv).rgb, mirror);
          vec3 c = mix(body, re, clamp(fr+.08,0.,1.));
          c += sunCol*pow(max(dot(r,sunDir),0.),300.)*1.4*(1.-night)*sun;
          gl_FragColor = vec4(c,1.);
          ${END} }`,
    },
  });
  Object.assign(pool.material.uniforms, { top: sky.top, low: sky.low, sunDir: sky.sunDir, sunCol: sky.sunCol, time: sky.time, night: sky.night });
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(-3, 0.17, 12.6);
  return pool;
}
