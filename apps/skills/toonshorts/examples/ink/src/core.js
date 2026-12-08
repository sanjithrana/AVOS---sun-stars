'use strict';
// Old ink cartoon core: maths, two plates (flat colour + pen ink), the dip-pen line, shapes, old-film finish.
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
function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) {
    const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = K[i][2];
    const f = e === 'lin' ? u : e === 'out' ? eOut(u) : e === 'in' ? eIn(u) : e === 'back' ? eBack(u) : u * u * (3 - 2 * u);
    return lerp(K[i - 1][1], K[i][1], f);
  }
  return K[K.length - 1][1];
}
const lp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const lpts = (A, B, t) => A.map((p, i) => lp(p, B[i], t));

const PAL = {
  paper: '#efe3c3', cream: '#f6edd3', white: '#fbf5e2',
  teal: '#7fae9f', tealD: '#4f8580', tealDD: '#376763', tealL: '#bcd3bf',
  brick: '#b5503b', brickD: '#8b392b', brickL: '#d68468',
  mustard: '#d9a83c', mustardD: '#b08327', mustardL: '#ecd08a',
  grey: '#a89e8c', greyD: '#7a7163', greyL: '#d2c8b2', char: '#3d3632', ink: '#221c19',
};
const INK = PAL.ink;

function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const V = document.getElementById('c').getContext('2d');
const cC = mk(), cK = mk(), bgC = mk(), bgK = mk();
const C = cC.getContext('2d'), K = cK.getContext('2d');
let BOIL = 0, SEED = 1, LWG = 1;

const G = {
  save() { C.save(); K.save(); }, restore() { C.restore(); K.restore(); },
  translate(x, y) { C.translate(x, y); K.translate(x, y); },
  rotate(a) { C.rotate(a); K.rotate(a); },
  scale(x, y = x) { C.scale(x, y); K.scale(x, y); },
  at(x, y, rot, sx, sy, fn) { G.save(); G.translate(x, y); if (rot) G.rotate(rot); if (sx !== 1 || sy !== 1) G.scale(sx, sy === undefined ? sx : sy); fn(); G.restore(); },
  reset() { for (const x of [C, K]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.lineJoin = 'round'; x.lineCap = 'round'; } },
};

// ---- point helpers
function pathOf(P, closed = true) { const p = new Path2D(); p.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) p.lineTo(P[i][0], P[i][1]); if (closed) p.closePath(); return p; }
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
function ellP(cx, cy, rx, ry, rot = 0, a0 = 0, a1 = TAU, n) {
  n = n || Math.max(8, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) / 8));
  const c = Math.cos(rot), s = Math.sin(rot), P = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), x = Math.cos(a) * rx, y = Math.sin(a) * ry; P.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return P;
}
// leafy / cloud outline: an ellipse with round bumps
function scallop(cx, cy, rx, ry, nb, amp, seed = 0, a0 = 0, a1 = TAU) {
  const P = [], n = nb * 10;
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = lerp(a0, a1, u), b = Math.abs(Math.sin(u * nb * PI + seed));
    const k = 1 + amp * (Math.pow(b, 0.6) - 0.6) * (0.7 + 0.6 * h2(Math.floor(u * nb + seed / PI), seed));
    P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return P;
}
function limbPoly(P, w0, w1 = w0) {
  const s = P.length > 2 ? spline(P, false, 8) : [P[0], lp(P[0], P[1], 0.5), P[1]], n = s.length, L = [], R = [];
  let a0 = 0, a1 = 0;
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (i === 0) a0 = ang; if (i === n - 1) a1 = ang;
    const hw = lerp(w0, w1, i / (n - 1)) / 2, nx = -Math.sin(ang), ny = Math.cos(ang);
    L.push([s[i][0] + nx * hw, s[i][1] + ny * hw]); R.unshift([s[i][0] - nx * hw, s[i][1] - ny * hw]);
  }
  const capE = [], capS = [];
  for (let k = 1; k < 6; k++) { const th = a1 + PI / 2 - PI * k / 6; capE.push([s[n - 1][0] + Math.cos(th) * w1 / 2, s[n - 1][1] + Math.sin(th) * w1 / 2]); }
  for (let k = 1; k < 6; k++) { const th = a0 - PI / 2 - PI * k / 6; capS.push([s[0][0] + Math.cos(th) * w0 / 2, s[0][1] + Math.sin(th) * w0 / 2]); }
  return L.concat(capE, R, capS);
}

