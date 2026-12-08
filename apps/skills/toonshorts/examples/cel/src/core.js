'use strict';
// Cel-shaded anime core: maths, paths, the outlined flat "cel part", hard shadow tones, tapered pen line.
const W = 1080, H = 1920, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eIn = (t) => { t = clamp(t); return t * t * t; };
const eBack = (t, c1 = 1.9) => { t = clamp(t); const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const h2 = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const n1 = (x, sd = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h2(i, sd), h2(i + 1, sd), u); };
const rng = (seed) => { let s = (seed * 2654435761) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
// keyframes: [[t, v, ease]], v may be a number or an array
function kf(t, K) {
  const L = (a, b, f) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], f)) : lerp(a, b, f);
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) {
    const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = K[i][2];
    const f = e === 'lin' ? u : e === 'out' ? eOut(u) : e === 'in' ? eIn(u) : e === 'back' ? eBack(u) : e === 'hold' ? 0 : u * u * (3 - 2 * u);
    return L(K[i - 1][1], K[i][1], f);
  }
  return K[K.length - 1][1];
}
function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const OUT = '#2a1a2e';
let X = null;                                   // current drawing context
const rot2 = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const lp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

function splinePts(P, closed = false, seg = 8) {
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
  if (!closed) out.push(P[n - 1].slice());
  return out;
}
function poly(P, closed = true) { const p = new Path2D(); p.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) p.lineTo(P[i][0], P[i][1]); if (closed) p.closePath(); return p; }
const sp = (P, closed = true, seg = 8) => poly(splinePts(P, closed, seg), closed);
function circleP(x, y, r) { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; }
function ellP(x, y, rx, ry, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; }
// tube with a width at every control point (limbs, hair locks, ribbons)
function tubePts(P, Wd, seg = 6, capS = false, capE = true) {
  const s = splinePts(P, false, seg), n = s.length, L = [], R = [], m = P.length - 1;
  let aE = 0, aS = 0, wE = 0, wS = 0;
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const f = Math.min(m - 1e-6, i / seg), k = Math.floor(f), hw = lerp(Wd[k], Wd[k + 1], f - k) / 2, nx = -Math.sin(ang), ny = Math.cos(ang);
    if (i === 0) { aS = ang; wS = hw; } if (i === n - 1) { aE = ang; wE = hw; }
    L.push([s[i][0] + nx * hw, s[i][1] + ny * hw]); R.unshift([s[i][0] - nx * hw, s[i][1] - ny * hw]);
  }
  const cE = [], cS = [];
  if (capE && wE > 1) for (let k = 1; k < 6; k++) { const th = aE + PI / 2 - PI * k / 6; cE.push([s[n - 1][0] + Math.cos(th) * wE, s[n - 1][1] + Math.sin(th) * wE]); }
  if (capS && wS > 1) for (let k = 1; k < 6; k++) { const th = aS - PI / 2 - PI * k / 6; cS.push([s[0][0] + Math.cos(th) * wS, s[0][1] + Math.sin(th) * wS]); }
  return L.concat(cE, R, cS);
}
const tube = (P, Wd, seg, capS, capE) => poly(tubePts(P, Wd, seg, capS, capE));

// ---- the cel part: every path stroked behind (thicker toward the lower right = line-weight variation), then flat fill
function part(paths, fill, lw = 3) {
  if (!Array.isArray(paths)) paths = [paths];
  X.save(); X.strokeStyle = OUT; X.lineJoin = 'round'; X.lineCap = 'round'; X.lineWidth = lw * 2;
  for (const p of paths) X.stroke(p);
  X.translate(lw * 0.32, lw * 0.42); for (const p of paths) X.stroke(p);
  X.restore();
  X.fillStyle = fill; for (const p of paths) X.fill(p);
}
// hard shadow tone inside clip: fn draws
function inside(p, fn) { X.save(); X.clip(p); fn(); X.restore(); }
function tone(p, q, col) { X.save(); X.clip(p); X.fillStyle = col; X.fill(q); X.restore(); }
// the part of p not covered by p moved by (dx,dy)
function crescent(p, col, dx, dy) {
  X.save(); X.clip(p); const q = new Path2D(); q.rect(-6000, -6000, 12000, 12000); q.addPath(p, new DOMMatrix().translate(dx, dy));
  X.fillStyle = col; X.fill(q, 'evenodd'); X.restore();
}
// tapered ink line
function pen(P, w = 2.4, col = OUT, o = {}) {
  const s = o.raw ? P : splinePts(P, false, 8), n = s.length; if (n < 2) return;
  const tin = o.tin ?? 0.25, tout = o.tout ?? 0.35, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, u = i / (n - 1);
    let pr = Math.min(1, tin > 0 ? u / tin : 1, tout > 0 ? (1 - u) / tout : 1); pr = 0.1 + 0.9 * Math.sin(pr * PI / 2);
    const hw = w * 0.5 * pr; L.push([s[i][0] + nx * hw, s[i][1] + ny * hw]); R.unshift([s[i][0] - nx * hw, s[i][1] - ny * hw]);
  }
  X.fillStyle = col; X.fill(poly(L.concat(R)));
}
// two-bone IK; the elbow/knee goes to the side that agrees with pref
function ik(S, T, l1, l2, pref) {
  let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 1; const dd = clamp(d, Math.abs(l1 - l2) + 1, l1 + l2 - 0.5);
  const ux = dx / d, uy = dy / d, a = (l1 * l1 + dd * dd - l2 * l2) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const sgn = (-uy * pref[0] + ux * pref[1]) >= 0 ? 1 : -1;
  return { J: [S[0] + ux * a - uy * h * sgn, S[1] + uy * a + ux * h * sgn], E: [S[0] + ux * dd, S[1] + uy * dd] };
}
function star4(x, y, r, rot = 0, k = 0.16) { const P = []; for (let i = 0; i < 8; i++) { const a = rot + i * PI / 4, rr = i % 2 ? r * k : r; P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } return poly(P); }
