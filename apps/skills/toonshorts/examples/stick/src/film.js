'use strict';
// Stick-figure explainer, 4 s. 0-0.6 fold the last crease | 0.6-1.6 lift, admire, big wind-up | 1.6 release
// | 1.6-2.4 follow-through | 2.4-4 shade eyes and watch. Plane released at (300,900), leaves at (1220,1000) at t=4.
const cvs = document.getElementById('c'), X = cvs.getContext('2d');
const INK = COL.ink, ACC = COL.acc;
const LW = 11;                 // limb line width
const HEAD_R = 62, TORSO = 225, NECK = 16, UARM = 118, LARM = 112, THIGH = 132, SHIN = 128;

// ---------------------------------------------------------------- pose
function pose(t) {
  const hip = track([[0, [222, 1152]], [0.6, [222, 1152]], [0.9, [210, 1150]], [1.38, [208, 1162]], [1.6, [192, 1150], eOut], [1.95, [188, 1170]], [2.55, [226, 1150]], [4, [226, 1150]]], t);
  const lean = track([[0, 0.44], [0.6, 0.44], [0.9, 0.04], [1.38, -0.22], [1.6, -0.1, eOut], [1.95, -0.02], [2.55, -0.06], [4, -0.06]], t);
  const headTilt = track([[0, 0.28], [0.6, 0.28], [0.9, -0.12], [1.38, 0.12], [1.6, 0.0], [1.95, 0.2], [2.55, -0.1], [4, -0.1]], t);
  // throwing hand in polar coords around the shoulder (radius, angle) so the swing arcs over the top
  const handR = track([[0, [232, 0.62]], [0.6, [232, 0.62]], [0.9, [175, -0.5]], [1.12, [170, -1.2]], [1.42, [205, -1.95]], [1.6, [0, 0], eIn], [1.95, [205, 0.82], eOut], [2.3, [190, 0.2]], [2.6, [0, 0]], [4, [0, 0]]], t);
  const handL = track([[0, [390, 1150]], [0.6, [395, 1150]], [0.9, [300, 1050]], [1.38, [400, 905]], [1.6, [150, 1010], eOut], [1.95, [100, 980]], [2.55, [168, 1106]], [4, [168, 1106]]], t);
  const footL = track([[0, [150, 1400]], [1.3, [150, 1400]], [1.6, [128, 1400]], [1.85, [128, 1400]], [2.05, [170, 1366]], [2.45, [162, 1400]], [4, [162, 1400]]], t);
  const footR = track([[0, [292, 1400]], [0.95, [292, 1400]], [1.32, [300, 1318]], [1.45, [300, 1312]], [1.6, [330, 1400], eIn], [2.55, [300, 1400]], [4, [300, 1400]]], t);
  let hx = hip[0], hy = hip[1];
  // idle life: breathing / bob / follow-through wobble
  hy += Math.sin(t * 7) * 2;
  if (t > 2.55) { hy += Math.sin((t - 2.55) * 6) * 3; }
  // tiptoe while watching
  const tip = smooth(2.9, 3.3, t) * (1 - 0.3 * Math.sin((t - 2.9) * 5)) * 12;
  hy -= tip;
  const nx = hx + Math.sin(lean) * TORSO, ny = hy - Math.cos(lean) * TORSO;
  const sx = hx + Math.sin(lean) * (TORSO - 20), sy = hy - Math.cos(lean) * (TORSO - 20);
  const headA = lean + headTilt;
  const cx = nx + Math.sin(headA) * (NECK + HEAD_R), cy = ny - Math.cos(headA) * (NECK + HEAD_R);
  // throwing hand position
  let rx, ry;
  if (t < 0.6) { rx = 430 + 30 * eInOut(inv(0.05, 0.5, t)); ry = 1142 - Math.abs(Math.sin(t * 22)) * 6; }
  else if (t >= 2.6) { rx = cx + 38 + Math.sin(t * 3) * 2; ry = cy - 52; }              // flat hand over the brows
  else if (Math.abs(handR[0]) < 1e-6 && t >= 1.55 && t <= 1.65) { rx = 300; ry = 900; }
  else {
    // blend between absolute key points: compute from shoulder polar (radius 0 = the exact release / watch point)
    const rel = t < 1.6 ? [300, 900] : t < 2.6 ? [300, 900] : [cx + 38, cy - 52];
    if (t > 2.3 && t < 2.6) { const k = eInOut(inv(2.3, 2.6, t)); const a = [sx + Math.cos(0.2) * 190, sy + Math.sin(0.2) * 190], b = [cx + 38, cy - 52]; rx = lerp(a[0], b[0], k); ry = lerp(a[1], b[1], k); }
    else if (t >= 0.6 && t < 0.9) { const k = eInOut(inv(0.6, 0.9, t)); const a = [460, 1142], b = [sx + Math.cos(-0.5) * 175, sy + Math.sin(-0.5) * 175]; rx = lerp(a[0], b[0], k); ry = lerp(a[1], b[1], k); }
    else if (t >= 1.42 && t < 1.6) {
      // the throw: angle sweeps over the top, radius stays long, lands exactly on (300,900)
      const k = eIn(inv(1.42, 1.6, t)) * 0.6 + inv(1.42, 1.6, t) * 0.4;
      const ra = Math.atan2(900 - sy, 300 - sx), rr = Math.hypot(300 - sx, 900 - sy);
      const a = lerp(-1.95, ra, k), r = lerp(205, rr, k) + Math.sin(k * PI) * 30;
      rx = sx + Math.cos(a) * r; ry = sy + Math.sin(a) * r;
    } else if (t >= 1.6 && t < 1.95) {
      const k = eOut(inv(1.6, 1.95, t));
      const ra = Math.atan2(900 - sy, 300 - sx), rr = Math.hypot(300 - sx, 900 - sy);
      const a = lerp(ra, 0.82, k), r = lerp(rr, 205, k);
      rx = sx + Math.cos(a) * r; ry = sy + Math.sin(a) * r;
    } else { rx = sx + Math.cos(handR[1]) * handR[0]; ry = sy + Math.sin(handR[1]) * handR[0]; }
    void rel;
  }
  // wind-up tremble (anticipation hold)
  if (t > 1.3 && t < 1.44) { rx += Math.sin(t * 90) * 2.5; ry += Math.cos(t * 80) * 2; }
  // face
  const face = {
    look: track([[0, [0.55, 0.65]], [0.6, [0.55, 0.65]], [0.8, [0.8, -0.2]], [1.15, [0.95, 0]], [1.6, [1, -0.2]], [2.0, [1, -0.5]], [2.6, [1, -0.1]], [4, [1, -0.05]]], t),
    brow: track([[0, -1], [0.6, -1], [0.8, 0.8], [1.1, -1.3], [1.6, -1.3], [1.75, 1.2], [2.4, 0.6], [4, 0.6]], t),
    mouth: t < 0.6 ? 'tongue' : t < 1.05 ? 'smile' : t < 1.6 ? 'grit' : t < 2.2 ? 'oh' : 'grin',
    squint: t > 2.6 ? 0.55 : t > 1.1 && t < 1.6 ? 0.45 : 0,
    blink: blinkAt(t, 2.9, 0.7),
  };
  return { hx, hy, nx, ny, sx, sy, cx, cy, headA, lean, rx, ry, lhx: handL[0], lhy: handL[1], footL, footR, face, tip };
}

