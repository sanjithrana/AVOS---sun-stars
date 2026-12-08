'use strict';
// Kinetic typography segment: maths, plane path, letter sprites. Pure functions of t.
const W = 1080, H = 1920, TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eIn = (t) => { t = clamp(t); return t * t * t; };
const eInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = (t, c1 = 2.2) => { t = clamp(t); const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
// damped spring 0 -> 1 with overshoot (slam and settle)
const spring = (t, w = 20, z = 6) => (t <= 0 ? 0 : 1 - Math.exp(-z * t) * Math.cos(w * t));
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const COL = { bg: '#1631c4', bgD: '#0e2196', bgL: '#2443dc', shadow: '#0a135c', white: '#fffaf0', yellow: '#ffd21a', coral: '#ff5a5f', ghost: '#2c4ada' };
const FONT = (px) => `900 ${px}px "Arial Black", "Helvetica Neue", Impact, Arial, sans-serif`;

// ---- plane path: (-140,1000) level at t=0, (1220,1000) level at t=4, ~400 px/s at both ends
function pX(t) { const u = clamp(t / 4); return -140 + 1360 * (1.176 * u - 0.529 * u * u + 0.353 * u * u * u); }
const YK = [[0, 1000], [1.0, 780], [2.0, 930], [3.0, 1035], [4, 1000]];
function pY(t) {
  t = clamp(t, 0, 4);
  let i = 0; while (i < YK.length - 2 && t > YK[i + 1][0]) i++;
  const [t0, y0] = YK[i], [t1, y1] = YK[i + 1];
  const slope = (j) => (j === 0 || j === YK.length - 1 ? 0 : (YK[j + 1][1] - YK[j - 1][1]) / (YK[j + 1][0] - YK[j - 1][0]));
  const h = t1 - t0, s = (t - t0) / h, m0 = slope(i) * h, m1 = slope(i + 1) * h;
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * m1;
}
function plane(t) {
  const x = pX(t), y = pY(t), d = 0.005;
  const dx = pX(t + d) - pX(t - d), dy = pY(t + d) - pY(t - d);
  return { x, y, rot: Math.atan2(dy, dx), vx: dx / (2 * d) };
}

// ---- letter sprites with hard shadow baked in
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
const MEAS = mkCanvas(4, 4).getContext('2d');
function measure(str, px) { MEAS.font = FONT(px); return MEAS.measureText(str); }
// returns { c, ox, oy, w, h }: draw at (x - ox, y - oy) to put the glyph's centre at (x, y)
function sprite(str, px, col, sh = 0.05, outline = 0) {
  const m = measure(str, px), asc = m.actualBoundingBoxAscent, des = m.actualBoundingBoxDescent;
  const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = asc + des, so = Math.round(px * sh);
  const pad = 8 + outline, c = mkCanvas(gw + so + pad * 2, gh + so + pad * 2), x = c.getContext('2d');
  x.font = FONT(px); x.textBaseline = 'alphabetic';
  const bx = pad + m.actualBoundingBoxLeft, by = pad + asc;
  if (so) { x.fillStyle = COL.shadow; x.fillText(str, bx + so, by + so); }
  if (outline) { x.lineJoin = 'round'; x.lineWidth = outline * 2; x.strokeStyle = COL.shadow; x.strokeText(str, bx, by); }
  x.fillStyle = col; x.fillText(str, bx, by);
  return { c, ox: pad + gw / 2, oy: pad + gh / 2, w: gw, h: gh, adv: m.width };
}
