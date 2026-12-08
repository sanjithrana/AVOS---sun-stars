'use strict';
// Timeline. Drawn things move on 2s (15 drawings a second, the line "boils" with each new drawing);
// the real eraser, its crumbs and the camera move at the full 30 fps. Everything is a pure function of t.
const FLOOR_Y = 1366, PERCH = [410, 1200], LAND = [590, FLOOR_Y], SPOT = [CX + 10, FLOOR_Y];
const ER0 = { x: 900, y: 1335, r: -0.3 }, GRIP = 52;
const G0 = [ER0.x - Math.cos(ER0.r) * GRIP, ER0.y - Math.sin(ER0.r) * GRIP];
const T_GRAB = 55 / 15, T_TOSS = 106 / 15, T_FLY = 117 / 15, T_GONE = 9.56;
const BARS = [8, 7, 6, 5, 4, 3], NB = 6, BT = [4.2, 4.69, 5.16, 5.61, 6.04, 6.43, 6.8], Y0 = 890, Y1 = 1325, CYC = 2.5;
const FLAP = [-0.9, -0.2, 1, 0.4];

function basePose() { return { x: PERCH[0], y: PERCH[1], rot: 0, sq: 0, crouch: 0, hdx: 0, hdy: 0, ha: 0, look: [0.6, 0.2], lid: 0, sad: 0, wide: 0, joy: 0, beak: 0, wing: 0, wingF: 0, wingLift: 0, tail: 0, crest: 0, holdRel: 0.7, spin: 0, feet: 'perch', happy: false, held: false, flip: false, fly: false }; }
function mixPose(a, b, f) {
  const o = {}, src = f > 0.5 ? b : a;
  for (const k in b) o[k] = typeof b[k] === 'number' ? lerp(a[k], b[k], f) : src[k];
  o.look = [lerp(a.look[0], b.look[0], f), lerp(a.look[1], b.look[1], f)];
  return o;
}
function eraserHeld(p) {
  const bi = beakInfo(p), ea = bi.ang + (p.flip ? -1 : 1) * p.holdRel, gx = bi.b[0] - Math.cos(bi.ang) * 9, gy = bi.b[1] - Math.sin(bi.ang) * 9 + 3;
  const cx = gx + Math.cos(ea) * GRIP, cy = gy + Math.sin(ea) * GRIP;
  return { x: cx, y: cy, rot: p.flip ? ea + PI : ea, con: [cx + Math.cos(ea) * 44, cy + Math.sin(ea) * 44] };
}

