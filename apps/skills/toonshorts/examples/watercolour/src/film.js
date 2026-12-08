'use strict';
// Watercolour and ink, 4 s: dawn lake in cool washes; a warm sunrise wash bleeds out behind the paper plane.
const V = document.getElementById('c').getContext('2d');
const HZ = 900, BX = 660, BY = 1290, BS = 1.2;
function planeAt(t) { return [-140 + 340 * t + (120 / PI) * Math.sin(PI * t / 2), 1000 + 50 * Math.pow(Math.sin(PI * t / 4), 2)]; }
function planeRot(t) { const a = planeAt(t - 0.01), b = planeAt(t + 0.01); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
// time at which the plane is above x
function tAtX(x) { let a = -1, b = 5; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (planeAt(m)[0] < x) a = m; else b = m; } return a; }

const PALS = {
  cool: { sky: [[84, 114, 166], [132, 160, 196], [190, 194, 208]], cloud: [112, 126, 156], hills: [[158, 176, 200], [114, 138, 170], [78, 102, 138], [48, 66, 98]],
    lake: [146, 166, 190], lakeD: [72, 98, 136], bank: [38, 52, 68], bank2: [58, 92, 84], trunk: [58, 58, 76], leafL: [112, 150, 142], leafM: [62, 104, 112], leafD: [36, 62, 84],
    reed: [60, 90, 92], reedL: [118, 146, 124], bloom: [70, 96, 140] },
  warm: { sky: [[124, 122, 184], [232, 120, 136], [250, 166, 88], [253, 206, 92]], cloud: [176, 96, 136], hills: [[218, 146, 158], [164, 108, 150], [112, 74, 122], [70, 50, 92]],
    lake: [246, 182, 132], lakeD: [118, 104, 164], bank: [74, 44, 54], bank2: [140, 96, 44], trunk: [102, 56, 46], leafL: [206, 172, 60], leafM: [158, 118, 46], leafD: [88, 60, 62],
    reed: [136, 96, 44], reedL: [222, 170, 70], bloom: [196, 80, 110] },
};

// ---------- shared geometry (same for both paintings so the washes register)
function ridge(peaks, base, seed, rough) {
  const P = [];
  for (let x = -60; x <= 1140; x += 10) {
    let h = 0; for (const p of peaks) h += p[1] * Math.exp(-Math.pow((x - p[0]) / p[2], 2));
    h += (fbm(x / 110, seed, 3, seed) - 0.5) * rough + (fbm(x / 26, seed + 3, 2, seed + 5) - 0.5) * rough * 0.35;
    P.push([x, base - Math.max(6, h)]);
  }
  return P;
}
const HILLS = [
  { base: 770, amp: 330, R: ridge([[170, 230, 150], [590, 330, 170], [1020, 240, 140]], 770, 1, 80) },
  { base: 815, amp: 280, R: ridge([[30, 230, 150], [380, 285, 150], [1030, 270, 150]], 815, 2, 90) },
  { base: 862, amp: 200, R: ridge([[240, 170, 130], [690, 185, 150], [1090, 230, 130]], 862, 3, 80) },
  { base: 900, amp: 80, R: ridge([[90, 80, 110], [520, 46, 120], [900, 78, 120]], 900, 4, 44) },
];
const band = (y0, y1, seed) => {
  const P = []; for (let x = -100; x <= 1180; x += 80) P.push([x, y0 + (n1(x / 240, seed) - 0.5) * 110]);
  for (let x = 1180; x >= -100; x -= 80) P.push([x, y1 + (n1(x / 240, seed + 9) - 0.5) * 110]);
  return P;
};
const circ = (x, y, r, n = 26) => { const P = []; for (let i = 0; i < n; i++) P.push([x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]); return P; };
const SUN = [800, 600, 64];
const TRUNK = [[50, 1960], [100, 1640], [160, 1330], [232, 1060], [296, 868], [338, 742]];
const BRANCHES = [
  { P: [[296, 868], [380, 770], [470, 700], [566, 640]], w: [38, 9] },
  { P: [[240, 1040], [176, 900], [110, 770], [48, 650]], w: [34, 8] },
  { P: [[338, 742], [336, 650], [362, 570], [404, 500]], w: [36, 7] },
  { P: [[470, 700], [500, 620], [488, 560]], w: [14, 4] },
  { P: [[110, 770], [150, 680], [210, 610]], w: [14, 4] },
  { P: [[362, 570], [300, 520], [236, 500]], w: [12, 4] },
];
const CLUMPS = [[556, 636, 1], [470, 566, 2], [398, 492, 3], [250, 500, 4], [210, 600, 5], [56, 640, 6], [120, 540, 7], [330, 600, 8], [0, 770, 10]];
const REEDS = (() => {
  const r = rng(321), A = [];
  const add = (x0, x1, n, side) => { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + r() * 0.8) / n); A.push({ x, y: 1690 + r() * 190, h: 250 + r() * 250, lean: (r() - 0.45) * 0.5 * (side ? -1 : 1), w: 7 + r() * 9, tail: r() < 0.3, light: r() < 0.4, seed: 400 + A.length, side }); } };
  add(-20, 350, 30, 0); add(790, 1100, 24, 1);
  return A;
})();
function reedPts(R, n = 7) { const P = []; for (let i = 0; i <= n; i++) { const s = i / n; P.push([R.x + R.lean * R.h * s * s, R.y - R.h * s]); } return P; }

