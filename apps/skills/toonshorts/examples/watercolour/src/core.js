'use strict';
// Watercolour core: cold-press paper, the wash engine (deformed polygon stacking, pigment rim, granulation,
// dry-brush, blooms) and a loose ink line. Everything is seeded; nothing depends on wall-clock time.
const W = 1080, H = 1920, PI = Math.PI, TAU = PI * 2, PAD = 64;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const h2 = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const n1 = (x, sd = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h2(i, sd), h2(i + 1, sd), u); };
const rng = (seed) => { let s = (seed * 2654435761) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const gauss = (r) => (r() + r() + r() + r() - 2) * 1.2;
const LAT = (() => { const r = rng(4242), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
function vn(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const ox = s * 37, oy = s * 91;
  const a = LAT[((xi + ox) & 255) + (((yi + oy) & 255) << 8)], b = LAT[((xi + 1 + ox) & 255) + (((yi + oy) & 255) << 8)];
  const c = LAT[((xi + ox) & 255) + (((yi + 1 + oy) & 255) << 8)], d = LAT[((xi + 1 + ox) & 255) + (((yi + 1 + oy) & 255) << 8)];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct = 4, s = 0) { let a = 0.5, f = 1, sum = 0, n = 0; for (let i = 0; i < oct; i++) { sum += a * vn(x * f, y * f, s + i * 7); n += a; a *= 0.5; f *= 2.03; } return sum / n; }
function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------- paper + pigment textures
const PAPER = mk(), GRAN = mk(), DRY = mk(), DRYH = mk(), SPECK = mk();
(() => {
  const hg = new Float32Array(W * H), r = rng(77);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) hg[i] = 0.5 * vn(x / 2.6, y / 2.6, 1) + 0.33 * vn(x / 6, y / 6, 2) + 0.17 * vn(x / 16, y / 16, 3);
  const P = PAPER.getContext('2d'), pim = P.createImageData(W, H), pd = pim.data;
  const gim = P.createImageData(W, H), gd = gim.data, dim = P.createImageData(W, H), dd = dim.data;
  const him = P.createImageData(W, H), hd = him.data, sim = P.createImageData(W, H), sd = sim.data;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const x1 = Math.min(W - 1, x + 1), y1 = Math.min(H - 1, y + 1), x0 = Math.max(0, x - 1), y0 = Math.max(0, y - 1);
    const e = hg[y1 * W + x1] - hg[y0 * W + x0];
    const s = 1 + e * 0.24 + (vn(x / 260, y / 260, 5) - 0.5) * 0.035 + (r() - 0.5) * 0.02;
    pd[i * 4] = clamp(246 * s, 0, 255); pd[i * 4 + 1] = clamp(242 * s, 0, 255); pd[i * 4 + 2] = clamp(231 * s, 0, 255); pd[i * 4 + 3] = 255;
    gd[i * 4 + 3] = clamp((hg[i] - 0.5) * 3.4) * 255;
    dd[i * 4 + 3] = smooth(0.43, 0.57, 0.6 * vn(x / 4.2, y / 4.2, 7) + 0.4 * vn(x / 11, y / 11, 8)) * 255;
    hd[i * 4 + 3] = smooth(0.5, 0.63, 0.5 * vn(x / 70, y / 2.4, 9) + 0.3 * vn(x / 24, y / 5, 10) + 0.2 * hg[i]) * 255;
    sd[i * 4 + 3] = hg[i] < 0.36 && r() < 0.5 ? clamp((0.36 - hg[i]) * 7) * 255 * r() : 0;
  }
  P.putImageData(pim, 0, 0); GRAN.getContext('2d').putImageData(gim, 0, 0); DRY.getContext('2d').putImageData(dim, 0, 0);
  DRYH.getContext('2d').putImageData(him, 0, 0); SPECK.getContext('2d').putImageData(sim, 0, 0);
})();

// ---------- geometry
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
  if (!closed) out.push(P[n - 1].slice());
  return out;
}
function blob(cx, cy, rx, ry, seed = 1, n = 10, irr = 0.3, rot = 0) {
  const r = rng(seed), P = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + (r() - 0.5) * 2 * irr, x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; P.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return P;
}
// tapered ribbon polygon along a centre line
function ribbon(P, w0, w1 = w0, sp = true) {
  const s = sp ? spline(P, false, 6) : P, n = s.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, hw = lerp(w0, w1, i / (n - 1)) / 2;
    L.push([s[i][0] + nx * hw, s[i][1] + ny * hw]); R.unshift([s[i][0] - nx * hw, s[i][1] - ny * hw]);
  }
  return L.concat(R);
}
// midpoint displacement of a closed polygon; each point carries its own "wetness" (how far it may run)
function deform(P, depth, vr, r, jit = 0, cap = 70) {
  for (let d = 0; d < depth; d++) {
    const n = P.length, Q = new Array(n * 2);
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const v = (a[2] + b[2]) * 0.5, ang = r() * TAU, m = Math.abs(gauss(r)) * (Math.min(len, cap) * vr * v + jit);
      Q[i * 2] = a; Q[i * 2 + 1] = [(a[0] + b[0]) / 2 + Math.cos(ang) * m, (a[1] + b[1]) / 2 + Math.sin(ang) * m, v * (0.7 + r() * 0.6)];
    }
    P = Q; jit *= 0.55;
  }
  return P;
}
function tracePoly(x, P) { x.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) x.lineTo(P[i][0], P[i][1]); x.closePath(); }