// ---------------------------------------------------------------- background
function room(t, pl) {
  X.fillStyle = COL.bg; X.fillRect(-400, -400, 2000, 2800);
  // soft wall panel band behind the action, floor
  X.fillStyle = COL.bg2; X.fillRect(-400, 1330, 2000, 70);
  X.fillStyle = COL.floor; X.fillRect(-400, 1400, 2000, 1400);
  line(X, [[-400, 1400], [1600, 1400]], 7);
  line(X, [[-400, 1330], [1600, 1330]], 3, COL.greyD);
  // floor shadow band + failed planes and paper balls scattered on the floor
  X.fillStyle = 'rgba(29,27,26,0.06)'; X.fillRect(-400, 1400, 2000, 26);
  floorJunk(t, pl);
  // floor boards (light)
  X.strokeStyle = 'rgba(29,27,26,0.10)'; X.lineWidth = 3;
  for (let i = 0; i < 9; i++) { X.beginPath(); X.moveTo(-200 + i * 170, 1470); X.lineTo(-260 + i * 190, 1500); X.stroke(); }

  // rug under the figure
  X.beginPath(); X.ellipse(290, 1426, 250, 30, 0, 0, TAU); X.fillStyle = COL.accL; X.fill(); X.lineWidth = 6; X.strokeStyle = INK; X.stroke();
  X.save(); X.beginPath(); X.ellipse(290, 1426, 250, 30, 0, 0, TAU); X.clip();
  for (let i = -6; i <= 6; i++) line(X, [[290 + i * 44, 1390], [290 + i * 44 + 20, 1460]], 8, COL.acc);
  X.restore();
  // pendant lamp hanging over the desk, swings a little after the plane passes under it
  {
    const sw = Math.sin(t * 3.1) * 0.025 + smooth(1.7, 2.0, t) * Math.exp(-Math.max(0, t - 2) * 1.2) * Math.sin((t - 1.7) * 6) * 0.08;
    X.save(); X.translate(470, 0); X.rotate(sw);
    line(X, [[0, 0], [0, 448]], 5);
    const q = P(); q.moveTo(-26, 448); q.lineTo(26, 448); q.lineTo(62, 520); q.lineTo(-62, 520); q.closePath();
    shape(X, q, ACC, 7);
    disc(X, 0, 528, 14, '#fff3b0'); X.beginPath(); X.arc(0, 528, 14, 0, PI); X.lineWidth = 5; X.strokeStyle = INK; X.stroke();
    X.restore();
  }
  // ---- window with drifting clouds and the orange sun
  const wx = 545, wy = 560, ww = 360, wh = 310;
  X.save(); X.beginPath(); X.rect(wx, wy, ww, wh); X.clip();
  X.fillStyle = COL.sky; X.fillRect(wx, wy, ww, wh);
  disc(X, wx + 268, wy + 92, 48, COL.acc);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + t * 0.5; line(X, [[wx + 268 + Math.cos(a) * 62, wy + 92 + Math.sin(a) * 62], [wx + 268 + Math.cos(a) * 78, wy + 92 + Math.sin(a) * 78]], 6, COL.acc); }
  for (const [cx0, cy0, s, sp] of [[60, 210, 1, 22], [250, 250, 0.75, 14], [430, 140, 0.85, 18]]) {
    const cx = wx + ((cx0 + t * sp) % 520) - 60, cy = wy + cy0;
    const p = P(); p.arc(cx, cy, 30 * s, PI * 0.9, PI * 1.95); p.arc(cx + 42 * s, cy - 14 * s, 36 * s, PI * 1.1, PI * 2.0); p.arc(cx + 86 * s, cy, 26 * s, PI * 1.2, PI * 0.1); p.closePath();
    shape(X, p, COL.white, 5);
  }
  // distant rooftops
  X.fillStyle = COL.grey;
  X.fillRect(wx, wy + 250, 70, 60); X.fillRect(wx + 70, wy + 225, 54, 85); X.fillRect(wx + 124, wy + 265, 90, 45); X.fillRect(wx + 214, wy + 240, 60, 70); X.fillRect(wx + 274, wy + 270, 90, 40);
  X.restore();
  shape(X, rrect(wx, wy, ww, wh, 6), null, 9);
  line(X, [[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], 7); line(X, [[wx, wy + wh * 0.48], [wx + ww, wy + wh * 0.48]], 7);
  shape(X, rrect(wx - 18, wy + wh - 4, ww + 36, 20, 6), COL.white, 7);       // sill
  // small cactus on the sill
  shape(X, rrect(wx + 30, wy + wh - 44, 40, 40, 5), COL.acc, 6);
  shape(X, rrect(wx + 41, wy + wh - 96, 18, 56, 9), COL.white, 6);
  line(X, [[wx + 41, wy + wh - 70], [wx + 30, wy + wh - 70], [wx + 30, wy + wh - 86]], 6);

  // ---- shelf with books (top left)
  const shy = 730;
  line(X, [[70, shy], [380, shy]], 9);
  line(X, [[100, shy], [118, shy + 28]], 6); line(X, [[350, shy], [332, shy + 28]], 6);
  const books = [[86, 96, 24, null], [112, 120, 26, COL.acc], [140, 104, 22, null], [164, 110, 28, null], [194, 90, 22, COL.accL]];
  for (const [x, h, w, c] of books) shape(X, rrect(x, shy - h, w, h, 3), c || COL.white, 6);
  shape(X, rrect(226, shy - 80, 22, 84, 3).constructor === Path2D ? poly([[226, shy], [262, shy - 76], [282, shy - 68], [248, shy]]) : null, COL.white, 6);
  // little potted plant on the shelf, leaves sway gently
  shape(X, poly([[300, shy], [292, shy - 44], [352, shy - 44], [344, shy]]), COL.white, 6);
  for (let k = 0; k < 4; k++) {
    const a = -PI / 2 + (k - 1.5) * 0.45 + Math.sin(t * 2.4 + k) * 0.05;
    const bx = 322, by = shy - 44, ex = bx + Math.cos(a) * 54, ey = by + Math.sin(a) * 54;
    const p = P(); p.moveTo(bx, by); p.quadraticCurveTo((bx + ex) / 2 - Math.sin(a) * 18, (by + ey) / 2 + Math.cos(a) * 18, ex, ey); p.quadraticCurveTo((bx + ex) / 2 + Math.sin(a) * 18, (by + ey) / 2 - Math.cos(a) * 18, bx, by);
    shape(X, p, k % 2 ? COL.white : COL.accL, 5);
  }

  // ---- wall clock (ticks each second)
  const ckx = 1500, cky = 600;
  ring(X, ckx, cky, 54, 8, INK, COL.white);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; line(X, [[ckx + Math.cos(a) * 40, cky + Math.sin(a) * 40], [ckx + Math.cos(a) * 46, cky + Math.sin(a) * 46]], 4); }
  const sec = Math.floor(t * 2) / 2 + eBack(clamp((t * 2) % 1 * 6)) * 0.5;
  line(X, [[ckx, cky], [ckx + Math.cos(-PI / 2 + 2.1) * 26, cky + Math.sin(-PI / 2 + 2.1) * 26]], 7);
  line(X, [[ckx, cky], [ckx + Math.cos(-PI / 2 + 0.3) * 36, cky + Math.sin(-PI / 2 + 0.3) * 36]], 5);
  line(X, [[ckx, cky], [ckx + Math.cos(-PI / 2 + sec * 0.4) * 42, cky + Math.sin(-PI / 2 + sec * 0.4) * 42]], 3, ACC);
  disc(X, ckx, cky, 6, INK);

  // ---- flipchart on an easel: the "flight plan"
  const fx = 585, fy = 880, fw = 330, fh = 350;
  line(X, [[fx + 40, fy + fh], [fx + 10, 1400]], 9); line(X, [[fx + fw - 40, fy + fh], [fx + fw - 10, 1400]], 9);
  line(X, [[fx + fw / 2, fy + fh], [fx + fw / 2 + 40, 1390]], 8);
  line(X, [[fx + 30, fy + fh + 70], [fx + fw - 30, fy + fh + 70]], 7);
  shape(X, rrect(fx, fy, fw, fh, 6), COL.white, 8);
  line(X, [[fx - 12, fy], [fx + fw + 12, fy]], 12);
  // title scribble + bullet lines
  line(X, [[fx + 30, fy + 44], [fx + 170, fy + 44]], 12);
  line(X, [[fx + 30, fy + 74], [fx + 120, fy + 74]], 6, COL.greyD);
  // dashed trajectory sketch with a tiny plane and an orange X target
  X.save(); X.setLineDash([14, 12]); X.lineDashOffset = -t * 40;
  curve(X, [[fx + 40, fy + 270], [fx + 110, fy + 130], [fx + 210, fy + 150], [fx + 280, fy + 230]], 5, INK);
  X.restore();
  line(X, [[fx + 262, fy + 240], [fx + 298, fy + 276]], 9, ACC); line(X, [[fx + 298, fy + 240], [fx + 262, fy + 276]], 9, ACC);
  shape(X, poly([[fx + 150, fy + 120], [fx + 110, fy + 108], [fx + 118, fy + 122]]), COL.accL, 4);
  // bar chart going up
  const bars = [40, 62, 88];
  bars.forEach((h, k) => { const gh = h * (1 + 0.04 * Math.sin(t * 3 + k)); shape(X, rrect(fx + 40 + k * 34, fy + 330 - gh, 24, gh, 3), k === 2 ? ACC : COL.accL, 5); });
  // page corner flutters as the plane goes past
  const near = Math.exp(-Math.pow((pl.x - (fx + fw / 2)) / 160, 2)) * (pl.t > 1.6 ? 1 : 0) + Math.max(0, pl.t > 1.6 ? smooth(fx + fw * 0.5, fx + fw + 120, pl.x) * Math.exp(-(pl.t - 3.4) * 2) : 0) * 0.7;
  const lift = near * (0.8 + 0.2 * Math.sin(t * 30));
  if (lift > 0.02) {
    const cx = fx + fw, cy = fy + fh, s = 70 * lift;
    shape(X, poly([[cx - s * 1.3, cy], [cx, cy - s * 1.3], [cx - s * 0.5, cy - s * 0.5]]), COL.grey, 5);
  }
}