function paint(pal, warm) {
  const c = mk(), d = c.getContext('2d'); d.fillStyle = '#f7f3e9'; d.fillRect(0, 0, W, H);
  // ---- sky: wet-in-wet graded bands, then one crisper glaze so layers show
  if (!warm) {
    wash(d, band(-120, 420, 11), pal.sky[0], { op: 0.4, blur: 36, n: 12, gran: 0.5, speck: 0.3, seed: 11 });
    wash(d, band(280, 700, 12), pal.sky[1], { op: 0.26, blur: 42, n: 12, gran: 0.4, seed: 12 });
    wash(d, band(620, 960, 13), pal.sky[2], { op: 0.12, blur: 40, n: 10, gran: 0.3, seed: 13 });
  } else {
    wash(d, band(-120, 330, 11), pal.sky[0], { op: 0.5, blur: 36, n: 12, gran: 0.5, speck: 0.3, seed: 11 });
    wash(d, band(210, 560, 12), pal.sky[1], { op: 0.5, blur: 40, n: 12, gran: 0.45, speck: 0.2, seed: 12 });
    wash(d, band(430, 740, 13), pal.sky[2], { op: 0.55, blur: 40, n: 12, gran: 0.4, seed: 13 });
    wash(d, band(630, 980, 14), pal.sky[3], { op: 0.55, blur: 36, n: 12, gran: 0.35, seed: 14 });
    wash(d, circ(SUN[0], SUN[1], 170), [252, 150, 60], { op: 0.4, blur: 34, n: 10, gran: 0.3, seed: 15 });
  }
  wash(d, band(-140, 230, 16), pal.sky[0], { op: 0.2, n: 20, v1: 0.5, j1: 6, edge: 0.7, ew: 7, gran: 0.6, speck: 0.4, seed: 16 });
  wash(d, band(120, 500, 17), pal.sky[1], { op: 0.14, n: 18, v1: 0.5, j1: 6, edge: 0.6, ew: 7, gran: 0.5, seed: 17 });
  // clouds = paper lifted back, with a pigment underside
  const CL = [[250, 468, 240, 24], [700, 372, 290, 28], [900, 520, 190, 20], [420, 290, 210, 20], [110, 236, 170, 16]];
  CL.forEach((k, i) => {
    lift(d, blob(k[0], k[1], k[2], k[3], 30 + i, 14, 0.35), 0.62, 9, 30 + i, 0.5);
    wash(d, blob(k[0] + 20, k[1] + k[3] * 1.1, k[2] * 0.8, k[3] * 0.5, 40 + i, 12, 0.4), pal.cloud, { op: 0.3, blur: 3, n: 12, v1: 0.5, edge: 0.4, gran: 0.5, seed: 40 + i });
  });
  bloom(d, 236, 350, 100, pal.bloom, 5, 0.9); bloom(d, 868, 250, 80, pal.bloom, 6, 0.8); bloom(d, 560, 150, 64, pal.bloom, 7, 0.7); bloom(d, 980, 430, 56, pal.bloom, 8, 0.7);
  if (warm) {
    lift(d, circ(SUN[0], SUN[1], SUN[2] + 16), 0.5, 10, 18, 0.05);
    lift(d, circ(SUN[0], SUN[1], SUN[2]), 0.97, 0, 19, 0.04);
    d.save(); d.globalCompositeOperation = 'multiply'; d.strokeStyle = 'rgba(240,130,60,0.5)'; d.lineWidth = 2.2; d.beginPath(); d.arc(SUN[0], SUN[1], SUN[2] + 1, 0, TAU); d.stroke(); d.restore();
  }
  // ---- hills, far to near; each fades to mist (clean paper) at its foot
  const OP = [0.5, 0.62, 0.74, 0.88], ED = [0.6, 0.7, 0.8, 0.9], FD = [1, 1, 0.85, 0];
  HILLS.forEach((hl, i) => {
    const poly = hl.R.concat(i === 3 ? [[1140, HZ + 5], [-60, HZ + 5]] : [[1140, hl.base + 90], [-60, hl.base + 90]]);
    const dk = mixc(pal.hills[i], pal.hills[3], 0.6), ch = [];
    for (let k = 0; k < 5; k++) ch.push({ x: 60 + k * 250 + h2(i, k) * 120, y: hl.base - hl.amp * (0.25 + h2(k, i) * 0.4), rx: 90 + h2(k, 7 + i) * 70, ry: 40, col: dk, a: 0.4, blur: 16 });
    if (warm) for (let k = 0; k < 3; k++) ch.push({ x: 560 + k * 200, y: hl.base - hl.amp * 0.5, rx: 110, ry: 46, col: [246, 150, 96], a: 0.34 - i * 0.05, blur: 22 });
    wash(d, poly, pal.hills[i], { op: OP[i], n: 24, d0: 1, v0: 0.06, d1: 2, v1: 0.3, j1: 1.6, edge: ED[i], ew: 5, gran: 0.5, speck: 0.35, charge: ch, fade: [hl.base - hl.amp * 0.55, hl.base + 26, FD[i]], seed: 20 + i });
    if (i === 1) lift(d, blob(300, 792, 420, 16, 61, 14, 0.4), 0.5, 14, 61, 0.5);
    if (i === 2) lift(d, blob(760, 842, 380, 13, 62, 14, 0.4), 0.45, 12, 62, 0.5);
  });
  // far-shore trees and a hut on the near hill
  { const r = rng(88), dabs = [];
    for (let i = 0; i < 26; i++) { const x = r() * 1080, y = HILLS[3].R[Math.round((x + 60) / 10)][1]; dabs.push(blob(x, y - 4 - r() * 8, 12 + r() * 16, 12 + r() * 14, 90 + i, 8, 0.4)); }
    wash(d, dabs, pal.hills[3], { op: 0.6, n: 12, v1: 0.4, edge: 0.6, ew: 3, gran: 0.4, seed: 89 });
    wash(d, [[836, 884], [836, 862], [824, 862], [856, 842], [888, 862], [876, 862], [876, 884]], warm ? [150, 70, 60] : [70, 70, 96], { op: 0.8, n: 10, d0: 0, d1: 1, v1: 0.08, edge: 0.6, ew: 2, seed: 90 });
  }
  // ---- lake
  wash(d, [[-60, HZ], [1140, HZ], [1140, 1700], [-60, 1700]], pal.lake, { op: 0.3, n: 10, gran: 0.45, speck: 0.25, dryh: 0.5, seed: 40 });
  if (warm) {
    wash(d, band(HZ + 20, 1170, 41), pal.sky[2], { op: 0.36, blur: 26, n: 10, dryh: 0.45, gran: 0.3, seed: 41 });
    wash(d, band(1130, 1400, 42), pal.sky[1], { op: 0.3, blur: 30, n: 10, dryh: 0.45, gran: 0.3, seed: 42 });
  }
  for (let i = 1; i < 4; i++) {
    const hl = HILLS[i], poly = hl.R.map((p) => [p[0] + (n1(p[0] / 50, 70 + i) - 0.5) * 14, HZ + (HZ - p[1]) * 0.8]).concat([[1140, HZ - 4], [-60, HZ - 4]]);
    wash(d, poly, pal.hills[i], { op: [0, 0.26, 0.34, 0.26][i], fade: [HZ + 14, HZ + 30 + hl.amp * 0.8, 0.9], blur: [0, 3, 3, 7][i], n: 14, d0: 1, d1: 3, v1: 0.6, j1: 4, edge: 0.25, ew: 6, dryh: [0, 0.75, 0.75, 0.5][i], dryOff: i * 37, gran: 0.35, seed: 50 + i });
  }
  wash(d, band(1420, 1760, 43), pal.lakeD, { op: 0.42, blur: 28, n: 10, dryh: 0.55, gran: 0.4, seed: 43 });
  { // long horizontal brush drags on the water
    const r = rng(54), S = [];
    for (let i = 0; i < 26; i++) { const y = 960 + Math.pow(r(), 0.8) * 640, x = r() * 1080, l = 60 + r() * 220, th = 3 + (y - 900) / 110 + r() * 4; S.push(blob(x, y, l, th, 500 + i, 12, 0.3)); }
    wash(d, S, pal.lakeD, { op: 0.34, n: 12, v1: 0.3, edge: 0.3, ew: 3, dry: 0.3, dryh: 0.6, gran: 0.4, seed: 55 });
  }
  if (warm) { // sun glitter: gold wash, then paper lifted in broken dashes
    wash(d, [[SUN[0] - 34, HZ + 6], [SUN[0] + 34, HZ + 6], [SUN[0] + 130, 1560], [SUN[0] - 130, 1560]], [250, 176, 60], { op: 0.5, blur: 8, n: 12, v1: 0.5, dryh: 0.7, gran: 0.3, seed: 56 });
    const r = rng(57);
    for (let i = 0; i < 46; i++) { const u = Math.pow(r(), 0.8), y = HZ + 12 + u * 600, hw = 26 + u * 100, x = SUN[0] + (r() - 0.5) * 2 * hw * 0.8; lift(d, blob(x, y, 14 + u * 44 * r(), 1.6 + u * 4, 600 + i, 10, 0.3), 0.85, 0, 600 + i, 0.2); }
  } else {
    const r = rng(58);
    for (let i = 0; i < 22; i++) { const u = r(), y = HZ + 20 + u * 560, x = r() * 1080; lift(d, blob(x, y, 30 + u * 70 * r(), 1.5 + u * 3, 700 + i, 10, 0.3), 0.6, 0, 700 + i, 0.2); }
  }
  wash(d, ribbon([[-40, HZ + 3], [300, HZ + 5], [700, HZ + 2], [1120, HZ + 5]], 7, 5), pal.hills[3], { op: 0.5, n: 10, v1: 0.3, j1: 1.5, edge: 0.4, ew: 2, dry: 0.35, seed: 59 });
  // ---- foreground bank
  const bankTop = [[-60, 1668], [150, 1640], [360, 1676], [560, 1712], [760, 1724], [930, 1696], [1140, 1662]];
  wash(d, spline(bankTop, false, 6).concat([[1140, 1990], [-60, 1990]]), pal.bank, { op: 0.9, n: 26, d0: 1, d1: 3, v1: 0.4, j1: 3, edge: 0.9, ew: 6, gran: 0.45, speck: 0.5, dry: 0.16,
    charge: [{ x: 250, y: 1800, rx: 280, ry: 90, col: pal.bank2, a: 0.7, blur: 26 }, { x: 880, y: 1850, rx: 240, ry: 80, col: pal.bank2, a: 0.6, blur: 26 }, { x: 600, y: 1900, rx: 200, ry: 50, col: pal.leafD, a: 0.5, blur: 20 }], seed: 60 });
  wash(d, spline(bankTop.map((p) => [p[0], p[1] + 14]), false, 6).concat(spline(bankTop.map((p) => [p[0], p[1] + 52]), false, 6).reverse()), pal.lakeD, { op: 0.4, blur: 4, n: 10, dryh: 0.7, seed: 61 });
  { // grass tufts and stones on the bank
    const r = rng(67), G1 = [], G2 = [], ST = [];
    for (let i = 0; i < 60; i++) { const x = r() * 1080, y = 1720 + r() * 190, h = 30 + r() * 70, l = (r() - 0.5) * 50; (i % 2 ? G1 : G2).push(ribbon([[x, y], [x + l * 0.3, y - h * 0.6], [x + l, y - h]], 6 + r() * 5, 1)); }
    for (let i = 0; i < 6; i++) ST.push(blob(380 + i * 110 + r() * 60, 1770 + r() * 110, 26 + r() * 30, 14 + r() * 12, 680 + i, 9, 0.25));
    wash(d, G1, mixc(pal.reedL, [240, 235, 200], 0.25), { op: 0.8, n: 8, d0: 0, d1: 2, v1: 0.25, edge: 0.4, ew: 2, comp: 'source-over', seed: 69 });
    wash(d, G2, pal.leafD, { op: 0.7, n: 8, d0: 0, d1: 2, v1: 0.25, edge: 0.4, ew: 2, seed: 691 });
  }
  // ---- the leaning tree
  const limbs = [ribbon(TRUNK, 170, 46)].concat(BRANCHES.map((b) => ribbon(b.P, b.w[0], b.w[1])));
  d.save(); d.fillStyle = 'rgba(247,243,233,0.86)'; for (const l of limbs) { d.beginPath(); tracePoly(d, l); d.fill(); } d.restore();
  wash(d, limbs, pal.trunk, { op: 0.86, n: 22, d0: 1, d1: 2, v1: 0.3, j1: 2, edge: 0.9, ew: 5, gran: 0.4, speck: 0.2, dry: 0.06, dryh: 0.12,
    charge: [{ x: 120, y: 1500, rx: 60, ry: 240, col: mixc(pal.trunk, [20, 20, 40], 0.5), a: 0.6 }, { x: 240, y: 1000, rx: 40, ry: 160, col: pal.bank2, a: 0.5 }], seed: 62 });
  wash(d, [ribbon(TRUNK.map((p, i) => [p[0] + lerp(46, 12, i / 5), p[1]]), 70, 18)], mixc(pal.trunk, [24, 22, 44], 0.5), { op: 0.5, n: 16, d0: 1, d1: 3, v1: 0.5, j1: 3, edge: 0.5, ew: 4, gran: 0.4, seed: 621 });
  { const r = rng(63), L = [], M = [], D = [];
    for (const k of CLUMPS) {
      for (let i = 0; i < 7; i++) L.push(blob(k[0] + (r() - 0.5) * 170, k[1] + (r() - 0.5) * 120, 30 + r() * 44, 24 + r() * 34, k[2] * 31 + i, 9, 0.4, r() * PI));
      for (let i = 0; i < 5; i++) M.push(blob(k[0] + (r() - 0.5) * 140, k[1] + (r() - 0.3) * 100, 22 + r() * 36, 18 + r() * 26, k[2] * 37 + i, 9, 0.45, r() * PI));
      for (let i = 0; i < 3; i++) D.push(blob(k[0] + (r() - 0.5) * 110, k[1] + 20 + (r() - 0.3) * 80, 14 + r() * 26, 12 + r() * 18, k[2] * 41 + i, 8, 0.45, r() * PI));
    }
    wash(d, L, pal.leafL, { op: 0.4, n: 14, v1: 0.5, j1: 3, edge: 0.5, ew: 4, gran: 0.55, speck: 0.3, seed: 64 });
    wash(d, M, pal.leafM, { op: 0.46, n: 14, v1: 0.5, j1: 3, edge: 0.7, ew: 4, gran: 0.5, speck: 0.3, seed: 65 });
    wash(d, D, pal.leafD, { op: 0.5, n: 12, v1: 0.5, j1: 2, edge: 0.6, ew: 3, gran: 0.4, seed: 66 });
    // spatter
    d.save(); d.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 70; i++) { const k = CLUMPS[Math.floor(r() * CLUMPS.length)], x = k[0] + (r() - 0.5) * 320, y = k[1] + (r() - 0.5) * 260, s = 1 + Math.pow(r(), 3) * 5; d.fillStyle = rgb(i % 3 ? pal.leafM : pal.leafD, 0.5); d.beginPath(); d.ellipse(x, y, s, s * (0.7 + r() * 0.5), r() * PI, 0, TAU); d.fill(); }
    d.restore();
  }
  // ---- ink (same in both paintings)
  { const I = (P, o) => ink(d, P, o);
    const off = (P, dx, w0, w1) => { const s = spline(P, false, 6), n = s.length, out = []; for (let i = 0; i < n; i++) { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, hw = lerp(w0, w1, i / (n - 1)) / 2 * dx; out.push([s[i][0] - (b[1] - a[1]) / l * hw, s[i][1] + (b[0] - a[0]) / l * hw]); } return out; };
    I(off(TRUNK, 1.02, 170, 46), { raw: true, w: 4.2, skip: 0.22, seed: 1, wob: 3 }); I(off(TRUNK, -0.98, 170, 46), { raw: true, w: 3, skip: 0.34, seed: 2, wob: 3 });
    BRANCHES.forEach((b, i) => { I(off(b.P, 1, b.w[0], b.w[1]), { raw: true, w: 3, skip: 0.25, seed: 3 + i, wob: 2 }); I(off(b.P, -1, b.w[0], b.w[1]), { raw: true, w: 2.2, skip: 0.4, seed: 13 + i, wob: 2 }); });
    const r = rng(71);
    for (let i = 0; i < 16; i++) { const s = r(), a = Math.floor(s * 4), u = s * 4 - a, p = [lerp(TRUNK[a][0], TRUNK[a + 1][0], u), lerp(TRUNK[a][1], TRUNK[a + 1][1], u)], ww = lerp(150, 60, s) * 0.3; I([[p[0] - ww * (r() - 0.3), p[1] + 30], [p[0] + (r() - 0.5) * 14, p[1]], [p[0] + ww * (r() - 0.6), p[1] - 34 - r() * 40]], { w: 2.2, seed: 30 + i }); }
    for (let i = 0; i < 30; i++) { const k = CLUMPS[i % CLUMPS.length], x = k[0] + (r() - 0.5) * 200, y = k[1] + (r() - 0.5) * 140, a = r() * TAU; for (let j = 0; j < 3; j++) { const aa = a + j * 0.7, l = 12 + r() * 14, ox = j * 9 * Math.cos(a + 1.5), oy = j * 9 * Math.sin(a + 1.5); I([[x + ox, y + oy], [x + ox + Math.cos(aa) * l * 0.5 + 3, y + oy + Math.sin(aa) * l * 0.5 - 3], [x + ox + Math.cos(aa) * l, y + oy + Math.sin(aa) * l]], { w: 2.2, seed: 50 + i * 3 + j, tin: 0.1, tout: 0.5 }); } }
    I(HILLS[2].R.slice(18, 62), { raw: true, w: 2, skip: 0.42, seed: 80, wob: 1.5 }); I(HILLS[1].R.slice(34, 60), { raw: true, w: 1.6, skip: 0.5, seed: 81 });
    I(HILLS[3].R.slice(2, 118), { raw: true, w: 2.2, skip: 0.45, seed: 82, wob: 2 }); I(HILLS[0].R.slice(52, 82), { raw: true, w: 1.4, skip: 0.5, seed: 83 });
    I([[-20, HZ + 2], [400, HZ + 4], [1100, HZ + 1]], { w: 2, skip: 0.3, seed: 84 });
    I([[822, 863], [856, 840], [890, 863]], { w: 2, seed: 85 }); I([[836, 864], [836, 886]], { w: 1.6, seed: 86 }); I([[876, 864], [876, 886]], { w: 1.6, seed: 87 });
    for (let i = 0; i < 12; i++) { const y = 1000 + r() * 560, x = r() * 1000, l = 40 + r() * 120; I([[x, y], [x + l * 0.5, y + (r() - 0.5) * 4], [x + l, y]], { w: 1.4 + (y - 1000) / 400, seed: 100 + i, skip: 0.2 }); }
    I(spline(bankTop, false, 6), { raw: true, w: 3, skip: 0.4, seed: 120, wob: 3 });
    for (let i = 0; i < 40; i++) { const x = r() * 1080, y = 1700 + r() * 200, s = 14 + r() * 26; I([[x, y], [x + (r() - 0.5) * 12, y - s * 0.6], [x + (r() - 0.5) * 30, y - s]], { w: 2.2, seed: 130 + i }); }
  }
  return c;
}
// reeds on their own transparent sheets (left / right clump) so they can lean in the plane's wake
function paintReeds(pal, side) {
  const c = mk(), d = c.getContext('2d'), RS = REEDS.filter((R) => R.side === side);
  const blade = (R) => ribbon(reedPts(R), R.w, 1.2);
  wash(d, RS.filter((R) => !R.light).map(blade), pal.reed, { op: 0.8, n: 10, d0: 0, d1: 2, v1: 0.25, j1: 0.8, edge: 0.6, ew: 2.5, gran: 0.3, dry: 0.2, seed: 70 + side });
  wash(d, RS.filter((R) => R.light).map(blade), pal.reedL, { op: 0.7, n: 10, d0: 0, d1: 2, v1: 0.25, j1: 0.8, edge: 0.6, ew: 2.5, gran: 0.3, dry: 0.25, seed: 72 + side });
  const tails = RS.filter((R) => R.tail).map((R) => { const P = reedPts(R), a = P[5], b = P[6]; return ribbon([a, b], 15, 13, false).concat(); });
  if (tails.length) wash(d, tails, [72, 40, 30], { op: 0.9, n: 10, d0: 1, d1: 1, v1: 0.2, edge: 0.6, ew: 2.5, gran: 0.3, seed: 74 + side });
  RS.forEach((R) => ink(d, reedPts(R).map((p) => [p[0] + R.w * 0.3, p[1]]), { w: 2, skip: 0.2, seed: R.seed, tin: 0.05, tout: 0.3 }));
  return c;
}
// the boat, fisherman, lantern pole: painted once on a transparent sheet. Local origin = waterline centre.
const SPR = { x0: 100, y0: 590, w: 800, h: 370, ox: 540, oy: 900 };
function paintBoat() {
  const c = mk(), d = c.getContext('2d'), B = (P) => P.map((p) => [SPR.ox + p[0] * BS, SPR.oy + p[1] * BS]);
  const sp = (P) => spline(P, true, 6);
  // pole + lantern (unlit body)
  ink(d, B([[176, -40], [182, -110], [192, -170], [212, -188], [232, -180]]), { w: 4, seed: 201, tin: 0.02, tout: 0.1 });
  wash(d, B(blob(234, -150, 15, 21, 5, 12, 0.08)), [196, 66, 44], { op: 0.8, n: 12, d0: 1, d1: 2, v1: 0.15, edge: 0.8, ew: 3, gran: 0.3, seed: 202 });
  ink(d, B([[234, -180], [234, -172]]), { w: 2.4, seed: 203 }); ink(d, B([[224, -171], [244, -171]]), { w: 2.6, seed: 204 }); ink(d, B([[225, -129], [243, -129]]), { w: 2.6, seed: 205 });
  ink(d, B([[234, -129], [233, -112]]), { w: 1.8, seed: 206 });
  // canopy
  const can = [[-46, -18], [-44, -62], [-18, -92], [30, -94], [62, -66], [70, -20]];
  wash(d, B(sp(can)), [158, 112, 58], { op: 0.75, n: 16, d0: 1, d1: 2, v1: 0.2, edge: 0.8, ew: 4, gran: 0.45, dry: 0.25, charge: [{ x: SPR.ox + 40, y: SPR.oy - 60, rx: 40, ry: 50, col: [84, 52, 44], a: 0.6, blur: 10 }], seed: 207 });
  for (let i = 0; i < 6; i++) ink(d, B([[-40 + i * 20, -22], [-38 + i * 19, -64 - Math.sin(i / 5 * PI) * 22], [-30 + i * 17, -88]]), { w: 1.6, seed: 210 + i, skip: 0.15 });
  ink(d, B(can), { w: 2.6, seed: 217 });
  // fisherman
  wash(d, B(sp([[-152, -20], [-162, -66], [-146, -106], [-116, -112], [-94, -84], [-84, -20]])), [44, 58, 100], { op: 0.86, n: 16, d0: 1, d1: 2, v1: 0.2, edge: 0.8, ew: 4, gran: 0.4, seed: 220 });
  wash(d, B(ribbon([[-124, -94], [-150, -76], [-176, -84]], 17, 11)), [52, 68, 112], { op: 0.8, n: 12, d0: 1, d1: 1, v1: 0.2, edge: 0.7, ew: 3, seed: 221 });
  wash(d, B(blob(-128, -122, 13, 14, 7, 10, 0.08)), [214, 160, 124], { op: 0.8, n: 10, d0: 1, d1: 1, v1: 0.15, edge: 0.5, ew: 2, seed: 222 });
  wash(d, B([[-186, -126], [-70, -126], [-124, -170]]), [214, 168, 84], { op: 0.85, n: 14, d0: 1, d1: 2, v1: 0.12, edge: 0.8, ew: 3, gran: 0.4, holes: [{ poly: B(blob(-140, -142, 14, 5, 3, 8, 0.2, -0.5)), a: 0.8, blur: 1 }], seed: 223 });
  ink(d, B([[-188, -125], [-124, -172], [-68, -125]]).map((p) => p), { raw: true, w: 2.4, seed: 224 }); ink(d, B([[-186, -125], [-70, -125]]), { w: 2.2, seed: 225 });
  ink(d, B([[-150, -104], [-164, -66], [-152, -22]]), { w: 2.2, seed: 226, skip: 0.2 }); ink(d, B([[-112, -112], [-92, -84], [-86, -24]]), { w: 2.4, seed: 227 });
  ink(d, B([[-140, -72], [-180, -88], [-250, -132], [-300, -160]]), { w: 2.6, seed: 228, tin: 0.02, tout: 0.5 });
  ink(d, B([[-300, -160], [-303, -80], [-305, -8]]), { w: 1.1, seed: 229, tin: 0, tout: 0 });
  // hull
  const hull = [[-222, -44], [-150, -24], [0, -18], [130, -24], [226, -52], [190, -6], [100, 10], [-100, 10], [-186, -4]];
  wash(d, B(sp(hull)), [70, 48, 46], { op: 0.92, n: 22, d0: 1, d1: 2, v1: 0.2, j1: 1, edge: 0.9, ew: 4, gran: 0.4, speck: 0.4, dry: 0.22, charge: [{ x: SPR.ox, y: SPR.oy + 6, rx: 240, ry: 12, col: [30, 26, 44], a: 0.7, blur: 6 }], seed: 230 });
  ink(d, B([[-222, -44], [-150, -24], [0, -18], [130, -24], [226, -52]]), { w: 3.4, seed: 231, wob: 2 });
  ink(d, B([[-200, -22], [-100, -6], [60, -4], [196, -26]]), { w: 1.8, seed: 232, skip: 0.3 });
  ink(d, B([[226, -52], [190, -6], [100, 10], [-100, 10], [-186, -4], [-222, -44]]), { w: 2.6, seed: 233, skip: 0.25, wob: 2 });
  const s = mk(SPR.w, SPR.h); s.getContext('2d').drawImage(c, -SPR.x0, -SPR.y0);
  return s;
}