// 0 .. 4.2 : sad on the perch, notices, idea, hops down, reaches through the bars, grabs
function prePose(t) {
  const p = basePose(), fi = Math.round(t * 15);
  if (t < 2.0) {
    const b = Math.sin(t * 2.4);
    p.rot = 0.10; p.sq = 0.035 + 0.02 * b + kf(t, [[0.3, 0], [0.62, -0.05], [0.95, 0.05], [1.3, 0]]);
    p.ha = kf(t, [[0, 0.40], [0.35, 0.40], [0.62, 0.26], [0.95, 0.50, 'in'], [1.3, 0.48], [1.6, 0.16], [2.0, 0.14]]);
    p.hdy = kf(t, [[0, 12], [0.35, 12], [0.62, 4], [0.95, 18], [1.3, 16], [1.6, 6], [2, 6]]); p.hdx = 6;
    p.sad = 1; p.lid = (t >= 1.0 && t < 1.13) || (t >= 1.8 && t < 1.86) ? 1 : kf(t, [[0, 0.46], [1.4, 0.46], [1.62, 0.3]]);
    const lk = smooth(1.3, 1.52, t); p.look = [lerp(-0.1, 0.95, lk), lerp(0.85, 0.6, lk)];
    p.crest = 0.55 + 0.05 * b; p.tail = 0.22 + 0.04 * Math.sin(t * 3.1); p.wingLift = 0.05 + 0.02 * b;
  } else if (t < 2.5) {
    p.sq = kf(t, [[2, 0.04], [2.13, 0.12], [2.27, -0.09, 'out'], [2.42, 0.0]]);
    p.rot = kf(t, [[2, 0.10], [2.13, 0.14], [2.3, -0.06, 'out'], [2.5, 0.02]]);
    p.ha = kf(t, [[2, 0.14], [2.13, 0.28], [2.3, -0.14, 'out'], [2.4, -0.06], [2.5, 0.2]]);
    p.hdy = kf(t, [[2, 6], [2.13, 12], [2.3, -10, 'out'], [2.45, -2]]); p.hdx = kf(t, [[2, 6], [2.3, 0]]);
    p.sad = 1 - smooth(2.1, 2.22, t); p.lid = kf(t, [[2, 0.3], [2.13, 0.4], [2.22, 0]]); p.wide = smooth(2.13, 2.27, t) * (1 - 0.4 * smooth(2.4, 2.6, t));
    p.look = [0.9, 0.5]; p.crest = kf(t, [[2, 0.55], [2.13, 0.66], [2.3, -0.5, 'out'], [2.45, -0.2]]);
    p.beak = kf(t, [[2.2, 0], [2.27, 0.7], [2.38, 0.6], [2.45, 0]]); p.tail = kf(t, [[2, 0.22], [2.3, -0.3, 'out'], [2.5, -0.15]]); p.joy = smooth(2.2, 2.4, t) * 0.6;
  } else if (t < 3.2) {
    const u = inv(2.64, 3.0, t);
    p.x = lerp(PERCH[0], LAND[0], u * u * (3 - 2 * u) * 0.5 + u * 0.5); p.y = lerp(PERCH[1], LAND[1], u * u) - 70 * Math.sin(PI * u);
    p.feet = u <= 0 ? 'perch' : u < 1 ? 'air' : 'ground';
    p.crouch = kf(t, [[2.5, 0], [2.62, 1], [2.68, 0], [3.0, 0], [3.05, 0.85], [3.2, 0]]);
    p.sq = kf(t, [[2.5, 0], [2.62, 0.14], [2.72, -0.1], [2.95, -0.04], [3.03, 0.18], [3.12, -0.03], [3.2, 0]]);
    p.wing = u > 0 && u < 1 ? 0.5 + 0.35 * Math.sin(PI * u) : 0; p.wingF = fi % 2 ? 0.85 : -0.35;
    p.rot = 0.02 + 0.2 * Math.sin(PI * u); p.ha = 0.2; p.look = [0.9, 0.5]; p.wide = 0.5; p.joy = 0.6;
    p.crest = -0.2 + 0.5 * Math.sin(PI * u); p.tail = -0.15 - 0.2 * Math.sin(PI * u);
  } else {
    p.x = LAND[0]; p.y = LAND[1]; p.feet = 'ground';
    const k = kf(t, [[3.2, 0], [3.33, -0.14], [3.62, 1, 'out'], [3.7, 1], [3.98, -0.1, 'out'], [4.12, 0]]);
    p.rot = kf(t, [[3.2, 0.02], [3.33, -0.08], [3.62, 0.5, 'out'], [3.7, 0.5], [3.96, -0.14, 'out'], [4.15, -0.03]]);
    p.ha = kf(t, [[3.2, 0.2], [3.33, 0.0], [3.62, 0.5], [3.7, 0.55], [3.96, -0.3, 'out'], [4.15, -0.1]]);
    p.crouch = 0.55 * clamp(k); p.wide = 0.45; p.look = [0.9, 0.45]; p.joy = 0.6 + 0.4 * smooth(3.7, 4.0, t);
    p.beak = kf(t, [[3.4, 0], [3.54, 0.95], [3.63, 0.95], [3.68, 0.32]]);
    p.tail = -0.15 + 0.35 * clamp(k); p.crest = -0.2 - 0.3 * clamp(k) + 0.5 * smooth(3.7, 3.9, t) * (1 - smooth(3.9, 4.15, t));
    p.held = t >= T_GRAB - 1e-6; p.holdRel = lerp(ER0.r - 1.05, 0.5, smooth(3.72, 3.98, t));
    if (k < 0) p.hdx = k * 90;
    else { const bi = beakInfo(p), a = bi.ang, tx = G0[0] + Math.cos(a) * 9, ty = G0[1] + Math.sin(a) * 9 - 3; headNudge(p, (tx - bi.b[0]) * k, (ty - bi.b[1]) * k); }
    if (p.held) { p.holdRel = lerp(ER0.r - beakInfo(p).ang, 0.5, smooth(3.72, 3.98, t)); p.wingLift = -0.25 * smooth(3.95, 4.1, t); }
  }
  return p;
}
// where the eraser touches the bars while rubbing
let RUB_START = null;
const feetX = (k) => { const bx = barX(BARS[k]); return k < 4 ? Math.max(bx - 242, CX - 195) : Math.min(bx + 242, CX + 195); };
function scrubPt(k, v) { const bx = barX(BARS[k]); return [bx + 12 * Math.sin(v * TAU * CYC + 1.2), lerp(Y0, Y1, v) + 34 * Math.sin(v * TAU * CYC)]; }
function contact(t) {
  let k = 0; while (k < NB - 1 && t >= BT[k + 1]) k++;
  const u = inv(BT[k], BT[k + 1], t);
  if (u < 0.16) {
    const prev = k === 0 ? RUB_START : scrubPt(k - 1, 1), nxt = scrubPt(k, 0), f = smooth(0, 0.16, u);
    return { x: lerp(prev[0], nxt[0], f), y: lerp(prev[1], nxt[1], f), on: false, k, u, v: 0, f };
  }
  const v = inv(0.16, 1, u), c = scrubPt(k, v); return { x: c[0], y: c[1], on: true, k, u, v, f: 1 };
}
// feet planted on the cage floor; the whole body rocks up and down with each stroke, the neck does the rest
function rubPose(t) {
  const p = basePose(), c = contact(t), k = c.k, fi = Math.round(t * 15), ph = c.v * TAU * CYC;
  const xPrev = k ? feetX(k - 1) : LAND[0], dPrev = k ? (k - 1 < 4 ? 1 : -1) : 1, dir = k < 4 ? 1 : -1;
  p.x = lerp(xPrev, feetX(k), c.f); p.y = FLOOR_Y - (c.f < 1 ? 30 * Math.sin(PI * c.f) : 0); p.feet = c.f > 0.05 && c.f < 0.95 ? 'air' : 'ground';
  p.flip = (c.f < 0.5 ? dPrev : dir) < 0; p.held = true; p.beak = 0.32;
  const vy = clamp((c.y - 1110) / 220, -1, 1), up = clamp(-vy), dn = clamp(vy);
  p.rot = 0.04 + 0.36 * vy; p.crouch = dn * 0.75; p.sq = -0.06 * up + 0.05 * dn;
  p.ha = -0.45 * up + 0.22 * dn; p.holdRel = 0.3 + 1.0 * vy;
  p.joy = 0.4 + 0.12 * k; p.wide = 0.3 + 0.08 * k; p.look = [0.92, 0.5 * vy]; p.crest = -0.3 + 0.3 * Math.sin(ph + 1);
  p.tail = 1.15 + 0.22 * Math.sin(ph + 2); p.wing = 0.42 + 0.1 * (k / 5); p.wingF = fi % 2 ? 0.78 : 0.5;
  p.happy = k >= 2 && c.on && c.v > 0.35 && c.v < 0.8;
  const e = eraserHeld(p); headNudge(p, c.x - e.con[0], c.y - e.con[1]);
  return p;
}
// 6.8 .. 7.8 : turns, tosses the eraser away, shakes out its wings, crouches
function postPose(t) {
  const p = basePose(), fi = Math.round(t * 15), alt = fi % 2 ? 1 : -1;
  p.x = SPOT[0]; p.y = SPOT[1]; p.feet = 'ground'; p.held = t < T_TOSS - 1e-6; p.holdRel = 0.6;
  p.ha = kf(t, [[6.8, 0.2], [6.97, 0.6], [7.07, -0.6, 'out'], [7.25, -0.1], [7.5, 0], [7.72, -0.42]]);
  p.rot = kf(t, [[6.8, 0.1], [6.97, 0.2], [7.07, -0.18, 'out'], [7.25, 0], [7.5, 0], [7.74, -0.14]]);
  p.beak = kf(t, [[7.0, 0.32], [7.07, 0.9], [7.2, 0.5], [7.3, 0.25], [7.5, 0.1]]);
  p.joy = 1; p.wide = 0.3 + 0.3 * smooth(7.45, 7.7, t); p.look = t < 7.2 ? [0.9, 0.3] : [0.7, -0.6];
  const sh = Math.sin(PI * inv(7.14, 7.5, t));
  p.rot += alt * 0.09 * sh; p.wing = 0.5 * sh; p.wingF = alt > 0 ? 0.7 : 0.25; p.sq = -0.05 * sh; p.happy = sh > 0.25;
  p.crest = -0.3 + alt * 0.3 * sh; p.tail = 0.3 + alt * 0.28 * sh;
  const cr = kf(t, [[7.48, 0], [7.72, 1, 'out'], [7.9, 1]]);
  p.crouch = cr; p.sq += 0.2 * cr; p.rot += 0.1 * Math.sin(PI * inv(7.48, 7.66, t));
  if (cr > 0.02) { p.wing = Math.max(p.wing, 0.9 * cr); p.wingF = 0.95; p.tail = 0.3 - 0.5 * cr; p.crest = -0.5; }
  return p;
}
// flight: out through the gap, one loop in front of the open cage, then off the top right. Constant-ish speed along the path.
const FPATH = spline([[SPOT[0] - 10, FLOOR_Y - 165], [560, 1100], [700, 960], [800, 800], [720, 640], [580, 650], [520, 800], [620, 940], [790, 900], [900, 690], [1010, 420], [1300, -180], [1440, -460]], false, 18);
const FCUM = [0]; for (let i = 1; i < FPATH.length; i++) FCUM.push(FCUM[i - 1] + Math.hypot(FPATH[i][0] - FPATH[i - 1][0], FPATH[i][1] - FPATH[i - 1][1]));
function flyPos(t) {
  const u = inv(T_FLY, T_GONE, t), s = FCUM[FCUM.length - 1] * (0.25 * u + 0.75 * Math.pow(u, 1.35));
  let i = 0; while (i < FCUM.length - 2 && FCUM[i + 1] < s) i++;
  const f = clamp((s - FCUM[i]) / ((FCUM[i + 1] - FCUM[i]) || 1));
  return [lerp(FPATH[i][0], FPATH[i + 1][0], f), lerp(FPATH[i][1], FPATH[i + 1][1], f)];
}
function flyPose(t) {
  const p = basePose(), fi = Math.round(t * 15), q = flyPos(t), q2 = flyPos(t + 0.02), va = Math.atan2(q2[1] - q[1], q2[0] - q[0]);
  p.fly = true; p.x = q[0]; p.y = q[1]; p.spin = (va + 0.6) * smooth(T_FLY, T_FLY + 0.2, t) ; p.feet = 'air';
  p.sq = kf(t, [[T_FLY, -0.2], [T_FLY + 0.3, -0.03]]);
  p.wing = 1; p.wingF = FLAP[(fi - 117) % 4]; p.sq += p.wingF < -0.5 ? -0.04 : 0.02;
  p.hdx = 10; p.ha = 0.1; p.joy = 1; p.wide = 0.4; p.look = [0.8, -0.3]; p.tail = 0.1 + 0.12 * Math.sin(fi * 1.6); p.crest = 0.35 + 0.15 * Math.sin(fi * 1.6 + 1);
  if (t > 8.2 && t < 9.0) { p.happy = true; p.beak = 0.7; }
  return p;
}
function pose(t) {
  if (t < BT[0]) return prePose(t);
  if (t < BT[NB]) { const r = rubPose(t), c = contact(t); return c.k === 0 && c.u < 0.16 ? mixPose(prePose(BT[0]), r, c.f) : r; }
  if (t < T_FLY - 1e-6) {
    const s = postPose(t); if (t >= 6.96) return s;
    const f = smooth(BT[NB], 6.96, t), m = mixPose(rubPose(BT[NB] - 1e-4), s, f); m.y -= 34 * Math.sin(PI * f); m.held = true; m.feet = 'air'; return m;
  }
  return flyPose(t);
}