// ---------------------------------------------------------------- desk, papers, failed planes
function failedPlane(x, y, rot, s, seed) {
  X.save(); X.translate(x, y); X.rotate(rot); X.scale(s, s);
  X.beginPath(); X.ellipse(0, 24, 46, 6, 0, 0, TAU); X.fillStyle = 'rgba(29,27,26,0.10)'; X.fill();
  shape(X, poly([[44, 8], [-40, -14 + hash(seed) * 8], [-24, 10], [-44, 20]]), COL.white, 5);
  line(X, [[44, 8], [-24, 10]], 4);
  shape(X, poly([[-10, 2], [-30, -26 - hash(seed + 1) * 10], [-22, 4]]), COL.accL, 4);
  X.restore();
}
function floorJunk(t, pl) {
  const near = (x) => (pl.t > 1.6 ? Math.exp(-Math.pow((pl.rx - x) / 200, 2)) : 0);
  failedPlane(170, 1505, 0.12 + Math.sin(t * 2) * 0.02, 1.4, 1);
  crumple(80, 1570, 30, 31, 0.5);
  crumple(470, 1478, 28, 41, 1.1 + near(470) * Math.sin(t * 20) * 0.2);
  failedPlane(610, 1570, -0.18, 1.35, 7);
  crumple(700, 1488, 26, 51, 0.3);
  failedPlane(360, 1615, 0.3, 1.3, 11);
  crumple(220, 1640, 24, 61, 0.9);
}
function crumple(x, y, r, seed, rot) {
  const pts = [];
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + rot, rr = r * (0.78 + 0.32 * hash(seed + i)); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  shape(X, poly(pts), COL.white, 6);
  line(X, [[x - r * 0.4, y - r * 0.1], [x + r * 0.1, y + r * 0.2], [x + r * 0.4, y - r * 0.3]], 4);
  line(X, [[x - r * 0.2, y + r * 0.5], [x, y + r * 0.2]], 3);
}
function deskBack(t, pl) {
  const dx = 330, dw = 330, dy = 1150;
  // legs + drawer
  line(X, [[dx + 20, dy + 20], [dx + 20, 1400]], 10); line(X, [[dx + dw - 20, dy + 20], [dx + dw - 20, 1400]], 10);
  shape(X, rrect(dx + dw - 150, dy + 20, 120, 80, 5), COL.white, 7);
  line(X, [[dx + dw - 110, dy + 60], [dx + dw - 70, dy + 60]], 7, ACC);
  // bin under the desk with failed planes
  shape(X, poly([[dx + 70, 1290], [dx + 160, 1290], [dx + 150, 1400], [dx + 80, 1400]]), COL.white, 7);
  line(X, [[dx + 98, 1310], [dx + 103, 1385]], 4, COL.greyD); line(X, [[dx + 130, 1310], [dx + 126, 1385]], 4, COL.greyD);
  crumple(dx + 100, 1282, 22, 3, 0.4 + Math.sin(t * 2) * 0.05); crumple(dx + 134, 1276, 18, 9, 1.3);
  crumple(dx + 196, 1384, 17, 17, 0.2);
  // tabletop
  shape(X, rrect(dx - 10, dy, dw + 20, 22, 4), COL.white, 8);
  // pencil cup
  const pcx = dx + 290;
  line(X, [[pcx - 8, dy - 70], [pcx - 20, dy - 128]], 8, ACC); line(X, [[pcx + 6, dy - 70], [pcx + 14, dy - 122]], 8);
  shape(X, rrect(pcx - 26, dy - 76, 52, 76, 6), COL.white, 7);
  line(X, [[pcx - 26, dy - 52], [pcx + 26, dy - 52]], 5, ACC);
  // a crashed failed plane, nose down, wobbles when the real plane passes
  const wob = Math.exp(-Math.max(0, t - 1.8) * 2.5) * smooth(1.6, 1.8, t) * Math.sin(t * 24) * 0.12;
  X.save(); X.translate(dx + 220, dy - 4); X.rotate(0.9 + wob);
  shape(X, poly([[38, 0], [-40, -16], [-28, 0], [-40, 14]]), COL.white, 5);
  line(X, [[38, 0], [-28, 0]], 4);
  X.restore();
  crumple(dx + 160, dy - 22, 24, 5, Math.sin(t * 1.3) * 0.04 + wob);
  // paper stack (sheets flutter after the plane goes over)
  const gust = smooth(1.62, 1.85, t) * Math.exp(-Math.max(0, t - 1.85) * 1.4);
  for (let k = 0; k < 4; k++) {
    const y = dy - 6 - k * 7, x0 = dx + 30 + k * 2;
    const lift = gust * (k + 1) * 9 * (0.6 + 0.4 * Math.sin(t * 26 + k * 1.7));
    const p = P(); p.moveTo(x0, y); p.lineTo(x0 + 110, y); p.quadraticCurveTo(x0 + 130, y - lift * 0.6, x0 + 140, y - lift); p.lineTo(x0 + 30, y - lift * 0.4); p.closePath();
    void p;
    const q = P(); q.moveTo(x0, y); q.lineTo(x0 + 70, y); q.quadraticCurveTo(x0 + 100, y - lift * 0.4, x0 + 128, y - lift); q.lineTo(x0 + 128, y - lift + 6); q.quadraticCurveTo(x0 + 98, y - lift * 0.4 + 6, x0 + 70, y + 6); q.lineTo(x0, y + 6); q.closePath();
    shape(X, q, k === 3 ? COL.white : '#f2ece0', 4);
  }
  void pl;
}
// one sheet blown off the desk by the throw: lifts, zig-zags, lands on the floor
function flyingSheet(t) {
  const u = inv(1.72, 3.6, t);
  let x, y, r;
  if (t < 1.72) { return; }
  x = lerp(480, 760, eOut(u)) + Math.sin(u * 9) * 40 * (1 - u);
  y = lerp(1120, 1394, Math.pow(u, 1.3)) - Math.sin(u * PI) * 120;
  r = Math.sin(u * 11) * 0.6 * (1 - u) + (u >= 1 ? 0 : 0) ;
  const fl = u >= 1 ? 1 : Math.abs(Math.cos(u * 11)) * 0.7 + 0.3;
  X.save(); X.translate(x, y); X.rotate(r); X.scale(1, fl);
  shape(X, rrect(-50, -8, 100, 16, 3), COL.white, 5);
  line(X, [[-34, 0], [20, 0]], 3, COL.greyD);
  X.restore();
}