// ---------- build everything once
const COOL = paint(PALS.cool, false), WARM = paint(PALS.warm, true);
const REEDC = [paintReeds(PALS.cool, 0), paintReeds(PALS.cool, 1)], REEDW = [paintReeds(PALS.warm, 0), paintReeds(PALS.warm, 1)];
const BOAT = paintBoat();
const cB = mk(), cRc = mk(), cRw = mk(), xB = cB.getContext('2d'), xRc = cRc.getContext('2d'), xRw = cRw.getContext('2d');

// ---------- the spreading sunrise wash: a wet front that runs out from the plane's path through the paper
const MW = 540, MH = 960, cMask = mk(MW, MH), cTint = mk(MW, MH), xMask = cMask.getContext('2d'), xTint = cTint.getContext('2d');
const mIm = xMask.createImageData(MW, MH), tIm = xTint.createImageData(MW, MH);
const NZ = new Float32Array(MW * MH), NZ2 = new Float32Array(MW * MH);
for (let y = 0, i = 0; y < MH; y++) for (let x = 0; x < MW; x++, i++) {
  const b = Math.abs(fbm(x / 70, y / 70, 4, 21) - 0.5) * 2;                       // billows -> cauliflower lobes
  NZ[i] = 0.62 + 0.5 * fbm(x / 150, y / 150, 3, 22) + 0.36 * b + 0.07 * vn(x / 9, y / 9, 23);
  NZ2[i] = vn(x / 3.1, y / 3.1, 24);
  tIm.data[i * 4] = 206; tIm.data[i * 4 + 1] = 70; tIm.data[i * 4 + 2] = 96;
}
const TS = []; for (let i = 0; i <= 52; i++) TS.push(-0.12 + i * 0.08);
const frontR = (age) => 26 + 760 * (1 - Math.exp(-age / 1.35));
function buildMask(t) {
  const S = [];
  for (const ts of TS.concat([t])) { if (ts > t) continue; const p = planeAt(ts), r = frontR(t - ts) * 0.5; S.push([(p[0] - 50) * 0.5, p[1] * 0.5, r, r * 1.6]); }
  const md = mIm.data, td = tIm.data, n = S.length;
  for (let y = 0, i = 0; y < MH; y++) for (let x = 0; x < MW; x++, i++) {
    const k = NZ[i]; let f = -1e9;
    for (let j = 0; j < n; j++) {
      const s = S[j], dx = x - s[0]; if (dx > s[3] || dx < -s[3]) continue;
      let dy = y - s[1]; if (dy < 0) dy *= 0.62;
      const v = s[2] * k - Math.sqrt(dx * dx + dy * dy); if (v > f) f = v;
    }
    f *= 2;                                                                         // back to full-size pixels
    const a = f <= -22 ? 0 : f >= 8 ? 1 : (f + 22) / 30, g = 0.75 + 0.5 * NZ2[i];
    md[i * 4 + 3] = a * a * (3 - 2 * a) * 255;
    let rim = f > -8 && f < 22 ? Math.exp(-Math.pow((f - 5) / 6.5, 2)) * 0.62 * g : 0;
    const tint = f > 0 ? Math.min(1, f / 14) * (1 - Math.min(1, f / 190)) * 0.27 : 0;
    td[i * 4 + 3] = Math.min(1, rim + tint) * 255;
  }
  xMask.putImageData(mIm, 0, 0); xTint.putImageData(tIm, 0, 0);
}

