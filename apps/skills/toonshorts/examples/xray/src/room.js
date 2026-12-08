'use strict';
// The tiny control room in the cat's head, and its operator: a tiny mouse.
// Room units: x -100..100, y -70..70 (floor at y 55). Scaled into the head frame.

const ROOM_K = 0.85;
const ROOM_OFF = [-0.1, 0.2];   // in head radii
function roomToWorld(P, x, y) { return P.HW(P.hr * ROOM_OFF[0] + x * ROOM_K, P.hr * ROOM_OFF[1] + y * ROOM_K); }

// lever: 0 up, 1 down. Anticipation (little push up), fast yank, overshoot + settle
function leverU(t, tp) { return -0.12 * bump(t, tp - 0.14, tp - 0.06, tp - 0.04, tp) + eBack(inv(tp - 0.02, tp + 0.1, t), 2.4); }
const LEV_X = [22, 36, 50];
function leverAng(u) { return -PI / 2 - 0.55 + u * 1.25; }
function leverKnob(i, t) { const tp = [T.lev1, T.lev2, T.lev3][i], a = leverAng(leverU(t, tp)); return [LEV_X[i] + Math.cos(a) * 22, 10 + Math.sin(a) * 22]; }
const BIG = [-80, 55, 54];
function bigAng(t) { const u = -0.1 * bump(t, T.big - 0.3, T.big - 0.12, T.big - 0.05, T.big) + eBack(inv(T.big - 0.04, T.big + 0.14, t), 1.6); return lerp(-PI / 2 + 0.22, -0.4, u); }
function bigKnob(t) { const a = bigAng(t); return [BIG[0] + Math.cos(a) * BIG[2], BIG[1] + Math.sin(a) * BIG[2]]; }
function chairX(t) { return track(t, [[T.wake, -12], [T.wake + 0.35, -30, 'out'], [T.relax - 0.4, -30], [T.relax, -12, 'io']]); }