// ---------------------------------------------------------------- the plane
function drawPlane(x, y, rot, s = 1, folded = 0) {
  X.save(); X.translate(x, y); X.rotate(rot); X.scale(s, s);
  // flat shadow-side wing (lower), top wing, keel; folded=1 flattens it on the desk
  const fy = 1 - folded * 0.55;
  X.lineJoin = 'round';
  shape(X, poly([[112, 0], [-108, 34 * fy], [-82, 6 * fy]]), COL.accL, 7);
  shape(X, poly([[112, 0], [-82, 6 * fy], [-96, 30 * fy]]), ACC, 7);
  shape(X, poly([[112, 0], [-112, -40 * fy], [-82, 6 * fy]]), COL.white, 7);
  line(X, [[100, -2], [-90, -26 * fy]], 3, COL.greyD);
  X.restore();
}

// ---------------------------------------------------------------- the stick person
function face(p) {
  const f = p.face;
  X.save(); X.translate(p.cx, p.cy); X.rotate(p.headA * 0.6);
  const ex = 14 + f.look[0] * 16, ey = -6 + f.look[1] * 10;
  const lid = Math.max(f.blink, f.squint);
  for (const off of [-20, 20]) {
    const x = ex + off * 0.9, y = ey;
    if (lid > 0.8) line(X, [[x - 8, y], [x + 8, y]], 6);
    else if (f.squint > 0.3) { X.beginPath(); X.ellipse(x, y + 2, 7, 7 * (1 - lid * 0.8), 0, 0, TAU); X.fillStyle = INK; X.fill(); }
    else { X.beginPath(); X.ellipse(x, y, 7.5, 9 * (1 - lid), 0, 0, TAU); X.fillStyle = INK; X.fill(); }
    // brows
    const b = f.brow, by = y - 24 - b * 5;
    line(X, [[x - 11, by + (off < 0 ? -b * 3 : b * 3) * -1 + (off < 0 ? 3 : -3) * (b < 0 ? 1 : 0)], [x + 11, by + (off < 0 ? b * 3 : -b * 3) * -1]], 7);
  }
  // mouth
  const mx = ex + 2, my = ey + 32;
  if (f.mouth === 'tongue') {
    line(X, [[mx - 14, my], [mx + 12, my - 2]], 6);
    const tk = 0.8 + 0.2 * Math.sin(p.t * 9);
    const q = P(); q.moveTo(mx + 6, my - 2); q.quadraticCurveTo(mx + 22 * tk, my + 4, mx + 14, my + 16 * tk); q.quadraticCurveTo(mx + 4, my + 12, mx + 2, my - 1); q.closePath();
    shape(X, q, '#ff6b5c', 4);
  } else if (f.mouth === 'smile') {
    X.beginPath(); X.arc(mx, my - 10, 18, 0.25 * PI, 0.8 * PI); X.lineWidth = 6; X.strokeStyle = INK; X.stroke();
  } else if (f.mouth === 'grit') {
    shape(X, rrect(mx - 18, my - 8, 36, 16, 6), COL.white, 5); line(X, [[mx - 16, my], [mx + 16, my]], 3);
  } else if (f.mouth === 'oh') {
    X.beginPath(); X.ellipse(mx, my, 10, 13, 0, 0, TAU); X.fillStyle = INK; X.fill();
  } else {
    const q = P(); q.moveTo(mx - 20, my - 8); q.quadraticCurveTo(mx, my + 20, mx + 22, my - 10); q.closePath();
    shape(X, q, INK, 5); X.save(); X.clip(q); disc(X, mx, my + 10, 9, '#ff6b5c'); X.restore();
  }
  // cheek
  disc(X, ex + 36, ey + 22, 9, 'rgba(255,122,28,0.35)');
  X.restore();
}
function person(p, t) {
  X.lineCap = 'round'; X.lineJoin = 'round';
  // ground shadow
  X.beginPath(); X.ellipse(p.hx + 10, 1402, 130, 12, 0, 0, TAU); X.fillStyle = 'rgba(29,27,26,0.10)'; X.fill();
  // legs (knees bend forward = right)
  for (const ft of [p.footL, p.footR]) {
    const k = ik(p.hx, p.hy, ft[0], ft[1], THIGH, SHIN, -1);
    line(X, [[p.hx, p.hy], [k.ex, k.ey], [k.hx, k.hy]], LW);
    line(X, [[k.hx - 6, k.hy], [k.hx + 26, k.hy + (ft[1] < 1395 ? 4 : 0)]], LW);   // foot
  }
  // back arm (left)
  const ka = ik(p.sx, p.sy, p.lhx, p.lhy, UARM, LARM, t > 2.5 ? 1 : -1);
  line(X, [[p.sx, p.sy], [ka.ex, ka.ey], [ka.hx, ka.hy]], LW);
  disc(X, ka.hx, ka.hy, 11, INK);
  // torso
  line(X, [[p.hx, p.hy], [p.nx, p.ny]], LW + 2);
  // head
  ring(X, p.cx, p.cy, HEAD_R, 11, INK, COL.white);
  // little hair tuft that springs
  const sp = Math.sin(t * 9) * 0.15 + (t > 1.6 && t < 2.2 ? Math.sin((t - 1.6) * 30) * 0.4 * (2.2 - t) : 0);
  X.save(); X.translate(p.cx, p.cy); X.rotate(p.headA * 0.6);
  curve(X, [[-6, -HEAD_R + 2], [-4 + sp * 20, -HEAD_R - 24], [14 + sp * 40, -HEAD_R - 30]], 8);
  curve(X, [[8, -HEAD_R + 2], [16 + sp * 20, -HEAD_R - 18], [30 + sp * 30, -HEAD_R - 16]], 7);
  X.restore();
  face(p);
}
function throwArm(p, t) {
  const bend = t > 1.6 && t < 2.4 ? -1 : 1;
  const k = ik(p.sx, p.sy, p.rx, p.ry, UARM, LARM, t < 0.65 ? -1 : bend);
  line(X, [[p.sx, p.sy], [k.ex, k.ey], [k.hx, k.hy]], LW);
  if (t >= 2.6) { // flat hand shading the eyes
    X.save(); X.translate(k.hx, k.hy); X.rotate(-0.1);
    shape(X, rrect(-18, -9, 56, 18, 9), INK, 0);
    X.restore();
  } else disc(X, k.hx, k.hy, 12, INK);
  return k;
}