// ---------- moving things
const BIRDS = (() => {
  const r = rng(909), A = [];
  for (let i = 0; i < 11; i++) {
    const x = 262 + i * 17 + r() * 14, y = 1400 + (i % 3) * 44 + r() * 20, sc = 0.85 + (y - 1420) / 260 + r() * 0.2;
    A.push({ x, y, sc, t0: tAtX(x) - 0.12 + r() * 0.1, fx: 520 + r() * 460, fy: 470 + r() * 290, cx: 250 + r() * 230, cy: 600 + r() * 300, ph: r() * TAU, fr: 3.4 + r() * 1.2, seed: i });
  }
  return A;
})();
function drawBird(b, t) {
  const s = t - b.t0, col = 'rgba(34,38,60,0.84)';
  V.save(); V.globalCompositeOperation = 'multiply'; V.fillStyle = col;
  if (s < 0) { // sitting on the water
    const bob = Math.sin(t * 2.2 + b.ph) * 1.5, alert = smooth(-0.35, -0.05, s);
    V.translate(b.x, b.y + bob); V.scale(b.sc, b.sc);
    V.beginPath(); V.moveTo(-20, 0); V.quadraticCurveTo(-24, -12, -8, -13); V.quadraticCurveTo(6, -15, 14, -8); V.quadraticCurveTo(20, -2, 12, 2); V.quadraticCurveTo(-6, 5, -20, 0); V.fill();
    V.beginPath(); V.ellipse(14 + alert * 1, -16 - alert * 6, 5.5, 5, 0, 0, TAU); V.fill();
    V.beginPath(); V.moveTo(12, -8); V.lineTo(11 + alert, -16 - alert * 6); V.lineTo(17 + alert, -15 - alert * 6); V.lineTo(17, -6); V.fill();
    V.beginPath(); V.moveTo(18, -17 - alert * 6); V.lineTo(27, -15 - alert * 6); V.lineTo(18, -13 - alert * 6); V.fill();
    V.globalAlpha = 0.4; V.beginPath(); V.ellipse(-2, 7, 20, 2.4, 0, 0, TAU); V.fill(); V.beginPath(); V.ellipse(4, 13, 12, 1.6, 0, 0, TAU); V.fill();
  } else {
    const e = smooth(0, 2.5, s) * 0.55 + clamp(s / 2.5) * 0.45, q = 1 - e;
    const bx = b.fx + (t - 4) * 46, by = b.fy - (t - 4) * 24;
    const x = q * q * b.x + 2 * q * e * b.cx + e * e * bx, y = q * q * b.y + 2 * q * e * b.cy + e * e * by;
    const dxx = 2 * q * (b.cx - b.x) + 2 * e * (bx - b.cx), dyy = 2 * q * (b.cy - b.y) + 2 * e * (by - b.cy), dir = Math.atan2(dyy, dxx);
    const fl = Math.sin(s * b.fr * TAU + 1.2), sc = b.sc * lerp(1.5, 1.0, e);
    V.translate(x, y + fl * 3); V.scale(sc, sc);
    const fillP = (P) => { V.beginPath(); V.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) V.lineTo(P[i][0], P[i][1]); V.closePath(); V.fill(); };
    for (const sg of [-1, 1]) fillP(ribbon([[sg * 2, 0], [sg * 13, -7 - fl * 9], [sg * 25, -5 - fl * 19], [sg * 40, 3 - fl * 27]], 9.5, 1.2));
    V.rotate(dir); V.beginPath(); V.moveTo(-15, 0); V.quadraticCurveTo(-4, -6.5, 9, -3.5); V.lineTo(17, 0); V.lineTo(9, 3.5); V.quadraticCurveTo(-4, 6.5, -15, 0); V.fill();
  }
  V.restore();
  // rings where it left the water, and a few lifted drops
  if (s > 0 && s < 1.5) {
    for (let k = 0; k < 2; k++) { const u = s / 1.5 - k * 0.22; if (u <= 0) continue; const rx = (12 + u * 60) * b.sc; V.save(); V.globalAlpha = (1 - u) * 0.7; ink(V, ell(b.x, b.y + 4, rx, rx * 0.2, 0.2 + k, 0.2 + k + 5), { raw: true, w: 1.8, seed: b.seed * 3 + k, skip: 0.25 }); V.restore(); }
    if (s < 0.6) { V.save(); V.fillStyle = 'rgba(247,243,233,0.9)'; for (let k = 0; k < 5; k++) { const a = -PI / 2 + (h2(b.seed, k) - 0.5) * 2.2, v = 60 + h2(k, b.seed) * 60; V.beginPath(); V.arc(b.x + Math.cos(a) * v * s, b.y + Math.sin(a) * v * s + 200 * s * s, 2.6 * (1 - s / 0.6) + 0.6, 0, TAU); V.fill(); } V.restore(); }
  }
}
function ell(cx, cy, rx, ry, a0 = 0, a1 = TAU, n = 28) { const P = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); P.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return P; }
// reeds lean: slow breathing sway + a gust that follows the plane across each clump
function sheared(x, src, side, t) {
  const cx = side ? 940 : 170, u = t - tAtX(cx) + 0.1;
  const A = Math.sin(t * 1.9 + side * 2) * 7 + (u > 0 ? Math.sin(Math.min(u * 6, PI * 3)) * Math.exp(-u * 1.8) * 46 : 0);
  const x0 = side ? 700 : 0, w = side ? 380 : 460, y0 = 1180, y1 = 1900, st = 10;
  for (let y = y0; y < y1; y += st) { const k = Math.pow((y1 - y) / (y1 - y0), 1.7); x.drawImage(src, x0, y, w, st, x0 + A * k, y, w, st); }
  x.drawImage(src, x0, y1, w, H - y1, x0, y1, w, H - y1);
}
function plane(t) {
  const [x, y] = planeAt(t), rot = planeRot(t) + Math.sin(t * 5) * 0.025;
  const A = [114, 6], B = [-110, -32], Cc = [-96, 4], D = [-76, 42], E = [-66, -64];
  const tri = (a, b, c) => { V.beginPath(); V.moveTo(a[0], a[1]); V.lineTo(b[0], b[1]); V.lineTo(c[0], c[1]); V.closePath(); };
  V.save(); V.translate(x, y); V.rotate(rot);
  // cast shadow wash under it, so the unpainted paper reads against pale washes
  V.globalCompositeOperation = 'multiply'; V.filter = 'blur(9px)'; V.fillStyle = 'rgba(84,112,176,0.42)';
  V.beginPath(); V.moveTo(120, 22); V.lineTo(-104, -8); V.lineTo(-92, 26); V.lineTo(-70, 66); V.closePath(); V.fill(); V.filter = 'none';
  V.globalCompositeOperation = 'source-over'; V.fillStyle = '#f8f5ec';
  tri(A, E, B); V.fill(); tri(A, Cc, D); V.fill(); tri(A, B, Cc); V.fill();
  V.globalCompositeOperation = 'multiply';
  // blue shadow washes on the far wing and the keel: two stacked glazes with a darker pooled edge
  const glaze = (a, b, c, col, n) => { V.save(); tri(a, b, c); V.clip(); for (let i = 0; i < n; i++) { V.fillStyle = col; const j = (k) => (h2(i * 7 + k, 3) - 0.5) * 12; V.beginPath(); V.moveTo(a[0] + j(1), a[1] + j(2)); V.lineTo(b[0] + j(3), b[1] + j(4)); V.lineTo(c[0] + j(5), c[1] + j(6)); V.closePath(); V.fill(); } V.restore(); };
  glaze(A, E, B, 'rgba(120,150,206,0.11)', 4); glaze(A, Cc, D, 'rgba(92,124,196,0.2)', 5);
  V.save(); tri(A, Cc, D); V.clip(); V.strokeStyle = 'rgba(70,96,170,0.45)'; V.lineWidth = 5; V.beginPath(); V.moveTo(D[0], D[1]); V.lineTo(A[0], A[1]); V.stroke(); V.restore();
  V.globalCompositeOperation = 'source-over';
  const L = (a, b, w, sd) => ink(V, [[a[0] - (b[0] - a[0]) * 0.02, a[1] - (b[1] - a[1]) * 0.02], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [b[0] + (b[0] - a[0]) * 0.03, b[1] + (b[1] - a[1]) * 0.03]], { raw: true, w, seed: sd, tin: 0.06, tout: 0.1, wob: 0.8 });
  L(A, E, 2.2, 1); L(E, B, 2, 2); L(B, A, 2.4, 3); L(B, Cc, 2, 4); L(Cc, A, 2, 5); L(Cc, D, 2.2, 6); L(D, A, 2.6, 7);
  V.restore();
}
function lanternPos(t) { const bob = boatBob(t); const lx = 234 * BS, ly = -150 * BS, c = Math.cos(bob[1]), s = Math.sin(bob[1]); return [BX + lx * c - ly * s, BY + bob[0] + lx * s + ly * c]; }
function boatBob(t) { const u = t - tAtX(BX); const k = u > 0 ? Math.exp(-u * 1.2) * Math.sin(u * 5) : 0; return [Math.sin(t * 1.7) * 2.5 + k * 3, Math.sin(t * 1.3 + 1) * 0.008 + k * 0.012]; }