// ---- the dip pen: a filled ribbon that wobbles, swells with direction (nib angle) and tapers at both ends
function pen(P, o = {}) {
  let s = o.raw ? P : spline(P, !!o.closed, 8);
  if (o.closed && o.raw) s = s.concat([s[0]]);
  const n = s.length; if (n < 2) return;
  const cum = [0]; let L = 0;
  for (let i = 1; i < n; i++) { L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); cum.push(L); }
  if (L < 2) return;
  const m = Math.max(3, Math.ceil(L / (o.ds || 5)));
  const xs = new Float32Array(m + 1), ys = new Float32Array(m + 1);
  for (let k = 0, j = 0; k <= m; k++) {
    const d = L * k / m; while (j < n - 2 && cum[j + 1] < d) j++;
    const f = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
    xs[k] = lerp(s[j][0], s[j + 1][0], f); ys[k] = lerp(s[j][1], s[j + 1][1], f);
  }
  const w = (o.w ?? 5) * LWG, wob = o.wob ?? 1.5, sd = o.seed ?? (SEED++), bs = sd * 17.13 + BOIL * 31.7;
  const tin = o.closed ? 0 : (o.tin ?? 0.22), tout = o.closed ? 0 : (o.tout ?? 0.3), nib = o.nib ?? 0.45;
  const Lp = [], Rp = [];
  for (let k = 0; k <= m; k++) {
    let a = k - 1, b = k + 1;
    if (o.closed) { a = (a + m) % m; b = b % m; } else { a = Math.max(0, a); b = Math.min(m, b); }
    const tx = xs[b] - xs[a], ty = ys[b] - ys[a], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, ang = Math.atan2(ty, tx);
    const u = k / m, d = L * u;
    let wv = wob * ((n1(d / 55 + bs, 1) - 0.5) * 2 + (n1(d / 15 + bs * 1.3, 2) - 0.5) * 0.6);
    if (o.closed) wv *= Math.min(1, u * 8, (1 - u) * 8);
    let pr = Math.min(1, tin > 0 ? u / tin : 1, tout > 0 ? (1 - u) / tout : 1);
    pr = pr < 1 ? 0.08 + 0.92 * Math.sin(pr * PI / 2) : 1;
    const hw = w * 0.5 * pr * ((1 - nib) + nib * Math.abs(Math.sin(ang - 0.75))) * (0.72 + 0.56 * n1(d / 40 + bs * 0.37, 3));
    const x = xs[k] + nx * wv, y = ys[k] + ny * wv;
    Lp.push([x + nx * hw, y + ny * hw]); Rp.unshift([x - nx * hw, y - ny * hw]);
  }
  const p = pathOf(Lp.concat(Rp));
  if (o.col) { C.fillStyle = o.col; C.fill(p); } else { K.fillStyle = INK; K.fill(p); }
}
const line = (a, b, o) => pen([a, lp(a, b, 0.5), b], { raw: true, ...o });
// each edge of a polygon drawn as its own stroke that overshoots the corner a little (dip-pen draughtsmanship)
function edges(P, o = {}) {
  const n = P.length, ov = o.over ?? 4;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    line([a[0] - ux * ov, a[1] - uy * ov], [b[0] + ux * ov, b[1] + uy * ov], { tin: 0.08, tout: 0.12, ...o });
  }
}
// ---- flat colour (colour plate) + knock-out of the ink behind
function fillC(p, col, rule = 'nonzero') {
  C.fillStyle = col; C.fill(p, rule);
  K.globalCompositeOperation = 'destination-out'; K.fillStyle = '#000'; K.fill(p, rule); K.globalCompositeOperation = 'source-over';
}
// two-tone hard shadow: the part of p that is not covered by p moved by (dx,dy)
function crescent(p, col, dx = -9, dy = -11) {
  C.save(); C.clip(p); const q = new Path2D(); q.rect(-4000, -4000, 8000, 8000); q.addPath(p, new DOMMatrix().translate(dx, dy));
  C.fillStyle = col; C.fill(q, 'evenodd'); C.restore();
}
function tone(p, q, col) { C.save(); C.clip(p); C.fillStyle = col; C.fill(q); C.restore(); }
// outlined flat shape. pts = control points of a closed curve (or a ready polygon with o.poly)
function shape(P, col, o = {}) {
  const s = o.poly ? P : spline(P, true, o.seg || 8), p = pathOf(s);
  fillC(p, col);
  if (o.shade) crescent(p, o.shade, ...(o.sd || [-9, -11]));
  if (o.w !== 0) { if (o.edges) edges(P, { w: o.w || 5, seed: o.seed }); else pen(o.poly ? s : s.slice(0, -1), { raw: true, closed: true, w: o.w || 5, seed: o.seed, wob: o.wob, nib: o.nib }); }
  return p;
}
function inkFill(P, o = {}) { const s = o.poly ? P : spline(P, true, 8); K.fillStyle = INK; K.fill(pathOf(s)); }
function hatchIn(p, x0, y0, x1, y1, gap, ang, o = {}) {
  K.save(); K.clip(p);
  const ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
  for (let v = -R; v <= R; v += gap) line([cx - R * ca - v * sa, cy - R * sa + v * ca], [cx + R * ca - v * sa, cy + R * sa + v * ca], { w: 3, tin: 0.05, tout: 0.05, ...o });
  K.restore();
}

