'use strict';
// Collage / mixed media, 4 s: a newsprint paper plane crosses a torn-paper city; pieces flip, peel and re-stick as it passes.
function planeAt(t) {
  const s2 = Math.pow(Math.sin(PI * t / 4), 2);
  return [-140 + 340 * t + (120 / PI) * Math.sin(PI * t / 2), 1000 - 100 * s2 + 10 * Math.sin(TAU * t) * s2];
}
function planeRot(t) { const a = planeAt(t - 0.01), b = planeAt(t + 0.01); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
function tAtX(x) { let a = 0, b = 4; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (planeAt(m)[0] < x) a = m; else b = m; } return a; }
const rectPoly = (w, h, r, k = 5) => [[r() * k, r() * k], [w - r() * k, r() * k], [w - r() * k, h], [r() * k, h]];

// ---------- small printed things
const STAMP = (() => {
  const w = 130, h = 160, c = mk(w, h), x = c.getContext('2d');
  x.fillStyle = '#f4ecd6'; x.fillRect(0, 0, w, h);
  x.save(); x.translate(13, 13); x.beginPath(); x.rect(0, 0, 104, 106); x.clip();
  texHalf(x, 104, 106, 77, '#f8d79a', '#ec7a55', '#27336b', 5, { blobs: 3, base: 0.1, grad: 0.5 });
  x.fillStyle = COL.yel; x.beginPath(); x.arc(70, 36, 20, 0, TAU); x.fill();
  x.fillStyle = COL.navy; x.fill(pathOf([[0, 106], [0, 70], [30, 44], [56, 76], [78, 58], [104, 84], [104, 106]])); x.restore();
  x.fillStyle = COL.navy; x.fillRect(13, 128, 40, 9); x.fillRect(13, 141, 26, 6); x.fillStyle = COL.red; x.beginPath(); x.arc(100, 136, 11, 0, TAU); x.fill();
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i <= w; i += 13) { x.beginPath(); x.arc(i, 0, 4.6, 0, TAU); x.arc(i, h, 4.6, 0, TAU); x.fill(); }
  for (let i = 0; i <= h; i += 13.3) { x.beginPath(); x.arc(0, i, 4.6, 0, TAU); x.arc(w, i, 4.6, 0, TAU); x.fill(); }
  return c;
})();
const RUBBER = (() => {
  const s = 200, c = mk(s, s), x = c.getContext('2d'), r = rng(8);
  x.translate(s / 2, s / 2); x.strokeStyle = x.fillStyle = '#c4302b';
  x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 88, 0, TAU); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 76, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, 46, 0, TAU); x.stroke();
  for (let i = 0; i < 26; i++) { if (i % 13 === 0) continue; const a = i / 26 * TAU; x.save(); x.rotate(a); x.fillRect(-4, -70, 8 + (i % 3) * 2, 18); x.restore(); }
  const st = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i / 10 * TAU, rr = i % 2 ? 15 : 36; st.push([Math.cos(a) * rr, Math.sin(a) * rr]); } x.fill(pathOf(st));
  x.fillRect(-98, -9, 30, 5); x.fillRect(68, -9, 30, 5); x.fillRect(-98, 4, 30, 5); x.fillRect(68, 4, 30, 5);
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) { x.globalAlpha = r(); x.beginPath(); x.arc((r() - 0.5) * s, (r() - 0.5) * s, 0.8 + r() * r() * 5, 0, TAU); x.fill(); }
  return c;
})();
function stampOn(x, px, py, rot) {
  x.save(); x.translate(px, py); x.rotate(rot); x.shadowColor = 'rgba(30,18,8,0.45)'; x.shadowBlur = 5; x.shadowOffsetX = 2; x.shadowOffsetY = 3;
  x.drawImage(STAMP, -65, -80); x.shadowColor = 'transparent';
  x.strokeStyle = 'rgba(25,22,28,0.75)'; x.lineWidth = 3;
  for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 20; i++) { const xx = -20 + i * 7, yy = -50 + k * 13 + Math.sin(i * 0.9) * 4; if (i) x.lineTo(xx, yy); else x.moveTo(xx, yy); } x.stroke(); }
  x.restore();
}
function rubberOn(x, px, py, rot, sc = 1) { x.save(); x.translate(px, py); x.rotate(rot); x.scale(sc, sc); x.globalAlpha = 0.85; x.globalCompositeOperation = 'multiply'; x.drawImage(RUBBER, -100, -100); x.restore(); }
function crayonX(P, col, w, seed, x) {
  x.save(); x.fillStyle = col; let k = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 2.5));
    for (let j = 0; j < m; j++, k++) { if (h2(k, seed) < 0.16) continue; const u = j / m; x.globalAlpha = 0.4 + h2(k, seed + 3) * 0.5; x.beginPath(); x.arc(lerp(a[0], b[0], u) + (h2(k, seed + 1) - 0.5) * w * 0.5, lerp(a[1], b[1], u) + (h2(k, seed + 2) - 0.5) * w * 0.5, w * (0.2 + h2(k, seed + 4) * 0.34), 0, TAU); x.fill(); }
  }
  x.restore();
}

