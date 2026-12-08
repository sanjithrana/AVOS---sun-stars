'use strict';
// Pop-art film core: maths, two print plates (colour + black ink), halftone, path helpers.
const W = 1080, H = 1920, TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eIn = (t) => { t = clamp(t); return t * t * t; };
const eInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = (t, c1 = 1.9) => { t = clamp(t); const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const eElastic = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 8 - 0.75) * TAU / 3) + 1);
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const blinkAt = (t, period, off) => { const u = ((t + off) % period + period) % period; return u < 0.14 ? Math.sin(u / 0.14 * PI) : 0; };

const PAL = {
  ink: '#17131c', paper: '#fbefd0', cream: '#fff1cf', white: '#fffdf2', red: '#ee2a2e', yellow: '#ffd21f',
  cyan: '#19b4ea', sky: '#2dbdf0', pink: '#ff7fa6', green: '#17a45a', greenD: '#0c6f3b', orange: '#ff8a1c', navy: '#232a6b',
  skin: '#c9814a', skinD: '#8f5127', skinL: '#e3a877', khaki: '#d6b461', khakiD: '#a07d33', glass: '#bfeaf7',
  road: '#f4e4bd', blue: '#2a59c9', grey: '#b9b3c4',
};
const INK = PAL.ink;

function mkCanvas(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const cC = mkCanvas(), cK = mkCanvas();
const C = cC.getContext('2d'), K = cK.getContext('2d');
const patCache = {};
function pat(col, pitch, frac) {
  const key = col + '|' + pitch + '|' + frac;
  if (!patCache[key]) {
    const q = 3, s = pitch * 2 * q, c = mkCanvas(s, s), x = c.getContext('2d');
    x.fillStyle = col; const r = pitch * frac * q;
    for (const [px, py] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    const p = C.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / q)); patCache[key] = p;
  }
  return patCache[key];
}

const G = {
  lw: 1,
  begin() {
    for (const x of [C, K]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.lineJoin = 'round'; x.lineCap = 'round'; }
    C.fillStyle = PAL.paper; C.fillRect(0, 0, W, H); K.clearRect(0, 0, W, H); G.lw = 1;
  },
  save() { C.save(); K.save(); }, restore() { C.restore(); K.restore(); },
  translate(x, y) { C.translate(x, y); K.translate(x, y); },
  rotate(a) { C.rotate(a); K.rotate(a); },
  scale(x, y = x) { C.scale(x, y); K.scale(x, y); },
  at(x, y, rot, sx, sy, fn) { G.save(); G.translate(x, y); if (rot) G.rotate(rot); if (sx !== 1 || sy !== 1) G.scale(sx, sy === undefined ? sx : sy); fn(); G.restore(); },
  clip(p) { C.clip(p); K.clip(p); },
  alpha(a) { C.globalAlpha = a; K.globalAlpha = a; },
  // flat fill on the colour plate; knocks the ink plate out so things behind are hidden
  fill(p, col, rule = 'nonzero') {
    if (col === INK) { K.fillStyle = INK; K.fill(p, rule); return; }
    C.fillStyle = col; C.fill(p, rule);
    K.globalCompositeOperation = 'destination-out'; K.fillStyle = '#000'; K.fill(p, rule); K.globalCompositeOperation = 'source-over';
  },
  stroke(p, w, col) {
    w *= G.lw;
    if (!col || col === INK) { K.lineWidth = w; K.strokeStyle = INK; K.stroke(p); return; }
    C.lineWidth = w; C.strokeStyle = col; C.stroke(p);
    K.globalCompositeOperation = 'destination-out'; K.lineWidth = w; K.strokeStyle = '#000'; K.stroke(p); K.globalCompositeOperation = 'source-over';
  },
  // outlined shape; heavy > 0 makes the line fatter on the lower-right side (varied line weight)
  shape(p, col, w = 6, heavy = 0.55, rule = 'nonzero') {
    const ww = w * G.lw;
    if (heavy > 0) { K.save(); K.translate(ww * heavy * 0.55, ww * heavy * 0.8); K.lineWidth = ww; K.strokeStyle = INK; K.stroke(p); K.restore(); }
    G.fill(p, col, rule);
    K.lineWidth = ww; K.strokeStyle = INK; K.stroke(p);
  },
  // union of blobs with one outside outline (ink first, then the fills knock the inner lines out)
  cloud(circs, col, w = 5) {
    const p = new Path2D();
    for (const c of circs) { p.moveTo(c[0] + c[2], c[1]); p.arc(c[0], c[1], c[2], 0, TAU); }
    K.lineWidth = w * 2 * G.lw; K.strokeStyle = INK; K.stroke(p);
    G.fill(p, col);
  },
  tone(p, col, pitch = 8, frac = 0.42) { C.fillStyle = pat(col, pitch, frac); C.fill(p); },
  // halftone field: dot radius follows fn(x,y) in 0..1
  dots(x0, y0, x1, y1, pitch, col, fn, ang = PI / 4) {
    const ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const R = Math.hypot(x1 - x0, y1 - y0) / 2 + pitch;
    C.beginPath();
    for (let u = -R; u <= R; u += pitch) for (let v = -R; v <= R; v += pitch) {
      const x = cx + u * ca - v * sa, y = cy + u * sa + v * ca;
      if (x < x0 - pitch || x > x1 + pitch || y < y0 - pitch || y > y1 + pitch) continue;
      const r = fn(x, y) * pitch * 0.72; if (r < 0.5) continue;
      C.moveTo(x + r, y); C.arc(x, y, r, 0, TAU);
    }
    C.fillStyle = col; C.fill();
  },
  wash(col, a) {
    C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.globalAlpha = a; C.fillStyle = col; C.fillRect(0, 0, W, H); C.restore();
    K.save(); K.setTransform(1, 0, 0, 1, 0, 0); K.globalAlpha = a * 0.75; K.globalCompositeOperation = 'destination-out'; K.fillRect(0, 0, W, H); K.restore();
  },
  brush(pts, w, prof = 0, col = INK) { G.fill(ribbon(pts, w * (col === INK ? G.lw : 1), prof), col); },
};

