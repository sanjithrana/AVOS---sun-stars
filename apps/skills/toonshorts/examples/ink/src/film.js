'use strict';
// Old ink cartoon, 4 s: a paper plane knocks a grumpy gentleman's bowler off, a pigeon takes it.
const HIT = 1.7, GRAB = 2.55;
function planeAt(t) {
  const x = -140 + 340 * t + (120 / PI) * Math.sin(PI * t / 2);
  const bump = smooth(HIT, HIT + 0.3, t) * (1 - smooth(2.5, 3.3, t));
  const y = 1000 - 110 * Math.pow(Math.sin(PI * t / 4), 2) - 40 * bump;
  return [x, y];
}
function planeRot(t) { const a = planeAt(t - 0.01), b = planeAt(t + 0.01); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
const rectP = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function starPts(cx, cy, n, r0, r1, seed = 0, rot = 0) {
  const P = [];
  for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, r = (i % 2 ? r0 : r1) * (0.8 + 0.4 * h2(i, seed)); P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return P;
}

// ================= background (drawn once) =================
function building(x, y, w, h, r, col, sh, lw) {
  const P = rectPts(x, y, w, h + 12), p = pathOf(P);
  fillC(p, col); tone(p, rectP(x + w * 0.7, y, w * 0.3, h + 12), sh);
  const cols = Math.max(2, Math.floor(w / 32)), rows = Math.floor((h - 10) / 40);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const k = r(); if (k < 0.2) continue;
    const wx = x + 12 + j * (w - 18) / cols, wy = y + 16 + i * 40;
    if (k < 0.5) { C.fillStyle = PAL.mustardL; C.fillRect(wx, wy, 11, 20); }
    line([wx, wy], [wx, wy + 20], { w: lw * 0.8 }); line([wx - 1, wy], [wx + 12, wy], { w: lw * 0.7 });
    if (k > 0.7) line([wx + 11, wy], [wx + 11, wy + 20], { w: lw * 0.6 });
  }
  line([x, y + h + 12], [x, y - 4], { w: lw, tin: 0.05 }); line([x - 5, y], [x + w + 5, y], { w: lw * 1.2 }); line([x + w, y - 4], [x + w, y + h + 12], { w: lw * 1.3, tout: 0.05 });
  const k = r();
  if (k < 0.3) { // water tank
    const tx = x + w * 0.3, ty = y - 44;
    line([tx + 4, y], [tx + 8, ty + 30], { w: lw }); line([tx + 40, y], [tx + 36, ty + 30], { w: lw });
    shape(rectPts(tx, ty, 44, 30), sh, { poly: true, edges: true, w: lw });
    shape([[tx - 5, ty], [tx + 22, ty - 20], [tx + 49, ty]], col, { poly: true, edges: true, w: lw });
  } else if (k < 0.55) { line([x + w * 0.5, y], [x + w * 0.5, y - 60 - r() * 30], { w: lw, tin: 0.02, tout: 0.5 }); line([x + w * 0.5 - 14, y - 34], [x + w * 0.5 + 14, y - 34], { w: lw * 0.7 }); }
  else if (k < 0.8) { const sw = w * 0.56, sx = x + (w - sw) / 2; shape(rectPts(sx, y - 36, sw, 36), col, { poly: true, edges: true, w: lw }); if (r() < 0.6) shape([[sx + 6, y - 36], [sx + sw / 2, y - 80], [sx + sw - 6, y - 36]], sh, { poly: true, edges: true, w: lw }); }
  else { shape(rectPts(x + w * 0.62, y - 46, 18, 46), sh, { poly: true, edges: true, w: lw }); }
}
function drawBackground() {
  const r = rng(31);
  C.fillStyle = PAL.paper; C.fillRect(0, 0, W, H);
  // sun
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.1, r0 = 96 + (i % 2) * 8, r1 = 128 + (i % 2) * 22; line([585 + Math.cos(a) * r0, 600 + Math.sin(a) * r0], [585 + Math.cos(a) * r1, 600 + Math.sin(a) * r1], { w: 6, tin: 0.1, tout: 0.6 }); }
  shape(ellP(585, 600, 76, 76), PAL.mustard, { poly: true, shade: PAL.mustardD, w: 6 });
  // skyline, two rows
  let x = -30;
  while (x < W + 20) { const w = 84 + r() * 90, h = 190 + r() * 230; building(x, 1150 - h, w, h, r, PAL.greyL, PAL.grey, 3); x += w + (r() < 0.3 ? 16 : 0); }
  x = -70;
  while (x < W + 20) { const w = 120 + r() * 120, h = 80 + r() * 120; building(x, 1150 - h, w, h, r, PAL.grey, PAL.greyD, 3.6); x += w + r() * 60; }
  // hedge
  const hp = [[-40, 1200]];
  for (let hx = -40; hx <= W + 60; hx += 58) { hp.push([hx, 1112 + r() * 10]); hp.push([hx + 29, 1086 + r() * 16]); }
  hp.push([W + 60, 1200]);
  const hs = spline(hp, false, 6).concat([[W + 60, 1230], [-40, 1230]]);
  shape(hs, PAL.tealD, { poly: true, w: 0 }); pen(spline(hp.slice(1, -1), false, 6), { raw: true, w: 6, tin: 0.02, tout: 0.02 });
  tone(pathOf(hs), rectP(0, 1140, W, 100), PAL.tealDD);
  for (let i = 0; i < 46; i++) { const lx = r() * W, ly = 1100 + r() * 60; pen([[lx, ly], [lx + 9, ly + 9], [lx + 20, ly + 1]], { w: 3.2 }); }
  // lawn + path
  C.fillStyle = PAL.teal; C.fillRect(0, 1172, W, H - 1172);
  K.globalCompositeOperation = 'destination-out'; K.fillRect(0, 1172, W, H); K.globalCompositeOperation = 'source-over';
  line([-10, 1172], [W + 10, 1170], { w: 5, tin: 0.02, tout: 0.02, wob: 3 });
  const path = [[-20, 1392], [300, 1384], [700, 1380], [1100, 1372], [1100, 1496], [700, 1506], [300, 1514], [-20, 1526]];
  fillC(pathOf(path), PAL.cream);
  tone(pathOf(path), rectP(0, 1484, W, 60), PAL.greyL);
  pen([path[0], path[1], path[2], path[3]], { w: 5, tin: 0.02, tout: 0.02, wob: 2.5 }); pen([path[7], path[6], path[5], path[4]], { w: 6, tin: 0.02, tout: 0.02, wob: 2.5 });
  for (let i = 0; i < 26; i++) { const px = r() * W, py = 1400 + r() * 90; pen(ellP(px, py, 5 + r() * 6, 3 + r() * 2, 0, 0.4, 4.6, 6), { raw: true, w: 2.6 }); }
  // grass ticks and flowers
  for (let i = 0; i < 90; i++) {
    const gx = r() * W, gy = (i < 22 ? 1190 + r() * 180 : 1540 + r() * 360), s = 0.8 + r() * 0.7;
    for (let k = -1; k <= 1; k++) pen([[gx + k * 7 * s, gy], [gx + k * 10 * s, gy - 12 * s], [gx + k * 16 * s, gy - 24 * s - (k === 0 ? 8 : 0)]], { w: 3.4, tin: 0.05, tout: 0.6 });
    if (i % 7 === 0) { const fx = gx + 40, fy = gy - 6; shape(ellP(fx, fy, 8, 8), i % 14 ? PAL.mustard : PAL.cream, { poly: true, w: 3 }); line([fx, fy + 8], [fx - 3, fy + 26], { w: 3 }); }
  }
  // lawn shadow patches (two-tone)
  for (let i = 0; i < 7; i++) { const sx = r() * W, sy = 1560 + r() * 330; C.fillStyle = PAL.tealD; C.globalAlpha = 0.5; C.fill(pathOf(ellP(sx, sy, 90 + r() * 120, 10 + r() * 8))); C.globalAlpha = 1; }
  tree(r);
  bench();
}
function tree(r) {
  // trunk + branch
  const tr = limbPoly([[112, 1440], [124, 1200], [150, 980], [170, 800]], 112, 62);
  const tp = shape(tr, PAL.grey, { poly: true, shade: PAL.greyD, sd: [-16, -4], w: 6 });
  shape([[40, 1440], [80, 1404], [120, 1420], [165, 1402], [205, 1442]], PAL.grey, { poly: true, w: 0 }); pen([[40, 1442], [80, 1404], [112, 1424]], { w: 6 }); pen([[205, 1444], [170, 1404], [140, 1424]], { w: 6 });
  for (let i = 0; i < 9; i++) { const by = 900 + i * 58, bx = 118 + i * -1 + r() * 40; pen([[bx, by], [bx + 8, by + 26], [bx - 2, by + 52]], { w: 3.4 }); }
  shape(ellP(140, 1150, 15, 24, 0.1), PAL.greyD, { poly: true, w: 4 });
  const br = limbPoly([[150, 930], [230, 842], [300, 818], [372, 812]], 44, 16);
  shape(br, PAL.grey, { poly: true, shade: PAL.greyD, sd: [-2, -9], w: 5 });
  pen([[330, 814], [352, 790], [366, 772]], { w: 5, tout: 0.6 });
  // canopy: three leafy blobs
  shape(scallop(150, 655, 268, 196, 13, 0.2, 1.3), PAL.tealD, { poly: true, shade: PAL.tealDD, sd: [-22, -26], w: 7 });
  shape(scallop(40, 730, 170, 128, 9, 0.22, 0.4), PAL.tealD, { poly: true, shade: PAL.tealDD, sd: [-16, -18], w: 6 });
  shape(scallop(290, 610, 150, 112, 9, 0.22, 2.2), PAL.teal, { poly: true, shade: PAL.tealD, sd: [-16, -18], w: 6 });
  for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()), lx = 150 + Math.cos(a) * d * 230, ly = 655 + Math.sin(a) * d * 160; pen([[lx, ly], [lx + 10, ly + 12], [lx + 24, ly + 2]], { w: 3.6 }); }
}
function bench() {
  G.save(); G.translate(120, 0);
  // legs and arm scrolls (iron)
  for (const [lx, dir] of [[262, -1], [784, 1]]) {
    pen([[lx, 1296], [lx + dir * 4, 1370], [lx + dir * 24, 1436]], { w: 12, tin: 0.02, tout: 0.1, nib: 0.2 });
    pen([[lx - dir * 52, 1296], [lx - dir * 46, 1370], [lx - dir * 60, 1436]], { w: 9, tin: 0.02, tout: 0.1, nib: 0.2 });
    line([lx + dir * 8, 1438], [lx + dir * 44, 1440], { w: 8 });
    shape(rectPts(lx - 13, 1086, 26, 190), PAL.greyD, { poly: true, edges: true, w: 5 });
    pen([[lx + dir * 6, 1262], [lx + dir * 56, 1236], [lx + dir * 62, 1196], [lx + dir * 34, 1184], [lx + dir * 24, 1206], [lx + dir * 40, 1214]], { w: 9, tin: 0.05, tout: 0.5, nib: 0.2 });
  }
  for (const y of [1104, 1172]) { const P = rectPts(228, y, 590, 50), p = shape(P, PAL.brick, { poly: true, edges: true, w: 5.5 }); tone(p, rectP(228, y + 34, 590, 16), PAL.brickD); line([260, y + 18], [520, y + 16], { w: 2.6 }); line([600, y + 28], [770, y + 26], { w: 2.6 }); }
  const S = rectPts(212, 1262, 624, 36), sp = shape(S, PAL.brick, { poly: true, edges: true, w: 6 }); tone(sp, rectP(212, 1284, 624, 14), PAL.brickD);
  // cast shadow under the bench on the path
  C.fillStyle = PAL.grey; C.fill(pathOf(ellP(540, 1452, 330, 16)));
  G.restore();
}

