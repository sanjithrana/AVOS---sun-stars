'use strict';
// X-ray film core: maths, easing, keyframe tracks, canvases, glow-shell drawing, gears, springs.
const W = 1080, H = 1920, TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eIn = (t) => { t = clamp(t); return t * t * t; };
const eInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = (t, c1 = 1.7) => { t = clamp(t); const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const eElastic = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 8 - 0.75) * TAU / 3) + 1);
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const bump = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
// integral of a 0->1 linear ramp between a and b (for gear angles that speed up, pure in t)
const rampInt = (t, a, b) => (t <= a ? 0 : t >= b ? t - (a + b) / 2 : (t - a) * (t - a) / (2 * (b - a)));
const EASE = { lin: (x) => x, io: eInOut, out: eOut, in: eIn, back: (x) => eBack(x), el: eElastic, sm: (x) => x * x * (3 - 2 * x) };
// keyframe track: keys [[t, value, easeName(for the segment that ENDS here)], ...]; value may be number or array
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const k0 = keys[i - 1], k1 = keys[i];
    if (t <= k1[0]) {
      const u = (EASE[k1[2] || 'io'])(inv(k0[0], k1[0], t));
      if (Array.isArray(k0[1])) return k0[1].map((v, j) => lerp(v, k1[1][j], u));
      return lerp(k0[1], k1[1], u);
    }
  }
  return keys[keys.length - 1][1];
}
const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
function ik(sx, sy, tx, ty, l1, l2, bend = 1) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const m = l1 + l2 - 0.5;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  d = Math.max(d, Math.abs(l1 - l2) + 0.5);
  const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { ex: sx + Math.cos(a + k * bend) * l1, ey: sy + Math.sin(a + k * bend) * l1, hx: sx + dx, hy: sy + dy };
}