// ---------------------------------------------------------------- explainer marks
function marks(t, p, pl) {
  X.lineCap = 'round';
  // crease press: little orange ticks at the fingertip
  if (t < 0.6) {
    const k = Math.abs(Math.sin(t * 22));
    for (let i = 0; i < 3; i++) { const a = -PI / 2 + (i - 1) * 0.6; line(X, [[p.rx + Math.cos(a) * (22 + k * 4), p.ry - 10 + Math.sin(a) * (22 + k * 4)], [p.rx + Math.cos(a) * (36 + k * 8), p.ry - 10 + Math.sin(a) * (36 + k * 8)]], 6, ACC); }
  }
  // admire sparkle on the finished plane
  if (t > 0.75 && t < 1.15) { const k = Math.sin(inv(0.75, 1.15, t) * PI); star4(p.rx + 70, p.ry - 50, 26 * k, ACC); star4(p.rx - 40, p.ry - 70, 14 * k, ACC); }
  // anticipation arcs behind the hand during the wind-up
  if (t > 1.15 && t < 1.46) {
    const k = smooth(1.15, 1.3, t);
    for (let i = 0; i < 3; i++) { X.beginPath(); X.arc(p.rx, p.ry, 40 + i * 18, PI * 0.55, PI * 0.95); X.lineWidth = 6; X.strokeStyle = ACC; X.globalAlpha = k * (1 - i * 0.25); X.stroke(); }
    X.globalAlpha = 1;
    // sweat drop
    const d = inv(1.2, 1.45, t);
    const q = P(); const dx = p.cx - 70, dy = p.cy - 40 + d * 30; q.moveTo(dx, dy - 16); q.quadraticCurveTo(dx + 12, dy, dx, dy + 6); q.quadraticCurveTo(dx - 12, dy, dx, dy - 16); shape(X, q, '#bfe3ff', 4);
  }
  // swing smear: thick orange arc from behind the head to the release point
  if (t > 1.44 && t < 1.72) {
    const ra = Math.atan2(900 - p.sy, 300 - p.sx);
    const a1 = lerp(-1.95, ra, eIn(inv(1.42, 1.6, Math.min(t, 1.6))) * 0.6 + inv(1.42, 1.6, Math.min(t, 1.6)) * 0.4);
    const fade = 1 - inv(1.6, 1.72, t);
    for (let i = 0; i < 3; i++) {
      X.beginPath(); X.arc(p.sx, p.sy, 190 - i * 26, Math.max(-2.2, a1 - 1.3), a1 - 0.08); X.lineWidth = 12 - i * 3;
      X.strokeStyle = ACC; X.globalAlpha = fade * (0.9 - i * 0.25); X.stroke();
    }
    X.globalAlpha = 1;
  }
  // release pop
  if (t > 1.58 && t < 1.85) {
    const k = inv(1.58, 1.85, t);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const r0 = 30 + k * 60, r1 = r0 + 26 * (1 - k); line(X, [[300 + Math.cos(a) * r0, 900 + Math.sin(a) * r0], [300 + Math.cos(a) * r1, 900 + Math.sin(a) * r1]], 7 * (1 - k) + 1, ACC); }
  }
}
function marksScreen(t, p, pl) {
  X.lineCap = 'round';
  // dashed flight path behind the plane + speed lines
  if (t > 1.6) {
    X.save(); X.setLineDash([22, 18]); X.lineDashOffset = -t * 160;
    X.beginPath(); const t0 = Math.max(1.6, t - 1.1);
    let first = true; for (let s = t0; s <= t; s += 0.02) { const q = planeAt(s); if (q.x < 470) continue; if (first) { X.moveTo(q.x, q.y); first = false; } else X.lineTo(q.x, q.y); }
    X.lineWidth = 7; X.strokeStyle = ACC; X.globalAlpha = 0.9; X.stroke(); X.restore();
    for (let i = 0; i < 3 && t > 2.0; i++) {
      const q = planeAt(Math.max(1.6, t - 0.06 - i * 0.03));
      const off = (i - 1) * 34, ph = ((t * 5 + i * 0.37) % 1);
      line(X, [[q.x - 130 - ph * 60, q.y + off], [q.x - 190 - ph * 60, q.y + off]], 6, INK);
    }
  }
  // "watching" dotted eyeline cue
  if (t > 2.75) {
    const k = smooth(2.75, 3.0, t);
    X.save(); X.globalAlpha = k * 0.55; X.setLineDash([4, 16]); X.lineDashOffset = -t * 60;
    const e = toScreen(p.cx + 70, p.cy - 6); line(X, [e, [pl.x - 140, pl.y - 10]], 7, INK); X.restore();
  }
}
function star4(x, y, r, col) {
  if (r < 1) return;
  const p = P(); p.moveTo(x, y - r); p.quadraticCurveTo(x, y, x + r, y); p.quadraticCurveTo(x, y, x, y + r); p.quadraticCurveTo(x, y, x - r, y); p.quadraticCurveTo(x, y, x, y - r);
  X.fillStyle = col; X.fill(p);
}

