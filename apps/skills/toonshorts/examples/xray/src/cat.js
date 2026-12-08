'use strict';
// The cat rig: body shell, head, 4 two-joint legs, tail chain, ears, eyes. Inner mechanism is built on the
// same bones (body frame, hips, knees, tail joints, head frame) so every part moves with the body.

const FLOOR = 1335;
const T = {
  scan0: 1.35, scan1: 3.05, bowl: 2.78, push0: 3.15, push1: 3.72,
  alarm: 3.84, wake: 4.1, gog: 4.3, lev1: 4.64, out0: 4.78, out1: 5.32,
  lev2: 5.4, lev3: 5.95, big: 6.5, stand0: 6.56, stand1: 7.05, str0: 7.08, str1: 7.8,
  walk0: 7.8, walk1: 9.05, down0: 9.0, down1: 9.45, relax: 8.75,
};
const BOWL_X = 925;
const STRIDE = 118, CYC = STRIDE / 0.62;

function catPose(t) {
  const P = { t };
  const legsU = eBack(inv(T.lev2 + 0.04, T.lev2 + 0.5, t), 1.3);
  const stand = eBack(inv(T.stand0, T.stand1, t), 1.25);
  const rise = 0.33 * clamp(legsU, 0, 1.05) + 0.67 * stand;
  const s = eInOut(inv(T.str0, T.str0 + 0.28, t)) * (1 - eInOut(inv(T.str1 - 0.3, T.str1, t)));
  const walkU = inv(T.walk0, T.walk1, t), d = 150 * eInOut(walkU);
  const walking = bump(t, T.walk0, T.walk0 + 0.15, T.walk1 - 0.2, T.walk1);
  const hd = eBack(inv(T.down0, T.down1, t), 1.4);
  const breathAmp = 1 - 0.65 * clamp(rise);
  const br = Math.sin(t * TAU / 2.4 - 0.6);
  const phase = d / CYC;
  P.rise = rise; P.legsU = legsU; P.stretch = s; P.d = d; P.walking = walking; P.hd = hd; P.br = br * breathAmp; P.phase = phase;
  // body
  const bl = lerp(292, 262, rise) * (1 + 0.1 * s), bhBase = lerp(162, 124, rise);
  const bh = bhBase * (1 + 0.035 * P.br);
  const flat = lerp(0.8, 0.95, clamp(rise));
  const byLoaf = FLOOR - 4 - bhBase * 0.8, byStand = FLOOR - 228 - 0.5 * 124;
  let by = lerp(byLoaf, byStand, rise) - 3 * P.br - 6 * Math.abs(Math.sin(phase * TAU * 2)) * walking + 14 * s;
  const bx = 392 + d + 14 * clamp(rise) + 10 * s;
  const ba = 0.2 * s - 0.03 * clamp(rise) + 0.02 * Math.sin(phase * TAU * 2) * walking - 0.04 * hd;
  Object.assign(P, { bx, by, bl, bh, flat, ba });
  P.BW = (u, v) => { const [x, y] = rot(u * bl, v * bh, ba); return [bx + x, by + y]; };
  P.BWp = (px, py) => { const [x, y] = rot(px, py, ba); return [bx + x, by + y]; };   // pixel offsets in body frame
  // gear clock (pure in t): slow idle, speeds up with each power-up, then driven by the walk
  P.A = 0.32 * t + 1.6 * rampInt(t, T.lev2, T.lev2 + 0.5) + 1.2 * rampInt(t, T.big, T.stand1) - 0.9 * rampInt(t, T.walk1, T.walk1 + 0.6) + d / 34;
  // head
  const hr = 128;
  let hx = lerp(bx + bl * 0.93, bx + bl * 1.0 + 30, rise), hy = lerp(by - bh * 0.3, by - bh - 34, rise);
  let ha = lerp(0.07, -0.04, clamp(rise)) + 0.02 * Math.sin(t * 2.3);
  hx += 105 * s; hy += 100 * s; ha -= 0.3 * s;
  hy += -4 * Math.sin(phase * TAU * 2 + 0.8) * walking;
  hx = lerp(hx, BOWL_X - 55, hd); hy = lerp(hy, FLOOR - 168, hd); ha = lerp(ha, 0.33, hd);
  // tiny startle lift when eyes come on
  hy -= 10 * bump(t, T.lev1, T.lev1 + 0.06, T.lev1 + 0.15, T.lev1 + 0.4);
  Object.assign(P, { hx, hy, hr, ha });
  P.HW = (px, py) => { const [x, y] = rot(px, py, ha); return [hx + x, hy + y]; };
  // eyes
  const e1 = t < T.lev1 ? 0 : t < T.lev1 + 0.12 ? (hash(Math.floor(t * 60)) > 0.45 ? 1 : 0.2) : 1;
  P.eye = e1; P.eyeOpen = clamp((t - T.lev1) / 0.05);
  P.yawn = s;
  P.blink = t > 7.9 && t < 8.02 ? 1 : 0;
  P.content = smooth(T.down1, T.down1 + 0.3, t);
  P.ear = 0.18 * bump(t, T.bowl + 0.05, T.bowl + 0.1, T.bowl + 0.18, T.bowl + 0.3) + 0.3 * clamp(rise) + 0.1 * Math.sin(t * 3) * clamp(rise);
  // legs: [hip u,v], loaf foot offset, stand foot offset, phase, bend, far?
  const legsDef = [
    { key: 'RF', hip: [0.46, 0.5], loaf: [62, 0], stand: [0, 0], ph: 0.75, bend: 1, far: true },
    { key: 'RH', hip: [-0.72, 0.4], loaf: [45, 0], stand: [-12, 0], ph: 0.5, bend: -1, far: true },
    { key: 'LF', hip: [0.6, 0.52], loaf: [92, 0], stand: [12, 0], ph: 0.25, bend: 1, far: false },
    { key: 'LH', hip: [-0.6, 0.44], loaf: [70, 0], stand: [-4, 0], ph: 0, bend: -1, far: false },
  ];
  const lu = clamp(legsU, 0, 1.08);
  P.legs = legsDef.map((L) => {
    const [hipX, hipY] = P.BW(L.hip[0], L.hip[1]);
    const front = L.bend === 1;
    // stance/swing cycle
    const c = ((phase + L.ph) % 1 + 1) % 1;
    let off = 0, lift = 0;
    if (c < 0.62) off = STRIDE / 2 - STRIDE * (c / 0.62);
    else { const k = (c - 0.62) / 0.38; off = -STRIDE / 2 + STRIDE * eInOut(k); lift = Math.sin(k * PI) * 34; }
    // feet stand planted until the walk starts: offset only blends in with walking weight
    const wOff = off * walking, wLift = lift * walking;
    const loafFoot = [hipX + L.loaf[0] * 0.75, FLOOR - 16];
    const sx = bx + L.hip[0] * bl + L.stand[0] + (front ? 125 * s : -18 * s) + wOff;
    const standFoot = [sx, FLOOR - 14 - wLift];
    const foot = [lerp(loafFoot[0], standFoot[0], lu), lerp(loafFoot[1], standFoot[1], lu)];
    const ls = lerp(0.4, 1, clamp(lu));
    const j = ik(hipX, hipY, foot[0], foot[1], 112 * ls, 108 * ls, L.bend);
    return { ...L, ls, hip: [hipX, hipY], knee: [j.ex, j.ey], foot: [j.hx, j.hy], crank: (phase + L.ph) * TAU + P.A * 0.6, front };
  });
  // tail chain
  const tailU = (eOut(inv(T.lev3 + 0.02, T.lev3 + 0.14, t)) + eOut(inv(T.lev3 + 0.16, T.lev3 + 0.28, t)) + eBack(inv(T.lev3 + 0.3, T.lev3 + 0.5, t), 2)) / 3;
  P.tailU = tailU;
  const base = P.BW(-0.95, -0.12);
  const pts = [base]; let x = base[0], y = base[1];
  const n = 11, len = 31;
  for (let i = 0; i < n; i++) {
    const aLoaf = PI * 0.64 - i * 0.205 + 0.03 * Math.sin(t * 1.3 + i * 0.4) * (i / n);
    const sway = (0.07 + 0.08 * walking) * Math.sin(t * 3.1 - i * 0.45) * (i / n);
    const aUp = -PI / 2 - 0.36 + i * 0.11 + sway - 0.25 * s * (1 - i / n);
    const a = lerp(aLoaf, aUp, tailU) + ba;
    x += Math.cos(a) * len; y += Math.sin(a) * len;
    y = Math.min(y, FLOOR - 16);
    pts.push([x, y]);
  }
  P.tail = pts;
  return P;
}