// ---------- the wash
const cT = mk(W + PAD * 2, H + PAD * 2), cM = mk(W + PAD * 2, H + PAD * 2), cR = mk(W + PAD * 2, H + PAD * 2);
const tx = cT.getContext('2d'), mx = cM.getContext('2d'), rx = cR.getContext('2d');
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mixc = (a, b, t) => [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
function wash(dst, polys, col, o = {}) {
  if (typeof polys[0][0] === 'number') polys = [polys];
  const r = rng(o.seed || 1), n = o.n || 22, op = o.op ?? 0.5, a = 1 - Math.pow(1 - op, 1 / n);
  tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over'; tx.filter = 'none';
  tx.clearRect(0, 0, cT.width, cT.height); tx.translate(PAD, PAD);
  const bases = polys.map((P) => deform(P.map((p) => [p[0], p[1], 0.45 + r() * 1.1]), o.d0 ?? 2, o.v0 ?? 0.1, r, o.j0 ?? 0));
  if (o.blur) tx.filter = `blur(${o.blur}px)`;
  tx.fillStyle = rgb(col, a);
  for (let l = 0; l < n; l++) { tx.beginPath(); for (const b of bases) tracePoly(tx, deform(b, o.d1 ?? 3, o.v1 ?? 0.16, r, o.j1 ?? 0)); tx.fill(); }
  // wet-in-wet charges of a second pigment, only where the wash is
  if (o.charge) {
    tx.globalCompositeOperation = 'source-atop';
    for (const c of o.charge) {
      tx.filter = `blur(${c.blur ?? 18}px)`; tx.fillStyle = rgb(c.col, c.a ?? 0.5);
      const b = deform(blob(c.x, c.y, c.rx, c.ry ?? c.rx, (o.seed || 1) * 13 + c.x, 9, 0.35).map((p) => [p[0], p[1], 1]), 3, 0.3, r);
      tx.beginPath(); tracePoly(tx, b); tx.fill();
    }
    tx.globalCompositeOperation = 'source-over';
  }
  tx.filter = 'none';
  // pigment pooled at the drying edge
  if (o.edge) {
    mx.setTransform(1, 0, 0, 1, 0, 0); mx.clearRect(0, 0, cM.width, cM.height); mx.translate(PAD, PAD); mx.fillStyle = '#000';
    mx.beginPath(); for (const b of bases) tracePoly(mx, deform(b, 2, (o.v1 ?? 0.16) * 0.6, r, (o.j1 ?? 0) * 0.6)); mx.fill();
    rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'source-over'; rx.filter = 'none';
    rx.clearRect(0, 0, cR.width, cR.height); rx.drawImage(cM, 0, 0);
    rx.globalCompositeOperation = 'destination-out'; rx.filter = `blur(${o.ew ?? 5}px)`; rx.drawImage(cM, 0, 0); rx.filter = 'none';
    rx.globalCompositeOperation = 'source-in'; rx.fillStyle = rgb(o.edgeCol || mixc(col, [20, 20, 40], 0.45)); rx.fillRect(0, 0, cR.width, cR.height);
    tx.setTransform(1, 0, 0, 1, 0, 0);
    let e = o.edge; while (e > 0) { tx.globalAlpha = Math.min(1, e); tx.drawImage(cR, 0, 0); e -= 1; }
    tx.globalAlpha = 1; tx.translate(PAD, PAD);
  }
  if (o.speck) { tx.globalCompositeOperation = 'source-atop'; tx.globalAlpha = o.speck * 0.45; tx.drawImage(SPECK, 0, 0); }
  tx.globalCompositeOperation = 'destination-out';
  if (o.gran) { tx.globalAlpha = o.gran * 0.7; tx.drawImage(GRAN, 0, 0); }
  if (o.dry) { tx.globalAlpha = o.dry; tx.drawImage(DRY, 0, 0); }
  if (o.dryh) { tx.globalAlpha = o.dryh; tx.drawImage(DRYH, 0, o.dryOff || 0); }
  tx.globalAlpha = 1;
  if (o.fade) { // [y0,y1]: pigment thins out to clean paper between y0 and y1 (mist)
    const g = tx.createLinearGradient(0, o.fade[0], 0, o.fade[1]); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${o.fade[2] ?? 1})`);
    tx.fillStyle = g; tx.fillRect(-PAD, Math.min(o.fade[0], o.fade[1]), W + PAD * 2, Math.abs(o.fade[1] - o.fade[0]));
    tx.fillStyle = `rgba(0,0,0,${o.fade[2] ?? 1})`;
    if (o.fade[1] > o.fade[0]) tx.fillRect(-PAD, o.fade[1], W + PAD * 2, H); else tx.fillRect(-PAD, -PAD, W + PAD * 2, o.fade[1] + PAD);
  }
  if (o.holes) for (const h of o.holes) { tx.filter = h.blur ? `blur(${h.blur}px)` : 'none'; tx.fillStyle = `rgba(0,0,0,${h.a ?? 1})`; tx.beginPath(); tracePoly(tx, deform(h.poly.map((p) => [p[0], p[1], 1]), 3, h.v ?? 0.2, r)); tx.fill(); }
  tx.filter = 'none'; tx.globalCompositeOperation = 'source-over';
  const d = dst.getContext ? dst.getContext('2d') : dst;
  d.save(); d.globalCompositeOperation = o.comp || 'multiply'; d.globalAlpha = 1; d.drawImage(cT, -PAD, -PAD); d.restore();
}
// lift pigment back to paper (soft or crisp)
function lift(d, poly, a = 0.6, blur = 0, seed = 1, v = 0.2) {
  const r = rng(seed), base = poly.map((p) => [p[0], p[1], 0.5 + r()]), n = 10, al = 1 - Math.pow(1 - a, 1 / n);
  d.save(); d.globalCompositeOperation = 'source-over'; d.filter = blur ? `blur(${blur}px)` : 'none'; d.fillStyle = `rgba(247,243,233,${al})`;
  for (let i = 0; i < n; i++) { d.beginPath(); tracePoly(d, deform(base, 3, v, r)); d.fill(); }
  d.restore();
}
// back-run / cauliflower: water pushed pigment outward, leaving a pale centre and a crinkled dark rim
function bloom(d, x, y, rad, col, seed, str = 1) {
  const r = rng(seed), base = blob(x, y, rad, rad * (0.7 + r() * 0.4), seed, 12, 0.3, r() * PI).map((p) => [p[0], p[1], 0.5 + r() * 1.2]);
  d.save(); d.globalCompositeOperation = 'source-over'; d.fillStyle = 'rgba(247,243,233,0.035)';
  for (let i = 0; i < 9; i++) { d.beginPath(); tracePoly(d, deform(base, 4, 0.34, r)); d.fill(); }
  const q = deform(base, 5, 0.36, r);
  d.globalCompositeOperation = 'multiply'; d.lineJoin = 'round';
  d.beginPath(); tracePoly(d, q); d.strokeStyle = rgb(col, 0.13 * str); d.lineWidth = 7; d.stroke();
  d.strokeStyle = rgb(col, 0.4 * str); d.lineWidth = 1.8; d.stroke();
  d.restore();
}
// loose ink line: a ribbon with pressure wobble, tapered ends, optional skips (dry pen)
function ink(d, P, o = {}) {
  const s = o.raw ? P : spline(P, false, 7), n = s.length; if (n < 2) return;
  const w = o.w ?? 2.6, sd = o.seed ?? 1, tin = o.tin ?? 0.15, tout = o.tout ?? 0.25, wob = o.wob ?? 1.2;
  let L = 0; const cum = [0]; for (let i = 1; i < n; i++) { L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); cum.push(L); }
  if (L < 1) return;
  d.fillStyle = o.col || 'rgba(34,28,34,0.86)';
  let Lp = [], Rp = [];
  const flush = () => { if (Lp.length > 1) { d.beginPath(); d.moveTo(Lp[0][0], Lp[0][1]); for (let i = 1; i < Lp.length; i++) d.lineTo(Lp[i][0], Lp[i][1]); for (let i = Rp.length - 1; i >= 0; i--) d.lineTo(Rp[i][0], Rp[i][1]); d.closePath(); d.fill(); } Lp = []; Rp = []; };
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    const u = cum[i] / L, dd = cum[i];
    if (o.skip && n1(dd / 26 + sd * 3.7, 5) < o.skip) { flush(); continue; }
    let pr = Math.min(1, tin > 0 ? u / tin : 1, tout > 0 ? (1 - u) / tout : 1); pr = 0.12 + 0.88 * Math.sin(pr * PI / 2);
    const hw = w * 0.5 * pr * (0.55 + 0.9 * n1(dd / 34 + sd * 1.3, 3)), wv = wob * (n1(dd / 48 + sd * 9.1, 1) - 0.5) * 2;
    const x = s[i][0] + nx * wv, y = s[i][1] + ny * wv;
    Lp.push([x + nx * hw, y + ny * hw]); Rp.push([x - nx * hw, y - ny * hw]);
  }
  flush();
}
