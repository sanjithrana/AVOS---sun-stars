'use strict';
// Collage core: maths, code-made paper textures (halftone photo, newsprint, kraft, graph...), torn / cut pieces with shadows.
const W = 1080, H = 1920, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eBack = (t, c1 = 1.9) => { t = clamp(t); const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const h2 = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const n1 = (x, sd) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h2(i, sd), h2(i + 1, sd), u); };
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
const V = document.getElementById('c').getContext('2d');
function pathOf(P, closed = true) { const p = new Path2D(); p.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) p.lineTo(P[i][0], P[i][1]); if (closed) p.closePath(); return p; }

const COL = { mag: '#e0358a', yel: '#f6c928', cyan: '#28b6d8', red: '#d93a2b', teal: '#1f8f84', org: '#f08a24', navy: '#232b5c', pink: '#f3a4b5', cream: '#f3ecd9', white: '#f8f5ec', black: '#1d1b22', kraft: '#b98c58', green: '#5d9a4a' };

// ---------- textures: each paints the rect (0,0,w,h) of ctx x
function speckle(x, w, h, seed, n, dark = 'rgba(40,30,20,0.10)', light = 'rgba(255,255,255,0.14)') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { x.fillStyle = r() < 0.5 ? dark : light; const s = 0.6 + r() * 1.6; x.fillRect(r() * w, r() * h, s, s); }
  x.lineWidth = 0.8;
  for (let i = 0; i < n / 14; i++) { x.strokeStyle = r() < 0.5 ? dark : light; const px = r() * w, py = r() * h, a = r() * TAU, l = 5 + r() * 16; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
}
// duotone "magazine photo": gradient ground + halftone dots whose size follows a blotchy field
function texHalf(x, w, h, seed, c0, c1, cd, pitch = 10, o = {}) {
  const r = rng(seed), g = x.createLinearGradient(0, 0, o.gx ?? w * 0.3, h);
  g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const blobs = []; for (let i = 0; i < (o.blobs ?? 6); i++) blobs.push([r() * w, r() * h, (0.18 + r() * 0.35) * Math.max(w, h), r() < 0.65 ? 1 : -0.8]);
  const base = o.base ?? 0.25, field = o.field || ((px, py) => { let f = base + (o.grad ?? 0.35) * (py / h); for (const b of blobs) { const d = ((px - b[0]) ** 2 + (py - b[1]) ** 2) / (b[2] * b[2]); f += b[3] * 0.6 * Math.exp(-d * 3); } return f; });
  const ang = o.ang ?? 0.5, ca = Math.cos(ang), sa = Math.sin(ang), R = Math.hypot(w, h) / 2 + pitch;
  x.fillStyle = cd; x.beginPath();
  for (let u = -R; u <= R; u += pitch) for (let v = -R; v <= R; v += pitch) {
    const px = w / 2 + u * ca - v * sa, py = h / 2 + u * sa + v * ca;
    if (px < -pitch || px > w + pitch || py < -pitch || py > h + pitch) continue;
    const rad = Math.sqrt(clamp(field(px, py))) * pitch * 0.7; if (rad < 0.45) continue;
    x.moveTo(px + rad, py); x.arc(px, py, rad, 0, TAU);
  }
  x.fill(); speckle(x, w, h, seed + 1, w * h / 900);
}
function texNews(x, w, h, seed, o = {}) {
  const r = rng(seed); x.fillStyle = o.bg || '#e7e1d1'; x.fillRect(0, 0, w, h);
  const ink = o.ink || 'rgba(58,54,50,0.82)', cw = o.cw || 62, gap = 9, lh = o.lh || 5.5;
  x.save(); x.rotate(o.rot || 0);
  for (let cx = -40 + r() * 10; cx < w + 60; cx += cw + gap) {
    let y = -30 + r() * 20;
    while (y < h + 40) {
      const k = r();
      if (k < 0.1) { x.fillStyle = ink; x.fillRect(cx, y + 3, cw * (0.6 + r() * 0.4), 9); y += 18; if (r() < 0.5) { x.fillRect(cx, y, cw * (0.4 + r() * 0.5), 9); y += 16; } }
      else if (k < 0.16) { const ph = 36 + r() * 30; x.save(); x.translate(cx, y + 2); x.beginPath(); x.rect(0, 0, cw, ph); x.clip(); texHalf(x, cw, ph, seed + Math.floor(y) + Math.floor(cx), '#d9d3c4', '#bcb6a8', '#3b3834', 4, { blobs: 3, base: 0.3 }); x.restore(); y += ph + 8; }
      else { const n = 4 + Math.floor(r() * 9); x.fillStyle = ink; for (let i = 0; i < n; i++) { let lx = cx; const end = cx + cw * (i === n - 1 ? 0.3 + r() * 0.6 : 1); while (lx < end - 4) { const ww = Math.min(end - lx, 5 + r() * 16); x.fillRect(lx, y, ww, 2.2); lx += ww + 3; } y += lh; } y += 6; }
    }
    x.fillStyle = 'rgba(58,54,50,0.25)'; x.fillRect(cx + cw + gap / 2 - 0.5, -40, 1, h + 80);
  }
  x.restore(); speckle(x, w, h, seed + 2, w * h / 700);
}
function texKraft(x, w, h, seed, col = COL.kraft) {
  const r = rng(seed); x.fillStyle = col; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 500; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(90,55,20,0.10)' : 'rgba(255,235,200,0.10)'; x.lineWidth = 0.6 + r() * 1.2; const px = r() * w, py = r() * h, l = 10 + r() * 60; x.beginPath(); x.moveTo(px, py); x.lineTo(px + l, py + (r() - 0.5) * 5); x.stroke(); }
  speckle(x, w, h, seed + 3, w * h / 400, 'rgba(70,40,10,0.16)', 'rgba(255,240,210,0.16)');
}
function texGraph(x, w, h, seed, o = {}) {
  x.fillStyle = o.bg || '#eef2e6'; x.fillRect(0, 0, w, h); const s = o.s || 18;
  x.save(); x.rotate(o.rot || 0.02);
  for (let i = -10, gx = -60; gx < w + 60; gx += s, i++) { x.fillStyle = o.ink || 'rgba(40,130,170,0.5)'; x.fillRect(gx, -60, i % 5 === 0 ? 2 : 1, h + 120); }
  for (let i = -10, gy = -60; gy < h + 60; gy += s, i++) { x.fillRect(-60, gy, w + 120, i % 5 === 0 ? 2 : 1); }
  x.restore(); speckle(x, w, h, seed, w * h / 900);
}
function texStripe(x, w, h, seed, c0, c1, sw = 22, ang = -0.5) {
  x.fillStyle = c0; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, h / 2); x.rotate(ang); x.fillStyle = c1; const R = Math.hypot(w, h);
  for (let y = -R; y < R; y += sw * 2) x.fillRect(-R, y, R * 2, sw); x.restore(); speckle(x, w, h, seed, w * h / 600);
}
function texSolid(x, w, h, seed, col) { x.fillStyle = col; x.fillRect(0, 0, w, h); speckle(x, w, h, seed, w * h / 350); }
function texDots(x, w, h, seed, c0, c1, pitch = 34, rad = 10) {
  x.fillStyle = c0; x.fillRect(0, 0, w, h); x.fillStyle = c1; x.beginPath();
  for (let j = 0, y = 0; y < h + pitch; y += pitch * 0.86, j++) for (let px = (j % 2) * pitch / 2; px < w + pitch; px += pitch) { x.moveTo(px + rad, y); x.arc(px, y, rad, 0, TAU); }
  x.fill(); speckle(x, w, h, seed, w * h / 600);
}
// little pasted paper windows
function windows(x, w, h, seed, col, o = {}) {
  const r = rng(seed), cols = o.cols || Math.max(2, Math.floor(w / 62)), ww = o.ww || 26, wh = o.wh || 36, top = o.top ?? 70, gy = o.gy || 74;
  for (let j = 0; top + j * gy < h - 50; j++) for (let i = 0; i < cols; i++) {
    if (r() < (o.skip ?? 0.18)) continue;
    const cx = (i + 0.5) * w / cols + (r() - 0.5) * 8, cy = top + j * gy + (r() - 0.5) * 8;
    x.save(); x.translate(cx, cy); x.rotate((r() - 0.5) * 0.16);
    x.fillStyle = 'rgba(20,10,0,0.35)'; x.fillRect(-ww / 2 + 2, -wh / 2 + 3, ww, wh);
    x.fillStyle = Array.isArray(col) ? col[Math.floor(r() * col.length)] : col; x.fillRect(-ww / 2, -wh / 2, ww, wh); x.restore();
  }
}

