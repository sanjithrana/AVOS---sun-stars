// Paper kit: math helpers, seeded noise, code-made craft-paper textures (fibre map + bump), and the
// piece builder: a hand-cut outline (low-frequency wobble) extruded a hair thick so the cut edge shows
// as a thin lighter rim, optional corner curl, its own z depth so every layer drops a real shadow.
// Authoring units are screen pixels of the wide shot, y DOWN; the builder flips y for three.js.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t) => { t = clamp(t); return t * t * t; };
export const backOut = (t, s = 1.8) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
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
// keyframe track: [[t, v], [t, v, easeFn], ...]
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

// ------------------------------------------------------------------ paper textures (made in code)
function wrapDraw(S, x, y, r, fn) {
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
    if (x + dx + r < 0 || x + dx - r > S || y + dy + r < 0 || y + dy - r > S) continue;
    fn(x + dx, y + dy);
  }
}
export function paperTextures(seed = 11) {
  const S = 1024, r = rng(seed);
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = b.height = S;
  const h = b.getContext('2d');
  g.fillStyle = 'rgb(240,238,234)'; g.fillRect(0, 0, S, S);
  h.fillStyle = 'rgb(128,128,128)'; h.fillRect(0, 0, S, S);
  // low-frequency mottling (light and dark clouds)
  for (let i = 0; i < 420; i++) {
    const x = r() * S, y = r() * S, rad = 30 + r() * 170, light = r() < 0.5;
    wrapDraw(S, x, y, rad, (X, Y) => {
      const gr = g.createRadialGradient(X, Y, 0, X, Y, rad);
      gr.addColorStop(0, light ? 'rgba(255,255,255,0.07)' : 'rgba(110,95,80,0.06)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
      const gb = h.createRadialGradient(X, Y, 0, X, Y, rad);
      gb.addColorStop(0, light ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)'); gb.addColorStop(1, 'rgba(0,0,0,0)');
      h.fillStyle = gb; h.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
    });
  }
  // fibres: short curved strands, mostly lighter (paper pulp), some darker
  for (let i = 0; i < 7000; i++) {
    const x = r() * S, y = r() * S, len = 6 + Math.pow(r(), 2) * 40, a = r() * TAU, bend = (r() - 0.5) * 0.8;
    const light = r() < 0.62, w = 0.5 + r() * 1.1;
    const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
    const cx = (x + x1) / 2 + Math.cos(a + Math.PI / 2) * len * bend, cy = (y + y1) / 2 + Math.sin(a + Math.PI / 2) * len * bend;
    wrapDraw(S, x, y, len + 4, (X, Y) => {
      const ox = X - x, oy = Y - y;
      for (const [ctx, col] of [[g, light ? `rgba(255,255,255,${0.18 + r() * 0.22})` : `rgba(95,80,65,${0.08 + r() * 0.12})`],
        [h, light ? `rgba(255,255,255,${0.35 + r() * 0.3})` : `rgba(0,0,0,${0.25 + r() * 0.25})`]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
        ctx.moveTo(x + ox, y + oy); ctx.quadraticCurveTo(cx + ox, cy + oy, x1 + ox, y1 + oy); ctx.stroke();
      }
    });
  }
  // speckles and a few coloured flecks
  for (let i = 0; i < 2600; i++) {
    const x = r() * S, y = r() * S, rad = 0.35 + Math.pow(r(), 3) * 1.4;
    const fleck = r() < 0.04;
    g.fillStyle = fleck ? ['rgba(170,90,50,0.35)', 'rgba(60,120,120,0.3)', 'rgba(200,150,40,0.35)'][i % 3] : `rgba(80,65,50,${0.12 + r() * 0.25})`;
    g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    h.fillStyle = 'rgba(0,0,0,0.4)'; h.beginPath(); h.arc(x, y, rad, 0, TAU); h.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

// ------------------------------------------------------------------ materials
let TEX = null;
const matCache = new Map();
export function initPaper() { TEX = paperTextures(11); }
function mixHex(hex, to, k) {
  const a = new THREE.Color(hex), b = new THREE.Color(to); return a.lerp(b, k);
}
export function paperMat(hex, opts = {}) {
  const key = hex + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const face = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex), map: TEX.map, bumpMap: TEX.bump, bumpScale: opts.bump ?? 1.4,
    roughness: opts.rough ?? 0.93, metalness: 0,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0), emissiveIntensity: opts.ei ?? 1,
    side: THREE.FrontSide,
  });
  // cut edge: the paper core is paler than its dyed face
  const edge = new THREE.MeshStandardMaterial({ color: mixHex(hex, 0xfff6e6, 0.55), roughness: 1, metalness: 0,
    emissive: face.emissive, emissiveIntensity: (opts.ei ?? 1) * 0.6 });
  const pair = [face, edge];
  matCache.set(key, pair);
  return pair;
}