// ---------- buildings
function roofPoly(w, h, roof, r) {
  const j = () => (r() - 0.5) * 8;
  switch (roof) {
    case 'slant': return [[j(), 46], [w + j(), 0], [w, h], [0, h]];
    case 'slant2': return [[j(), 0], [w + j(), 54], [w, h], [0, h]];
    case 'point': return [[0, 86], [w * 0.5 + j(), 0], [w, 86 + j()], [w, h], [0, h]];
    case 'step': return [[0, 58], [w * 0.28, 58 + j()], [w * 0.28, 0], [w * 0.74, j()], [w * 0.74, 34], [w, 34], [w, h], [0, h]];
    case 'saw': { const P = [[0, 50]]; for (let i = 0; i < 4; i++) { P.push([w * (i + 0.5) / 4, 0 + j()]); P.push([w * (i + 1) / 4, 50]); } P.push([w, h], [0, h]); return P; }
    default: return [[j(), j() + 6], [w + j(), j() + 6], [w, h], [0, h]];
  }
}
const BASE0 = 1510, BASE1 = 1520;
const BLD = [
  { row: 0, x: 45, w: 175, top: 775, roof: 'step', react: 'flip', torn: true,
    A: (x, w, h) => { texHalf(x, w, h, 11, COL.yel, COL.org, COL.mag, 11, { base: 0.04, grad: 0.3, blobs: 3 }); windows(x, w, h, 12, COL.navy, { top: 120 }); },
    B: (x, w, h) => { texStripe(x, w, h, 13, COL.navy, COL.cream, 20, -0.5); windows(x, w, h, 14, COL.yel, { top: 120 }); } },
  { row: 0, x: 325, w: 140, top: 650, roof: 'point', react: 'swap', torn: false,
    A: (x, w, h) => { texNews(x, w, h, 21, { rot: 0.03 }); windows(x, w, h, 22, COL.black, { top: 150, skip: 0.45, cols: 2 }); },
    B: (x, w, h) => { texHalf(x, w, h, 23, COL.cyan, COL.teal, COL.navy, 10); windows(x, w, h, 24, COL.cream, { top: 150, cols: 2 }); } },
  { row: 0, x: 570, w: 180, top: 835, roof: 'slant', react: 'peel', torn: true,
    A: (x, w, h) => { texGraph(x, w, h, 31); windows(x, w, h, 32, COL.red, { top: 110 }); },
    B: (x, w, h) => { texSolid(x, w, h, 33, COL.red); windows(x, w, h, 34, COL.cream, { top: 110 }); } },
  { row: 0, x: 795, w: 165, top: 705, roof: 'saw', react: 'flip', torn: false,
    A: (x, w, h) => { texSolid(x, w, h, 41, COL.black); windows(x, w, h, 42, [COL.yel, COL.cream, COL.pink], { top: 110 }); crayonX([[20, 86], [50, 70], [80, 88], [110, 72], [146, 88]], '#f4f0e6', 9, 3, x); },
    B: (x, w, h) => { texHalf(x, w, h, 43, COL.org, COL.yel, COL.red, 12); windows(x, w, h, 44, COL.black, { top: 110 }); } },
  { row: 1, x: -35, w: 200, top: 1010, roof: 'slant2', react: 'peel', torn: true,
    A: (x, w, h) => { texKraft(x, w, h, 51); windows(x, w, h, 52, COL.cream, { top: 120, cols: 3 }); },
    B: (x, w, h) => { texDots(x, w, h, 53, COL.pink, COL.red, 36, 11); rubberOn(x, 110, 170, -0.3, 0.9); } },
  { row: 1, x: 175, w: 215, top: 1090, roof: 'flat', react: 'flip', torn: true,
    A: (x, w, h) => { texHalf(x, w, h, 61, COL.pink, COL.cream, COL.navy, 13, { base: 0.3 }); windows(x, w, h, 62, COL.black, { top: 80, cols: 3 }); rubberOn(x, 120, 270, 0.25, 0.95); },
    B: (x, w, h) => { texNews(x, w, h, 63, { cw: 90, lh: 7.5, rot: -0.04 }); windows(x, w, h, 64, COL.red, { top: 80, cols: 3, skip: 0.4 }); } },
  { row: 1, x: 405, w: 180, top: 1040, roof: 'step', react: 'swap', torn: false,
    A: (x, w, h) => { texStripe(x, w, h, 71, COL.yel, COL.black, 24, -0.6); },
    B: (x, w, h) => { texGraph(x, w, h, 73, { bg: '#f4efd8', ink: 'rgba(210,50,40,0.5)' }); windows(x, w, h, 74, COL.navy, { top: 130 }); stampOn(x, 96, 330, 0.12); } },
  { row: 1, x: 600, w: 225, top: 1130, roof: 'point', react: 'flip', torn: true,
    A: (x, w, h) => { texSolid(x, w, h, 81, COL.teal); windows(x, w, h, 82, [COL.cream, COL.yel], { top: 150, cols: 3 }); },
    B: (x, w, h) => { texHalf(x, w, h, 83, COL.mag, COL.org, COL.navy, 12); windows(x, w, h, 84, COL.cream, { top: 150, cols: 3 }); } },
  { row: 1, x: 835, w: 270, top: 1005, roof: 'flat', react: 'peel', torn: true,
    A: (x, w, h) => { texNews(x, w, h, 91, { cw: 76, lh: 6.5 }); windows(x, w, h, 92, COL.red, { top: 90, cols: 3, skip: 0.5 }); stampOn(x, 96, 360, -0.14); },
    B: (x, w, h) => { texSolid(x, w, h, 93, COL.yel); windows(x, w, h, 94, COL.black, { top: 90, cols: 4 }); } },
];
BLD.forEach((b, i) => {
  const base = b.row ? BASE1 : BASE0, h = base - b.top, poly = roofPoly(b.w, h, b.roof, rng(100 + i));
  b.h = h; b.base = base; b.id = i + 1;
  b.pA = makePiece(poly, b.w, h, b.A, { torn: b.torn, seed: 200 + i, rim: 11 });
  b.pB = makePiece(poly, b.w, h, b.B, { torn: b.torn, seed: 300 + i, rim: 11 });
  b.t0 = tAtX(b.x + b.w / 2 - 70);
});