function mousePose(t) {
  const M = { face: 1, lean: 0, tilt: 0, eye: 0, gog: 0, ears: 0, mouth: 0, sit: 0, z: 0, shock: 0 };
  const breath = Math.sin(t * TAU / 1.9);
  const cx = chairX(t);
  const seat = [cx, 31];
  const sleepPose = () => {
    M.hip = [seat[0], seat[1] - breath * 0.6]; M.lean = -0.55; M.tilt = 0.32 + 0.04 * breath; M.eye = 0; M.sit = 1;
    M.feet = [[-3, 7], [4, 5]];
    const b = localToRoom(M, 7, -12), b2 = localToRoom(M, 9, -16);
    M.hands = [b, b2]; M.z = 1;
  };
  const relaxPose = () => {
    M.hip = [seat[0], seat[1] - breath * 0.5]; M.lean = -0.5; M.tilt = -0.12; M.eye = -1; M.sit = 1; M.mouth = 1;
    M.feet = [[-3, 7], [4, 4 + Math.sin(t * 6) * 1.5]];
    const h1 = localToRoom(M, -6, -40), h2 = localToRoom(M, -4, -43);
    M.hands = [h1, h2];
  };
  if (t < T.wake) { sleepPose(); M.gog = 0; return M; }
  // wake start: launched up out of the chair, lands standing
  if (t < T.gog) {
    const u = inv(T.wake, T.gog, t);
    const y = u < 0.45 ? lerp(30, 4, eOut(u / 0.45)) : lerp(4, 33, eIn((u - 0.45) / 0.55));
    M.hip = [lerp(-12, -2, eOut(u)), y]; M.lean = lerp(-0.4, 0.12, eOut(u * 2)); M.eye = 1.7; M.ears = 1; M.shock = 1 - u;
    M.feet = [[M.hip[0] - 6, Math.min(55, y + 20)], [M.hip[0] + 6, Math.min(55, y + 21)]];
    M.hands = [localToRoom(M, -14, -40), localToRoom(M, 18, -42)];
    M.tilt = -0.15; return M;
  }
  // goggles on
  if (t < T.lev1 - 0.2) {
    const u = inv(T.gog, T.lev1 - 0.2, t);
    M.hip = [lerp(-2, 4, eInOut(u)), 33 - Math.sin(u * PI) * 2]; M.eye = 1.25; M.ears = 0.6;
    M.gog = eBack(inv(0.25, 0.8, u), 2);
    M.feet = [[M.hip[0] - 5, 55], [M.hip[0] + 6, 55]];
    const gp = localToRoom(M, 9, lerp(-46, -37, M.gog));
    M.hands = [[gp[0] - 6, gp[1] - 1], [gp[0] + 5, gp[1] + 1]];
    if (u > 0.85) M.hands = [localToRoom(M, 0, -14), localToRoom(M, 8, -16)];
    return M;
  }
  M.gog = 1; M.eye = 1; M.ears = 0.4;
  // console: levers 1-3
  if (t < T.lev3 + 0.18) {
    const stops = [[T.lev1 - 0.2, 4], [T.lev1 + 0.15, 4], [T.lev2 - 0.22, 16, 'io'], [T.lev2 + 0.15, 16], [T.lev3 - 0.22, 28, 'io']];
    const x = track(t, stops);
    const step = Math.abs(Math.sin((x - 4) / 12 * PI));
    M.hip = [x, 33 - step * 3]; M.feet = [[x - 6, 55 - step * 4], [x + 6, 55]];
    let i = t < T.lev1 + 0.25 ? 0 : t < T.lev2 + 0.25 ? 1 : 2;
    const tp = [T.lev1, T.lev2, T.lev3][i];
    const reach = smooth(tp - 0.24, tp - 0.14, t) * (1 - smooth(tp + 0.18, tp + 0.3, t));
    const rest = localToRoom(M, 12, -14), kn = leverKnob(i, t);
    M.hands = [localToRoom(M, -2, -12), [lerp(rest[0], kn[0], reach), lerp(rest[1], kn[1], reach)]];
    M.lean = 0.1 + 0.18 * leverU(t, tp) * reach - 0.12 * bump(t, tp - 0.14, tp - 0.07, tp - 0.05, tp);
    M.mouth = leverU(t, tp) > 0.5 ? 0.6 : 0;
    return M;
  }
  // run to the big lever and hang on it
  if (t < T.big + 0.3) {
    const u = inv(T.lev3 + 0.18, T.big - 0.3, t);
    M.face = -1;
    const x = lerp(28, -58, eInOut(u));
    const hop = Math.abs(Math.sin(u * PI * 3)) * 5 * (1 - smooth(0.85, 1, u));
    M.hip = [x, 33 - hop]; M.lean = 0.25 * Math.sin(u * PI);
    M.feet = [[x + Math.sin(u * 19) * 7, 55 - Math.max(0, Math.sin(u * 19)) * 5], [x - Math.sin(u * 19) * 7, 55 - Math.max(0, -Math.sin(u * 19)) * 5]];
    const kn = bigKnob(t), grab = smooth(T.big - 0.4, T.big - 0.3, t);
    M.hands = [[lerp(x - 8, kn[0] + 2, grab), lerp(20, kn[1] - 1, grab)], [lerp(x + 4, kn[0] - 2, grab), lerp(22, kn[1] + 2, grab)]];
    if (t > T.big - 0.3) {
      // hang + pull: body hangs below the knob, swings down with it, lands on its bottom
      const k = inv(T.big - 0.3, T.big, t);
      const hang = [kn[0] + 4, kn[1] + 26];
      M.hip = [lerp(-58, hang[0], eOut(k)), lerp(33, Math.min(46, hang[1]), eOut(k))];
      M.lean = lerp(0, -0.35, k) + 0.3 * smooth(T.big - 0.02, T.big + 0.12, t);
      M.feet = [[M.hip[0] + 6, Math.min(55, M.hip[1] + 20)], [M.hip[0] - 4, Math.min(55, M.hip[1] + 22)]];
      M.mouth = 0.8; M.eye = 1.2; M.ears = 1;
      if (t > T.big + 0.06) { M.hip = [kn[0] + 10, 47]; M.sit = 1; M.feet = [[kn[0] + 2, 46], [kn[0] - 4, 48]]; M.lean = -0.25; }
    }
    return M;
  }
  // after: get up, trot back to the screen, watch, bounce happily
  if (t < T.relax - 0.35) {
    const u = inv(T.big + 0.3, T.big + 0.9, t);
    const kn = bigKnob(t);
    const x = lerp(kn[0] + 10, 10, eInOut(u));
    M.face = u < 0.2 ? -1 : 1;
    const bounce = u >= 1 ? Math.abs(Math.sin((t - T.big - 0.9) * 7)) * 4 : Math.abs(Math.sin(u * PI * 3)) * 4;
    M.hip = [x, 33 - bounce]; M.lean = 0.08; M.eye = 1; M.mouth = 1;
    M.feet = [[x - 5, 55 - (u < 1 ? Math.max(0, Math.sin(u * 18)) * 4 : 0)], [x + 6, 55 - (u < 1 ? Math.max(0, -Math.sin(u * 18)) * 4 : 0)]];
    const pump = u >= 1 ? Math.sin((t - T.big - 0.9) * 14) : 0;
    M.hands = [localToRoom(M, -10, -38 - pump * 4), localToRoom(M, 14, -24)];
    return M;
  }
  // hop into the chair, lean back, arms behind head, goggles up
  if (t < T.relax) {
    const u = inv(T.relax - 0.35, T.relax, t);
    relaxPose();
    const hx = lerp(10, M.hip[0], eInOut(u)), hy = lerp(33, M.hip[1], eInOut(u)) - Math.sin(u * PI) * 14;
    M.hip = [hx, hy]; M.lean = lerp(0.05, -0.5, eInOut(u)); M.gog = 1 - eInOut(u); M.eye = 1;
    M.feet = [[lerp(hx - 5, -3, u), lerp(55, 7, u)], [lerp(hx + 5, 4, u), lerp(55, 4, u)]];
    return M;
  }
  relaxPose(); M.gog = 0;
  return M;
}
// mouse-local point (face right, hip at 0,0) -> room coords, honouring lean and facing
function localToRoom(M, x, y) { const [rx, ry] = rot(x, y, M.lean); return [M.hip[0] + rx * M.face, M.hip[1] + ry]; }

