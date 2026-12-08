// The brick kit: one geometry generator for generic toy bricks (rounded-edge box + round studs, slopes,
// round tiles / round bricks), glossy plastic materials with code-made micro scratches, and a studio
// environment of soft boxes made in code. Units: 1 = one stud pitch; a plate is 0.4 tall, a brick 1.2.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PLATE = 0.4;
const GAP = 0.022;        // clearance per side -> visible seams between bricks
const STUD_R = 0.3, STUD_H = 0.18;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t) => { t = clamp(t); return t * t * t; };
export const backOut = (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const fract = (x) => x - Math.floor(x);
export const hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453);
export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b, ef] = keys[i];
      const u = (ef || ease)((t - t0) / Math.max(1e-6, t1 - t0));
      if (Array.isArray(a)) return a.map((x, k) => lerp(x, b[k], u));
      return lerp(a, b, u);
    }
  }
  return keys[keys.length - 1][1];
}

// ---------------------------------------------------------------- geometry
function studGeo(seg = 20) {
  const pts = [
    new THREE.Vector2(0, -0.02), new THREE.Vector2(STUD_R, -0.02), new THREE.Vector2(STUD_R, STUD_H - 0.035),
    new THREE.Vector2(STUD_R - 0.012, STUD_H - 0.012), new THREE.Vector2(STUD_R - 0.035, STUD_H), new THREE.Vector2(0, STUD_H),
  ];
  return new THREE.LatheGeometry(pts, seg).toNonIndexed();
}
function prep(g) {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}
function studsOn(list, lx, lz, y, filter) {
  for (let i = 0; i < lx; i++) for (let j = 0; j < lz; j++) {
    const x = -lx / 2 + 0.5 + i, z = -lz / 2 + 0.5 + j;
    if (filter && !filter(x, z)) continue;
    const s = studGeo(); s.translate(x, y, z); list.push(prep(s));
  }
}
const cache = new Map();
// spec: { kind: 'box'|'tile'|'slope'|'round'|'roundtile', lx, lz, hp (height in plates) }
export function brickGeo(kind, lx, lz, hp) {
  const key = `${kind}:${lx}:${lz}:${hp}`;
  if (cache.has(key)) return cache.get(key);
  const H = hp * PLATE;
  const parts = [];
  if (kind === 'box' || kind === 'tile') {
    const g = new RoundedBoxGeometry(lx - 2 * GAP, H - GAP, lz - 2 * GAP, 3, Math.min(0.06, H * 0.2));
    g.translate(0, (H - GAP) / 2, 0);
    parts.push(prep(g));
    if (kind === 'box') studsOn(parts, lx, lz, H - GAP);
  } else if (kind === 'slope') {
    // 45-degree-ish slope descending toward +x, one row of studs at the back (-x)
    const b = 0.035, x0 = -lx / 2 + GAP + b, x1 = lx / 2 - GAP - b, top = H - GAP - b, lo = 0.22;
    const sh = new THREE.Shape();
    sh.moveTo(x0, b); sh.lineTo(x1, b); sh.lineTo(x1, lo); sh.lineTo(-lx / 2 + 1 - GAP, top); sh.lineTo(x0, top); sh.lineTo(x0, b);
    const d = lz - 2 * GAP - 2 * b;
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 1 });
    g.translate(0, 0, -d / 2);
    g.computeVertexNormals();
    parts.push(prep(g));
    studsOn(parts, 1, lz, H - GAP, null);
    // studs need to sit at the back column
    const last = parts.slice(1);
    for (const s of last) s.translate(-lx / 2 + 0.5, 0, 0);
  } else if (kind === 'round' || kind === 'roundtile') {
    const r = lx / 2 - GAP, h = H - GAP, bv = Math.min(0.06, h * 0.25);
    const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(r - bv * 0.5, 0), new THREE.Vector2(r, bv * 0.5), new THREE.Vector2(r, h - bv)];
    for (let i = 1; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(r - bv + bv * Math.cos(a), h - bv + bv * Math.sin(a))); }
    pts.push(new THREE.Vector2(0, h));
    parts.push(prep(new THREE.LatheGeometry(pts, Math.max(24, Math.round(r * 28)))));
    if (kind === 'round') {
      if (lx <= 1) { const s = studGeo(); s.translate(0, h, 0); parts.push(prep(s)); }
      else studsOn(parts, lx, lx, h, (x, z) => Math.hypot(x, z) < r - 0.32);
    }
  }
  const g = mergeGeometries(parts, false);
  g.computeBoundingSphere(); g.computeBoundingBox();
  cache.set(key, g);
  return g;
}

// ---------------------------------------------------------------- materials
function scratchTexture(seed) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const R = rng(seed);
  // base roughness (green channel used by three) ~0.2 with mottling, scratches rougher
  x.fillStyle = 'rgb(0,52,0)'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,${40 + R() * 40 | 0},0,0.15)`; x.beginPath(); x.arc(R() * S, R() * S, 2 + R() * 14, 0, 7); x.fill(); }
  x.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const px = R() * S, py = R() * S, a = R() * Math.PI, L = 10 + R() * 60;
    x.strokeStyle = `rgba(0,${120 + R() * 110 | 0},0,${0.35 + R() * 0.5})`; x.lineWidth = 0.6 + R() * 1.1;
    x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * L * 0.5 + (R() - 0.5) * 6, py + Math.sin(a) * L * 0.5 + (R() - 0.5) * 6, px + Math.cos(a) * L, py + Math.sin(a) * L);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}
let SCR = null;
const matCache = new Map();
export const COL = {
  green: 0x4fae3c, dgreen: 0x2f8a3a, base: 0x2e7d32, yellow: 0xf6c919, orange: 0xf57d1f, red: 0xc8261b, white: 0xf3f2ee,
  black: 0x17191c, tan: 0xdcc394, brown: 0x6b3a1f, rbrown: 0x7d4a2a, dgrey: 0x5f6266, lgrey: 0xa3a8ab, pink: 0xf590b5,
  lilac: 0xa57fd8, blue: 0x2f7fd6, mouth: 0x7a1e22, lava: 0xff7a12, cream: 0xf3e3c2,
};
export function plastic(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  if (!SCR) SCR = scratchTexture(77);
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness: 1.0, roughnessMap: SCR, metalness: 0,
    clearcoat: 0.55, clearcoatRoughness: 1.0, clearcoatRoughnessMap: SCR,
    specularIntensity: 0.6, ...o,
  });
  matCache.set(key, m);
  return m;
}

// ---------------------------------------------------------------- studio environment (soft boxes)
export function studioEnv(renderer) {
  const s = new THREE.Scene();
  const sky = new THREE.SphereGeometry(60, 32, 16);
  const cols = [];
  const p = sky.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 60;
    const c = new THREE.Color().setRGB(0.55, 0.47, 0.38).lerp(new THREE.Color().setRGB(0.07, 0.05, 0.04), clamp(0.5 - y * 0.9));
    cols.push(c.r, c.g, c.b);
  }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  s.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const box = (w, h, pos, k, tint = [1, 0.96, 0.9]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(tint[0] * k, tint[1] * k, tint[2] * k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  box(30, 20, [-28, 34, 26], 7);                 // key soft box, upper left front
  box(40, 40, [0, 50, 0], 2.5);                  // overhead
  box(8, 36, [40, 12, 10], 5, [0.9, 0.95, 1]);   // right strip
  box(36, 8, [0, 14, -44], 4);                   // back rim
  box(20, 10, [10, 6, 45], 1.4);                 // front fill bounce
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.015).texture;
  return tex;
}