// ---------------------------------------------------------------- frame
function frame(t) {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.lineCap = 'round'; X.lineJoin = 'round';
  const pl = t >= T_REL ? Object.assign(planeState(t), { t }) : { x: -999, y: 0, t };
  const rp = toRoom(pl.x, pl.y);
  const plr = { x: rp[0], y: rp[1], rx: rp[0], t };            // plane in room coords (for things that react)
  X.setTransform(S, 0, 0, S, TX, TY);
  room(t, plr);
  deskBack(t, plr);
  const p = pose(t); p.t = t;
  person(p, t);
  const k = throwArm(p, t);
  // plane: on the desk / in the hand (room space, drawn at 1/S so it is the same 220 px as in flight)
  if (t < 0.6) drawPlane(470, 1128, -0.04, 0.82 / S * 1.15, 1 - smooth(0.4, 0.6, t) * 0.4);
  else if (t < T_REL) {
    const rot = t < 1.1 ? lerp(-0.04, -0.28, eInOut(inv(0.6, 0.9, t))) : t < 1.42 ? lerp(-0.28, -0.7, eInOut(inv(1.1, 1.4, t))) : lerp(-0.7, planeState(T_REL + 0.001).rot, eIn(inv(1.42, 1.6, t)));
    const sc = (t < 0.9 ? lerp(0.82 * 1.15, 1, eInOut(inv(0.6, 0.9, t))) : 1) / S;
    drawPlane(k.hx, k.hy, rot, sc);
    disc(X, k.hx, k.hy, 12, INK);
  }
  flyingSheet(t);
  marks(t, p, plr);
  // screen space: flight
  X.setTransform(1, 0, 0, 1, 0, 0);
  if (t >= T_REL) {
    const wob = Math.sin(t * 9) * 0.05 * (1 - inv(3.2, 4, t));
    drawPlane(pl.x, pl.y, pl.rot + wob, 1);
  }
  marksScreen(t, p, pl);
}
window.DUR = 4;
window.planePos = (t) => (t >= T_REL ? planeState(t) : null);
window.headGap = () => { let m = 1e9, at = 0; for (let t = 1.62; t <= 4; t += 0.01) { const p = pose(t), [hx, hy] = toScreen(p.cx, p.cy), q = planeState(t); for (let k = -1; k <= 1; k += 0.1) { const x = q.x + Math.cos(q.rot) * 110 * k, y = q.y + Math.sin(q.rot) * 110 * k; const d = Math.hypot(x - hx, y - hy) - 62 * S; if (d < m) { m = d; at = t; } } } return [m, at]; };
window.handAt = (t) => { const p = pose(t); return toScreen(p.rx, p.ry); };
window.seek = (t) => { frame(clamp(+t, 0, 4)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
