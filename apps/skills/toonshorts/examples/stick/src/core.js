'use strict';
// Shared maths + drawing helpers for the stick-figure explainer segment. Pure functions of t.
const W = 1080, H = 1920, TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eIn = (t) => { t = clamp(t); return t * t * t; };
const eInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = (t, c1 = 1.7) => { t = clamp(t); const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const blinkAt = (t, period, off) => { const u = ((t + off) % period + period) % period; return u < 0.13 ? Math.sin(u / 0.13 * PI) : 0; };

const COL = {
  bg: '#f6f1e6', bg2: '#efe8da', floor: '#ebe3d3', ink: '#1d1b1a', acc: '#ff7a1c', accL: '#ffd2a8', accD: '#d9560a',
  grey: '#d9d0bf', greyD: '#b9ae9a', white: '#fffdf8', sky: '#fff3e4',
};

// keyframe track: keys = [[t, value], ...], eased in-out between keys (or custom ease per key: [t, v, ease])
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1, ez] = keys[i];
      const k = (ez || eInOut)(inv(t0, t1, t));
      return Array.isArray(v0) ? v0.map((a, j) => lerp(a, v1[j], k)) : lerp(v0, v1, k);
    }
  }
  return keys[keys.length - 1][1];
}

// two-bone IK: returns elbow/knee point. bend = +1 / -1 picks the side.
function ik(sx, sy, tx, ty, l1, l2, bend = 1) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const m = l1 + l2 - 0.5;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  d = Math.max(d, 1);
  const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { ex: sx + Math.cos(a + k * bend) * l1, ey: sy + Math.sin(a + k * bend) * l1, hx: sx + dx, hy: sy + dy };
}

// ---- the room is drawn 1.45x bigger: room coords -> screen = room * S + (TX, TY). Floor line room y 1400 -> screen 1500.
const S = 1.45, TX = 360 - 300 * S, TY = 1500 - 1400 * S;
const toScreen = (x, y) => [x * S + TX, y * S + TY];
const toRoom = (x, y) => [(x - TX) / S, (y - TY) / S];
// ---- the plane path in SCREEN coords (centre of plane). Released at t=1.6 at (360,775) (= room (300,900), the hand);
// at t=4 exactly (1220,1000), level, 400 px/s.
const T_REL = 1.6, T_END = 4;
function planeAt(t) {
  const u = inv(T_REL, T_END, t);
  const f = 1.3 * u - 0.716 * u * u + 0.416 * u * u * u;
  const h = -3 * u + 9 * u * u - 5 * u * u * u;                 // little climb, then settles to +1, level at u=1
  const x = 360 + 860 * f;
  const y = 775 + 225 * h - 60 * Math.sin(PI * u) * (1 - u) * (1 - u);
  return { x, y };
}
function planeState(t) {
  const p = planeAt(t), q = planeAt(t + 0.01), m = planeAt(t - 0.01);
  return { x: p.x, y: p.y, rot: Math.atan2(q.y - m.y, q.x - m.x), vx: (q.x - m.x) / 0.02 };
}

// ---- small path helpers
const P = () => new Path2D();
function rrect(x, y, w, h, r) { const p = P(); p.roundRect(x, y, w, h, r); return p; }
function line(X, pts, w, col = COL.ink) {
  X.beginPath(); X.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) X.lineTo(pts[i][0], pts[i][1]);
  X.lineWidth = w; X.strokeStyle = col; X.stroke();
}
function curve(X, pts, w, col = COL.ink) { // smooth open curve through points
  X.beginPath(); X.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; X.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
  const l = pts[pts.length - 1]; X.lineTo(l[0], l[1]);
  X.lineWidth = w; X.strokeStyle = col; X.stroke();
}
function disc(X, x, y, r, col) { X.beginPath(); X.arc(x, y, r, 0, TAU); X.fillStyle = col; X.fill(); }
function ring(X, x, y, r, w, col = COL.ink, fill) { X.beginPath(); X.arc(x, y, r, 0, TAU); if (fill) { X.fillStyle = fill; X.fill(); } X.lineWidth = w; X.strokeStyle = col; X.stroke(); }
function shape(X, path, fill, w = 7, col = COL.ink) { if (fill) { X.fillStyle = fill; X.fill(path); } if (w) { X.lineWidth = w; X.strokeStyle = col; X.stroke(path); } }
function poly(pts) { const p = P(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); return p; }