// ================= moving things =================
function cloud(x, y, s, seed) {
  const P = scallop(0, 0, 150 * s, 46 * s, 6, 0.45, seed, PI, TAU).concat([[150 * s, 0], [130 * s, 22 * s], [-130 * s, 22 * s], [-150 * s, 0]]);
  G.at(x, y, 0, 1, 1, () => { const p = shape(P, PAL.cream, { poly: true, w: 5 }); tone(p, rectP(-200 * s, 4 * s, 400 * s, 40 * s), PAL.greyL); });
}
function lamp(tc) {
  const LX = 1004;
  const tau = tc - 3.45, dx = tau > 0 ? 54 * Math.exp(-2.4 * tau) * Math.sin(13 * tau) : 0;
  const P = [[LX, 1424], [LX + dx * 0.08, 1200], [LX + dx * 0.45, 960], [LX + dx, 748]];
  shape([[856, 1444], [866, 1418], [884, 1408], [886, 1380], [914, 1380], [916, 1408], [934, 1418], [944, 1444]].map((p) => [p[0] + LX - 900, p[1]]), PAL.greyD, { poly: true, w: 6 });
  shape(limbPoly(P, 26, 16), PAL.greyD, { poly: true, shade: PAL.char, sd: [-7, 0], w: 5.5 });
  line([LX - 14, 1300], [LX + 14, 1300], { w: 5 }); line([LX - 14, 1316], [LX + 14, 1316], { w: 5 });
  const rot = Math.atan2(dx - dx * 0.45, 212) * 1.2;
  G.at(LX + dx, 750, rot, 0.92, 0.92, () => {
    pen([[-64, -6], [-50, -30], [-24, -22], [0, -4]], { w: 6 }); pen([[64, -6], [50, -30], [24, -22], [0, -4]], { w: 6 });
    line([-70, -4], [70, -4], { w: 8, nib: 0.1, tin: 0.05, tout: 0.05 });
    shape([[-26, -12], [26, -12], [18, -30], [-18, -30]], PAL.greyD, { poly: true, w: 5 });
    const g = shape([[-24, -30], [24, -30], [42, -118], [-42, -118]], PAL.mustardL, { poly: true, edges: true, w: 5.5 });
    tone(g, rectP(8, -120, 40, 100), PAL.mustard);
    line([0, -32], [0, -116], { w: 3.5 });
    shape([[-54, -118], [54, -118], [26, -150], [-26, -150]], PAL.greyD, { poly: true, w: 5.5 });
    shape(ellP(0, -162, 11, 11), PAL.greyD, { poly: true, w: 4.5 });
    if (tau > 0 && tau < 0.5) for (let i = 0; i < 3; i++) pen([[-78 - i * 16, -100 + i * 26], [-92 - i * 16, -84 + i * 26], [-80 - i * 16, -66 + i * 26]], { w: 4.5 });
  });
}
function hat(x, y, rot, sc = 1) {
  G.at(x, y, rot, sc, sc, () => {
    const cr = shape([[-78, 2], [-80, -40], [-58, -80], [0, -94], [58, -80], [80, -40], [78, 2]], PAL.char, { w: 6.5 });
    tone(cr, rectP(-90, -28, 180, 24), PAL.brick);
    line([-80, -28], [80, -28], { w: 3.5 }); line([-80, -5], [80, -5], { w: 3 });
    pen([[-50, -60], [-34, -78], [-8, -84]], { w: 8, col: PAL.greyL });
    shape(limbPoly([[-124, -12], [-70, 8], [0, 14], [70, 8], [124, -12]], 13, 13), PAL.char, { poly: true, w: 6 });
    pen([[-96, 0], [-40, 13], [30, 15]], { w: 4, col: PAL.greyL });
  });
}
function pigeon(x, y, o = {}) {
  const fly = o.fly, rot = o.rot || 0, sc = 1.22;
  G.at(x, y, rot, sc, sc, () => {
    // tail
    shape([[-40, 0], [-104, -14], [-112, 6], [-100, 26], [-40, 20]], PAL.greyD, { poly: true, w: 5 });
    line([-98, 4], [-56, 8], { w: 3 });
    // far wing
    if (fly) G.at(4, -14, fly > 0 ? -0.9 : 1.2, 1, 1, () => shape([[0, 0], [-26, -46], [-40, -100], [-14, -92], [6, -104], [22, -78], [36, -40], [30, 0]], PAL.greyD, { w: 5 }));
    // legs
    if (o.carry) { line([-4, 26], [-8, 60], { w: 5 }); line([14, 26], [12, 60], { w: 5 }); }
    else if (!fly) { for (const lx of [-6, 14]) { line([lx, 28], [lx, 44], { w: 4.5 }); pen([[lx - 9, 46], [lx, 43], [lx + 11, 46]], { w: 4 }); } }
    else { pen([[-10, 26], [-30, 36], [-44, 34]], { w: 4.5 }); }
    // body
    shape([[-50, 4], [-30, -24], [10, -34], [44, -22], [56, 2], [40, 28], [0, 36], [-34, 26]], PAL.grey, { shade: PAL.greyD, w: 5.5 });
    pen([[38, -16], [50, 0], [44, 18]], { w: 9, col: PAL.tealD });
    // head
    const hx = 54 + (o.lookX || 0) * 4, hy = -40 + (o.duck || 0);
    shape(ellP(hx, hy, 25, 24), PAL.grey, { poly: true, w: 5.5 });
    shape([[hx + 20, hy - 8], [hx + 52, hy + 2], [hx + 20, hy + 10]], PAL.mustard, { poly: true, w: 4.5 });
    shape(ellP(hx + 6, hy - 6, 10, 11), PAL.white, { poly: true, w: 3.5 });
    inkFill(ellP(hx + 8 + (o.lookX || 0) * 3, hy - 5 + (o.lookY || 0) * 3, 4.6, 6), { poly: true });
    // near wing
    if (fly) G.at(-4, -8, fly > 0 ? -1.15 : 0.95, 1, 1, () => { shape([[0, 0], [-30, -50], [-46, -112], [-18, -100], [4, -118], [24, -86], [40, -44], [34, 0]], PAL.greyL, { shade: PAL.grey, w: 5.5 }); pen([[-16, -86], [-4, -50], [4, -20]], { w: 3 }); pen([[8, -98], [14, -56], [18, -22]], { w: 3 }); });
    else { shape([[-44, 2], [-14, -20], [26, -14], [34, 6], [4, 20], [-30, 16]], PAL.greyL, { shade: PAL.grey, w: 5 }); pen([[-26, 6], [0, 8], [20, 2]], { w: 3 }); }
  });
}
function plane(t) {
  const [x, y] = planeAt(t), rot = planeRot(t);
  // dotted motion trail
  for (let k = 1; k <= 9; k++) {
    const tt = t - 0.1 - k * 0.055, a = planeAt(tt), b = planeAt(tt + 0.026);
    const off = Math.sin(k * 1.9) * 3;
    line([a[0] - 20, a[1] + 16 + off], [b[0] - 20, b[1] + 16 + off], { w: 6.5 - k * 0.45, tin: 0.3, tout: 0.3, seed: 900 + k + Math.floor(t * 12) });
    if (k % 3 === 1) line([a[0] - 6, a[1] - 22 - off], [b[0] + 12, b[1] - 22 - off], { w: 3.5, seed: 950 + k + Math.floor(t * 12) });
  }
  G.at(x, y, rot, 1, 1, () => {
    const A = [114, 6], B = [-110, -32], Cc = [-96, 4], D = [-76, 42], E = [-66, -64];
    shape([A, E, B], PAL.greyL, { poly: true, edges: true, w: 5, seed: 801 });
    const k = shape([A, Cc, D], PAL.grey, { poly: true, edges: true, w: 5.5, seed: 804 });
    shape([A, B, Cc], PAL.white, { poly: true, edges: true, w: 6, seed: 807 });
    line([-60, -10], [40, 0], { w: 2.6, seed: 811 });
  });
}