// ---- things worked out once at load: erase stamps, smudge halo, crumbs, the toss, the shed feathers
makePaper(); makeGrain();
RUB_START = eraserHeld(prePose(BT[0])).con;
const ERASE = [], SMUDGE = [], CRUMBS = [];
for (let k = 0; k < NB; k++) {
  const d = BT[k + 1] - BT[k], bx = barX(BARS[k]); let i = 0;
  for (let tt = BT[k] + 0.16 * d; tt < BT[k + 1]; tt += 1 / 150, i++) { const c = contact(tt); ERASE.push({ t: tt, x: bx + (c.x - bx) * 0.3, y: c.y, r: 27 + 5 * h2(k * 1000 + i, 1) }); }
  for (let j = 0; j < 6; j++) {       // a light graphite halo only at the ends of the rubbed stretch (and the two sides of the gap)
    const s = k * 50 + j;
    SMUDGE.push({ t: BT[k] + 0.3 * d, x: bx + (h2(s, 2) - 0.5) * 90, y: Y0 - 66 + (h2(s, 3) - 0.5) * 56, r: 34 + 34 * h2(s, 4), a: 0.03 });
    SMUDGE.push({ t: BT[k] + 0.95 * d, x: bx + (h2(s, 5) - 0.5) * 90, y: Y1 + 52 + (h2(s, 6) - 0.5) * 22, r: 30 + 26 * h2(s, 7), a: 0.035 });
    if (k === 0 || k === NB - 1) SMUDGE.push({ t: lerp(BT[k] + 0.2 * d, BT[k + 1], j / 5), x: bx + (k ? -46 : 40), y: lerp(Y0 - 30, Y1 + 30, (j + h2(s, 8)) / 6), r: 24 + 16 * h2(s, 9), a: 0.05 });
  }
  for (let j = 0; j < 8; j++) {
    const ts = lerp(BT[k] + 0.2 * d, BT[k + 1], (j + 0.5) / 8), c = contact(ts), s = k * 100 + j, a = lerp(-0.3, PI + 0.3, h2(s, 11)), dd = 24 + 80 * h2(s, 12);
    CRUMBS.push({ t: ts, x: c.x, y: c.y, dx: Math.cos(a) * dd, dy: Math.abs(Math.sin(a)) * dd * 0.9 + 8, rot: h2(s, 13) * PI, s: 3 + 3.6 * h2(s, 14), tone: h2(s, 15) });
  }
}
const TOSS0 = eraserHeld(pose(T_TOSS - 1 / 15));
function eraserFree(t) {
  const tau = t - T_TOSS, L1 = [806, 1384], L2 = [866, 1390], L3 = [886, 1393], T1 = 0.5, T2 = 0.3, T3 = 0.18, Gv = 3000, R1 = TAU + 0.34;
  if (tau < T1) { const u = tau / T1, vy = (L1[1] - TOSS0.y - 0.5 * Gv * T1 * T1) / T1, y = TOSS0.y + vy * tau + 0.5 * Gv * tau * tau; return { x: lerp(TOSS0.x, L1[0], u), y, rot: lerp(TOSS0.rot, R1, u), h: Math.max(0, L1[1] - y) * 0.5 }; }
  if (tau < T1 + T2) { const u = (tau - T1) / T2, hh = 60 * 4 * u * (1 - u); return { x: lerp(L1[0], L2[0], u), y: lerp(L1[1], L2[1], u) - hh, rot: lerp(0.34, -0.2, u), h: hh * 0.6 }; }
  if (tau < T1 + T2 + T3) { const u = (tau - T1 - T2) / T3, hh = 16 * 4 * u * (1 - u); return { x: lerp(L2[0], L3[0], u), y: lerp(L2[1], L3[1], u) - hh, rot: lerp(-0.2, 0.06, u), h: hh * 0.6 }; }
  const tr = tau - T1 - T2 - T3, rk = 0.16 * Math.exp(-2.4 * tr) * Math.cos(11 * tr);
  return { x: L3[0] + 8 * (1 - Math.exp(-4 * tr)), y: L3[1] - Math.abs(rk) * 30, rot: -0.1 + rk, h: Math.abs(rk) * 16 };
}
const FEATHERS = [7.93, 8.13, 8.4, 8.67, 8.93, 9.13].map((t0, i) => { const q = flyPos(t0); return { t0, x: q[0] - 30 + 60 * h2(i, 21), y: q[1] - 20 + 60 * h2(i, 22), len: 74 + 30 * h2(i, 23), ph: h2(i, 24) * TAU, dr: (h2(i, 25) - 0.5) * 50 }; });

