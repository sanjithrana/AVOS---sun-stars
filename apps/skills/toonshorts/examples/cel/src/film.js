'use strict';
// Cel anime, 4 s: golden-hour rooftop; she notices the paper plane, reaches, catches it at (600,900) at t=2.6, smiles.
const V = document.getElementById('c').getContext('2d');
const CATCH = 2.6, HL = 27;
const gripF = (tq) => kf(tq, [[2.74, [-6, 24]], [3.27, [-44, 24], 'io']]), GRIP = [-6, 24];
function planeFly(t) {
  const u = clamp(t / CATCH), u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  return [h00 * -140 + h10 * 400 * CATCH + h01 * 600 + h11 * 150 * CATCH, h00 * 1000 + h01 * 900 + h11 * -60 * CATCH + 16 * Math.pow(Math.sin(PI * u), 2) * Math.sin(u * 7)];
}
// after the catch the plane lives in her hand
function planeHeld(tq) {
  const c = kf(tq, [[CATCH, [600, 900]], [2.74, [630, 910], 'out'], [3.27, [672, 1282], 'io'], [3.6, [669, 1294], 'io'], [4, [671, 1290], 'io']]);
  return { c, rot: kf(tq, [[CATCH, -0.08], [2.74, 0.16, 'out'], [3.27, -0.4, 'io'], [3.6, -0.46, 'io'], [4, -0.42]]), sc: kf(tq, [[CATCH, 1], [3.27, 0.9, 'io']]) };
}
const q15 = (t) => Math.floor(t * 15 + 1e-6) / 15;
function planeAt(t) { return t < CATCH ? planeFly(t) : planeHeld(q15(t)).c; }
function planeRot(t) { if (t >= CATCH) return planeHeld(q15(t)).rot; const a = planeFly(t - 0.01), b = planeFly(t + 0.01); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.8; }