// ---- the gentleman. origin = hip on the bench seat
const MAN = [620, 1275];
function hand(x, y, rot, fist) {
  G.at(x, y, rot, 1, 1, () => {
    if (fist) {
      shape([[-30, -8], [-22, -30], [4, -36], [28, -26], [34, 0], [24, 26], [-6, 32], [-28, 18]], PAL.cream, { shade: PAL.greyL, w: 6 });
      pen([[-12, -30], [-8, -14]], { w: 3.6 }); pen([[4, -34], [6, -16]], { w: 3.6 }); pen([[19, -28], [19, -12]], { w: 3.6 });
      shape([[-26, 4], [-4, -6], [14, 4], [8, 18], [-16, 20]], PAL.cream, { w: 5 });
    } else {
      for (let i = 0; i < 4; i++) shape(limbPoly([[4, -18 + i * 13], [30, -20 + i * 14]], 15, 13), PAL.cream, { poly: true, w: 4.5 });
      shape(ellP(-4, 0, 24, 27), PAL.cream, { poly: true, shade: PAL.greyL, w: 5.5 });
    }
  });
}
function head(e) {
  const skin = e.flush > 0.5 ? PAL.brickL : PAL.cream, sk2 = e.flush > 0.5 ? PAL.brick : PAL.greyL;
  const jaw = e.mouth * 26;
  // ear + back hair
  shape([[-118, 24], [-104, 70], [-70, 96], [-60, 40], [-84, -6]], PAL.grey, { shade: PAL.greyD, w: 5 });
  for (let i = 0; i < 4; i++) pen([[-112 + i * 9, 34 + i * 14], [-98 + i * 9, 48 + i * 13], [-90 + i * 8, 66 + i * 10]], { w: 3 });
  shape(ellP(-98, -4, 25, 36, -0.15), skin, { poly: true, shade: sk2, sd: [-5, -6], w: 5.5 });
  pen([[-104, -20], [-112, 0], [-98, 16], [-92, 2]], { w: 3.6 });
  // skull + jowls
  const hp = shape([[-8, -104], [56, -94], [94, -52], [92, 0], [104, 46], [84, 96 + jaw], [28, 112 + jaw], [-44, 100 + jaw * 0.4], [-96, 56], [-106, -12], [-80, -74]], skin, { shade: sk2, sd: [-12, -13], w: 7 });
  // jowl / cheek lines
  if (e.flush <= 0.5) { C.fillStyle = PAL.brickL; C.fill(pathOf(ellP(-30, 22, 26, 20))); }
  // eyes
  const eyes = [[36, -26, 25, 31], [86, -30, 19, 28]];
  for (let i = 0; i < 2; i++) {
    const [ex, ey, rx, ry] = eyes[i], wide = 1 + e.wide * 0.22;
    if (e.shut) { pen([[ex - rx, ey - 4], [ex, ey + 8], [ex + rx, ey - 4]], { w: 6.5 }); pen([[ex - rx * 0.8, ey + 8], [ex, ey + 2]], { w: 3 }); continue; }
    const ep = shape(ellP(ex, ey, rx * wide, ry * wide), PAL.white, { poly: true, w: 5 });
    const px = ex + e.ex * rx * 0.48, py = ey + e.ey * ry * 0.5, pr = e.wide > 0.5 ? 0.72 : 1;
    C.save(); K.save(); C.clip(ep); K.clip(ep);
    K.fillStyle = INK; K.fill(pathOf(ellP(px, py, 10.5 * pr, 14 * pr)));
    // pie-cut
    K.globalCompositeOperation = 'destination-out'; K.fill(pathOf([[px, py], [px + 14, py - 12], [px + 16, py - 2]])); K.globalCompositeOperation = 'source-over';
    if (e.lid > 0) { const lp_ = rectP(ex - 40, ey - 50, 80, 50 - ry + e.lid * ry * 2); fillC(lp_, skin); line([ex - rx - 2, ey - ry + e.lid * ry * 2], [ex + rx + 2, ey - ry + e.lid * ry * 2 + (i ? -6 : 6) * (1 - e.brow)], { w: 5.5, tin: 0.05, tout: 0.05 }); }
    C.restore(); K.restore();
  }
  // bags under the eyes
  if (!e.shut) { pen([[18, 6], [38, 14], [58, 6]], { w: 3.2 }); }
  // brows: grumpy (0) .. raised (1)
  const b = e.brow, sh = e.bshake || 0;
  pen(lpts([[4, -72], [34, -64], [66, -40]], [[4, -84], [34, -100], [62, -92]], b).map((p) => [p[0], p[1] + sh]), { w: 15, tin: 0.12, tout: 0.3, nib: 0.2 });
  pen(lpts([[70, -40], [90, -58], [112, -68]], [[72, -92], [92, -102], [112, -90]], b).map((p) => [p[0], p[1] + sh]), { w: 13, tin: 0.3, tout: 0.15, nib: 0.2 });
  if (b < 0.3) { pen([[58, -70], [64, -56]], { w: 3.4 }); pen([[72, -72], [70, -58]], { w: 3.4 }); }
  // mouth (under the moustache)
  if (e.mouth > 0.1) {
    const mp = pathOf(spline([[52, 76], [96, 64], [138, 76], [128, 92 + jaw * 1.5], [92, 100 + jaw * 1.7], [58, 92 + jaw * 1.4]], true, 8));
    K.fillStyle = INK; K.fill(mp);
    K.save(); C.save(); K.clip(mp); C.clip(mp);
    fillC(pathOf(ellP(98, 104 + jaw * 1.7, 30, 18)), PAL.brick);
    fillC(rectP(60, 62, 80, 22), PAL.white); line([62, 84], [136, 84], { w: 3 });
    K.restore(); C.restore();
  } else pen([[70, 96], [92, 88], [116, 96]], { w: 5 });
  // nose
  const np = shape([[82, -22], [118, -34], [156, -14], [168, 20], [146, 50], [108, 52], [80, 30]], e.flush > 0.5 ? PAL.brick : PAL.brickL, { shade: e.flush > 0.5 ? PAL.brickD : PAL.brick, sd: [-9, -10], w: 6.5 });
  C.fillStyle = PAL.cream; C.fill(pathOf(ellP(136, -6, 12, 7, -0.5)));
  pen([[92, 30], [84, 40], [94, 48], [104, 44]], { w: 4 });
  // moustache: two heavy drooping lobes
  const mr = e.mous || 0;
  G.at(98, 52, 0, 1, 1, () => {
    G.at(0, 0, mr, 1, 1, () => { shape([[4, -6], [-36, -12], [-88, 8], [-128, 56], [-92, 46], [-62, 60], [-28, 40], [2, 24]], PAL.greyL, { shade: PAL.grey, sd: [-6, -8], w: 6 }); for (let i = 0; i < 4; i++) pen([[-22 - i * 20, 2 + i * 3], [-44 - i * 20, 14 + i * 5], [-58 - i * 20, 34 + i * 5]], { w: 3.2 }); });
    G.at(0, 0, -mr, 1, 1, () => { shape([[-4, -6], [34, -10], [70, 8], [86, 44], [60, 34], [40, 40], [16, 30], [-2, 22]], PAL.greyL, { shade: PAL.grey, sd: [-6, -8], w: 6 }); for (let i = 0; i < 3; i++) pen([[14 + i * 16, 0 + i * 3], [30 + i * 16, 10 + i * 4], [40 + i * 15, 26 + i * 4]], { w: 3.2 }); });
  });
  // bald top: three springy hairs
  if (e.bald) for (let i = 0; i < 3; i++) { const sp = e.spring * (i - 1) * 0.5, bx = -30 + i * 22; pen([[bx, -104], [bx - 6 + sp * 30, -128], [bx + 10 + sp * 40, -146], [bx + sp * 60, -160 - 10 * Math.abs(e.spring)]], { w: 4, tin: 0.05, tout: 0.5 }); }
}
function man(tc) {
  const pre = tc < HIT, dt = tc - HIT, imp = pre ? 0 : Math.exp(-dt * 6);
  const angry = smooth(2.42, 2.7, tc), ph = tc * TAU * 3, shk = angry * Math.sin(ph);
  const notice = smooth(1.38, 1.48, tc) * (pre ? 1 : 0);
  G.at(MAN[0], MAN[1], 0, 1, 1, () => {
    const bob = pre ? Math.sin(tc * TAU * 0.6) * 2.5 : imp * 12 - angry * 7 * Math.abs(Math.sin(ph));
    // far arm: behind the paper while reading, a shaking fist once angry
    const fx = 250 + shk * 22, fy = -446 + Math.cos(ph) * 16 * angry + (1 - angry) * 200;
    if (angry > 0.05) {
      shape(limbPoly([[70, -170 + bob], [160, -270], [214 + shk * 12, fy + 78]], 58, 46), PAL.tealDD, { poly: true, w: 6 });
      shape(limbPoly([[216 + shk * 14, fy + 72], [226 + shk * 16, fy + 50]], 52, 52), PAL.cream, { poly: true, w: 5 });
      G.at(fx, fy, 0, 1.3, 1.3, () => hand(0, 0, -0.3 + shk * 0.2, true));
      for (let i = 0; i < 3; i++) { const a = -0.5 + i * 0.5 + shk * 0.3; pen([[fx + Math.cos(a - 1) * 56, fy + Math.sin(a - 1) * 56], [fx + Math.cos(a - 0.9) * 70, fy + Math.sin(a - 0.9) * 70], [fx + Math.cos(a - 0.7) * 78, fy + Math.sin(a - 0.7) * 78]], { w: 4.5 }); }
    }
    // legs
    const tap = pre ? Math.max(0, Math.sin(tc * TAU * 2)) * 0.22 : 0, kick = angry * Math.max(0, Math.sin(ph + 1)) * 26;
    const leg = (ox, oy, col, sh, kk, tp) => {
      shape(limbPoly([[-24 + ox, -6 + oy], [78 + ox, -24 + oy], [150 + ox, -16 + oy - kk * 0.3], [168 + ox + kk * 0.5, 62 + oy - kk * 0.6], [166 + ox + kk, 138 + oy - kk]], 70, 44), col, { poly: true, shade: sh, sd: [-8, -9], w: 6 });
      G.at(146 + ox + kk, 168 + oy - kk, -tp, 1, 1, () => {
        shape([[-8, -16], [30, -44], [70, -30], [108, -8], [104, 6], [-8, 6]], PAL.char, { poly: true, w: 6 });
        shape([[-10, -18], [28, -48], [60, -34], [48, -8], [-10, -6]], PAL.cream, { poly: true, w: 5 });
        for (let i = 0; i < 3; i++) K.fill(pathOf(ellP(22 + i * 9, -34 + i * 9, 3, 3)));
        pen([[70, -22], [88, -12]], { w: 4, col: PAL.greyL });
      });
    };
    leg(38, -8, PAL.greyD, PAL.char, kick * 0.2, 0);
    leg(0, 0, PAL.grey, PAL.greyD, kick, tap);
    // torso (coat) and waistcoat belly
    G.at(0, bob, pre ? 0 : imp * 0.06 - angry * 0.03, 1, 1, () => {
      shape([[-72, -196], [-6, -214], [62, -196], [130, -134], [160, -62], [136, 6], [40, 24], [-62, 22], [-108, -40], [-112, -124]], PAL.tealD, { shade: PAL.tealDD, sd: [-14, -12], w: 7 });
      shape([[58, -190], [126, -134], [154, -62], [132, 2], [74, 14], [62, -60], [44, -130]], PAL.mustard, { shade: PAL.mustardD, sd: [-9, -9], w: 5.5 });
      for (const [bx, by] of [[104, -112], [118, -66], [112, -22]]) K.fill(pathOf(ellP(bx, by, 6, 6)));
      pen([[84, -8], [108, 4], [128, -10]], { w: 3.4, col: PAL.mustardD });
      // watch chain
      pen([[76, -52], [100, -34], [122, -50]], { w: 3.6 });
      // collar + bow tie
      shape([[24, -196], [92, -186], [80, -160], [40, -160]], PAL.white, { poly: true, w: 4.5 });
      shape([[66, -168], [96, -188], [100, -150]], PAL.brick, { poly: true, w: 4.5 }); shape([[66, -168], [40, -152], [46, -184]], PAL.brick, { poly: true, w: 4.5 });
    });
    // newspaper
    const flap = pre ? 0 : 1, fw = Math.sin(ph + 0.8);
    const jit = pre ? Math.sin(tc * TAU * 1.5) * 1.5 : 0;
    const drop = pre ? 0 : smooth(0, 0.35, dt);
    const TL = [186, -168 + jit + drop * 34 - imp * 30], TR = [352 - drop * 6, -196 - jit + drop * 30 - imp * 44 + fw * 30 * flap], BR = [362 - drop * 18 + fw * 22 * flap, 2 + drop * 30], BL = [196, 14 + drop * 26];
    const Q = (u, v) => { const a = lp(TL, TR, u), b = lp(BL, BR, u), p = lp(a, b, v), wv = flap * Math.sin(u * PI * 1.6 - ph) * 16 * u; return [p[0] + wv * 0.3, p[1] + wv]; };
    const far = () => { // far hand on the right edge
      if (angry > 0.05) return;
      const p = Q(1, 0.4); for (let i = 0; i < 4; i++) shape(limbPoly([[p[0] + 10, p[1] + i * 14], [p[0] - 22, p[1] + 2 + i * 14]], 15, 13), PAL.cream, { poly: true, w: 4.5 });
    };
    const top = [], bot = [];
    for (let i = 0; i <= 8; i++) { top.push(Q(i / 8, 0)); bot.unshift(Q(i / 8, 1)); }
    const sheet = top.concat(bot), pp = shape(sheet, PAL.white, { poly: true, w: 0 });
    tone(pp, pathOf([Q(0.5, 0), Q(1, 0), Q(1, 1), Q(0.5, 1)]), PAL.cream);
    tone(pp, pathOf([Q(0.86, 0), Q(1, 0), Q(1, 1), Q(0.8, 1)]), PAL.greyL);
    pen(top, { raw: true, w: 5.5, tin: 0.03, tout: 0.03 }); pen(bot, { raw: true, w: 5.5, tin: 0.03, tout: 0.03 }); line(Q(0, 0), Q(0, 1), { w: 5.5 }); line(Q(1, 0), Q(1, 1), { w: 6 });
    line(Q(0.5, 0), Q(0.5, 1), { w: 3 });
    line(Q(0.07, 0.09), Q(0.43, 0.09), { w: 9, nib: 0.1, tin: 0.04, tout: 0.04 }); line(Q(0.57, 0.09), Q(0.93, 0.09), { w: 9, nib: 0.1, tin: 0.04, tout: 0.04 });
    for (let c = 0; c < 2; c++) for (let i = 0; i < 9; i++) {
      const u0 = c ? 0.57 : 0.07, v = 0.2 + i * 0.085;
      if (c === 0 && i > 4) continue; if (c === 1 && i < 4) continue;
      line(Q(u0, v), Q(u0 + 0.36 - (i % 3 === 2 ? 0.12 : 0), v), { w: 2.8, tin: 0.05, tout: 0.05 });
    }
    shape([Q(0.08, 0.64), Q(0.42, 0.64), Q(0.42, 0.92), Q(0.08, 0.92)], PAL.grey, { poly: true, edges: true, w: 3.4 });
    shape([Q(0.58, 0.18), Q(0.92, 0.18), Q(0.92, 0.46), Q(0.58, 0.46)], PAL.mustardL, { poly: true, edges: true, w: 3.4 });
    far();
    // near arm, holding the left edge
    const hp_ = Q(0, 0.48);
    G.at(0, bob * 0.6, 0, 1, 1, () => {
      shape(limbPoly([[-40, -150], [34, -62], [hp_[0] - 34, hp_[1] + 6]], 64, 48), PAL.tealD, { poly: true, shade: PAL.tealDD, sd: [-9, -10], w: 6.5 });
      shape(limbPoly([[hp_[0] - 44, hp_[1] + 7], [hp_[0] - 26, hp_[1] + 5]], 54, 52), PAL.white, { poly: true, w: 5 });
    });
    hand(hp_[0] - 2, hp_[1] + 2, 0.05, false);
    // head
    const up = pre ? 0 : smooth(0.1, 0.35, dt);
    const hrot = (pre ? notice * -0.07 + Math.sin(tc * TAU * 0.6) * 0.012 : imp * 0.3 - up * 0.2 + shk * 0.035);
    const e = { ex: 0.55, ey: 0.75, lid: 0.45, brow: 0, mouth: 0, flush: 0, wide: 0, shut: false, bald: !pre, spring: 0, mous: 0, bshake: 0 };
    if (pre) {
      e.ex = 0.3 + 0.5 * Math.sin(tc * TAU * 0.9); e.mous = Math.sin(tc * TAU * 1.2) > 0.7 ? 0.08 : 0;
      if (tc > 0.62 && tc < 0.74) e.shut = true;
      if (notice > 0) { e.ex = -0.95; e.ey = -0.5; e.lid = 0.1; e.brow = 0.75; e.wide = 0.5; }
    } else if (dt < 0.13) { e.shut = true; e.brow = 0.2; e.mous = -0.3; e.spring = 1; }
    else if (angry < 0.5) { e.ex = 0.5 + dt * 0.5; e.ey = -0.85; e.lid = 0; e.brow = 1; e.wide = 1; e.mouth = 0.5; e.spring = Math.cos(dt * 30) * Math.exp(-dt * 3); e.mous = -0.15; }
    else { e.ex = 0.9; e.ey = -0.7; e.lid = 0.22; e.brow = 0; e.mouth = 0.55 + 0.45 * Math.max(0, Math.sin(ph)); e.flush = 1; e.spring = shk * 0.5; e.mous = -0.12 + shk * 0.1; e.bshake = shk * 3; }
    const hx = 30 + (pre ? 0 : imp * 22), hy = -242 + bob + (pre ? 0 : imp * 26 - up * 8);
    G.at(hx, hy, hrot, 1 + imp * 0.1, 1 - imp * 0.12, () => {
      head(e);
      if (pre) hat(-10, -92, -0.1);
    });
    // steam of rage
    if (angry > 0.5) for (let i = 0; i < 3; i++) {
      const v = ((tc * 1.6 + i / 3) % 1), sx = hx - 60 - v * 90 - i * 10, sy = hy - 120 - v * 90;
      shape(scallop(sx, sy, 14 + v * 22, 12 + v * 18, 5, 0.4, i + Math.floor(tc * 12)), PAL.white, { poly: true, w: 4 });
    }
  });
}
function hatFlight(tc) {
  if (tc < HIT) return null;
  const u = inv(HIT, GRAB, tc);
  if (tc < GRAB) return [640 + 150 * u, 941 - 350 * (1 - (1 - u) * (1 - u)), -0.1 + (TAU + PI * 0.9 + 0.1) * eOut(u)];
  const p = pigeonPos(tc); return [p[0] + 2, p[1] + 78, PI * 0.9 + 0.16 * Math.sin(tc * 16)];
}
function pigeonPos(tc) {
  return [kf(tc, [[1.85, 310, 's'], [GRAB, 790, 's'], [3.7, 1270, 'in']]), kf(tc, [[1.85, 746, 's'], [2.1, 724, 's'], [GRAB, 517, 'out'], [2.8, 566, 's'], [3.7, 505, 's']])];
}