function ticks(cx, cy, a0, a1, n, r0, r1, amt, seed) {
  SEED = seed;
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, n > 1 ? i / (n - 1) : 0.5), rr = lerp(r0, r1, amt) * (0.92 + 0.16 * h2(i + BOIL, seed)); stroke([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]], { w: 3, a: 0.9, wob: 0.5, tin: 0.1, tout: 0.4 }); }
}
function eraseStamps(tq, rx, ry) {
  g.globalCompositeOperation = 'destination-out';
  for (const s of ERASE) if (s.t <= tq) stamp(g, SPR_ERASE, s.x, s.y, rx || s.r, 0.8, ry);
  g.globalCompositeOperation = 'source-over';
}

function frame(t) {
  const fi = Math.floor(t * 15 + 1e-4), tq = fi / 15; BOIL = fi;
  M = [1, 0, 0, 1, 0, 0]; MS.length = 0;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
  X.drawImage(paperC, 0, 0);
  for (const s of SMUDGE) if (s.t <= tq) stamp(X, SPR_SMUDGE, s.x, s.y, s.r, s.a);
  const p = pose(tq), flying = tq >= T_FLY - 1e-6, gone = tq >= T_GONE;

  // --- back layers: doodles, the rub-able back of the cage, then floor + bird while it is still inside
  bgDoodles(tq);
  cageBackA(); eraseStamps(tq, 84, 62); flush();
  if (flying && !gone) { const hgt = smooth(T_FLY, 9.2, tq); birdShadow(p.x + 60 + 130 * hgt, p.y + 170 + 240 * hgt, 1.3 - 0.4 * hgt, -0.5); }
  cageBackB();
  if (!flying) { if (p.feet === 'ground') hatch(ell(p.x - (p.flip ? -14 : 14), p.y + 12, 138, 15), { ang: -0.3, gap: 4.5, w: 1.9, a: 0.5, seed: 7200, cross: 1.1 }); drawBird(p); }
  flush();
  // --- front layer: the bars, with everything rubbed out so far
  cageFront(); eraseStamps(tq, 0, 60); flush();
  for (const c of CRUMBS) if (c.t <= t) { const u = eOut((t - c.t) / 0.28); drawCrumb(c.x + c.dx * u, c.y + c.dy * u - 14 * Math.sin(PI * u) * (u < 1), c.rot + u * 2, c.s, c.tone); }

  // --- the eraser (real object) and whatever is in front of the cage
  const dirt = 0.22 + 0.78 * inv(BT[0], BT[NB], tq), held = tq >= T_GRAB - 1e-6 && tq < T_TOSS - 1e-6;
  if (!held) { if (t < T_GRAB) drawEraser(ER0.x, ER0.y, ER0.r, 0, dirt); else { const e = eraserFree(t); drawEraser(e.x, e.y, e.rot, e.h, dirt); } }
  if (tq >= 1.46 && tq < 2.75) ticks(ER0.x - 4, ER0.y - 4, -2.6, -1.0, 4, 112, 156, Math.sin(PI * inv(1.46, 2.75, tq)) * 0.6 + 0.4, 811);
  if (tq >= 2.2 && tq < 2.8) { const bi = beakInfo(p); ticks(bi.c[0], bi.c[1], -2.3, -0.55, 5, 128, 180, eOut(inv(2.2, 2.4, tq)), 822); }
  if (tq >= BT[0] && tq < BT[NB]) { const c = contact(tq); if (c.on) { const e = eraserHeld(p); for (const s of [-1, 1]) stroke(ell(e.x, e.y, 104, 104, 0, s > 0 ? -0.45 : PI - 0.45, s > 0 ? 0.45 : PI + 0.45), { w: 2.2, a: 0.7, wob: 0.8, tin: 0.3, tout: 0.3, seed: 840 + (fi % 3) * 2 + s }); } }
  if (tq >= T_FLY && tq < T_FLY + 0.34) ticks(SPOT[0] - 6, SPOT[1] + 2, 0.5, PI - 0.5, 4, 30, 96, inv(T_FLY, T_FLY + 0.3, tq), 833);
  for (const f of FEATHERS) if (tq >= f.t0) {
    const tau = tq - f.t0, sway = Math.sin(tau * 2.7 + f.ph);
    featherDraw(f.x + 50 * sway + f.dr * tau, f.y + 78 * tau + 12 * Math.cos(tau * 5.4 + f.ph * 2) + 50 * (1 - Math.exp(-tau * 5)), 0.5 + 0.85 * Math.cos(tau * 2.7 + f.ph), f.len, 6000 + f.t0 * 100 | 0, clamp(tau * 8));
  }
  if (flying && !gone) drawBird(p);
  flush();
  if (held) { const e = eraserHeld(p); drawEraser(e.x, e.y, e.rot, 18, dirt); drawBird(p, 'beak'); flush(); }

  // --- camera: gentle push-in for the idea and the rubbing, easing back out before the take-off
  const z = 1 + 0.06 * smooth(1.9, 2.6, t) + 0.05 * smooth(4.0, 5.2, t) - 0.11 * smooth(7.1, 7.9, t), cx = 480, cy = 860;
  V.setTransform(z, 0, 0, z, cx * (1 - z), cy * (1 - z)); V.imageSmoothingQuality = 'high'; V.drawImage(sC, 0, 0); V.setTransform(1, 0, 0, 1, 0, 0);
}
window.DUR = 10;
window.seek = (t) => { frame(clamp(+t, 0, 9.9999)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