// ---------- other pieces
const r0 = rng(5);
const SKY = makePiece(rectPoly(1130, 1380, r0, 0), 1130, 1380, (x, w, h) => texHalf(x, w, h, 401, '#8fd0e4', '#f7e2bb', '#2a98c4', 12, { blobs: 7, base: 0.06, grad: 0.12, gx: 0 }), { seed: 3, rim: 14 });
const GRAPHS = makePiece(rectPoly(1180, 170, r0, 14), 1180, 170, (x, w, h) => texGraph(x, w, h, 402), { seed: 4, rim: 12, amp: 5 });
const HORIZ = makePiece(rectPoly(1180, 420, r0, 20), 1180, 420, (x, w, h) => texHalf(x, w, h, 403, COL.pink, COL.org, COL.mag, 14, { base: 0.1, grad: 0.5 }), { seed: 5, rim: 14, amp: 5 });
const NEWSBIT = makePiece([[0, 20], [300, 0], [330, 190], [30, 230]], 330, 230, (x, w, h) => texNews(x, w, h, 404, { rot: -0.08 }), { seed: 6, rim: 12, amp: 4 });
const GREEN = makePiece(rectPoly(1180, 130, r0, 16), 1180, 130, (x, w, h) => texHalf(x, w, h, 405, '#8fbf5a', '#4f9444', '#245a2a', 9, { base: 0.03, grad: 0.3, blobs: 4 }), { seed: 7, rim: 12, amp: 6 });
const GROUND2 = makePiece(rectPoly(1180, 300, r0, 24), 1180, 300, (x, w, h) => texKraft(x, w, h, 407, '#a87c4b'), { seed: 9, rim: 12, amp: 6 });
const GROUND = makePiece(rectPoly(1180, 520, r0, 10), 1180, 520, (x, w, h) => texKraft(x, w, h, 406), { seed: 8, rim: 14, amp: 6 });
function cloudPoly(w, h, nb) {
  const P = [], n = 40;
  for (let i = 0; i <= n; i++) { const u = i / n, a = PI + PI * u, b = 1 + 0.3 * Math.abs(Math.sin(u * nb * PI)); P.push([w / 2 + Math.cos(a) * w * 0.47, h * 0.74 + Math.sin(a) * h * 0.52 * b]); }
  P.push([w * 0.99, h * 0.9], [w * 0.92, h], [w * 0.08, h], [w * 0.01, h * 0.9]); return P;
}
const cloudPaint = (seed) => (x, w, h) => texHalf(x, w, h, seed, '#fdfcf7', '#f3f4f0', '#7fc0da', 9, { blobs: 0, field: (px, py) => (py / h - 0.5) * 1.3 });
const CLOUDA = makePiece(cloudPoly(250, 120, 3), 250, 120, cloudPaint(411), { seed: 11, rim: 6 });
const CLOUDB = makePiece(cloudPoly(230, 115, 4), 230, 115, cloudPaint(412), { seed: 12, rim: 6 });
const CLOUDC = makePiece(cloudPoly(190, 95, 3), 190, 95, cloudPaint(413), { seed: 13, rim: 6 });
const SUN = (() => {
  const s = 440, c = mk(s, s), x = c.getContext('2d'), cols = [COL.yel, COL.org, COL.red, COL.pink, COL.yel, COL.mag];
  x.translate(s / 2, s / 2);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU, len = i % 2 ? 68 : 96;
    x.save(); x.rotate(a); x.shadowColor = 'rgba(30,18,8,0.4)'; x.shadowBlur = 5; x.shadowOffsetX = 2; x.shadowOffsetY = 3;
    x.fillStyle = cols[i % cols.length]; x.fill(pathOf([[98, -24 + (i % 3) * 3], [106 + len, (i % 2 ? 5 : -4)], [98, 24]])); x.restore();
  }
  const P = []; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, rr = 110 + (h2(i, 4) - 0.5) * 5; P.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  x.save(); x.shadowColor = 'rgba(30,18,8,0.45)'; x.shadowBlur = 8; x.shadowOffsetX = 3; x.shadowOffsetY = 5; x.fillStyle = '#f9f6ee'; x.fill(pathOf(P)); x.restore();
  x.save(); x.clip(pathOf(P.map((p) => [p[0] * 0.96, p[1] * 0.96]))); x.translate(-115, -115);
  texHalf(x, 230, 230, 421, '#ffe04a', COL.org, COL.red, 11, { blobs: 0, ang: 0.3, field: (px, py) => 0.06 + Math.pow(Math.hypot(px - 90, py - 85) / 150, 2) * 0.9 });
  x.restore(); return c;
})();
const almond = (() => { const p = new Path2D(); p.moveTo(6, 72); p.bezierCurveTo(60, -8, 170, -8, 224, 72); p.bezierCurveTo(170, 150, 60, 150, 6, 72); p.closePath(); return p; })();
const EYE = pathPiece(almond, 230, 144, (x, w, h) => texHalf(x, w, h, 431, '#fdfcf6', '#efe9dc', '#3a3530', 6, { blobs: 0, field: (px, py) => Math.pow(Math.abs(px - 115) / 115, 2.2) * 0.8 }), 10);
const IRIS = (() => { const c = mk(96, 96), x = c.getContext('2d'); x.beginPath(); x.arc(48, 48, 46, 0, TAU); x.clip(); texHalf(x, 96, 96, 432, '#36c3e0', '#1c62a8', COL.navy, 6, { blobs: 0, field: (px, py) => Math.hypot(px - 48, py - 48) / 60 }); x.fillStyle = '#16141a'; x.beginPath(); x.arc(48, 48, 21, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(60, 36, 8, 0, TAU); x.fill(); return c; })();
const HAND = (() => {
  const p = new Path2D();
  p.roundRect(70, 250, 84, 330, 10); p.roundRect(40, 150, 144, 136, 44);
  p.roundRect(44, 44, 30, 140, 15); p.roundRect(79, 12, 30, 170, 15); p.roundRect(114, 22, 30, 160, 15); p.roundRect(149, 58, 28, 130, 14);
  const th = new Path2D(); th.roundRect(-16, -84, 34, 100, 17); p.addPath(th, new DOMMatrix().translate(52, 250).rotate(-42));
  return pathPiece(p, 230, 590, (x, w, h) => { texHalf(x, w, h, 441, '#f9cfd2', '#ee8e8c', '#c3263a', 8, { base: 0.12, grad: 0.4 }); x.strokeStyle = 'rgba(120,20,40,0.55)'; x.lineWidth = 3; for (const fx of [76.5, 111.5, 146.5]) { x.beginPath(); x.moveTo(fx, 60); x.lineTo(fx, 196); x.stroke(); } x.beginPath(); x.arc(112, 236, 46, 0.5, 2.4); x.stroke(); }, 9);
})();
const BIRD = pathPiece(pathOf([[5, 30], [40, 40], [70, 26], [100, 16], [124, 20], [152, 30], [126, 38], [112, 58], [80, 68], [48, 60], [20, 64]]), 156, 74, (x, w, h) => { texSolid(x, w, h, 451, COL.black); x.fillStyle = '#fff'; x.beginPath(); x.arc(120, 27, 4.5, 0, TAU); x.fill(); x.fillStyle = COL.org; x.fill(pathOf([[130, 22], [152, 30], [128, 36]])); }, 5);
const WING = pathPiece(pathOf([[0, 66], [26, 0], [84, 12], [56, 70]]), 84, 70, (x, w, h) => texNews(x, w, h, 452, { cw: 30, lh: 4 }), 4);
const SCRAPS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const r = rng(500 + i), w = 30 + r() * 22, h = 24 + r() * 18; const paints = [(x) => texSolid(x, w, h, i, COL.red), (x) => texNews(x, w, h, i, { cw: 20, lh: 4 }), (x) => texSolid(x, w, h, i, COL.yel), (x) => texHalf(x, w, h, i, COL.cyan, COL.navy, COL.navy, 5), (x) => texSolid(x, w, h, i, COL.mag)]; return makePiece([[0, r() * 6], [w, r() * 8], [w - r() * 8, h], [r() * 8, h - r() * 5]], w, h, paints[i % paints.length], { seed: 600 + i, rim: 4, amp: 1.5 }); });
const PLANE = (() => {
  const c = mk(320, 220), x = c.getContext('2d'); x.translate(160, 110);
  const A = [114, 6], B = [-110, -32], Cc = [-96, 4], D = [-76, 42], E = [-66, -64];
  const tris = [[A, E, B], [A, Cc, D], [A, B, Cc]], sil = new Path2D(); for (const t of tris) sil.addPath(pathOf(t));
  x.lineJoin = 'round'; x.strokeStyle = '#fffdf6'; x.lineWidth = 24; x.stroke(sil); x.fillStyle = '#fffdf6'; x.fill(sil);
  const dark = [0.26, 0.42, 0];
  tris.forEach((t, i) => {
    x.save(); x.clip(pathOf(t)); x.translate(-160, -110); texNews(x, 320, 220, 700 + i, { cw: 44, lh: 5, rot: -0.2 + i * 0.25, bg: '#f6f1e2', ink: 'rgba(58,54,50,0.6)' }); x.translate(160, 110);
    if (dark[i]) { x.fillStyle = `rgba(60,48,40,${dark[i]})`; x.fillRect(-160, -110, 320, 220); }
    x.restore();
  });
  // strip of red tape across the wings
  x.save(); const cl = new Path2D(); cl.addPath(pathOf(tris[0])); cl.addPath(pathOf(tris[2])); x.clip(cl); x.rotate(0.2); x.fillStyle = 'rgba(214,40,36,0.94)'; x.fillRect(-58, -80, 44, 110); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(-53, -80, 6, 110); x.restore();
  x.strokeStyle = '#201c1e'; x.lineWidth = 4; for (const t of tris) x.stroke(pathOf(t));
  return c;
})();