function drawMouse(g, M, t, al = 1) {
  const L = (x, y) => localToRoom(M, x, y);
  const F = COL.mouse, Pk = COL.pink;
  const headC = (() => { const n = L(5, -24); const [dx, dy] = rot(1, -10, M.lean + M.tilt); return [n[0] + dx * M.face, n[1] + dy]; })();
  const H = (x, y) => { const [dx, dy] = rot(x, y, M.lean + M.tilt); return [headC[0] + dx * M.face, headC[1] + dy]; };
  const ha = (M.lean + M.tilt) * M.face;
  // dark silhouette first: the mouse occludes the glow behind it so it reads as a solid little character
  {
    const b0 = L(1, -13), h0 = headC, s0 = H(12, 3), up = M.ears * 3, q1 = H(5, -15 - up), q2 = H(-6, -13 - up);
    const sil = new Path2D();
    sil.addPath(ell(b0[0], b0[1], 13.5, 16, M.lean * M.face)); sil.addPath(circ(h0[0], h0[1], 14)); sil.addPath(ell(s0[0], s0[1], 9, 6.5, ha));
    sil.addPath(circ(q1[0], q1[1], 10)); sil.addPath(circ(q2[0], q2[1], 12.5));
    g.save(); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(4,14,34,0.88)'; g.fill(sil); g.restore();
  }
  // tail
  const tr = L(-10, -2), wag = Math.sin(t * 4) * 4;
  const tp = bezPts(tr, L(-26, 4), L(-38 + wag, -6), L(-34 + wag, -22), 18);
  shell(g, ribbon(tp, 4, 1.5), Pk, 0.8 * al, 1.2, { lw: 0.6, small: true });
  // far leg + far arm
  const lim = (s, e, bend, w, col, a) => {
    const j = ik(s[0], s[1], e[0], e[1], 12, 12, bend);
    shell(g, capsule(s[0], s[1], j.ex, j.ey, w, w * 0.85), col, a, 1.4, { lw: 0.6, small: true });
    shell(g, capsule(j.ex, j.ey, j.hx, j.hy, w * 0.85, w * 0.75), col, a, 1.4, { lw: 0.6, small: true });
    return j;
  };
  const hipA = L(2, -2), hipB = L(-2, -2);
  const jf = lim(hipB, M.feet[0], -M.face, 4, F, 0.6 * al);
  shell(g, ell(jf.hx + 4 * M.face, jf.hy + 1, 7, 3.2), F, 0.6 * al, 1.2, { lw: 0.6, small: true });
  const shA = L(6, -22), shB = L(2, -23);
  lim(shB, M.hands[0], M.face, 3, F, 0.6 * al);
  // body
  const bc = L(1, -13);
  shell(g, ell(bc[0], bc[1], 12.5, 15, M.lean * M.face), F, al, 2.2, { fill: 0.04, lw: 0.9, small: true });
  const belly = L(5, -10);
  gfill(g, ell(belly[0], belly[1], 6.5, 9, M.lean * M.face), Pk, 0.1 * al);
  // near leg + foot
  const jn = lim(hipA, M.feet[1], -M.face, 4.5, F, al);
  shell(g, ell(jn.hx + 4 * M.face, jn.hy + 1, 7.5, 3.4), F, al, 1.3, { lw: 0.7, small: true });
  // ears (far, near)
  const earUp = M.ears * 3;
  const e1 = H(5, -15 - earUp), e2 = H(-6, -13 - earUp);
  shell(g, circ(e1[0], e1[1], 9), F, 0.6 * al, 1.8, { lw: 0.6, small: true });
  shell(g, circ(e2[0], e2[1], 11.5), F, al, 2.2, { lw: 0.8, small: true });
  gfill(g, circ(e2[0], e2[1], 7), Pk, 0.3 * al); gline(g, circ(e2[0], e2[1], 7), Pk, 0.8, 0.55 * al);
  // head + snout
  shell(g, circ(headC[0], headC[1], 13), F, al, 2.2, { fill: 0.04, lw: 0.9, small: true });
  const sn = H(12, 3);
  shell(g, ell(sn[0], sn[1], 8, 5.6, ha), F, al, 1.6, { lw: 0.7, small: true });
  const nose = H(20, 2);
  dot(g, nose[0], nose[1], 5, Pk, al); gfill(g, circ(nose[0], nose[1], 2.2), Pk, al);
  // whiskers
  for (let i = -1; i <= 1; i++) { const a0 = H(14, 4), a1 = H(27, 1 + i * 4 + Math.sin(t * 9 + i) * 0.6); gline(g, seg(a0[0], a0[1], a1[0], a1[1]), F, 0.4, 0.6 * al); }
  // eye
  const ey = H(5, -2);
  if (M.eye === 0) { const p = new Path2D(); p.moveTo(ey[0] - 3.5, ey[1]); p.quadraticCurveTo(ey[0], ey[1] + 2.5, ey[0] + 3.5, ey[1]); gline(g, p, COL.white, 1, al); }
  else if (M.eye < 0) { const p = new Path2D(); p.moveTo(ey[0] - 3.5, ey[1] + 1); p.quadraticCurveTo(ey[0], ey[1] - 3, ey[0] + 3.5, ey[1] + 1); gline(g, p, COL.white, 1, al); }
  else { const r = 2.6 * M.eye; gfill(g, circ(ey[0], ey[1], r), COL.white, 0.9 * al); gfill(g, circ(ey[0] + 0.8 * M.face, ey[1], r * 0.45), [0, 0, 0], 0); dot(g, ey[0], ey[1], r * 2.5, COL.white, 0.5 * al); }
  // mouth
  if (M.mouth > 0) { const m0 = H(9, 6), m1 = H(13, 8); gline(g, seg(m0[0], m0[1], m1[0], m1[1]), Pk, 0.8, M.mouth * al); }
  // goggles: strap + lens, slides from forehead (0) to eye (1)
  const gy = lerp(-9, -2, clamp(M.gog)), gl = H(6, gy);
  const strap = new Path2D(); const s0 = H(-10, gy - 3), s1 = H(2, gy);
  strap.moveTo(s0[0], s0[1]); strap.lineTo(s1[0], s1[1]);
  gline(g, strap, COL.yellow, 1.6, 0.9 * al);
  shell(g, circ(gl[0], gl[1], 5.2), COL.green, al, 1.6, { fill: 0.18, lw: 1, small: true });
  gline(g, circ(gl[0], gl[1], 6.6), COL.yellow, 1.1, 0.9 * al);
  dot(g, gl[0] + 1.5 * M.face, gl[1] - 1.5, 4, COL.white, 0.7 * al);
  // near arm (on top)
  lim(shA, M.hands[1], M.face, 3.2, F, al);
  for (const hnd of M.hands) gfill(g, circ(hnd[0], hnd[1], 2.8), F, 0.5 * al);
  // shock lines on wake
  if (M.shock > 0) {
    for (let i = 0; i < 6; i++) {
      const a = -PI / 2 + (i - 2.5) * 0.42, c = H(0, 0);
      const r0 = 22 + (1 - M.shock) * 8, r1 = r0 + 10 * M.shock;
      gline(g, seg(c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0, c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1), COL.white, 1.4, M.shock * al);
    }
  }
}
// "z" glyphs rising from the sleeper (drawn as paths, not text)
function drawZ(g, x, y, s, a, col) {
  const p = new Path2D(); p.moveTo(x - s, y - s); p.lineTo(x + s, y - s); p.lineTo(x - s, y + s); p.lineTo(x + s, y + s);
  gline(g, p, col, Math.max(1, s * 0.22), a);
}