// ---------- shell (warm amber)
function bodyPath(P) {
  const pts = [], N = 30;
  for (let i = 0; i < N; i++) {
    const u = i / N * TAU, cx = Math.cos(u), sy = Math.sin(u);
    let x = P.bl * Math.sign(cx) * Math.pow(Math.abs(cx), 0.78);
    let y = P.bh * Math.sign(sy) * Math.pow(Math.abs(sy), 0.82);
    if (sy > 0) y *= P.flat;
    if (cx > 0 && sy > 0) x += P.bl * 0.05 * cx * sy;      // chest
    if (cx < 0 && sy < 0) y -= P.bh * 0.06 * -cx * -sy;    // rump
    if (sy < 0) y -= P.bh * 0.05 * Math.sin(Math.abs(cx) * PI) * (1 - P.rise * 0.6); // round back
    pts.push(P.BWp(x, y));
  }
  return smoothP(pts);
}
function headPath(P) {
  const r = P.hr, pts = [];
  const prof = [[-1.0, -0.05], [-0.92, -0.5], [-0.62, -0.82], [-0.15, -0.95], [0.35, -0.86], [0.72, -0.58], [0.93, -0.2],
    [1.06, 0.12], [1.02, 0.36], [0.82, 0.55], [0.5, 0.72], [0.0, 0.8], [-0.5, 0.72], [-0.88, 0.45]];
  for (const [u, v] of prof) pts.push(P.HW(u * r, v * r));
  return smoothP(pts);
}
function earPath(P, which) {
  const r = P.hr, perk = P.ear, f = which ? -1 : 1;
  const b0 = which ? [-0.68, -0.6] : [-0.1, -0.86], b1 = which ? [-0.2, -0.86] : [0.42, -0.74];
  const tip = which ? [-0.62 - perk * 0.1, -1.38 - perk * 0.12] : [0.02 + perk * 0.08, -1.45 - perk * 0.14];
  const m = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 + 0.12 * f * 0];
  const pts = [b0, [lerp(b0[0], tip[0], 0.6) - 0.06, lerp(b0[1], tip[1], 0.6)], tip, [lerp(b1[0], tip[0], 0.55) + 0.04, lerp(b1[1], tip[1], 0.55)], b1, m];
  return smoothP(pts.map(([u, v]) => P.HW(u * r, v * r)));
}
function drawCatShell(g, P, t) {
  const A = COL.amber;
  // far legs + far ear first (dimmer)
  for (const L of P.legs) if (L.far) legShell(g, L, P, 0.5);
  shell(g, earPath(P, 1), A, 0.6, 10);
  // tail
  shell(g, ribbon(P.tail, 46, 18), A, 0.9, 9);
  g.save(); const hc = new Path2D(); hc.rect(-5000, -5000, 12000, 12000); hc.addPath(headPath(P)); g.clip(hc, 'evenodd');
  shell(g, bodyPath(P), A, 1, 20, { fill: 0.06 });
  g.restore();
  for (const L of P.legs) if (!L.far) legShell(g, L, P, 1);
  shell(g, earPath(P, 0), A, 1, 11);
  shell(g, headPath(P), A, 1, 17, { fill: 0.065 });
  // inner ear lines
  for (const w of [0, 1]) {
    const r = P.hr, b = w ? [-0.5, -0.75] : [0.08, -0.85], tp = w ? [-0.6, -1.18] : [0.06, -1.24];
    const [x1, y1] = P.HW(b[0] * r, b[1] * r), [x2, y2] = P.HW(tp[0] * r, tp[1] * r);
    gline(g, seg(x1, y1, x2, y2), A, 2, w ? 0.25 : 0.45);
  }
  face(g, P, t);
}
function legShell(g, L, P, a) {
  const A = COL.amber, lu = clamp(P.legsU), al = a * lerp(L.far ? 0.15 : 0.55, 1, lu);
  const [hx, hy] = L.hip, [kx, ky] = L.knee, [fx, fy] = L.foot;
  const sc = lerp(0.75, 1, lu);
  shell(g, capsule(hx, hy, kx, ky, 46 * sc, 30 * sc), A, al * 0.45, 9, { fill: 0.025 });
  shell(g, capsule(kx, ky, fx, fy, 29 * sc, 22 * sc), A, al * 0.75, 9, { fill: 0.04 });
  const pa = L.front ? 0.08 : 0.05;
  shell(g, ell(fx + 16, fy + 1, 36, 15, pa), A, a * lerp(L.far ? 0.35 : 0.9, 1, lu), 8);
}
function face(g, P, t) {
  const r = P.hr, A = COL.amber;
  // nose + mouth + whiskers
  const [nx, ny] = P.HW(r * 1.02, r * 0.14);
  g.fillStyle = rgba(COL.amberHot, 0.85); g.save(); g.translate(nx, ny); g.rotate(P.ha);
  const nose = new Path2D(); nose.moveTo(-8, -6); nose.lineTo(8, -4); nose.lineTo(0, 7); nose.closePath(); g.fill(nose); g.restore();
  const mo = new Path2D();
  const m0 = P.HW(r * 0.98, r * 0.24), m1 = P.HW(r * 0.86, r * 0.36), m2 = P.HW(r * 0.74, r * 0.32);
  mo.moveTo(m0[0], m0[1]); mo.quadraticCurveTo(m1[0], m1[1], m2[0], m2[1]);
  gline(g, mo, A, 2.4, 0.8);
  if (P.yawn > 0.02) {
    const [yx, yy] = P.HW(r * 0.86, r * 0.42);
    shell(g, ell(yx, yy, 22 * P.yawn, 26 * P.yawn, P.ha), COL.pink, 0.9, 6);
  }
  for (let i = 0; i < 3; i++) {
    const w0 = P.HW(r * 0.88, r * (0.2 + i * 0.07)), w1 = P.HW(r * (1.55 + i * 0.05), r * (0.02 + i * 0.2) + Math.sin(t * 2 + i) * 3);
    const w2 = P.HW(r * 0.7, r * (0.22 + i * 0.07)), w3 = P.HW(r * 0.1 - i * 8, r * (0.1 + i * 0.22));
    gline(g, seg(w0[0], w0[1], w1[0], w1[1]), COL.amberHot, 1.3, 0.55);
    if (P.hd > 0.5) gline(g, seg(w2[0], w2[1], w3[0], w3[1]), COL.amberHot, 1, 0);
  }
  // eye: sleeping lid arc, or a lamp switched on
  const [ex, ey] = P.HW(r * 0.64, -r * 0.26);
  if (P.eye < 0.5 || P.blink || P.content > 0.5) {
    const lid = new Path2D(), k = P.content > 0.5 ? -1 : 1;
    lid.moveTo(ex - 22, ey); lid.quadraticCurveTo(ex, ey + 14 * k, ex + 20, ey - 2);
    gline(g, lid, COL.amberHot, 3.2, 0.95);
    if (P.eye > 0.5 && P.content > 0.5) dot(g, ex, ey, 34, COL.green, 0.35);
  } else {
    const on = P.eye * P.eyeOpen;
    const R = 24;
    shell(g, circ(ex, ey, R), COL.green, on, 7, { fill: 0.25 });
    dot(g, ex, ey, 80, COL.green, 0.35 * on);
    dot(g, ex, ey, 26, COL.white, 0.45 * on);
    g.save(); g.translate(ex, ey); g.rotate(P.ha);
    gfill(g, ell(4, 0, 5, 17), [10, 40, 20], 0); gline(g, ell(4, 0, 4.5, 16), COL.white, 2, 0.7 * on); g.restore();
    // lamp beam
    g.save(); g.translate(ex, ey); g.rotate(P.ha - 0.08);
    const gr = g.createLinearGradient(0, 0, 330, 0); gr.addColorStop(0, rgba(COL.green, 0.2 * on)); gr.addColorStop(1, rgba(COL.green, 0));
    g.fillStyle = gr; const bm = new Path2D(); bm.moveTo(10, -16); bm.lineTo(330, -90); bm.lineTo(330, 90); bm.lineTo(10, 16); bm.closePath(); g.fill(bm);
    g.restore();
  }
}