function frame(t) {
  const tc = Math.floor(t * 12 + 1e-6) / 12;
  G.reset(); SEED = 1; BOIL = 0;
  C.clearRect(0, 0, W, H); K.clearRect(0, 0, W, H);
  C.drawImage(bgC, 0, 0); K.drawImage(bgK, 0, 0);
  BOIL = Math.floor(t * 12 + 1e-6);
  cloud(850 + tc * 9, 505, 0.85, 1.1); cloud(1010 - tc * 7, 760, 0.7, 2.7);
  lamp(tc);
  // leaves shaken off the tree as the plane rushes under it
  for (let i = 0; i < 7; i++) {
    const t0 = 0.5 + i * 0.13, v = tc - t0; if (v < 0 || v > 2.6) continue;
    const lx = 110 + i * 46 + v * 60 + Math.sin(v * 5 + i) * 26, ly = 830 + v * 190 + Math.cos(v * 4 + i) * 10;
    if (ly > 1420) continue;
    G.at(lx, ly, v * 4 + i, 1, 1, () => { shape([[-16, 0], [0, -9], [16, 0], [0, 9]], i % 2 ? PAL.teal : PAL.tealD, { w: 3.6 }); line([-12, 0], [12, 0], { w: 2 }); });
  }
  man(tc);
  // impact burst where the hat was
  if (tc >= HIT && tc < HIT + 0.2) {
    const k = (tc - HIT) / 0.2;
    shape(starPts(600, 930, 9, 44 + k * 20, 92 + k * 44, 3 + BOIL, BOIL), PAL.white, { poly: true, w: 6 });
    shape(starPts(600, 930, 7, 22, 48 + k * 10, 9 + BOIL, 0.3), PAL.mustard, { poly: true, w: 4 });
  }
  // pigeon + hat
  const hf = hatFlight(tc);
  if (tc < 1.85) {
    const pl = planeAt(tc), near = Math.exp(-Math.pow((pl[0] - 310) / 170, 2));
    const crouch = smooth(1.72, 1.85, tc);
    pigeon(310, 746 - near * 16 + crouch * 8, { lookX: clamp((pl[0] - 310) / 200, -1, 1), lookY: 1, duck: near * -4, rot: crouch * 0.15 });
    if (near > 0.5) { pen([[262, 690], [250, 672]], { w: 4 }); pen([[300, 672], [298, 650]], { w: 4 }); pen([[340, 684], [352, 664]], { w: 4 }); }
  } else {
    const p = pigeonPos(tc), fl = (BOIL % 2) ? 1 : -1, carry = tc >= GRAB;
    if (hf && carry) hat(hf[0], hf[1], hf[2], 1);
    pigeon(p[0], p[1], { fly: fl, carry, rot: carry ? -0.12 : -0.3 * (1 - inv(2.25, GRAB, tc)) - 0.1, lookX: 1 });
    for (let i = 0; i < 2; i++) pen([[p[0] - 130 - i * 30, p[1] + 10 + i * 24], [p[0] - 160 - i * 30, p[1] + 14 + i * 24], [p[0] - 196 - i * 30, p[1] + 8 + i * 24]], { w: 4.5 });
  }
  if (hf && tc < GRAB) {
    hat(hf[0], hf[1], hf[2], 1);
    for (let i = 0; i < 3; i++) { const a = hf[2] + i * 2.1; pen(ellP(hf[0], hf[1] - 30, 120 + i * 8, 100 + i * 8, 0, a, a + 0.7, 6), { raw: true, w: 4 }); }
  }
  // anger doodles
  if (tc > 2.8) {
    const j = (k) => (h2(BOIL, k) - 0.5) * 8, bx = 400, by = 900;
    pen(ellP(bx + j(1), by + j(2), 30, 30, 0, 0, TAU * 2.2, 40).map((p, i) => [bx + j(1) + (p[0] - bx - j(1)) * (i / 40), by + j(2) + (p[1] - by - j(2)) * (i / 40)]), { raw: true, w: 6 });
    shape(starPts(bx + 84 + j(3), by - 50 + j(4), 5, 12, 30, 2, BOIL * 0.3), PAL.mustard, { poly: true, w: 4.5 });
    pen([[bx + 70 + j(5), by + 10], [bx + 96, by + 30 + j(6)], [bx + 78, by + 44], [bx + 108 + j(7), by + 70]], { raw: true, w: 6.5 });
  }
  plane(t);
  present(t);
}

// build the static background once
G.reset(); drawBackground();
bgC.getContext('2d').drawImage(cC, 0, 0); bgK.getContext('2d').drawImage(cK, 0, 0);
window.DUR = 4;
window.planeAt = planeAt; window.planeRot = planeRot;
window.seek = (t) => { frame(clamp(+t, 0, 3.9999)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