// ---- paths
const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
const ell = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); return p; };
const rect = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
function poly(pts, closed = true) { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); if (closed) p.closePath(); return p; }
function roundPoly(pts, r0 = 8) {
  const p = new Path2D(), n = pts.length, a = pts[n - 1], b = pts[0];
  p.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  for (let i = 0; i < n; i++) { const c = pts[i], d = pts[(i + 1) % n]; p.arcTo(c[0], c[1], d[0], d[1], c[2] === undefined ? r0 : c[2]); }
  p.closePath(); return p;
}
function smoothP(pts, closed = true) {
  const p = new Path2D(), n = pts.length, g = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  p.moveTo(pts[0][0], pts[0][1]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) p.closePath(); return p;
}
function crSample(pts, per = 8) {
  const n = pts.length, out = [], g = (i) => pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  out.push(pts[n - 1]); return out;
}
// tapered brush line. prof 0: thin-fat-thin, 1: fat -> thin, 2: thin -> fat, 3: even
function ribbon(pts, w, prof = 0) {
  const s = pts.length === 2 ? [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]] : crSample(pts, 7);
  const n = s.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const u = i / (n - 1);
    const k = prof === 0 ? Math.pow(Math.sin(PI * u), 0.55) : prof === 1 ? 1 - u * 0.94 : prof === 2 ? 0.06 + u * 0.94 : 1;
    const hw = w * 0.5 * Math.max(k, 0.08);
    L.push([s[i][0] - ty * hw, s[i][1] + tx * hw]); R.unshift([s[i][0] + ty * hw, s[i][1] - tx * hw]);
  }
  return poly(L.concat(R));
}
function star(cx, cy, n, r0, r1, seed = 0, rot = 0, jit = 0.18) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + i / (n * 2) * TAU + (hash(seed + i * 3.1) - 0.5) * jit * (TAU / n);
    const r = (i % 2 ? r0 : r1) * (1 + (hash(seed + i * 7.7) - 0.5) * jit * 1.6);
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return poly(pts);
}
const mirror = (pts) => pts.concat(pts.slice().reverse().filter((p) => p[0] !== 0).map((p) => [-p[0], p[1]]));
// two-bone arm: returns elbow
function ik(sx, sy, tx, ty, l1, l2, bend = 1) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const m = l1 + l2 - 0.5;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { ex: sx + Math.cos(a + k * bend) * l1, ey: sy + Math.sin(a + k * bend) * l1, hx: sx + dx, hy: sy + dy };
}

// paper: grain + fibres, multiplied over everything
const PAPER = (() => {
  const c = mkCanvas(), x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data, r = rng(4242);
  for (let i = 0; i < W * H; i++) { const v = 236 + r() * 19; d[i * 4] = v; d[i * 4 + 1] = v - 1; d[i * 4 + 2] = v - 5; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0);
  x.strokeStyle = 'rgba(120,95,60,0.10)'; x.lineWidth = 1;
  for (let i = 0; i < 900; i++) { const px = r() * W, py = r() * H, a = r() * TAU, l = 6 + r() * 22; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + r() * 6, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  x.fillStyle = 'rgba(90,70,40,0.10)';
  for (let i = 0; i < 500; i++) { x.beginPath(); x.arc(r() * W, r() * H, 0.6 + r() * 1.4, 0, TAU); x.fill(); }
  return c;
})();
function present(X, mx = 3, my = 2) {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1;
  X.drawImage(cC, 0, 0); X.drawImage(cC, mx, my); X.drawImage(cK, 0, 0);
  X.globalCompositeOperation = 'multiply'; X.drawImage(PAPER, 0, 0); X.globalCompositeOperation = 'source-over';
}
