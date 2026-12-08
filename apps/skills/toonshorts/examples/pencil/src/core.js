'use strict';
// Pencil film core: maths, a JS transform stack, the graphite layer, the pencil stroke, hatching, knock-out.
// Everything is drawn as polylines in world pixels so line weight and wobble never scale with the character.
const W = 1080, H = 1920, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eIn = (t) => { t = clamp(t); return t * t * t; };
const eBack = (t, c1 = 1.9) => { t = clamp(t); const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const h2 = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const n1 = (x, sd) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h2(i, sd), h2(i + 1, sd), u); };
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
// keyframes: [[t, v, ease], ...]; ease belongs to the segment that ends at that key
function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) {
    const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = K[i][2];
    const f = e === 'lin' ? u : e === 'out' ? eOut(u) : e === 'in' ? eIn(u) : e === 'back' ? eBack(u) : u * u * (3 - 2 * u);
    return lerp(K[i - 1][1], K[i][1], f);
  }
  return K[K.length - 1][1];
}

function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const V = document.getElementById('c').getContext('2d');
const sC = mk(), X = sC.getContext('2d');   // the scene is drawn here, then the camera lays it on the visible canvas
const LW = 1.7;                              // global line weight
const gC = mk(), g = gC.getContext('2d');
const GRAPHITE = 'rgb(36,34,42)';
let BOIL = 0, SEED = 1;

// ---- transform stack (JS side)
let M = [1, 0, 0, 1, 0, 0]; const MS = [];
function push() { MS.push(M.slice()); }
function pop() { M = MS.pop(); }
function translate(x, y) { M[4] += M[0] * x + M[2] * y; M[5] += M[1] * x + M[3] * y; }
function rotate(a) { const c = Math.cos(a), s = Math.sin(a), [a0, b0, c0, d0] = M; M[0] = a0 * c + c0 * s; M[1] = b0 * c + d0 * s; M[2] = -a0 * s + c0 * c; M[3] = -b0 * s + d0 * c; }
function scale(sx, sy = sx) { M[0] *= sx; M[1] *= sx; M[2] *= sy; M[3] *= sy; }
const tp = (p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];

// ---- shape generators (local coords -> point lists)
function ell(cx, cy, rx, ry, rot = 0, a0 = 0, a1 = TAU, n) {
  n = n || Math.max(6, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 7));
  const c = Math.cos(rot), s = Math.sin(rot), P = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), x = Math.cos(a) * rx, y = Math.sin(a) * ry; P.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return P;
}
function spline(P, closed = false, seg = 8) {
  const n = P.length, out = [], get = (i) => closed ? P[(i % n + n) % n] : P[clamp(i, 0, n - 1)];
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  out.push(closed ? out[0].slice() : P[n - 1].slice());
  return out;
}

// ---- the pencil stroke (world points). Ribbon fills: a wide soft pass, a darker core, optional second "searching" line.
function ribbon(px, py, nx, ny, hw, k, alpha, off) {
  const m = px.length;
  g.globalAlpha = alpha; g.beginPath();
  for (let i = 0; i < m; i++) { const w = hw[i] * k + 0.25, x = px[i] + nx[i] * (w + off), y = py[i] + ny[i] * (w + off); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  for (let i = m - 1; i >= 0; i--) { const w = hw[i] * k + 0.25; g.lineTo(px[i] - nx[i] * (w - off), py[i] - ny[i] * (w - off)); }
  g.closePath(); g.fill();
}
function strokeW(P, o = {}) {
  const n = P.length; if (n < 2) return;
  const w = (o.w ?? 3.2) * LW, a = o.a ?? 0.85, wob = (o.wob ?? 1.25) * 1.3, sd = o.seed ?? (SEED++);
  const cum = [0]; let L = 0;
  for (let i = 1; i < n; i++) { L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); cum.push(L); }
  if (L < 1.5) return;
  const m = Math.max(2, Math.ceil(L / (o.ds ?? 6)));
  const xs = new Float32Array(m + 1), ys = new Float32Array(m + 1);
  for (let k = 0, j = 0; k <= m; k++) {
    const s = L * k / m; while (j < n - 2 && cum[j + 1] < s) j++;
    const f = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
    xs[k] = lerp(P[j][0], P[j + 1][0], f); ys[k] = lerp(P[j][1], P[j + 1][1], f);
  }
  const tin = o.tin ?? 0.14, tout = o.tout ?? 0.2;
  const nx = new Float32Array(m + 1), ny = new Float32Array(m + 1), hw = new Float32Array(m + 1), px = new Float32Array(m + 1), py = new Float32Array(m + 1);
  for (let k = 0; k <= m; k++) {
    const a_ = Math.max(0, k - 1), b_ = Math.min(m, k + 1), tx = xs[b_] - xs[a_], ty = ys[b_] - ys[a_], l = Math.hypot(tx, ty) || 1;
    nx[k] = -ty / l; ny[k] = tx / l;
  }
  const pass = (bs, wb, kW, alpha, shift) => {
    const sx = (h2(bs, 5) - 0.5) * shift, sy = (h2(bs, 6) - 0.5) * shift;
    for (let k = 0; k <= m; k++) {
      const s = L * k / m, u = k / m;
      const wv = wb * ((n1(s / 62 + bs, 1) - 0.5) * 2 + (n1(s / 17 + bs * 1.7, 2) - 0.5) * 0.6);
      px[k] = xs[k] + nx[k] * wv + sx; py[k] = ys[k] + ny[k] * wv + sy;
      let pr = Math.min(1, tin > 0 ? u / tin : 1, tout > 0 ? (1 - u) / tout : 1);
      pr = 0.22 + 0.78 * Math.sin(pr * PI / 2);
      hw[k] = w * 0.5 * pr * (0.5 + 0.5 * n1(s / 46 + bs * 0.37, 3));
    }
    ribbon(px, py, nx, ny, hw, kW, alpha * 0.8, 0);
    ribbon(px, py, nx, ny, hw, kW * 0.55, alpha * 0.8, (h2(bs, 8) - 0.5) * 0.6);
    if (o.acc) ribbon(px, py, nx, ny, hw, kW * 0.8, alpha * o.acc, 0);
  };
  g.fillStyle = o.col || GRAPHITE;
  const bs = sd * 17.13 + BOIL * 91.7;
  pass(bs, wob, 1, a, 1.2);
  if (o.sketch) pass(bs + 53.3, wob * 1.6 + 1.1, 0.62, a * 0.42 * o.sketch, 3.2);
  g.globalAlpha = 1;
}
function stroke(P, o) { strokeW(P.map(tp), o); }