function drawPlane(c, rot, sc) {
  const A = [114, 6], B = [-110, -32], Cc = [-96, 4], D = [-76, 42], E = [-66, -64];
  X.save(); X.translate(c[0], c[1]); X.rotate(rot); X.scale(sc, sc);
  part(poly([A, E, B]), '#e6def2', 3); part(poly([A, Cc, D]), '#b9b0de', 3);
  const w = poly([A, B, Cc]); part(w, '#ffffff', 3); tone(w, poly([[-120, -12], [114, 4], [114, 12], [-120, 12]]), '#ffe9c4');
  pen([[-70, -44], [10, -20]], 1.8, '#9a8fc4', { tin: 0.3, tout: 0.3 });
  X.restore();
}
function pose(tq) {
  const h = planeHeld(Math.max(CATCH, tq)), R = (p) => add(h.c, rot2([p[0] * h.sc, p[1] * h.sc], h.rot));
  const farA = kf(tq, [[0, 1.72], [1.6, 1.72], [1.9, 2.0, 'io'], [2.4, 4.4, 'io'], [CATCH, 4.28, 'io'], [2.74, 4.5, 'out'], [3.27, 3.5, 'io'], [4, 3.5]]);
  const nearA = kf(tq, [[0, 1.5], [1.9, 1.5], [2.5, 1.15, 'io'], [2.9, 1.3, 'io'], [3.35, 3.45, 'io'], [4, 3.45]]);
  const dirF = [Math.cos(farA), Math.sin(farA)], dirN = [Math.cos(nearA), Math.sin(nearA)];
  const gripW = (g, d, l) => [g[0] - d[0] * l, g[1] - d[1] * l];
  const cW = gripW(add([600, 900], rot2(GRIP, -0.08)), [Math.cos(4.28), Math.sin(4.28)], HL);
  let farW = tq >= CATCH ? gripW(R(gripF(tq)), dirF, HL)
    : kf(tq, [[0, [688, 1392]], [1.0, [684, 1388], 'io'], [1.62, [698, 1394], 'io'], [1.9, [664, 1372], 'io'], [2.4, [640, 1090], 'io'], [CATCH, cW, 'io']]);
  const nHold = gripW(R([52, 20]), [Math.cos(3.45), Math.sin(3.45)], 24);
  const nearW = kf(tq, [[0, [870, 1398]], [1.9, [872, 1396]], [2.5, [912, 1362], 'io'], [2.9, [884, 1388], 'io'], [3.35, nHold, 'io'], [4, nHold]]);
  const sway = Math.sin(tq * 1.6) * 2;
  const blink = (tq >= 0.33 && tq < 0.46) || (tq >= 3.0 && tq < 3.1);
  const eyeO = blink ? 0.05 : kf(tq, [[0, 0.82], [0.72, 0.82], [0.9, 1.3, 'out'], [1.6, 1.12, 'io'], [2.5, 1.16], [CATCH, 1.32, 'out'], [2.9, 1.05, 'io'], [3.2, 0.66, 'io'], [3.45, 0.62]]);
  const gz = kf(tq, [[0, [-0.7, 0.6]], [0.72, [-0.7, 0.6]], [0.86, [-1, -0.2], 'out'], [2.5, [-0.9, -0.7], 'io'], [2.8, [-0.8, -0.3]], [3.15, [-0.5, 1], 'io'], [4, [-0.5, 1]]]);
  const mt = tq < 0.8 ? 'neutral' : tq < 1.7 ? 'o' : tq < CATCH ? 'ah' : tq < 2.94 ? 'o' : tq < 3.46 ? 'smile' : 'happy';
  const look = kf(tq, [[0, -0.28], [0.72, -0.28], [1.0, 0.42, 'back'], [2.5, 0.72, 'io'], [2.74, 0.6, 'io'], [3.2, -0.8, 'io'], [3.44, -0.8], [3.7, 0.1, 'back'], [4, 0.06, 'io']]);
  return {
    hx: kf(tq, [[0, 0], [1.6, 0], [1.9, 7, 'io'], [CATCH, 4, 'out'], [2.86, 10, 'io'], [3.3, 0, 'io'], [4, 0]]) + sway,
    hy: kf(tq, [[0, 0], [0.72, 0], [0.86, -7, 'out'], [1.1, 0, 'io'], [1.62, 0], [1.9, 13, 'io'], [2.33, -8, 'io'], [CATCH, -30, 'out'], [2.82, -12, 'io'], [3.1, 6, 'io'], [3.4, 0, 'io'], [3.5, 0], [3.62, -8, 'out'], [3.8, 0, 'io'], [4, 0]]),
    lean: kf(tq, [[0, 0.0], [0.8, 0], [1.1, -0.03, 'out'], [1.9, 0.025, 'io'], [CATCH, -0.05, 'out'], [2.82, 0.05, 'io'], [3.2, 0, 'io'], [3.6, 0.03, 'io'], [4, 0.02, 'io']]),
    tip: kf(tq, [[0, 0], [2.2, 0], [CATCH, 1, 'out'], [2.86, 0.3, 'io'], [3.1, 0, 'io'], [3.5, 0], [3.62, 0.35, 'out'], [3.8, 0, 'io']]),
    look, headRot: look * 0.3 + kf(tq, [[0, 0], [3.44, 0], [3.7, 0.15, 'back'], [4, 0.12, 'io']]),
    eye: { o: eyeO, gx: gz[0], gy: gz[1], happy: tq >= 3.46 ? 1 : 0 },
    brow: kf(tq, [[0, 0], [0.72, 0], [0.9, 10, 'out'], [1.6, 5, 'io'], [CATCH, 11], [3.0, 3, 'io'], [3.46, 2], [3.6, 7, 'out']]),
    mouth: { type: mt, open: kf(tq, [[0.8, 0.3], [0.95, 1, 'out'], [1.7, 0.45, 'io'], [2.3, 0.5], [CATCH, 1], [2.94, 0.5]]) },
    blush: kf(tq, [[0, 0.1], [3.0, 0.2], [3.6, 1, 'io']]),
    farW, farA, farH: tq < 1.9 ? 'rest' : tq < CATCH ? 'open' : 'hold',
    nearW, nearA, nearH: tq < 3.2 ? 'rest' : 'hold',
    wt: tq, wa: 1 + 0.45 * Math.exp(-Math.pow((tq - 2.7) / 0.5, 2)), gust: Math.exp(-Math.pow((tq - 2.7) / 0.45, 2)),
    held: tq >= CATCH ? h : null,
  };
}
const SPARK = [[540, 1085, 26, 3.4], [905, 940, 20, 3.5], [612, 850, 16, 3.56], [940, 1240, 22, 3.62], [512, 1310, 15, 3.7], [840, 800, 13, 3.76], [700, 1330, 12, 3.5], [470, 960, 14, 3.82]];
function frame(t) {
  const tq = q15(t), ps = pose(tq);
  X = V; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  drawWorld(t);
  // her shadow on the roof
  X.fillStyle = '#c48a8e'; X.fill(sp([[650 + ps.hx * 0.3, 1808], [760, 1790], [900, 1812], [1090, 1858], [1100, 1906], [900, 1872], [730, 1840]]));
  girl(ps, ps.held ? () => drawPlane(ps.held.c, ps.held.rot, ps.held.sc) : null);
  if (t < CATCH) {
    const p = planeFly(t), r = planeRot(t), f = Math.floor(t * 15);
    // speed lines trailing the plane
    for (let k = 0; k < 6; k++) { const oy = (k - 2.5) * 17 + (h2(f, k) - 0.5) * 10, len = 120 + h2(k, f) * 200, x0 = p[0] - 96 - h2(f + 3, k) * 40; X.fillStyle = `rgba(255,255,255,${k % 2 ? 0.95 : 0.7})`; X.fill(poly([[x0, p[1] + oy - 2.4], [x0, p[1] + oy + 2.4], [x0 - len, p[1] + oy + 4 * Math.sin(k)]])); }
    drawPlane(p, r, 1);
  }
  // the catch: flash frame, burst, radial speed lines, ring
  const dc = t - CATCH;
  if (dc >= 0 && dc < 0.5) {
    const k = dc / 0.5, f = Math.floor(t * 15), cx = 600, cy = 905;
    X.save();
    X.globalAlpha = 1 - k;
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + h2(i, f) * 0.14, r0 = 150 + h2(f, i) * 130 + k * 220, r1 = 1500, w = 0.008 + h2(i, 7) * 0.016; X.fillStyle = '#ffffff'; X.fill(poly([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1], [cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1]])); }
    X.strokeStyle = '#ffffff'; X.lineWidth = 9 * (1 - k) + 1; X.beginPath(); X.arc(cx, cy, 40 + eOut(k) * 190, 0, TAU); X.stroke();
    X.restore();
    if (dc < 0.134) { const s = dc < 0.067 ? 1 : 0.6; X.fillStyle = '#ffffff'; X.fill(star4(cx - 16, cy, 140 * s, PI / 8, 0.2)); X.fill(star4(cx - 16, cy, 90 * s, PI / 8 + PI / 4, 0.3)); X.fillStyle = '#ffe9a6'; X.fill(star4(cx - 16, cy, 54 * s, PI / 8, 0.34)); }
    if (dc < 0.067) { X.fillStyle = 'rgba(255,255,255,0.42)'; X.fillRect(0, 0, W, H); }
  }
  // petals on the wind (always something moving across the frame)
  for (let i = 0; i < 16; i++) {
    const sp0 = 300 + h2(i, 1) * 260, x = ((h2(i, 2) * 1500 + t * sp0) % 1400) - 160, y = 500 + h2(i, 3) * 1250 + Math.sin(t * 2.2 + i * 1.7) * 40 + (x * 0.06), a = t * (3 + h2(i, 4) * 4) + i, sz = 9 + h2(i, 5) * 9;
    X.save(); X.translate(x, y); X.rotate(a); X.scale(1, 0.45 + 0.4 * Math.sin(t * 5 + i));
    const p = sp([[-sz, 0], [0, -sz * 0.55], [sz, 0], [0, sz * 0.55]]); X.fillStyle = '#ffd0d8'; X.fill(p); tone(p, poly([[-sz, 0], [sz, 0], [sz, sz], [-sz, sz]]), '#f59ab0');
    X.restore();
  }
  // sparkles in the hold
  for (let i = 0; i < SPARK.length; i++) {
    const s = SPARK[i], u = tq - s[3]; if (u < 0) continue;
    const pop = eBack(u / 0.2), tw = 0.75 + 0.25 * Math.sin(tq * 9 + i * 2.1), r = s[2] * pop * tw;
    X.fillStyle = '#ffffff'; X.fill(star4(s[0], s[1], r, 0, 0.14)); X.fillStyle = '#fff1b0'; X.fill(star4(s[0], s[1], r * 0.5, PI / 4, 0.3));
  }
  lensGlow(t);
}
window.DUR = 4; window.planeAt = planeAt; window.planeRot = planeRot;
window.seek = (t) => { frame(clamp(+t, 0, 4)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