// ---- old film finish
const FILM = (() => {
  const r = rng(977);
  const paper = mk(), px = paper.getContext('2d');
  { const im = px.createImageData(W, H), d = im.data; for (let i = 0; i < W * H; i++) { const v = 232 + r() * 22; d[i * 4] = v; d[i * 4 + 1] = v - 2; d[i * 4 + 2] = v - 9; d[i * 4 + 3] = 255; } px.putImageData(im, 0, 0);
    px.strokeStyle = 'rgba(110,85,50,0.10)'; px.lineWidth = 1;
    for (let i = 0; i < 1100; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = 6 + r() * 24; px.beginPath(); px.moveTo(x, y); px.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); px.stroke(); }
    // blotchy age stains
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, rad = 120 + r() * 320, g = px.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(150,110,60,0.07)'); g.addColorStop(1, 'rgba(150,110,60,0)'); px.fillStyle = g; px.fillRect(x - rad, y - rad, rad * 2, rad * 2); } }
  const grains = [];
  for (let g = 0; g < 3; g++) {
    const c = mk(W / 2, H / 2), x = c.getContext('2d'), im = x.createImageData(W / 2, H / 2), d = im.data;
    for (let i = 0; i < d.length / 4; i++) { const v = 128 + (r() + r() + r() - 1.5) * 95; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); grains.push(c);
  }
  const vig = mk(), vx = vig.getContext('2d');
  { const g = vx.createRadialGradient(W / 2, H / 2, 520, W / 2, H / 2, 1180); g.addColorStop(0, 'rgba(30,18,8,0)'); g.addColorStop(0.6, 'rgba(30,18,8,0.20)'); g.addColorStop(1, 'rgba(20,10,4,0.72)'); vx.fillStyle = g; vx.fillRect(0, 0, W, H); }
  const mask = mk(), mx = mask.getContext('2d');
  { mx.fillStyle = '#0d0a08'; const p = new Path2D(); p.rect(0, 0, W, H); p.roundRect(16, 16, W - 32, H - 32, 64); mx.filter = 'blur(3px)'; mx.fill(p, 'evenodd'); mx.filter = 'none'; }
  return { paper, grains, vig, mask };
})();

