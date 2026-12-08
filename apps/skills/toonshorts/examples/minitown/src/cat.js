// The real-sized ginger cat: shell-fur head with big glossy eyes and blinking lids, and a fluffy
// white-socked paw + leg with pink toe beans and one hooking claw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { srgb } from './util.js';

export const SUN_DIR = new THREE.Vector3(0.5, 0.78, 0.38).normalize();

// ---------------------------------------------------------------- fur
function shellGeometry(base, shells) {
  const g = base.index ? base : base;   // indexed or not
  const pos = g.attributes.position, nrm = g.attributes.normal;
  const n = pos.count;
  const P = new Float32Array(n * 3 * shells), N = new Float32Array(n * 3 * shells), H = new Float32Array(n * shells);
  const bi = g.index ? g.index.array : null;
  const per = bi ? bi.length : n;
  const idx = new Uint32Array(per * shells);
  for (let s = 0; s < shells; s++) {
    P.set(pos.array, s * n * 3); N.set(nrm.array, s * n * 3);
    H.fill(s / (shells - 1), s * n, (s + 1) * n);
    if (bi) for (let i = 0; i < per; i++) idx[s * per + i] = bi[i] + s * n;
    else for (let i = 0; i < n; i++) idx[s * per + i] = i + s * n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('aShell', new THREE.BufferAttribute(H, 1));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  out.boundingSphere.radius *= 1.3;
  return out;
}

const FUR_VS = `
attribute float aShell;
uniform float uFurLen; uniform vec3 uGrav;
varying vec3 vObj; varying vec3 vON; varying vec3 vWN; varying vec3 vWP; varying float vH;
void main(){
  float h = aShell;
  vec3 n = normal / max(length(normal), 1e-5);
  vec3 p = position + n * (h * uFurLen) + uGrav * (h * h * uFurLen);
  vObj = position; vON = n; vH = h;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWP = wp.xyz;
  vec3 wn = mat3(modelMatrix) * n;
  vWN = wn / max(length(wn), 1e-5);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FUR_FS = `
uniform float uDensity; uniform float uPattern; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uGnd;
uniform vec3 uObjScale; uniform float uBright;
varying vec3 vObj; varying vec3 vON; varying vec3 vWN; varying vec3 vWP; varying float vH;
float hash3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y), f.z); }
vec3 lin(vec3 c){ return c * c * (0.3 + 0.7 * c); }
vec3 furColor(vec3 q){
  vec3 orange = lin(vec3(0.95, 0.55, 0.2)), dark = lin(vec3(0.66, 0.31, 0.1)), cream = lin(vec3(1.0, 0.93, 0.82)), white = lin(vec3(0.99, 0.97, 0.93));
  float n = vn3(q * 7.0);
  if (uPattern < 0.5) {               // head (unit coords, +z = face)
    float fore = smoothstep(0.18, 0.5, q.y) * smoothstep(-0.3, 0.25, q.z);
    float st = smoothstep(0.25, 0.85, sin(q.x * 24.0 + n * 2.2 + q.y * 3.0)) * fore * (1.0 - smoothstep(0.55, 0.8, abs(q.x)));
    float side = smoothstep(0.5, 0.8, abs(q.x)) * (1.0 - smoothstep(-0.1, 0.35, q.y));
    float st2 = smoothstep(0.35, 0.85, sin(q.y * 22.0 - abs(q.x) * 6.0 + n * 2.5)) * side;
    float back = smoothstep(0.15, -0.35, q.z);
    float st3 = smoothstep(0.3, 0.85, sin(q.x * 13.0 + q.y * 5.0 + n * 3.0)) * back;
    vec3 col = mix(orange, dark, max(max(st, st2), st3) * 0.9);
    float muz = smoothstep(-0.12, -0.32, q.y) * smoothstep(0.3, 0.6, q.z) * (1.0 - smoothstep(0.32, 0.55, abs(q.x)));
    float chest = smoothstep(-0.5, -0.8, q.y);
    col = mix(col, cream, max(muz, chest));
    float eyeRing = smoothstep(0.55, 0.75, q.z) * (1.0 - smoothstep(0.05, 0.2, abs(abs(q.x) - 0.36) + abs(q.y - 0.1) * 0.8));
    col = mix(col, cream, eyeRing * 0.6);
    return col;
  } else if (uPattern < 1.5) {        // paw + toes: white mitten
    return mix(white, cream, n * 0.4);
  } else if (uPattern < 2.5) {        // leg: white sock -> ginger with rings
    float rings = smoothstep(0.3, 0.85, sin(q.y * 1.25 + n * 1.5));
    vec3 col = mix(orange, dark, rings * 0.75);
    return mix(white, col, smoothstep(2.0, 4.5, q.y));
  } else if (uPattern < 3.5) {        // ears
    return mix(orange, dark, smoothstep(0.2, 0.55, q.y) * 0.7);
  }
  return mix(orange, cream, 0.35 + 0.3 * n);   // eyelids
}
void main(){
  vec3 q = vObj * uObjScale;
  vec3 g = q * uDensity;
  vec3 nO = vON;
  float r = hash3(floor(g));
  float a = 1.0;
  if (vH > 0.001) {
    vec3 f1 = fract(g) - 0.5; f1 -= dot(f1, nO) * nO;
    vec3 g2 = g + vec3(0.5, 0.31, 0.77); float r2 = hash3(floor(g2) + 17.0);
    vec3 f2 = fract(g2) - 0.5; f2 -= dot(f2, nO) * nO;
    float l1 = 0.5 + 0.5 * r, l2 = 0.5 + 0.5 * r2;
    float t1 = 1.0 - vH / l1, t2 = 1.0 - vH / l2;
    float d1 = length(f1), d2 = length(f2);
    float w = 0.12;
    float c1 = t1 > 0.0 ? smoothstep(0.5 * t1 + w, 0.5 * t1 - w, d1) : 0.0;
    float c2 = t2 > 0.0 ? smoothstep(0.5 * t2 + w, 0.5 * t2 - w, d2) : 0.0;
    a = max(c1, c2);
    if (c2 > c1) r = r2;
    if (a < 0.03) discard;
  }
  vec3 base = furColor(q) * (0.82 + 0.36 * r);
  base = mix(base, base * 1.18 + 0.02, vH);
  vec3 N = vWN;
  float ndl = dot(N, uSun);
  float diff = clamp(ndl * 0.55 + 0.45, 0.0, 1.0);
  float ao = mix(0.28, 1.0, pow(clamp(vH, 0.0, 1.0), 0.6));
  vec3 amb = mix(uGnd, uSky, N.y * 0.5 + 0.5);
  vec3 col = base * (uSunCol * diff * diff + amb) * ao;
  vec3 V = cameraPosition - vWP; V /= max(length(V), 1e-4);
  vec3 Hh = uSun + V; Hh /= max(length(Hh), 1e-4);
  float th = clamp(dot(N, Hh), -1.0, 1.0);
  float sinTH = sqrt(max(0.0, 1.0 - th * th));
  col += uSunCol * pow(sinTH, 30.0) * 0.06 * vH;
  float rim = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  col += uSunCol * rim * rim * rim * 0.22 * vH * base;
  gl_FragColor = vec4(col * uBright, a);
}`;

export function furMaterial({ pattern = 0, len = 0.05, density = 150, grav = [0, -0.4, 0.15], objScale = [1, 1, 1] } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: FUR_VS, fragmentShader: FUR_FS,
    uniforms: {
      uFurLen: { value: len }, uGrav: { value: new THREE.Vector3(...grav) }, uDensity: { value: density }, uPattern: { value: pattern },
      uSun: { value: SUN_DIR.clone() }, uSunCol: { value: new THREE.Color().setRGB(2.3, 2.0, 1.6) },
      uSky: { value: new THREE.Color().setRGB(0.42, 0.52, 0.7) }, uGnd: { value: new THREE.Color().setRGB(0.25, 0.3, 0.12) },
      uObjScale: { value: new THREE.Vector3(...objScale) }, uBright: { value: 1 },
    },
    alphaToCoverage: true,
  });
}
function furMesh(geo, shells, opts) {
  const m = new THREE.Mesh(shellGeometry(geo, shells), furMaterial(opts));
  m.frustumCulled = false;
  return m;
}

// ---------------------------------------------------------------- eye
const EYE_FS = `
uniform vec3 uSun; uniform float uPupil; uniform vec3 uCatch;
varying vec3 vO; varying vec3 vWN; varying vec3 vWP;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 d = vO / max(length(vO), 1e-5);
  float ang = acos(clamp(d.z, -1.0, 1.0));
  vec2 pp = d.xy;
  float IR = 0.95;                                       // iris angular radius
  float rr = ang / IR;
  float th = atan(pp.y, pp.x + 1e-6);
  vec3 irisIn = vec3(0.55, 0.62, 0.08), irisOut = vec3(0.16, 0.36, 0.06);
  vec3 col = mix(irisIn, irisOut, smoothstep(0.15, 1.0, rr));
  float streak = 0.5 + 0.5 * sin(th * 38.0 + hash(vec2(floor(th * 12.0), 1.0)) * 6.0);
  col *= 0.75 + 0.5 * streak * smoothstep(0.2, 0.9, rr);
  col = mix(col, vec3(0.6, 0.45, 0.05), smoothstep(0.35, 0.0, rr) * 0.5);
  col *= 1.0 - smoothstep(0.85, 1.0, rr) * 0.75;              // limbal ring
  // pupil: vertical ellipse, widens with uPupil (0 slit -> 1 round)
  float pw = mix(0.12, 0.62, uPupil), ph = mix(0.78, 0.66, uPupil);
  float pd = length(vec2(pp.x / pw, pp.y / ph));
  col = mix(col, vec3(0.005), smoothstep(1.06, 0.94, pd / IR * 1.35));
  if (rr > 1.0) col = vec3(0.05, 0.035, 0.02);
  // lighting: soft diffuse + wet cornea reflections
  vec3 N = vWN;
  vec3 V = cameraPosition - vWP; V /= max(length(V), 1e-4);
  float diff = 0.35 + 0.65 * clamp(dot(N, uSun) * 0.5 + 0.5, 0.0, 1.0);
  col *= diff * 1.6;
  vec3 R = reflect(-V, N);
  float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
  vec3 sky = mix(vec3(0.5, 0.45, 0.3), vec3(0.75, 0.9, 1.2), smoothstep(-0.2, 0.6, R.y));
  col += sky * fres * 0.9;
  float sp = pow(max(dot(R, uSun), 0.0), 900.0) * 30.0;
  vec3 cdir = uCatch / max(length(uCatch), 1e-4);
  float cl = pow(max(dot(R, cdir), 0.0), 220.0) * 6.0;
  col += vec3(1.0, 0.97, 0.9) * (sp + cl);
  gl_FragColor = vec4(col, 1.0);
}`;
const EYE_VS = `varying vec3 vO; varying vec3 vWN; varying vec3 vWP;
void main(){ vO = position; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz;
  vec3 wn = mat3(modelMatrix) * normal; vWN = wn / max(length(wn), 1e-5);
  gl_Position = projectionMatrix * viewMatrix * wp; }`;

// ---------------------------------------------------------------- head
export function makeHead() {
  const root = new THREE.Group();          // world placement; scale = head radius
  const head = new THREE.Group(); root.add(head);   // tilt / turn
  const sph = (r, ws, hs) => new THREE.SphereGeometry(r, ws, hs);
  const skull = sph(1, 110, 80); skull.scale(1.0, 0.86, 0.9);
  const cheekL = sph(0.42, 56, 40); cheekL.scale(1.0, 0.78, 0.85); cheekL.translate(-0.27, -0.36, 0.55);
  const cheekR = sph(0.42, 56, 40); cheekR.scale(1.0, 0.78, 0.85); cheekR.translate(0.27, -0.36, 0.55);
  const chin = sph(0.25, 40, 30); chin.scale(1.1, 0.7, 0.9); chin.translate(0, -0.56, 0.5);
  const brow = sph(0.5, 56, 40); brow.scale(1.5, 0.55, 0.7); brow.translate(0, 0.3, 0.42);
  const neck = new THREE.CylinderGeometry(0.85, 1.05, 1.2, 64, 6, true); neck.translate(0, -0.8, -0.25);
  const baseG = mergeGeometries([skull, cheekL, cheekR, chin, brow, neck].map((g) => { g.deleteAttribute('uv'); return g; }));
  const fur = furMesh(baseG, 30, { pattern: 0, len: 0.05, density: 165, grav: [0, -0.35, 0.12] });
  head.add(fur);
  // ears
  const ears = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.55, 0.6, -0.05); pivot.rotation.set(-0.12, 0, -s * 0.38);
    const eg = new THREE.ConeGeometry(0.36, 0.66, 48, 8); eg.scale(1, 1, 0.42); eg.translate(0, 0.28, 0);
    const ear = furMesh(eg, 18, { pattern: 3, len: 0.035, density: 170, grav: [0, 0.2, 0] });
    pivot.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 32, 4), new THREE.MeshStandardMaterial({ color: srgb(0.95, 0.6, 0.62), roughness: 0.6, emissive: srgb(0.45, 0.12, 0.12), emissiveIntensity: 0.5 }));
    inner.scale.set(1, 1, 0.3); inner.position.set(0, 0.22, 0.1); pivot.add(inner);
    // inner ear tufts
    const tuftM = new THREE.MeshStandardMaterial({ color: srgb(1, 0.97, 0.92), roughness: 0.8 });
    for (let k = 0; k < 7; k++) {
      const tf = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.32, 5), tuftM);
      tf.position.set((k - 3) * 0.035, 0.08 + Math.abs(k - 3) * 0.01, 0.17); tf.rotation.set(0.5, 0, (k - 3) * 0.12); pivot.add(tf);
    }
    head.add(pivot); ears.push(pivot);
  }
  // eyes + lids
  const eyes = [];
  const eyeM = new THREE.ShaderMaterial({ vertexShader: EYE_VS, fragmentShader: EYE_FS, uniforms: { uSun: { value: SUN_DIR.clone() }, uPupil: { value: 0.4 }, uCatch: { value: new THREE.Vector3(-0.4, 0.6, 1) } } });
  const lidM = new THREE.MeshStandardMaterial({ color: srgb(0.12, 0.06, 0.04), roughness: 0.5 });
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(s * 0.355, 0.1, 0.71); c.rotation.y = s * 0.22; head.add(c);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.205, 64, 48), eyeM); c.add(ball);
    const lids = [];
    for (const up of [1, -1]) {
      const lp = new THREE.Group(); c.add(lp);
      const lg = new THREE.SphereGeometry(0.218, 48, 16, 0, Math.PI * 2, up > 0 ? 0 : Math.PI / 2, Math.PI / 2);
      const lid = furMesh(lg, 10, { pattern: 4, len: 0.018, density: 260, grav: [0, 0, 0.2] });
      lp.add(lid);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.217, 0.012, 8, 64), lidM); rim.rotation.x = Math.PI / 2; lp.add(rim);
      lids.push(lp);
    }
    eyes.push({ c, ball, lids, s });
  }
  // nose, mouth, whiskers
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: srgb(0.92, 0.5, 0.55), roughness: 0.35, clearcoat: 0.8 }));
  nose.scale.set(0.115, 0.07, 0.07); nose.position.set(0, -0.17, 0.95); nose.rotation.x = 0.3; head.add(nose);
  const nostrilM = new THREE.MeshStandardMaterial({ color: srgb(0.35, 0.12, 0.14) });
  for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), nostrilM); n.position.set(s * 0.04, -0.19, 1.005); head.add(n); }
  const mouthM = new THREE.MeshStandardMaterial({ color: srgb(0.22, 0.1, 0.08), roughness: 0.7 });
  const mouthPts = [[-0.17, -0.31, 0.87], [-0.09, -0.355, 0.925], [-0.02, -0.33, 0.95], [0, -0.24, 0.97]];
  for (const s of [-1, 1]) {
    const pts = mouthPts.map(([x, y, z]) => new THREE.Vector3(x * s, y, z));
    head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.011, 6), mouthM));
  }
  const whiskM = new THREE.MeshStandardMaterial({ color: srgb(1, 1, 0.98), roughness: 0.3, emissive: srgb(0.5, 0.5, 0.48), emissiveIntensity: 0.6 });
  const whiskers = new THREE.Group(); head.add(whiskers);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    const y0 = -0.27 - k * 0.03, a = -0.18 + k * 0.1;
    const pts = [new THREE.Vector3(s * 0.22, y0, 0.86), new THREE.Vector3(s * 0.65, y0 + 0.04 - a * 0.4, 0.82), new THREE.Vector3(s * 1.15, y0 - 0.04 - a * 0.9, 0.62), new THREE.Vector3(s * 1.5, y0 - 0.16 - a * 1.3, 0.38)];
    const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.0055, 5), whiskM);
    whiskers.add(w);
  }
  return { root, head, ears, eyes, eyeM, whiskers };
}

// ---------------------------------------------------------------- paw + leg
export function makePaw() {
  const paw = new THREE.Group();     // palm centre; y up (toward leg), +z toes, pads on -y
  const palmG = new THREE.SphereGeometry(1, 90, 64); palmG.scale(2.1, 1.25, 2.25);
  const palm = furMesh(palmG, 30, { pattern: 1, len: 0.2, density: 15, grav: [0, 0.1, -0.5] });
  paw.add(palm);
  const beanM = new THREE.MeshPhysicalMaterial({ color: srgb(0.96, 0.55, 0.62), roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.4, sheen: 0.6, sheenColor: srgb(1, 0.8, 0.8) });
  // main pad: three lobes
  const lobes = [[-0.62, -1.02, -0.25], [0.62, -1.02, -0.25], [0, -1.08, 0.3]].map(([x, y, z]) => { const g = new THREE.SphereGeometry(0.72, 40, 28); g.scale(1, 0.42, 0.9); g.translate(x, y, z); return g; });
  const mainPad = new THREE.Mesh(mergeGeometries(lobes), beanM); paw.add(mainPad);
  const toes = [];
  const toeXZ = [[-1.55, 1.2], [-0.55, 1.8], [0.55, 1.8], [1.55, 1.2]];
  toeXZ.forEach(([x, z], i) => {
    const pivot = new THREE.Group(); pivot.position.set(x * 0.9, -0.15, z - 0.75); paw.add(pivot);
    const tg = new THREE.SphereGeometry(0.88, 64, 48); tg.scale(1, 0.85, 1.05); tg.translate(x * 0.1, -0.2, 0.75);
    const toe = furMesh(tg, 26, { pattern: 1, len: 0.17, density: 16, grav: [0, 0.1, 0.3] });
    pivot.add(toe);
    const bg = new THREE.SphereGeometry(0.48, 32, 20); bg.scale(1, 0.45, 1.05);
    const bean = new THREE.Mesh(bg, beanM); bean.position.set(x * 0.1, -0.84, 0.82); pivot.add(bean);
    // claw (hidden until it hooks)
    const cg = new THREE.ConeGeometry(0.11, 0.75, 14); cg.translate(0, 0.375, 0);
    const claw = new THREE.Mesh(cg, new THREE.MeshPhysicalMaterial({ color: srgb(0.98, 0.96, 0.9), roughness: 0.25, transmission: 0.0, clearcoat: 1 }));
    claw.position.set(x * 0.1, -0.45, 1.45); claw.rotation.x = 2.0; claw.scale.setScalar(0.001); pivot.add(claw);
    toes.push({ pivot, claw });
  });
  // leg pieces (world space; posed each frame)
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 64, 24, true); cyl.translate(0, 0.5, 0);
  const fore = furMesh(cyl, 26, { pattern: 2, len: 0.2, density: 15, grav: [0, -0.4, 0], objScale: [1, 1, 1] });
  const upper = furMesh(cyl, 26, { pattern: 2, len: 0.22, density: 15, grav: [0, -0.4, 0], objScale: [1, 1, 1] });
  const elbowG = new THREE.SphereGeometry(1, 64, 48);
  const elbow = furMesh(elbowG, 26, { pattern: 2, len: 0.22, density: 15, grav: [0, -0.4, 0] });
  elbow.material.uniforms.uObjScale.value.set(1, 1, 1);
  const wristG = new THREE.SphereGeometry(1, 64, 48);
  const wrist = furMesh(wristG, 26, { pattern: 1, len: 0.2, density: 15, grav: [0, -0.2, 0] });
  return { paw, toes, fore, upper, elbow, wrist, mainPad };
}

const _up = new THREE.Vector3(0, 1, 0);
// place a unit open cylinder (y 0..1) from A to B with radius r; fur grid kept isotropic
export function poseLimb(mesh, A, B, r) {
  const d = new THREE.Vector3().subVectors(B, A);
  const L = Math.max(1e-3, d.length());
  mesh.position.copy(A);
  mesh.quaternion.setFromUnitVectors(_up, d.multiplyScalar(1 / L));
  mesh.scale.set(r, L, r);
  mesh.material.uniforms.uObjScale.value.set(r, L, r);
  mesh.material.uniforms.uFurLen.value = 0.2 / r;
  mesh.material.uniforms.uDensity.value = 15;
}