// ---------- static board (sky), built once
const BG = mk();
(() => {
  V.fillStyle = '#cdbf9f'; V.fillRect(0, 0, W, H);
  put(SKY, 540, 660, { rot: -0.01 });
  put(GRAPHS, 540, 770, { rot: -0.04 });
  put(NEWSBIT, 960, 600, { rot: 0.1 });
  put(HORIZ, 540, 1160, { rot: 0.02 });
  BG.getContext('2d').drawImage(V.canvas, 0, 0);
})();

function stick(x0, y0, x1, y1) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  V.save(); V.translate(x0, y0); V.rotate(a); V.shadowColor = 'rgba(30,18,8,0.45)'; V.shadowBlur = 6; V.shadowOffsetX = 3; V.shadowOffsetY = 5;
  V.fillStyle = '#dcb97d'; V.fillRect(0, -6.5, L, 13); V.shadowColor = 'transparent'; V.fillStyle = 'rgba(120,80,30,0.3)'; V.fillRect(0, 2.5, L, 4); V.fillStyle = 'rgba(255,245,220,0.35)'; V.fillRect(0, -6.5, L, 3);
  V.restore();
}
function bird(x, y, n, sc, id) {
  const up = (n + id) % 2 === 0;
  V.save(); V.translate(x, y); V.scale(sc, sc); V.rotate(up ? -0.06 : 0.05);
  put(BIRD, 0, 0);
  put(WING, -6, up ? -6 : 14, { ax: 20, ay: 66, rot: up ? 0.1 : 0, sy: up ? 1 : -0.8, lift: 0.3 });
  V.restore();
}