// ---- colours (r,g,b)
const COL = {
  amber: [255, 132, 38], amberHot: [255, 214, 140], cyan: [40, 214, 255], green: [70, 255, 140], blue: [70, 110, 255],
  white: [220, 244, 255], pink: [255, 96, 170], red: [255, 54, 40], yellow: [255, 230, 90], mouse: [130, 215, 255],
};
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a)})`;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---- canvases
function mkCanvas(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const cvX = document.getElementById('c');
const X = cvX.getContext('2d');
const cS = mkCanvas(), S = cS.getContext('2d');      // scene (additive light)
const cM = mkCanvas(), M = cM.getContext('2d');      // mechanism layer (masked by scan)
const cB1 = mkCanvas(W / 4, H / 4), B1 = cB1.getContext('2d');
const cB2 = mkCanvas(W / 8, H / 8), B2 = cB2.getContext('2d');

// ---- paths
const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, Math.max(0.1, r), 0, TAU); return p; };
const ell = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r, 0, TAU); return p; };
const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
function poly(pts, closed = true) { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); if (closed) p.closePath(); return p; }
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
// capsule between two points with radii r1, r2 (tapered limb)
function capsule(x1, y1, x2, y2, r1, r2) {
  const a = Math.atan2(y2 - y1, x2 - x1), p = new Path2D();
  p.arc(x1, y1, r1, a + PI / 2, a - PI / 2);
  p.arc(x2, y2, r2, a - PI / 2, a + PI / 2);
  p.closePath(); return p;
}
// tapered ribbon along a polyline
function ribbon(pts, w0, w1) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const hw = lerp(w0, w1, i / (n - 1)) / 2;
    L.push([pts[i][0] - ty * hw, pts[i][1] + tx * hw]); R.unshift([pts[i][0] + ty * hw, pts[i][1] - tx * hw]);
  }
  const e = pts[n - 1], hw = w1 / 2;
  return smoothP(L.concat([[e[0] + (e[0] - pts[n - 2][0]) * hw / 30, e[1] + (e[1] - pts[n - 2][1]) * hw / 30]], R), true);
}

// ---- the X-ray look: a soft see-through volume. Faint core, brighter towards the edge (inner rim
// falloff by stacked strokes inside a clip), and a crisp hot outline. Everything adds (lighter).
let LW = 1;   // line-weight factor so zoomed shots do not blow out
function shell(g, p, col, a = 1, rim = 14, o = {}) {
  if (a <= 0.003) return;
  rim *= LW;
  const fillA = o.fill === undefined ? 0.07 : o.fill;
  g.save();
  g.clip(p);
  g.fillStyle = rgba(col, fillA * a); g.fill(p);
  const L = o.small ? [[rim * 1.6, 0.1], [rim * 0.6, 0.2]] : [[rim * 5, 0.05], [rim * 3, 0.07], [rim * 1.8, 0.1], [rim, 0.15], [rim * 0.45, 0.22]];
  for (const [w, al] of L) { g.lineWidth = w * 2; g.strokeStyle = rgba(col, al * a); g.stroke(p); }
  g.restore();
  const lw = o.lw === undefined ? Math.max(1 * LW, rim * 0.22) : o.lw * LW;
  g.lineWidth = lw * 2.6; g.strokeStyle = rgba(col, 0.28 * a); g.stroke(p);
  g.lineWidth = lw; g.strokeStyle = rgba(mix(col, [255, 255, 255], 0.45), 0.85 * a); g.stroke(p);
}
// glowing line (inner parts)
function gline(g, p, col, w, a = 1) {
  if (a <= 0.003) return;
  w *= LW;
  g.lineWidth = w * 3.2; g.strokeStyle = rgba(col, 0.16 * a); g.stroke(p);
  g.lineWidth = w; g.strokeStyle = rgba(col, 0.75 * a); g.stroke(p);
  g.lineWidth = Math.max(0.6, w * 0.35); g.strokeStyle = rgba(mix(col, [255, 255, 255], 0.6), 0.8 * a); g.stroke(p);
}
function gfill(g, p, col, a) { g.fillStyle = rgba(col, a); g.fill(p); }
function seg(x1, y1, x2, y2) { const p = new Path2D(); p.moveTo(x1, y1); p.lineTo(x2, y2); return p; }
function lineP(pts) { return poly(pts, false); }
function dot(g, x, y, r, col, a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(mix(col, [255, 255, 255], 0.7), a)); gr.addColorStop(0.35, rgba(col, a * 0.6)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---- a real toothed gear (n teeth, pitch radius r), angle a; meshing helper below
function gearPath(n, r, depth) {
  const p = new Path2D(), ro = r + depth * 0.5, ri = r - depth * 0.6;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, s = TAU / n;
    const pts = [[ri, a0 - s * 0.5], [ri, a0 - s * 0.27], [ro, a0 - s * 0.16], [ro, a0 + s * 0.16], [ri, a0 + s * 0.27]];
    for (let j = 0; j < pts.length; j++) { const [rad, an] = pts[j]; const x = Math.cos(an) * rad, y = Math.sin(an) * rad; if (i === 0 && j === 0) p.moveTo(x, y); else p.lineTo(x, y); }
  }
  p.closePath(); return p;
}
const gearCache = {};
function gearShape(n, r, depth) { const k = n + '|' + r + '|' + depth; return gearCache[k] || (gearCache[k] = gearPath(n, r, depth)); }
// angle of gear 2 that meshes with gear 1 (n1 at angle a1), gear 2 centre lying in direction th from gear 1
const meshAngle = (a1, n1, n2, th) => th + PI - PI / n2 - (a1 - th) * n1 / n2;
function drawGear(g, x, y, n, r, a, col, al = 1, spokes = 4) {
  const depth = Math.max(5, r * 0.18);
  g.save(); g.translate(x, y); g.rotate(a);
  const p = gearShape(n, r, depth);
  g.fillStyle = rgba(col, 0.1 * al); g.fill(p);
  gline(g, p, col, Math.max(1.4, r * 0.045), al);
  const hub = new Path2D(); hub.arc(0, 0, r * 0.62, 0, TAU); hub.moveTo(r * 0.22, 0); hub.arc(0, 0, r * 0.22, 0, TAU);
  gline(g, hub, col, Math.max(1, r * 0.03), al * 0.8);
  const sp = new Path2D();
  for (let i = 0; i < spokes; i++) { const an = i / spokes * TAU; sp.moveTo(Math.cos(an) * r * 0.22, Math.sin(an) * r * 0.22); sp.lineTo(Math.cos(an) * r * 0.62, Math.sin(an) * r * 0.62); }
  gline(g, sp, col, Math.max(1, r * 0.05), al * 0.7);
  dot(g, 0, 0, r * 0.3, col, 0.35 * al);
  g.restore();
}
// coil spring from A to B (k coils, radius w)
function springPath(ax, ay, bx, by, k, w) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, p = new Path2D();
  const N = k * 16;
  for (let i = 0; i <= N; i++) {
    const u = i / N, s = Math.sin(u * k * TAU) * w * (i < 6 || i > N - 6 ? 0.3 : 1);
    const x = ax + dx * u - uy * s, y = ay + dy * u + ux * s;
    if (i) p.lineTo(x, y); else p.moveTo(x, y);
  }
  return p;
}
function bezPts(p0, p1, p2, p3, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}
function along(pts, u) {
  const n = pts.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
}

// ---- static textures
const BG = (() => {
  const c = mkCanvas(), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#03060d'); gr.addColorStop(0.45, '#071326'); gr.addColorStop(0.62, '#081629'); gr.addColorStop(1, '#03060c');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const rg = g.createRadialGradient(540, 950, 80, 540, 950, 820);
  rg.addColorStop(0, 'rgba(30,70,130,0.22)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  return c;
})();
const VIG = (() => {
  const c = mkCanvas(), g = c.getContext('2d');
  const rg = g.createRadialGradient(540, 960, 500, 540, 960, 1250);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,0.13)';
  for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.4);
  return c;
})();
const GRAIN = [0, 1, 2, 3].map((k) => {
  const c = mkCanvas(540, 960), g = c.getContext('2d'), im = g.createImageData(540, 960), d = im.data, r = rng(777 + k * 31);
  for (let i = 0; i < 540 * 960; i++) { const v = 128 + (r() + r() + r() - 1.5) * 120; d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v + 6; d[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
});