function drawRoom(g, t, P) {
  const C = COL.cyan, B = COL.blue, Gn = COL.green;
  const alarmOn = t > T.alarm && t < T.lev1 + 0.1;
  const blink = alarmOn ? (Math.sin((t - T.alarm) * TAU * 4.5) > -0.2 ? 1 : 0.15) : 0;
  // room shell
  shell(g, rr(-100, -70, 200, 130, 16), C, 0.75, 5, { fill: 0.02, lw: 1.4 });
  // floor + wall panel seams + rivets
  gline(g, seg(-96, 55, 96, 55), C, 1.6, 0.8);
  for (const x of [-60, -20, 20, 60]) gline(g, seg(x, -64, x, 50), B, 0.6, 0.25);
  for (let i = 0; i < 9; i++) gfill(g, circ(-88 + i * 22, -62, 1.3), C, 0.6);
  // alarm red wash
  if (blink > 0) { g.fillStyle = rgba(COL.red, 0.1 * blink); g.fill(rr(-100, -70, 200, 130, 16)); }
  // wall gears top-left (turn with the cat's clock)
  const wa = (P ? P.A : t) * 1.6;
  drawGear(g, -74, -36, 12, 16, wa, Gn, 0.9, 3);
  drawGear(g, -74 + Math.cos(0.5) * 28, -36 + Math.sin(0.5) * 28, 9, 12, meshAngle(wa, 12, 9, 0.5), C, 0.9, 3);
  // ceiling alarm lamp
  shell(g, ell(0, -62, 11, 9), alarmOn ? COL.red : B, alarmOn ? 0.4 + 0.6 * blink : 0.5, 3, { fill: 0.2 });
  if (blink > 0) { dot(g, 0, -60, 60, COL.red, 0.55 * blink); for (let i = 0; i < 5; i++) { const a = PI * 0.15 + i * PI * 0.175; gline(g, seg(Math.cos(a) * 16, -60 + Math.sin(a) * 16, Math.cos(a) * 26, -60 + Math.sin(a) * 26), COL.red, 1.4, blink); } }
  // screen on the wall above the console
  const sx = 24, sy = -52, sw = 62, sh = 38;
  shell(g, rr(sx, sy, sw, sh, 4), C, 1, 3, { fill: 0.1, lw: 1.1 });
  gline(g, seg(sx + sw / 2, sy + sh, sx + sw / 2, 10), B, 1.5, 0.6);
  g.save(); g.clip(rr(sx + 2, sy + 2, sw - 4, sh - 4, 3));
  const fishOn = t > T.alarm + 0.05 && t < T.big + 0.4;
  if (!fishOn) {
    // calm trace (sleep) or happy heart-beat at the end
    const p = new Path2D();
    for (let i = 0; i <= 40; i++) { const x = sx + 4 + i * (sw - 8) / 40; const ph = i / 40 * 6 - t * 3; const y = sy + sh / 2 + Math.sin(ph) * 5 + (t > T.big ? Math.exp(-Math.pow(((ph % TAU) + TAU) % TAU - 3, 2) * 8) * -12 : 0); if (i) p.lineTo(x, y); else p.moveTo(x, y); }
    gline(g, p, Gn, 1.2, 0.9);
  } else {
    const fb = t < T.wake ? (Math.sin((t - T.alarm) * TAU * 4.5) > -0.2 ? 1 : 0.35) : 1;
    const cx = sx + sw / 2 + 2, cy = sy + sh / 2;
    const f = new Path2D(); f.moveTo(cx - 14, cy); f.bezierCurveTo(cx - 6, cy - 12, cx + 10, cy - 12, cx + 16, cy); f.bezierCurveTo(cx + 10, cy + 12, cx - 6, cy + 12, cx - 14, cy);
    f.lineTo(cx - 24, cy - 9); f.lineTo(cx - 24, cy + 9); f.closePath();
    shell(g, f, COL.yellow, fb, 2.2, { fill: 0.25, lw: 1 });
    gfill(g, circ(cx + 9, cy - 2, 1.6), COL.yellow, fb);
    // power-up bars after the first lever
    if (t > T.lev1) for (let i = 0; i < 4; i++) { const on = t > [T.lev1, T.lev2, T.lev3, T.big][i]; gfill(g, rr(sx + 6 + i * 13, sy + sh - 9, 10, 5, 1), on ? Gn : B, on ? 0.9 : 0.3); }
  }
  g.restore();
  // console desk
  const desk = new Path2D(); desk.moveTo(-6, 55); desk.lineTo(-6, 16); desk.lineTo(0, 10); desk.lineTo(80, 10); desk.lineTo(86, 16); desk.lineTo(86, 55);
  shell(g, desk, B, 1, 3, { fill: 0.08, lw: 1.1 });
  for (let i = 0; i < 6; i++) { const on = (Math.floor(t * 3 + i * 1.7) % 3) === 0; gfill(g, circ(6 + i * 12, 22, 2.2), [C, Gn, COL.yellow][i % 3], on ? 0.95 : 0.3); }
  gline(g, rr(4, 30, 74, 18, 3), C, 0.8, 0.4);
  // three small levers
  for (let i = 0; i < 3; i++) {
    const [kx, ky] = leverKnob(i, t);
    gline(g, seg(LEV_X[i], 10, kx, ky), COL.white, 1.6, 0.9);
    gfill(g, rr(LEV_X[i] - 4, 8, 8, 4, 1), B, 0.6);
    shell(g, circ(kx, ky, 4.2), [Gn, C, COL.blue][i], 1, 1.5, { fill: 0.35, lw: 0.9 });
  }
  // cable from the console to the eye side
  gline(g, lineP(bezPts([86, 30], [96, 30], [96, -10], [100, -14], 10)), B, 1.6, 0.7);
  // big lever on the floor (left)
  const [bx, by] = bigKnob(t);
  gline(g, rr(BIG[0] - 12, 50, 24, 6, 2), B, 1.4, 0.9);
  gline(g, springPath(BIG[0] - 12, 48, BIG[0] - 12, 30 + 6 * clamp(inv(T.big - 0.05, T.big + 0.1, t)), 5, 3), Gn, 0.8, 0.7);
  gline(g, seg(BIG[0], BIG[1] - 2, bx, by), COL.white, 2.6, 1);
  shell(g, circ(bx, by, 7), COL.yellow, 1, 2.2, { fill: 0.35, lw: 1.1 });
  dot(g, bx, by, 16, COL.yellow, 0.4);
  // chair (rolls away when the mouse jumps)
  const cx = chairX(t), ct = -0.15 * smooth(T.wake, T.wake + 0.1, t) * (1 - smooth(T.relax - 0.3, T.relax, t));
  g.save(); g.translate(cx, 34); g.rotate(ct);
  const chair = new Path2D(); chair.moveTo(-13, 0); chair.lineTo(13, 0); chair.moveTo(-13, 0); chair.lineTo(-20, -26);
  gline(g, chair, C, 2.4, 0.9); gline(g, seg(0, 0, 0, 15), C, 1.6, 0.8);
  gline(g, seg(-9, 15, 9, 15), C, 1.4, 0.8); gline(g, circ(-9, 18, 2.5), C, 1, 0.8); gline(g, circ(9, 18, 2.5), C, 1, 0.8);
  g.restore();
}

function drawRoomInHead(g, P, t, al = 1, z = 1) {
  const LW0 = LW; LW = Math.pow(z * ROOM_K, -0.35);
  g.save();
  g.translate(P.hx, P.hy); g.rotate(P.ha); g.translate(P.hr * ROOM_OFF[0], P.hr * ROOM_OFF[1]); g.scale(ROOM_K, ROOM_K);
  drawRoom(g, t, P);
  const Mo = mousePose(t);
  drawMouse(g, Mo, t);
  if (Mo.z) for (let i = 0; i < 3; i++) {
    const u = ((t * 0.55 + i / 3) % 1); const hd = localToRoom(Mo, 10, -44);
    drawZ(g, hd[0] + 6 + u * 22 + Math.sin(u * 6) * 3, hd[1] - 4 - u * 34, 2.5 + u * 4, Math.sin(u * PI) * 0.9, COL.cyan);
  }
  g.restore();
  LW = LW0;
}