// ---------- inner mechanism (cyan / green / blue)
function bodyGears(P) {
  const m = 6.6, list = [];
  const g1 = { n: 20, lc: [-0.12 * P.bl, -0.1 * P.bh], la: P.A, col: COL.cyan };
  list.push(g1);
  const add = (from, n, th, col) => {
    const d = (from.n + n) * m / 2;
    const gg = { n, lc: [from.lc[0] + Math.cos(th) * d, from.lc[1] + Math.sin(th) * d], la: meshAngle(from.la, from.n, n, th), col };
    list.push(gg); return gg;
  };
  const g2 = add(g1, 10, -0.62, COL.green);
  const g3 = add(g1, 14, 2.45, COL.blue);
  add(g3, 9, 3.55, COL.green);
  add(g1, 12, 0.62, COL.blue);
  add(g2, 8, -0.05, COL.cyan);
  return list.map((q) => ({ ...q, c: P.BWp(q.lc[0], q.lc[1]), a: q.la + P.ba }));
}
function drawCatMech(g, P, t) {
  const C = COL.cyan, Gn = COL.green, B = COL.blue;
  // back spring (spine): stretches with the body
  const s0 = P.BW(-0.78, -0.6), s1 = P.BW(0.62, -0.66);
  gline(g, springPath(s0[0], s0[1], s1[0], s1[1], 13, 13 + 3 * P.stretch), Gn, 2.6, 0.95);
  for (const p of [s0, s1]) { gline(g, circ(p[0], p[1], 11), C, 2.4); dot(g, p[0], p[1], 16, C, 0.6); }
  // spine rod
  gline(g, seg(s0[0], s0[1] + 22, s1[0], s1[1] + 22), B, 2, 0.5);
  // gears
  const G = bodyGears(P);
  for (const q of G) drawGear(g, q.c[0], q.c[1], q.n, q.n * 6.6 / 2, q.a, q.col, 1, q.n > 12 ? 5 : 4);
  // bellows (lungs) pumping with breath
  const bw = P.BW(0.38, 0.12), hh = 64 + 26 * P.br + 20 * Math.sin(P.phase * TAU * 2) * P.walking;
  g.save(); g.translate(bw[0], bw[1]); g.rotate(P.ba);
  const folds = 7, wd = 92, bel = new Path2D();
  bel.moveTo(-wd / 2, -hh / 2);
  for (let i = 0; i <= folds; i++) { const y = -hh / 2 + hh * i / folds; bel.lineTo((i % 2 ? -1 : -0.78) * wd / 2, y); }
  for (let i = folds; i >= 0; i--) { const y = -hh / 2 + hh * i / folds; bel.lineTo((i % 2 ? 1 : 0.78) * wd / 2, y); }
  bel.closePath();
  g.fillStyle = rgba(C, 0.08); g.fill(bel); gline(g, bel, C, 2.2);
  for (let i = 1; i < folds; i++) { const y = -hh / 2 + hh * i / folds; gline(g, seg(-wd * 0.42, y, wd * 0.42, y), C, 1.1, 0.4); }
  gline(g, rr(-wd / 2 - 8, -hh / 2 - 12, wd + 16, 12, 4), B, 2.4); gline(g, rr(-wd / 2 - 8, hh / 2, wd + 16, 12, 4), B, 2.4);
  g.restore();
  // pipes: bellows -> tail, bellows -> head (with flowing light beads)
  const pipes = pipePaths(P);
  for (const pp of pipes) {
    const path = lineP(pp.pts);
    gline(g, path, B, 7, 0.45); gline(g, path, C, 2, 0.5);
    for (let k = 0; k < 5; k++) { const u = ((t * pp.speed + k / 5) % 1); const [x, y] = along(pp.pts, u); dot(g, x, y, 7, Gn, 0.6); }
    if (pp.pulse !== undefined) {
      const u = (t - pp.pulse) / 0.4;
      if (u > 0 && u < 1) { const [x, y] = along(pp.pts, pp.rev ? 1 - u : u); dot(g, x, y, 30, COL.green, 0.7 * Math.sin(u * PI)); dot(g, x, y, 12, COL.white, 0.8 * Math.sin(u * PI)); }
    }
  }
  // legs: rods, joints, crank on the hip gear driving the knee, piston on the shin
  for (const L of P.legs) legMech(g, L, P, t);
  // tail: vertebra beads + cable + ratchet at base
  const tp = P.tail;
  gline(g, lineP(tp), B, 2.2, 0.75);
  for (let i = 1; i < tp.length; i++) { const r = lerp(10, 5, i / tp.length); gline(g, circ(tp[i][0], tp[i][1], r), C, 1.8, 0.9); }
  drawGear(g, tp[0][0], tp[0][1], 12, 26, P.tailU * TAU * 1.5 + P.A * 0.8, Gn, 1, 3);
  // head gears near the ear (focus gears for the eye lamp)
  const hgA = P.A * 1.3 + 4 * rampInt(t, T.lev1, T.lev1 + 0.4);
  const hg1 = P.HW(P.hr * 0.3, -P.hr * 0.62);
  drawGear(g, hg1[0], hg1[1], 10, 20, hgA + P.ha, Gn, 1, 3);
  const th = 0.9, d2 = 20 + 16;
  drawGear(g, hg1[0] + Math.cos(th + P.ha) * d2, hg1[1] + Math.sin(th + P.ha) * d2, 8, 16, meshAngle(hgA, 10, 8, th) + P.ha, C, 1, 3);
  // eye socket ring
  const [ex, ey] = P.HW(P.hr * 0.64, -P.hr * 0.26);
  gline(g, circ(ex, ey, 34), B, 2, 0.8);
  // control room
  drawRoomInHead(g, P, t, 1, P.camZ || 1);
}
function pipePaths(P) {
  const bw = P.BW(0.38, 0.12);
  const bot = P.BW(0.38, 0.12 + 0.45 * 0 + 0.3);
  const tb = P.tail[0];
  const toTail = bezPts(P.BW(0.2, 0.36), P.BW(-0.1, 0.72), P.BW(-0.7, 0.62), tb, 30);
  const neck = P.HW(P.hr * 0.05, P.hr * 0.78);
  const toHead = bezPts(P.BW(0.48, -0.08), P.BW(0.62, -0.42), [neck[0] - 30, neck[1] + 70], neck, 24);
  const legF = P.legs[2].knee, legH = P.legs[3].knee;
  const toLegF = bezPts(neck, [neck[0] - 10, neck[1] + 120], [legF[0] + 30, legF[1] - 90], legF, 24);
  const toLegH = bezPts(P.BW(-0.1, 0.36), P.BW(-0.3, 0.5), [legH[0] + 40, legH[1] - 60], legH, 24);
  return [
    { pts: toTail, speed: 0.35 + 0.5 * P.rise, pulse: T.lev3 },
    { pts: toHead, speed: 0.3 + 0.5 * P.rise, pulse: T.lev2 - 0.02, rev: true },
    { pts: toLegF, speed: 0.4 + 0.4 * P.rise, pulse: T.lev2 + 0.12 },
    { pts: toLegH, speed: 0.4 + 0.4 * P.rise, pulse: T.lev2 + 0.12 },
  ].map((o) => o);
}
function legMech(g, L, P, t) {
  const a = L.far ? 0.45 : 1, C = COL.cyan, Gn = COL.green, B = COL.blue;
  const [hx, hy] = L.hip, [kx, ky] = L.knee, [fx, fy] = L.foot;
  // bones
  gline(g, seg(hx, hy, kx, ky), B, 6, a * 0.9);
  gline(g, seg(kx, ky, fx, fy), B, 5, a * 0.9);
  // piston on the shin
  const mx = lerp(kx, fx, 0.25), my = lerp(ky, fy, 0.25), nx = lerp(kx, fx, 0.7), ny = lerp(ky, fy, 0.7);
  const ang = Math.atan2(fy - ky, fx - kx);
  g.save(); g.translate(mx, my); g.rotate(ang);
  const ln = Math.hypot(nx - mx, ny - my);
  gline(g, rr(0, -9, ln * 0.6, 18, 4), C, 2, a);
  g.restore();
  // hip gear + crank + connecting rod to knee
  const cr = 30;
  drawGear(g, hx, hy, 12, cr, L.crank, L.far ? COL.blue : Gn, a * 0.8, 3);
  const px = hx + Math.cos(L.crank) * cr * 0.62, py = hy + Math.sin(L.crank) * cr * 0.62;
  gline(g, seg(px, py, lerp(hx, kx, 0.72), lerp(hy, ky, 0.72)), COL.yellow, 2.4, a * 0.8);
  dot(g, px, py, 7, COL.yellow, 0.7 * a);
  for (const [x, y, r] of [[kx, ky, 13], [fx, fy, 10]]) { gline(g, circ(x, y, r), Gn, 2.6, a); dot(g, x, y, r * 1.2, Gn, 0.3 * a); }
  // toes
  for (let i = 0; i < 3; i++) gline(g, circ(fx + 22 + i * 10, fy + 4 - (i === 1 ? 3 : 0), 4.5), C, 1.6, a);
}

