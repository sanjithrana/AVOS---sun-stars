'use strict';
// Retro anime lo-fi core: maths, seeded noise, painted-shape helpers, plane path.
const W = 1080, H = 1920, PI = Math.PI, TAU = PI * 2, MX = 80;   // MX = side margin of layer canvases (parallax room)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const h2 = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const n1 = (x, sd = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h2(i, sd), h2(i + 1, sd), u); };
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mixc(a, b, t) { const A = hex(a), B = hex(b); return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`; }
function rgba(c, a) { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }

// plane path (pixels): exact at both ends, level, 400 px/s
function planeAt(t) {
  const x = -140 + 340 * t + (120 / PI) * Math.sin(PI * t / 2);
  const s = Math.sin(PI * t / 4);
  const y = 1000 - 120 * s * s - 14 * s * s * Math.sin(TAU * t * 0.6 + 0.4);
  return [x, y];
}
function planeRot(t) { const a = planeAt(t - 0.01), b = planeAt(t + 0.01); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
// time at which the plane passes a given x (table lookup)
const PASS = []; for (let i = 0; i <= 400; i++) PASS.push(planeAt(i / 100)[0]);
function passTime(x) { if (x <= PASS[0]) return 0; for (let i = 1; i <= 400; i++) if (PASS[i] >= x) return (i - 1 + (x - PASS[i - 1]) / (PASS[i] - PASS[i - 1])) / 100; return 4; }

const PAL = {
  skyTop: '#161038', skyHi: '#221a5a', skyMid: '#22417a', skyLow: '#1f6f80', skyGlow: '#8a4a96', skyHot: '#d0608c',
  moon: '#f6eed2', moonSh: '#cfe0cc', moonSh2: '#b6d0c6',
  far: '#31407e', far2: '#3a3a86', haze: '#7a4f9a',
  mid: ['#1e2358', '#232c64', '#2a215c', '#1b3058', '#26286a'],
  near: '#141038', nearHi: '#2a2a66', ink: '#0d0926',
  amber: '#ffc56e', hot: '#fff0b8', teal: '#7fe6d6', mag: '#ff78b6', cyan: '#48ecff', neonM: '#ff3f9e', cream: '#f8efd6',
};

// ---- painted shapes: polygons whose edges wander a little, so nothing is vector-clean
let RS = rng(7);
function wobPath(ctx, P, j = 1.6) {
  ctx.beginPath();
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const ax = a[0] + (RS() - 0.5) * j, ay = a[1] + (RS() - 0.5) * j;
    if (i === 0) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.min(6, Math.floor(L / 70));
    for (let k = 1; k <= n; k++) { const u = k / (n + 1); ctx.lineTo(lerp(a[0], b[0], u) + (RS() - 0.5) * j * 1.6, lerp(a[1], b[1], u) + (RS() - 0.5) * j * 1.6); }
  }
  ctx.closePath();
}
function poly(ctx, P, fill, j) { wobPath(ctx, P, j); ctx.fillStyle = fill; ctx.fill(); }
function rect(ctx, x, y, w, h, fill, j) { poly(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, j); }
function vgrad(ctx, y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
function ell(ctx, x, y, rx, ry, fill, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
// dry-brush mottling over whatever is already painted on the canvas
function gouache(ctx, x0, y0, w, h, seed, n, amt = 0.05) {
  const R = rng(seed);
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * w, y = y0 + R() * h, L = 30 + R() * 150, a = (R() - 0.5) * 0.25, lw = 4 + R() * 16;
    ctx.strokeStyle = R() > 0.5 ? `rgba(255,255,255,${amt * (0.4 + R())})` : `rgba(8,4,40,${amt * 1.4 * (0.4 + R())})`;
    ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke();
  }
  ctx.restore();
}
function layer() { const c = mk(W + MX * 2, H), x = c.getContext('2d'); x.translate(MX, 0); x.lineJoin = 'round'; x.lineCap = 'round'; return { c, x }; }