function frame(t) {
  const n = Math.floor(t * 10 + 1e-6), ts = n / 10;           // 10 fps poses, each held 3 frames
  const J = (id, k, a) => (h2(id * 3.7 + n * 9.1, k) - 0.5) * 2 * a;
  const pl = planeAt(t), pls = planeAt(ts);
  V.setTransform(1, 0, 0, 1, 0, 0); V.globalAlpha = 1; V.globalCompositeOperation = 'source-over'; V.shadowColor = 'transparent';
  V.drawImage(BG, J(90, 1, 0.8), J(90, 2, 0.8));
  // crayon halo round the sun (re-scribbled every other pose)
  const sunX = 615 + J(1, 1, 2), sunY = 668 + J(1, 2, 2), cs = Math.floor(n / 2) % 3;
  for (let k = 0; k < 2; k++) { const P = []; for (let i = 0; i <= 44; i++) { const a = i / 40 * TAU + k * 1.3 + cs, rr = 186 + k * 12 + Math.sin(i * 1.7 + cs * 2 + k) * 7; P.push([sunX + Math.cos(a) * rr, sunY + Math.sin(a) * rr]); } crayonX(P, k ? COL.org : '#fff3b0', 11, 20 + k + cs * 5, V); }
  // sun: turns one notch per pose, and spins when the plane goes under it
  const sunA = n * 0.07 + 2.6 * smooth(1.7, 2.9, ts);
  V.save(); V.translate(sunX, sunY); V.rotate(sunA); V.shadowColor = 'rgba(30,18,8,0.45)'; V.shadowBlur = 12; V.shadowOffsetX = 5; V.shadowOffsetY = 8; V.drawImage(SUN, -220, -220); V.restore();
  // back clouds on sticks
  const ca = [905 + Math.sin(n * 0.5) * 10 + J(2, 1, 2), 560 + J(2, 2, 2)];
  stick(ca[0], ca[1] + 20, 890, 1500); put(CLOUDA, ca[0], ca[1], { rot: J(2, 3, 0.012) }); tape(ca[0] - 4, ca[1] + 46, 70, 0.9 + J(2, 4, 0.02), 26);
  const cc = [215 + Math.sin(n * 0.4 + 2) * 8 + J(3, 1, 2), 540 + J(3, 2, 2)];
  stick(cc[0], cc[1] + 20, 230, 1500); put(CLOUDC, cc[0], cc[1], { rot: J(3, 3, 0.012) }); tape(cc[0] + 2, cc[1] + 36, 60, -0.8, 24);
  // the big eye peeks over the first building and follows the plane
  {
    const up = eBack(inv(0.2, 0.5, ts)), ex = 128 + J(4, 1, 1.5), ey = 792 - 72 * up + J(4, 2, 1.5), rot = -0.06 + J(4, 3, 0.01);
    put(EYE, ex, ey, { rot });
    V.save(); V.translate(ex, ey); V.rotate(rot); V.translate(-115, -72); V.save(); V.clip(almond);
    const dx = pls[0] - ex, dy = pls[1] - ey, d = Math.hypot(dx, dy) || 1;
    V.drawImage(IRIS, 115 + dx / d * 44 - 48, 70 + dy / d * 16 - 48);
    V.restore();
    V.strokeStyle = '#16141a'; V.lineWidth = 10; V.lineCap = 'round'; V.beginPath(); V.moveTo(6, 72); V.bezierCurveTo(60, -8, 170, -8, 224, 72); V.stroke();
    V.fillStyle = '#16141a'; for (let i = 0; i < 5; i++) { const u = 0.18 + i * 0.16, bx = 6 + 218 * u, by = 72 - Math.sin(u * PI) * 62; V.fill(pathOf([[bx - 8, by + 2], [bx + 8, by + 2], [bx + (u - 0.5) * 40, by - 34]])); }
    V.restore();
  }
  const drawB = (b) => {
    const u = clamp((ts - b.t0) / 0.6), on = u > 0 && u < 1, s = Math.sin(PI * u);
    let P = u >= 0.5 ? b.pB : b.pA, sx = 1, rot = J(b.id + 10, 3, 0.006), lift = 0, hop = 0, ax = b.w / 2, x = b.x + b.w / 2;
    if (on) {
      if (b.react === 'flip') { sx = Math.max(0.1, Math.abs(Math.cos(PI * u))); lift = s; hop = -34 * s; rot += 0.06 * Math.sin(u * TAU); }
      else if (b.react === 'peel') { ax = 0; x = b.x; rot += -0.2 * s; lift = s; hop = -10 * s; }
      else { P = b.pB; rot += 0.09 * Math.sin(u * PI * 3) * (1 - u); hop = -26 * s; lift = 0.7 * s; }
    } else if (b.react === 'swap' && u >= 1) P = b.pB;
    else if (b.react === 'swap') P = b.pA;
    put(P, x + J(b.id + 10, 1, 1.8), b.base + hop + J(b.id + 10, 2, 1.8), { ax, ay: b.h, rot, sx, lift });
  };
  for (const b of BLD) if (!b.row) drawB(b);
  tape(338, 742 + J(12, 2, 1.8), 84, -0.95, 30); tape(946, 760, 76, 0.8, 28, 'rgba(120,200,220,0.6)');
  // red crayon spiral in the gap
  { const P = []; for (let i = 0; i <= 60; i++) { const a = i * 0.33 + cs, rr = 4 + i * 0.75; P.push([272 + Math.cos(a) * rr, 905 + Math.sin(a) * rr]); } crayonX(P, COL.red, 9, 40 + cs, V); }
  // the cloud the plane pushes along
  {
    const rel = 2.15, px = planeAt(Math.min(ts, rel))[0];
    let th = clamp((px + 150 - 510) / 620, 0, 0.5);
    if (ts > rel) { const tau = ts - rel; th *= Math.exp(-2.4 * tau) * Math.cos(9.5 * tau); }
    const bx = 512, by = 1500, L = 618, cx = bx + Math.sin(th) * L + J(5, 1, 2), cy = by - Math.cos(th) * L + J(5, 2, 2);
    stick(cx, cy + 20, bx, by); put(CLOUDB, cx, cy, { rot: th * 0.7 + J(5, 3, 0.012), lift: th > 0.02 ? 0.5 : 0 }); tape(cx, cy + 44, 64, th + 1.0, 24);
  }
  bird(330 + ts * 26, 520 + Math.sin(n * 0.9) * 10, n, 0.95, 0); bird(742 + ts * 34, 500 + Math.cos(n * 0.8) * 9, n, 0.7, 1);
  // a hand reaches up from behind the last building and grabs at the plane
  { const up = eBack(inv(2.5, 2.9, ts)), grab = smooth(3.2, 3.5, ts); put(HAND, 968 + J(6, 1, 2), 880 + (1 - up) * 380 + J(6, 2, 2), { ax: 112, ay: 220, rot: 0.1 - grab * 0.45 + Math.sin(n * 1.6) * 0.07 * up }); }
  for (const b of BLD) if (b.row) drawB(b);
  // ground: a green strip and a kraft sheet
  put(GREEN, 540 + J(7, 1, 1.5), 1492 + J(7, 2, 1.5), { rot: 0.012 });
  put(GROUND, 540 + J(8, 1, 1.2), 1790 + J(8, 2, 1.2), { rot: -0.008 });
  put(GROUND2, 540 + J(8, 3, 1.2), 1905 + J(8, 4, 1.2), { rot: 0.014 });
  { const P = []; for (let i = 0; i <= 30; i++) P.push([70 + i * 11, 1548 + (i % 2) * 22 + Math.sin(i + cs) * 4]); crayonX(P, '#f4f0e6', 9, 60 + cs, V); const Q = []; for (let i = 0; i <= 22; i++) Q.push([700 + i * 13, 1556 + (i % 2) * 18 + Math.cos(i + cs) * 4]); crayonX(Q, COL.teal, 9, 70 + cs, V); }
  tape(60, 1540, 110, -0.5, 38); tape(1020, 1546, 110, 0.45, 38);
  // scraps kicked up behind the plane
  for (let k = 0; k < 8; k++) {
    const te = 0.25 + k * 0.42, v = (ts - te) / 0.9; if (v < 0 || v > 1) continue;
    const p0 = planeAt(te);
    put(SCRAPS[k], p0[0] - 60 - v * 50 + Math.sin(v * 7 + k) * 14, p0[1] + 36 - 70 * v + 260 * v * v, { rot: v * 6 + k, lift: 1 - v });
  }
  // the plane (position continuous so the cuts match; its crumple-jitter steps with the poses)
  V.save(); V.translate(pl[0], pl[1]); V.rotate(planeRot(t) + J(9, 1, 0.035));
  V.shadowColor = 'rgba(25,14,6,0.5)'; V.shadowBlur = 18; V.shadowOffsetX = 10; V.shadowOffsetY = 24; V.drawImage(PLANE, -160, -110); V.restore();
  finish(n);
}
window.DUR = 4; window.planeAt = planeAt; window.planeRot = planeRot;
window.seek = (t) => { frame(clamp(+t, 0, 3.9999)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