// ---------- torn and cut edges
function roughen(P, seed, amp = 3.5, step = 6) {
  const out = [], n = P.length; let k = 0;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = Math.max(1, Math.round(L / step)), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    for (let j = 0; j < m; j++, k++) {
      const u = j / m; let d = amp * ((n1(k * 0.17, seed) - 0.5) * 2.2 + (n1(k * 0.8, seed + 1) - 0.5) * 0.9); if (j === 0) d *= 0.3;
      out.push([lerp(a[0], b[0], u) + nx * d, lerp(a[1], b[1], u) + ny * d]);
    }
  }
  return out;
}
function insetPoly(P, seed, lo, hi) {
  const n = P.length; let A = 0;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
  const sg = A > 0 ? 1 : -1, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 2 + n) % n], b = P[(i + 2) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const d = clamp(lo + (hi - lo) * (n1(i * 0.045, seed + 5) * 1.7 - 0.45) + (n1(i * 0.6, seed + 6) - 0.5) * 2.5, 0.5, hi);
    out.push([P[i][0] - (b[1] - a[1]) / l * d * sg, P[i][1] + (b[0] - a[0]) / l * d * sg]);
  }
  return out;
}
const PAD = 18;
// piece: poly in local coords (0..w, 0..h). torn -> white fibre rim; else scissor-cut
function makePiece(poly, w, h, paint, o = {}) {
  const cv = mk(w + PAD * 2, h + PAD * 2), x = cv.getContext('2d');
  x.translate(PAD, PAD);
  let inner = poly;
  if (o.torn !== false) {
    const R = roughen(poly, o.seed || 1, o.amp ?? 3.2, 6); inner = insetPoly(R, o.seed || 1, 1, o.rim ?? 10);
    x.fillStyle = '#f9f6ee'; x.fill(pathOf(R));
    x.save(); x.clip(pathOf(R)); speckle(x, w, h, (o.seed || 1) + 9, w * h / 300, 'rgba(120,110,90,0.25)', 'rgba(255,255,255,0.6)'); x.restore();
  } else if (o.margin) { x.lineJoin = 'round'; x.strokeStyle = '#f9f6ee'; x.lineWidth = o.margin * 2; x.stroke(pathOf(poly)); x.fillStyle = '#f9f6ee'; x.fill(pathOf(poly)); }
  x.save(); x.clip(pathOf(inner)); paint(x, w, h); x.restore();
  if (o.torn === false && !o.margin) { x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 1.5; x.stroke(pathOf(poly)); }
  return { cv, w, h };
}
function pathPiece(path, w, h, paint, margin = 8) {
  const cv = mk(w + PAD * 2, h + PAD * 2), x = cv.getContext('2d'); x.translate(PAD, PAD);
  x.lineJoin = 'round'; x.strokeStyle = '#f9f6ee'; x.lineWidth = margin * 2; x.stroke(path); x.fillStyle = '#f9f6ee'; x.fill(path);
  x.save(); x.clip(path); paint(x, w, h); x.restore();
  return { cv, w, h };
}
// stick a piece on the board. (x,y) = where the anchor (ax,ay in piece coords) goes
function put(P, x, y, o = {}) {
  const lift = o.lift || 0;
  V.save(); V.translate(x, y); if (o.rot) V.rotate(o.rot); if (o.sx !== undefined || o.sy !== undefined) V.scale(o.sx ?? 1, o.sy ?? 1);
  if (o.shadow !== false) { V.shadowColor = `rgba(30,18,8,${0.5 - lift * 0.14})`; V.shadowBlur = 7 + lift * 22; V.shadowOffsetX = 4 + lift * 12; V.shadowOffsetY = 6 + lift * 18; }
  V.drawImage(P.cv, -(o.ax ?? P.w / 2) - PAD, -(o.ay ?? P.h / 2) - PAD);
  V.restore();
}
function tape(x, y, len, rot, wd = 38, col = 'rgba(238,224,170,0.78)') {
  V.save(); V.translate(x, y); V.rotate(rot); V.shadowColor = 'rgba(30,18,8,0.3)'; V.shadowBlur = 4; V.shadowOffsetY = 2;
  const P = [], h = wd / 2;
  for (let i = 0; i <= 6; i++) P.push([-len / 2 + (i % 2) * 5, -h + i * wd / 6]);
  for (let i = 6; i >= 0; i--) P.push([len / 2 - (i % 2) * 5, -h + i * wd / 6]);
  V.fillStyle = col; V.fill(pathOf(P)); V.shadowColor = 'transparent';
  V.fillStyle = 'rgba(255,255,255,0.22)'; V.fillRect(-len / 2 + 8, -h + 4, len - 16, 5); V.fillStyle = 'rgba(120,90,30,0.12)'; V.fillRect(-len / 2 + 8, h - 9, len - 16, 4);
  V.restore();
}
// wax crayon: a chain of ragged dabs
function crayon(P, col, w = 10, seed = 1) {
  V.save(); V.fillStyle = col;
  let k = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 2.5));
    for (let j = 0; j < m; j++, k++) {
      if (h2(k, seed) < 0.16) continue;
      const u = j / m, px = lerp(a[0], b[0], u) + (h2(k, seed + 1) - 0.5) * w * 0.5, py = lerp(a[1], b[1], u) + (h2(k, seed + 2) - 0.5) * w * 0.5;
      V.globalAlpha = 0.35 + h2(k, seed + 3) * 0.5; V.beginPath(); V.arc(px, py, w * (0.2 + h2(k, seed + 4) * 0.34), 0, TAU); V.fill();
    }
  }
  V.restore();
}
const FIN = (() => {
  const r = rng(51), g = mk(W / 2, H / 2), x = g.getContext('2d'), im = x.createImageData(W / 2, H / 2), d = im.data;
  for (let i = 0; i < d.length / 4; i++) { const v = 128 + (r() + r() - 1) * 70; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0);
  const vig = mk(), vx = vig.getContext('2d'), gr = vx.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1200);
  gr.addColorStop(0, 'rgba(40,25,10,0)'); gr.addColorStop(1, 'rgba(40,25,10,0.42)'); vx.fillStyle = gr; vx.fillRect(0, 0, W, H);
  return { grain: g, vig };
})();
function finish(n) {
  V.setTransform(1, 0, 0, 1, 0, 0); V.globalCompositeOperation = 'overlay'; V.globalAlpha = 0.22;
  V.drawImage(FIN.grain, -(n % 3) * 37, -(n % 2) * 53, W + 120, H + 120);
  V.globalCompositeOperation = 'source-over'; V.globalAlpha = 1; V.drawImage(FIN.vig, 0, 0);
}