// ---- hatching: parallel pencil lines inside a polygon, ragged ends, optional bend and cross pass
function hatchW(P, o = {}) {
  const ang = o.ang ?? -0.9, gap = (o.gap ?? 9) * 1.45, sd = o.seed ?? (SEED += 3), ca = Math.cos(ang), sa = Math.sin(ang), n = P.length;
  const U = new Float32Array(n), V = new Float32Array(n); let v0 = 1e9, v1 = -1e9, u0 = 1e9, u1 = -1e9;
  for (let i = 0; i < n; i++) { U[i] = P[i][0] * ca + P[i][1] * sa; V[i] = -P[i][0] * sa + P[i][1] * ca; v0 = Math.min(v0, V[i]); v1 = Math.max(v1, V[i]); u0 = Math.min(u0, U[i]); u1 = Math.max(u1, U[i]); }
  const half = (u1 - u0) / 2 || 1, um = (u0 + u1) / 2, bend = o.bend ?? 0, rag = o.rag ?? 5, jit = o.jit ?? 0.3;
  let k = 0;
  for (let v = v0 + gap * 0.5; v < v1; k++, v += gap * (1 + jit * (h2(k, sd) - 0.5) * 2)) {
    const xs = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((V[i] - v) * (V[j] - v) < 0) xs.push(U[i] + (v - V[i]) / (V[j] - V[i]) * (U[j] - U[i])); }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) {
      const a = xs[q] - (h2(k * 3 + q, sd + 1) - 0.35) * rag, b = xs[q + 1] + (h2(k * 3 + q, sd + 2) - 0.35) * rag;
      if (b - a < 4) continue;
      const pts = [];
      for (let i = 0; i <= 4; i++) { const u = lerp(a, b, i / 4), vv = v + bend * Math.pow((u - um) / half, 2) * half * 0.25; pts.push([u * ca - vv * sa, u * sa + vv * ca]); }
      strokeW(pts, { w: o.w ?? 2, a: o.a ?? 0.5, wob: o.wob ?? 0.7, seed: sd * 13 + k * 7 + q, tin: 0.08, tout: 0.4, ds: 9 });
    }
  }
  if (o.cross) hatchW(P, { ...o, cross: 0, ang: ang + o.cross, seed: sd + 101, a: (o.a ?? 0.5) * 0.8 });
}
function hatch(P, o) { hatchW(P.map(tp), o); }

// ---- paper knock-out: hides everything behind a shape (this layer and all earlier ones)
let paperPat = null;
function pathOf(P) { const p = new Path2D(); p.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) p.lineTo(P[i][0], P[i][1]); p.closePath(); return p; }
function knock(P) {
  const p = pathOf(P.map(tp));
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fill(p); g.globalCompositeOperation = 'source-over';
  X.fillStyle = paperPat; X.fill(p);
}
function fillG(P, a = 0.9) { g.globalAlpha = a; g.fillStyle = GRAPHITE; g.fill(pathOf(P.map(tp))); g.globalAlpha = 1; }
function holeG(P) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(pathOf(P.map(tp))); g.globalCompositeOperation = 'source-over'; }

// ---- soft round brush sprites (smudge / erase) and the paper-tooth grain that breaks up every graphite layer
function softSprite(col, core) {
  const c = mk(128, 128), x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(core, `rgba(${col},1)`); gr.addColorStop(1, `rgba(${col},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return c;
}
const SPR_ERASE = softSprite('0,0,0', 0.42), SPR_SMUDGE = softSprite('70,68,78', 0.05);
function stamp(ctx, spr, x, y, r, a, ry = r) { ctx.globalAlpha = a; ctx.drawImage(spr, x - r, y - ry, r * 2, ry * 2); ctx.globalAlpha = 1; }
let grainPat = null;
function makeGrain() {
  const S = 512, c = mk(S, S), x = c.getContext('2d'), id = x.createImageData(S, S), d = id.data, r = rng(4242);
  const coarse = new Float32Array((S / 2) * (S / 2)); for (let i = 0; i < coarse.length; i++) coarse[i] = r();
  for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
    const v = 0.55 * r() + 0.45 * coarse[(y >> 1) * (S / 2) + (xx >> 1)];
    d[(y * S + xx) * 4 + 3] = 255 * clamp(0.04 + 0.92 * Math.pow(v, 1.55));
  }
  x.putImageData(id, 0, 0); grainPat = g.createPattern(c, 'repeat');
}
// finish a graphite layer: bite the paper tooth out of it and lay it on the page
function flush() {
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.fillStyle = grainPat; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  X.drawImage(gC, 0, 0);
  g.clearRect(0, 0, W, H);
}