// ------------------------------------------------------------------ outlines (arrays of [x, y], y down)
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function rr(x, y, w, h, r, n = 5) {
  r = Math.min(r, w / 2, h / 2);
  const p = [];
  const corner = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  corner(x + w - r, y + r, -Math.PI / 2); corner(x + w - r, y + h - r, 0); corner(x + r, y + h - r, Math.PI / 2); corner(x + r, y + r, Math.PI);
  return p;
}
export function ell(cx, cy, rx, ry = rx, n = 36, a0 = 0, a1 = TAU) {
  const p = []; const full = Math.abs(a1 - a0 - TAU) < 1e-6;
  const m = full ? n : n + 1;
  for (let i = 0; i < m; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return p;
}
// closed Catmull-Rom through control points
export function smooth(pts, seg = 8) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  return out;
}
// open Catmull-Rom polyline
export function smoothOpen(pts, seg = 8) {
  const n = pts.length, out = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[n - 1].slice());
  return out;
}
// ribbon along a polyline; width may be a number or fn(u)
export function strip(path, width, capRound = true) {
  const L = [], R = [], n = path.length;
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = (typeof width === 'function' ? width(i / (n - 1)) : width) / 2;
    L.push([path[i][0] - dy * w, path[i][1] + dx * w]); R.push([path[i][0] + dy * w, path[i][1] - dx * w]);
  }
  const out = [...L];
  if (capRound) {
    const e = path[n - 1], w = L[n - 1];
    const a0 = Math.atan2(w[1] - e[1], w[0] - e[0]), rad = Math.hypot(w[0] - e[0], w[1] - e[1]);
    for (let k = 1; k < 6; k++) { const a = a0 - (k / 6) * Math.PI; out.push([e[0] + Math.cos(a) * rad, e[1] + Math.sin(a) * rad]); }
  }
  out.push(...R.reverse());
  if (capRound) {
    const s = path[0], w = R[R.length - 1];
    const a0 = Math.atan2(w[1] - s[1], w[0] - s[0]), rad = Math.hypot(w[0] - s[0], w[1] - s[1]);
    for (let k = 1; k < 6; k++) { const a = a0 - (k / 6) * Math.PI; out.push([s[0] + Math.cos(a) * rad, s[1] + Math.sin(a) * rad]); }
  }
  return out;
}
export function arcPath(cx, cy, rx, ry, a0, a1, n = 16) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
export function spiralPath(cx, cy, r0, r1, a0, turns, n = 40) {
  const p = []; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + turns * TAU * u, r = lerp(r0, r1, u); p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p;
}

// hand-cut wobble: resample the outline every ~4 px and push points along the normal by a smooth noise
export function wobble(pts, amp, seed = 1, step = 4) {
  if (!amp) return pts;
  const n = pts.length; let per = 0; const seg = [];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push(l); per += l; }
  const p1 = hash(seed, 1) * TAU, p2 = hash(seed, 2) * TAU, p3 = hash(seed, 3) * TAU;
  const out = []; let s = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], l = seg[i];
    if (l < 1e-6) continue;
    const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l;
    const k = Math.max(1, Math.round(l / step));
    for (let j = 0; j < k; j++) {
      const u = j / k, ss = s + u * l;
      const o = amp * (0.6 * Math.sin(ss / 41 + p1) + 0.35 * Math.sin(ss / 14.3 + p2) + 0.18 * Math.sin(ss / 5.1 + p3));
      out.push([a[0] + dx * u * l + dy * o, a[1] + dy * u * l - dx * o]);
    }
    s += l;
  }
  return out;
}

// ------------------------------------------------------------------ the piece builder
let PIECE_ID = 0;
export const ALL_PIECES = [];
// opts: { z, wob, holes:[pts], curl:{x,y,r,amt}, depth, mat:{...}, shadow:false }
export function piece(parent, pts, hex, opts = {}) {
  const id = ++PIECE_ID;
  const wob = opts.wob ?? 1.1;
  const P = wobble(pts, wob, id);
  const shape = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, -y)));
  for (const hp of opts.holes || []) shape.holes.push(new THREE.Path(wobble(hp, wob * 0.7, id + 7).map(([x, y]) => new THREE.Vector2(x, -y))));
  const depth = opts.depth ?? 1.6;
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
  geo.translate(0, 0, -depth);
  // paper texture coordinates: about one texel per pixel, random offset per piece
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  const ox = hash(id, 5), oy = hash(id, 6), sc = opts.texScale ?? 1 / 1024;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * sc + ox, pos.getY(i) * sc + oy);
  if (opts.curl) {
    // lift vertices near a corner toward the camera (quadratic), so the shadow widens there
    const { x, y, r, amt } = opts.curl;
    for (let i = 0; i < pos.count; i++) {
      const d = Math.hypot(pos.getX(i) - x, pos.getY(i) + y);
      const k = clamp(1 - d / r);
      pos.setZ(i, pos.getZ(i) + amt * k * k);
    }
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, paperMat(hex, opts.mat || {}));
  const z0 = opts.z ?? 0;
  mesh.position.z = Math.abs(z0) < 8.33 ? z0 * 2.2 : z0 + Math.sign(z0) * 10;   // exaggerate small layer gaps
  mesh.castShadow = opts.shadow ?? true;
  mesh.receiveShadow = true;
  mesh.userData.id = id;
  parent.add(mesh);
  if (!opts.noTrack) ALL_PIECES.push(mesh);
  return mesh;
}

// a group placed in its parent's (y-down) coords
export function grp(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, -y, z); parent.add(g); return g;
}
export function place(g, x, y, rot = 0) { g.position.x = x; g.position.y = -y; g.rotation.z = -rot; }
// brad pin (paper fastener) dot at a joint
export function brad(parent, x, y, z, r = 5) {
  piece(parent, ell(x, y, r, r, 14), 0xc9a24a, { z, wob: 0.2, mat: { rough: 0.45, bump: 0.3 } });
  piece(parent, ell(x - r * 0.3, y - r * 0.3, r * 0.35, r * 0.35, 8), 0xf3e0a0, { z: z + 0.6, wob: 0, shadow: false, mat: { rough: 0.4, bump: 0 } });
}