function present(t) {
  const f = Math.round(t * 30), edge = Math.min(1, t / 0.3, (4 - t) / 0.3);
  const wx = ((n1(f * 0.31, 11) - 0.5) * 9 + (h2(f, 3) - 0.5) * 2) * edge, wy = ((n1(f * 0.47, 12) - 0.5) * 7 + (h2(f, 4) < 0.05 ? 7 : 0)) * edge;
  V.setTransform(1, 0, 0, 1, 0, 0); V.globalAlpha = 1; V.globalCompositeOperation = 'source-over'; V.filter = 'none';
  V.fillStyle = '#0d0a08'; V.fillRect(0, 0, W, H);
  V.save(); V.translate(W / 2 + wx, H / 2 + wy); V.scale(1.014, 1.014); V.translate(-W / 2, -H / 2);
  V.fillStyle = PAL.paper; V.fillRect(0, 0, W, H);
  V.drawImage(cC, 5, 4);                       // colour laid slightly off-register under the ink
  V.globalCompositeOperation = 'multiply'; V.drawImage(FILM.paper, 0, 0); V.globalCompositeOperation = 'source-over';
  V.globalAlpha = 0.93; V.drawImage(cK, 0, 0); V.globalAlpha = 1;
  V.restore();
  // grain
  const gr = FILM.grains[f % 3], gx = -Math.floor(h2(f, 21) * 200), gy = -Math.floor(h2(f, 22) * 200);
  V.globalCompositeOperation = 'overlay'; V.globalAlpha = 0.42; V.drawImage(gr, gx, gy, W + 200, H + 200); V.globalAlpha = 1;
  // flicker
  const fl = (n1(f * 0.9, 31) - 0.5) * 0.16 + (h2(f, 32) < 0.07 ? 0.07 : 0);
  V.globalCompositeOperation = 'source-over'; V.fillStyle = fl > 0 ? `rgba(255,244,214,${fl})` : `rgba(20,12,4,${-fl})`; V.fillRect(0, 0, W, H);
  // scratches (thin, mostly light, some stay a few frames) and dust
  for (let i = 0; i < 5; i++) {
    const life = Math.floor(f / (2 + i)), on = h2(life, 40 + i) < 0.22; if (!on) continue;
    const x = 40 + h2(life, 50 + i) * 1000 + (h2(f, 60 + i) - 0.5) * 3, y0 = h2(life, 70 + i) * 900, len = 500 + h2(life, 80 + i) * 1400, dark = h2(life, 90 + i) < 0.3;
    V.strokeStyle = dark ? 'rgba(20,12,6,0.4)' : 'rgba(255,248,225,0.36)'; V.lineWidth = 1 + h2(life, 95 + i) * 1.4;
    V.beginPath(); V.moveTo(x, y0); V.lineTo(x + (h2(life, 99 + i) - 0.5) * 14, y0 + len); V.stroke();
  }
  for (let i = 0; i < 9; i++) {
    if (h2(f, 100 + i) > 0.5) continue;
    const x = h2(f, 110 + i) * W, y = h2(f, 120 + i) * H, r = 1.2 + Math.pow(h2(f, 130 + i), 3) * 9, dark = h2(f, 140 + i) < 0.7;
    V.fillStyle = dark ? 'rgba(18,12,8,0.75)' : 'rgba(255,250,230,0.7)';
    V.beginPath(); V.ellipse(x, y, r, r * (0.4 + h2(f, 150 + i) * 0.8), h2(f, 160 + i) * PI, 0, TAU); V.fill();
    if (h2(f, 170 + i) < 0.25) { V.strokeStyle = 'rgba(18,12,8,0.6)'; V.lineWidth = 1.3; V.beginPath(); V.moveTo(x, y); V.quadraticCurveTo(x + 20, y - 16, x + 34 * h2(f, 180 + i), y + 26); V.stroke(); }
  }
  V.drawImage(FILM.vig, 0, 0);
  V.drawImage(FILM.mask, 0, 0);
}