// ---------- bowl with a fish skeleton (appears where the scan bar passes)
function drawBowl(g, t, a, P) {
  if (a <= 0) return;
  const x = BOWL_X, y = FLOOR;
  const p = new Path2D();
  p.moveTo(x - 92, y - 58); p.quadraticCurveTo(x - 82, y, x - 52, y - 2); p.lineTo(x + 52, y - 2); p.quadraticCurveTo(x + 82, y, x + 92, y - 58); p.closePath();
  shell(g, p, COL.white, a * 0.9, 10, { fill: 0.08 });
  gline(g, ell(x, y - 58, 92, 12), COL.white, 2, a * 0.8);
  // fish skeleton on top, wiggles a little
  const eat = P ? P.content : 0;
  const fy = y - 72 + Math.sin(t * 5) * 1.5, fx = x - 4;
  const fish = new Path2D();
  fish.moveTo(fx - 50, fy); fish.lineTo(fx + 34, fy);
  gline(g, fish, COL.cyan, 2.6, a * (1 - eat * 0.6));
  for (let i = 0; i < 6; i++) { const xx = fx - 38 + i * 13, h = 14 - Math.abs(i - 2) * 2.2; gline(g, seg(xx, fy - h, xx + 5, fy + h), COL.cyan, 1.6, a * (1 - eat * 0.6)); }
  shell(g, ell(fx + 46, fy, 17, 13), COL.cyan, a * (1 - eat * 0.6), 4);
  dot(g, fx + 50, fy - 3, 8, COL.white, a);
  const tail = new Path2D(); tail.moveTo(fx - 50, fy); tail.lineTo(fx - 72, fy - 15); tail.lineTo(fx - 68, fy); tail.lineTo(fx - 72, fy + 15); tail.closePath();
  gline(g, tail, COL.cyan, 2, a * (1 - eat * 0.6));
}