function frame(t) {
  buildMask(t);
  V.setTransform(1, 0, 0, 1, 0, 0); V.globalAlpha = 1; V.globalCompositeOperation = 'source-over'; V.filter = 'none';
  V.drawImage(COOL, 0, 0);
  xB.globalCompositeOperation = 'source-over'; xB.drawImage(WARM, 0, 0); xB.globalCompositeOperation = 'destination-in'; xB.filter = 'blur(1.6px)'; xB.drawImage(cMask, 0, 0, W, H); xB.filter = 'none';
  V.drawImage(cB, 0, 0);
  V.globalCompositeOperation = 'multiply'; V.filter = 'blur(1.4px)'; V.drawImage(cTint, 0, 0, W, H); V.filter = 'none'; V.globalCompositeOperation = 'source-over';
  const lit = smooth(0, 0.3, t - tAtX(BX + 234 * BS) + 0.25), flick = 1 + 0.07 * Math.sin(t * 31) + 0.05 * Math.sin(t * 17.3 + 1);
  const bob = boatBob(t), lp = lanternPos(t);
  // boat reflection: the sprite upside down, broken into drifting horizontal slices
  V.save(); V.globalCompositeOperation = 'multiply';
  const ox = SPR.ox - SPR.x0, oy = SPR.oy - SPR.y0, RH = 200;
  for (let i = 0; i < RH / 6; i++) {
    const dy = i * 6, sy = oy - dy / 0.62 - 6 / 0.62; if (sy < 0) break;
    const wob = Math.sin(dy * 0.11 + t * 3.2) * (2 + dy * 0.05) + Math.sin(dy * 0.31 - t * 2.1) * 2;
    V.globalAlpha = 0.5 * (1 - dy / RH) * (0.55 + 0.45 * Math.sin(dy * 0.5 + t * 2 + 1));
    V.drawImage(BOAT, 0, sy, SPR.w, 6 / 0.62, BX - ox + wob, BY + 8 + dy + bob[0], SPR.w, 6.5);
  }
  V.restore();
  // lantern light on the water
  if (lit > 0) {
    V.save(); V.globalCompositeOperation = 'screen';
    for (let i = 0; i < 16; i++) { const yy = BY + 16 + i * 13, w = (26 - i * 0.6) * (0.6 + 0.4 * Math.sin(i * 1.7 + t * 4)) * lit; V.fillStyle = `rgba(255,${200 - i * 5},90,${0.55 * lit * (1 - i / 17)})`; V.beginPath(); V.ellipse(lp[0] + Math.sin(i * 0.9 + t * 3) * 5, yy, w, 3.2, 0, 0, TAU); V.fill(); }
    V.restore();
  }
  // rings around the hull
  for (let k = 0; k < 3; k++) { const u = ((t * 0.45 + k / 3) % 1), rx = 250 + u * 150; V.save(); V.globalAlpha = (1 - u) * 0.5; ink(V, ell(BX, BY + 10, rx, 16 + u * 22, 0.5 + k * 2, 0.5 + k * 2 + 4.2), { raw: true, w: 1.8, seed: 40 + k, skip: 0.3 }); V.restore(); }
  for (const b of BIRDS) if (t < b.t0) drawBird(b, t);
  // boat
  V.save(); V.globalCompositeOperation = 'multiply'; V.translate(BX, BY + bob[0]); V.rotate(bob[1]); V.drawImage(BOAT, -ox, -oy); V.restore();
  // lantern: the lit paper is lifted back to white-gold, with a warm halo washed around it
  if (lit > 0) {
    const L = lit * flick;
    V.save(); V.globalCompositeOperation = 'screen';
    let g = V.createRadialGradient(lp[0], lp[1], 0, lp[0], lp[1], 240); g.addColorStop(0, `rgba(255,220,130,${0.9 * L})`); g.addColorStop(0.22, `rgba(255,176,76,${0.55 * L})`); g.addColorStop(0.6, `rgba(255,120,60,${0.16 * L})`); g.addColorStop(1, 'rgba(255,120,60,0)');
    V.fillStyle = g; V.fillRect(lp[0] - 240, lp[1] - 240, 480, 480);
    V.globalCompositeOperation = 'source-over'; V.fillStyle = `rgba(255,240,170,${0.9 * lit})`; V.beginPath(); V.ellipse(lp[0], lp[1], 13 * BS, 19 * BS, bob[1], 0, TAU); V.fill();
    V.fillStyle = `rgba(255,252,236,${0.9 * lit})`; V.beginPath(); V.ellipse(lp[0], lp[1] + 3, 6 * BS, 10 * BS, 0, 0, TAU); V.fill();
    V.restore();
    ink(V, ell(lp[0], lp[1], 15 * BS, 21 * BS, 0.4, 0.4 + TAU * 0.93), { raw: true, w: 2, seed: 77, col: 'rgba(120,40,30,0.8)' });
  }
  // reeds (cool sheet where the paper is still cool, warm sheet where the wash has reached)
  xRc.globalCompositeOperation = 'source-over'; xRc.clearRect(0, 0, W, H); xRw.globalCompositeOperation = 'source-over'; xRw.clearRect(0, 0, W, H);
  for (let s = 0; s < 2; s++) { sheared(xRc, REEDC[s], s, t); sheared(xRw, REEDW[s], s, t); }
  xRc.globalCompositeOperation = 'destination-out'; xRc.drawImage(cMask, 0, 0, W, H); xRw.globalCompositeOperation = 'destination-in'; xRw.drawImage(cMask, 0, 0, W, H);
  V.globalCompositeOperation = 'multiply'; V.drawImage(cRc, 0, 0); V.drawImage(cRw, 0, 0); V.globalCompositeOperation = 'source-over';
  for (const b of BIRDS) if (t >= b.t0) drawBird(b, t);
  plane(t);
  V.globalCompositeOperation = 'multiply'; V.drawImage(PAPER, 0, 0); V.globalCompositeOperation = 'source-over';
}
window.DUR = 4; window.planeAt = planeAt; window.planeRot = planeRot;
window.seek = (t) => { frame(clamp(+t, 0, 4)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
