'use strict';
// The girl: a jointed rig (hips, spine lean, head, two IK arms, two IK legs) drawn as cel parts
// (outline + flat colour + one hard shadow tone + small highlight). Hair, ribbon and skirt are wind chains.
const COL = { skin: '#ffe7d4', skinSh: '#f4b3a0', hair: '#74443c', hairSh: '#492b3e', hairHi: '#dc9460', rim: '#ffd89a',
  blouse: '#fffaf0', blouseSh: '#d8c5e2', navy: '#36456f', navySh: '#1f2a50', navyHi: '#6074b6', red: '#e4464f', redSh: '#a72c48',
  shoe: '#80503a', shoeSh: '#522e32', shoeHi: '#d09a68' };
const HIP0 = [770, 1372], TOE_F = [662, 1810], TOE_N = [764, 1814];
function bez(p0, p1, p2, p3, n) { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return P; }

function eye(cx, cy, a, b, side, e) {
  if (e.happy > 0.5) {
    pen([[cx - side * a, cy + b * 0.46], [cx - side * a * 0.45, cy - b * 0.1], [cx + side * a * 0.3, cy - b * 0.2], [cx + side * a * 1.1, cy + b * 0.4]], 7.5, OUT, { tin: 0.3, tout: 0.18 });
    pen([[cx + side * a * 0.98, cy + b * 0.26], [cx + side * a * 1.42, cy + b * 0.2]], 3.6, OUT, { tin: 0, tout: 0.7 });
    pen([[cx + side * a * 0.72, cy + b * 0.02], [cx + side * a * 1.16, cy - b * 0.2]], 3.2, OUT, { tin: 0, tout: 0.7 });
    return;
  }
  const o = e.o;
  if (o < 0.2) { pen([[cx - side * a, cy + b * 0.3], [cx, cy + b * 0.58], [cx + side * a * 1.05, cy + b * 0.3]], 6.5, OUT, { tin: 0.3, tout: 0.2 }); return; }
  const yt = cy - b * o, yb = cy + b * (0.5 + 0.42 * Math.min(1, o));
  const xi = cx - side * a, yi = cy + b * 0.34, xo = cx + side * a * 1.04, yo = cy + b * 0.14;
  const up = bez([xi, yi], [xi + side * a * 0.22, yt - b * 0.12], [xo - side * a * 0.6, yt - b * 0.16], [xo, yo], 16);
  const lo = bez([xo, yo], [xo - side * a * 0.08, yb + b * 0.12], [xi + side * a * 0.5, yb + b * 0.14], [xi, yi], 10);
  const white = poly(up.concat(lo));
  X.fillStyle = '#ffffff'; X.fill(white);
  inside(white, () => {
    X.fillStyle = '#cfd0ee'; X.fill(poly(up.map((p) => [p[0], p[1] + 8]).concat(up.slice().reverse().map((p) => [p[0], p[1] - 30]))));
    const sc = o > 1.1 ? 0.9 : 1, rx = a * 0.7 * sc, ry = b * 0.92 * sc, ix = cx + e.gx * a * 0.3, iy = cy + b * 0.1 + e.gy * b * 0.3;
    X.fillStyle = '#1b2c64'; X.fill(ellP(ix, iy, rx, ry));
    const inner = ellP(ix, iy + 1.5, rx - 2.6, ry - 3.2);
    X.fillStyle = '#3f93d6'; X.fill(inner);
    X.save(); X.clip(inner);
    X.fillStyle = '#23509c'; X.fill(ellP(ix, iy - ry * 0.78, rx * 1.4, ry * 0.86));
    X.fillStyle = '#8eeaf0'; X.fill(ellP(ix, iy + ry * 0.74, rx * 0.74, ry * 0.36));
    X.restore();
    X.fillStyle = '#10183c'; X.fill(ellP(ix, iy, rx * 0.4, ry * 0.44));
    X.fillStyle = '#ffffff'; X.fill(ellP(ix - rx * 0.44, iy - ry * 0.46, a * 0.28, a * 0.32, -0.3)); X.fill(circleP(ix + rx * 0.44, iy + ry * 0.44, a * 0.13));
  });
  const n = up.length, th = (u) => (1.3 + 5.8 * Math.pow(Math.sin(Math.min(1, u * 1.2) * PI / 2), 1.3)) * (b / 21);
  const U = up.map((p, i) => [p[0], p[1] - th(i / (n - 1))]);
  X.fillStyle = OUT; X.fill(poly(up.concat([[xo + side * 10, yo - 5]], U.reverse())));
  pen([[xo - side * a * 0.2, yo - b * 0.5 * o - 8], [xo + side * 7, yo - 13]], 2.6, OUT, { tin: 0.1, tout: 0.6 });
  pen(up.slice(4, 12).map((p) => [p[0], p[1] - 12 * (b / 21)]), 1.7, '#b06a58', { tin: 0.4, tout: 0.4 });
  pen(lo.slice(1, 5), 2.4, OUT, { tin: 0.2, tout: 0.6 });
}
function mouth(mx, my, m) {
  const op = m.open ?? 1, IN = '#b2455a';
  if (m.type === 'neutral') pen([[mx - 9, my - 1], [mx, my + 2], [mx + 9, my - 2]], 2.8);
  else if (m.type === 'smile') pen([[mx - 14, my - 5], [mx - 5, my + 4], [mx + 6, my + 3], [mx + 14, my - 6]], 3);
  else if (m.type === 'o') part(ellP(mx, my + 3, 4.5 + 2.5 * op, 4 + 6 * op), IN, 1.5);
  else {
    const hp = m.type === 'happy';
    const P = hp ? [[mx - 18, my - 8], [mx - 8, my - 3], [mx + 5, my - 3], [mx + 17, my - 9], [mx + 12, my + 8], [mx + 1, my + 16], [mx - 11, my + 9]]
      : [[mx - 10, my - 3], [mx, my - 5], [mx + 10, my - 3], [mx + 8, my + 4 + 7 * op], [mx, my + 7 + 8 * op], [mx - 8, my + 4 + 7 * op]];
    const p = sp(P); part(p, IN, 1.6);
    tone(p, ellP(mx, my + (hp ? 17 : 10 + 9 * op), 9, 6), '#f39393');
    tone(p, poly([[mx - 20, my - 12], [mx + 20, my - 12], [mx + 20, my - (hp ? 2 : 2.5)], [mx - 20, my - (hp ? 2 : 2.5)]]), '#ffffff');
  }
}
function hand(Wp, ang, type, flip) {
  X.save(); X.translate(Wp[0], Wp[1]); X.rotate(ang); X.scale(1.02, 1.02 * flip);
  if (type === 'open') {
    const F = [[-0.5, 23], [-0.17, 29], [0.14, 28], [0.45, 22]].map((f, i) => { const b = [20, -10 + i * 6.4]; return tube([b, [b[0] + Math.cos(f[0]) * f[1], b[1] + Math.sin(f[0]) * f[1]]], [10, 8.4]); });
    const th = tube([[6, 8], [16, 22], [20, 30]], [12, 10, 8]);
    const palm = ellP(13, 0, 16, 14.5);
    part([th, ...F, palm], COL.skin, 2.2); crescent(palm, COL.skinSh, -3, -5);
  } else if (type === 'hold') {
    const palm = sp([[-2, -12], [14, -15], [30, -13], [38, -3], [35, 8], [22, 13], [8, 13], [-2, 12]]), th = tube([[6, 9], [22, 12], [34, 6]], [12, 10.5, 8]);
    part(palm, COL.skin, 2.2); crescent(palm, COL.skinSh, -3, -5);
    pen([[26, -12], [33, -4], [31, 5]], 1.6); pen([[18, -13], [25, -4], [23, 6]], 1.4);
    part(th, COL.skin, 2);
  } else {
    const palm = sp([[-2, -12], [16, -14], [34, -12], [46, -5], [48, 4], [40, 11], [24, 13], [10, 13], [-2, 12]]), th = tube([[8, 6], [20, 16], [29, 21]], [11, 10, 7]);
    part([th, palm], COL.skin, 2.2); crescent(palm, COL.skinSh, -3, -5);
    pen([[30, -3], [45, -1]], 1.6); pen([[30, 4], [43, 6]], 1.6);
  }
  X.restore();
}
function drawArm(S, Wr, l1, l2, pref) {
  const k = ik(S, Wr, l1, l2, pref), E = k.J, Wp = k.E;
  const u = tube([S, E], [42, 34], 6, true, true), f = tube([E, Wp], [34, 23], 6, true, true);
  part([u, f], COL.skin, 2.8); crescent(u, COL.skinSh, -10, 2); crescent(f, COL.skinSh, -8, 2);
  const c = lp(S, E, 0.54), sl = tube([lp(S, E, -0.05), lp(S, E, 0.25), c], [48, 52, 55], 6, true, false);
  part(sl, COL.blouse, 2.8); crescent(sl, COL.blouseSh, -13, 3);
  const cuff = tube([lp(S, E, 0.44), c], [56, 57], 4, false, false); part(cuff, COL.navy, 2.6); crescent(cuff, COL.navySh, -11, 2);
  const d = Math.hypot(E[0] - S[0], E[1] - S[1]) || 1, nx = -(E[1] - S[1]) / d, ny = (E[0] - S[0]) / d, m = lp(S, E, 0.485);
  X.strokeStyle = '#fff'; X.lineWidth = 2.4; X.beginPath(); X.moveTo(m[0] + nx * 26, m[1] + ny * 26); X.lineTo(m[0] - nx * 26, m[1] - ny * 26); X.stroke();
  return Wp;
}
function shoe(ank, a, sx) {
  X.save(); X.translate(ank[0], ank[1]); X.rotate(a); X.scale(sx, 1);
  const p = sp([[14, -6], [19, 14], [17, 33], [-20, 35], [-66, 35], [-86, 31], [-90, 21], [-76, 9], [-50, 1], [-32, -7], [-20, -15], [8, -17]]);
  part(p, COL.shoe, 2.8);
  tone(p, poly([[-100, 27], [30, 27], [30, 40], [-100, 40]]), COL.shoeSh); crescent(p, COL.shoeSh, -9, -2);
  tone(p, ellP(-66, 16, 13, 4.5, 0.25), COL.shoeHi);
  pen([[-46, 2], [-52, 13], [-58, 25]], 2.2); pen([[-36, -4], [-41, 9], [-46, 24]], 2);
  X.restore();
}
function leg(hipJ, toe, tip, sx) {
  const a = -0.5 * tip, ank = add(toe, rot2([58 * sx, -34], a)), k = ik(hipJ, ank, 210, 196, [-1, 0.2]), knee = k.J, mid = lp(knee, ank, 0.36);
  const skin = tube([hipJ, knee, mid, ank], [68, 46, 45, 26], 6, true, false); part(skin, COL.skin, 2.8); crescent(skin, COL.skinSh, -13, 0);
  const sock = tube([lp(knee, ank, 0.1), mid, lp(ank, knee, -0.04)], [47, 47, 28], 6, false, false); part(sock, COL.navy, 2.8); crescent(sock, COL.navySh, -12, 0); crescent(sock, COL.navyHi, 4.5, 0);
  pen([add(knee, [-16, 2]), add(knee, [-20, 12]), add(knee, [-15, 20])], 2);
  shoe(ank, a, sx);
}

function girl(ps, heldPlane) {
  const hip = [HIP0[0] + ps.hx, HIP0[1] + ps.hy], tw = (p) => add(hip, rot2(p, ps.lean));
  const SF = tw([-56, -222]), SN = tw([66, -220]);
  const headC = tw([-8, -372]), headRot = ps.lean * 0.5 + ps.headRot, hwd = (p) => add(headC, rot2(p, headRot));
  const wt = ps.wt, wa = ps.wa, wv = (f, ph) => Math.sin(wt * TAU * f - ph);

  // ---- back hair: seven locks streaming on the wind, each a tapered tube with a travelling wave
  { const LK = [], N = 6;
    for (let k = 0; k < N; k++) {
      const th = lerp(-1.2, 1.15, k / (N - 1)), root = hwd([10 + 62 * Math.cos(th), 6 + 74 * Math.sin(th)]);
      const dir = lerp(-0.16, 0.72, k / (N - 1)) + 0.05 * wv(0.6, k) + ps.gust * -0.07, L = [236, 286, 318, 322, 292, 240][k];
      const P = [], Wd = [], nx = -Math.sin(dir), ny = Math.cos(dir);
      for (let i = 0; i <= 6; i++) { const s = i / 6, off = wa * 30 * Math.pow(s, 1.5) * wv(1.45, s * 4.2 + k * 0.8) + 8 * s * wv(0.7, k * 1.7); P.push([root[0] + Math.cos(dir) * L * s + nx * off, root[1] + Math.sin(dir) * L * s + 0.16 * L * s * s + ny * off]); Wd.push(Math.max(1.2, 104 * Math.pow(1 - s, 0.72) * (0.45 + 0.55 * (1 - s)) + 16 * (1 - s))); }
      LK.push({ P, Wd, nx, ny, p: tube(P, Wd, 6, true, false) });
    }
    part(LK.map((l) => l.p), COL.hair, 3.2);
    for (let k = N - 1; k >= 0; k--) { const l = LK[k]; X.fillStyle = COL.hair; X.fill(l.p);
      tone(l.p, tube(l.P.map((p, i) => [p[0] + l.nx * l.Wd[i] * 0.3, p[1] + l.ny * l.Wd[i] * 0.3]), l.Wd.map((w) => w * 0.6), 6, false, false), COL.hairSh);
      pen(l.P.slice(1, 5).map((p, i) => [p[0] - l.nx * l.Wd[i + 1] * 0.3, p[1] - l.ny * l.Wd[i + 1] * 0.3]), 6, COL.hairHi, { tin: 0.35, tout: 0.5 });
      pen(l.P.slice(1).map((p, i) => [p[0] - l.nx * l.Wd[i + 1] * 0.5, p[1] - l.ny * l.Wd[i + 1] * 0.5]), 2.2, OUT, { tin: 0.5, tout: 0.1 });
    }
    // fly-away strands
    for (let k = 0; k < 3; k++) { const root = hwd([70, -50 + k * 46]), dir = -0.3 + k * 0.5, P = []; for (let i = 0; i <= 5; i++) { const s = i / 5, o = wa * 22 * s * wv(1.8, s * 4 + k * 2.1); P.push([root[0] + Math.cos(dir) * 250 * s - Math.sin(dir) * o, root[1] + Math.sin(dir) * 250 * s + Math.cos(dir) * o + 30 * s * s]); } part(tube(P, [12, 11, 9, 7, 4, 1], 6, false, false), COL.hair, 2.2); }
  }
  // ---- sailor collar back flap (behind the shoulders)
  X.save(); X.translate(hip[0], hip[1]); X.rotate(ps.lean);
  { const f = wa * 12 * wv(1.8, 0.4), fl = poly([[36, -248], [82, -230], [104 + f, -176 - f * 0.8], [66 + f * 0.6, -158 - f * 0.3], [44, -178]]); part(fl, COL.navy, 2.8); crescent(fl, COL.navySh, -10, -6); X.strokeStyle = '#fff'; X.lineWidth = 3; X.beginPath(); X.moveTo(91 + f * 0.8, -182 - f * 0.7); X.lineTo(66 + f * 0.5, -168 - f * 0.3); X.stroke(); }
  X.restore();
  hand(drawArm(SF, ps.farW, 124, 118, [0.2, 1]), ps.farA, ps.farH, 1);
  // ---- legs
  const hs = (p) => add(hip, rot2(p, ps.lean * 0.5));
  leg(hs([-26, 12]), TOE_F, ps.tip, 1); leg(hs([30, 14]), TOE_N, ps.tip, 0.92);
  // ---- pleated skirt
  X.save(); X.translate(hip[0], hip[1]); X.rotate(ps.lean * 0.5);
  { const M = 10, T = [], Hm = [];
    for (let i = 0; i <= M; i++) {
      const u = i / M, back = Math.pow(u, 1.3);
      T.push([lerp(-56, 58, u), -42 - 5 * Math.sin(u * PI)]);
      Hm.push([lerp(-100, 114, u) + wa * back * (20 + 17 * wv(1.5, i * 0.6)) + wa * 5 * wv(1.5, i * 0.6 + 1), 152 + 9 * Math.sin(u * PI) - wa * back * (10 + 9 * wv(1.5, i * 0.6 - 0.8)) + 3 * wv(1.5, i * 0.9)]);
    }
    const O = T.slice(); for (let i = M; i > 0; i--) { O.push(Hm[i]); O.push([Hm[i][0] - 7, Hm[i][1] - 9]); } O.push(Hm[0]);
    const sk = poly(O); part(sk, COL.navy, 3);
    inside(sk, () => {
      for (let i = 0; i < M; i++) { X.fillStyle = COL.navySh; X.fill(poly([lp(T[i], T[i + 1], 0.72), T[i + 1], Hm[i + 1], lp(Hm[i], Hm[i + 1], 0.5)])); }
      X.fillStyle = COL.navyHi; for (let i = 0; i < 4; i++) X.fill(poly([T[i], lp(T[i], T[i + 1], 0.12), lp(Hm[i], Hm[i + 1], 0.16), Hm[i]]));
      X.fillStyle = COL.navySh; X.fill(poly([[-70, -50], [70, -50], [70, -8], [20, -2], [-30, -4], [-70, -12]]));
    });
    for (let i = 1; i < M; i++) pen([T[i], lp(T[i], Hm[i], 0.5), [Hm[i][0] - 7, Hm[i][1] - 9]], 2.2, OUT, { raw: false, tin: 0.5, tout: 0.05 });
    // white hem stripe
    X.save(); X.clip(sk); X.strokeStyle = '#eef0ff'; X.lineWidth = 3; X.beginPath(); for (let i = 0; i <= M; i++) { const p = lp(T[i], Hm[i], 0.9); if (i) X.lineTo(p[0], p[1]); else X.moveTo(p[0], p[1]); } X.stroke(); X.restore();
  }
  X.restore();
  // ---- torso: blouse, collar, ribbon
  X.save(); X.translate(hip[0], hip[1]); X.rotate(ps.lean);
  { const f = (i) => wa * 4 * wv(1.7, i * 0.9);
    X.fillStyle = COL.skin; const nk = poly([[-30, -258], [30, -258], [0, -224], [-36, -180], [-44, -200]]); part(nk, COL.skin, 2.4); tone(nk, poly([[-40, -262], [34, -262], [20, -238], [-30, -226]]), COL.skinSh);
    const bl = sp([[-24, -248], [-52, -241], [-71, -224], [-76, -198], [-74, -172], [-83, -148], [-68, -114], [-52, -70], [-64, -22 + f(0)], [-30, -11 + f(1)], [10, -9 + f(2)], [44, -13 + f(3)], [66, -24 + f(4)], [50, -72], [58, -130], [71, -180], [79, -212], [66, -239], [26, -250]], true, 6);
    part(bl, COL.blouse, 3); crescent(bl, COL.blouseSh, -24, 5); crescent(bl, '#ffe6b8', 5, 1);
    tone(bl, sp([[-84, -136], [-54, -122], [-22, -128], [-30, -104], [-66, -98]]), COL.blouseSh);
    tone(bl, poly([[-90, -30], [-30, -18], [10, -16], [90, -30], [90, 10], [-90, 10]]), COL.blouseSh);
    pen([[-50, -92], [-40, -60], [-46, -30]], 1.8, '#a996c0'); pen([[30, -150], [44, -110], [40, -60]], 1.8, '#a996c0');
    const c1 = poly([[-22, -252], [-56, -244], [-76, -224], [-68, -200], [-44, -146], [-36, -198], [-20, -234]]);
    const c2 = poly([[26, -254], [70, -242], [85, -214], [60, -194], [10, -174], [-44, -146], [-30, -190], [-6, -236]]);
    part([c1, c2], COL.navy, 2.8); crescent(c2, COL.navySh, -14, -8); crescent(c2, COL.navyHi, 3, 5);
    X.strokeStyle = '#fff'; X.lineWidth = 3; X.lineJoin = 'round'; X.beginPath(); X.moveTo(78, -211); X.lineTo(56, -188); X.lineTo(8, -167); X.lineTo(-36, -144); X.stroke(); X.beginPath(); X.moveTo(-70, -220); X.lineTo(-62, -199); X.lineTo(-46, -158); X.stroke();
    // ribbon: bow loops, knot, two tails on the wind
    const K = [-44, -146];
    const tail = (a, L, ph, w) => { const P = [], nx = -Math.sin(a), ny = Math.cos(a); for (let i = 0; i <= 4; i++) { const d = i / 4 * L, o = wa * 10 * (i / 4) * wv(1.9, i * 0.95 + ph); P.push([K[0] + Math.cos(a) * d + nx * o, K[1] + Math.sin(a) * d + ny * o]); } const p = tube(P, [9, w, w + 3, w + 2, w - 2], 6, false, false); part(p, COL.red, 2.4); tone(p, tube(P.map((q) => [q[0] + nx * 5, q[1] + ny * 5]), [5, 8, 9, 9, 7], 6, false, false), COL.redSh); };
    tail(0.95 - ps.gust * 0.25, 92, 0, 15); tail(0.42 - ps.gust * 0.25, 74, 1.4, 13);
    const l1 = sp([K, [K[0] - 30, K[1] - 18], [K[0] - 38, K[1] + 3], [K[0] - 18, K[1] + 10]]), l2 = sp([K, [K[0] + 24, K[1] - 22 + f(2)], [K[0] + 38, K[1] - 4 + f(3)], [K[0] + 16, K[1] + 9]]);
    part([l1, l2], COL.red, 2.4); crescent(l1, COL.redSh, -6, -6); crescent(l2, COL.redSh, -6, -6);
    part(ellP(K[0], K[1], 8.5, 9.5), COL.red, 2.2);
  }
  X.restore();
  if (heldPlane) heldPlane();
  // ---- neck
  { const nk = tube([hwd([6, 70]), tw([2, -238])], [35, 38], 4, false, false); part(nk, COL.skin, 2.6); tone(nk, circleP(...hwd([-6, 62]), 62), COL.skinSh); }
  // ---- head
  X.save(); X.translate(headC[0], headC[1]); X.rotate(headRot);
  { const fx = ps.look * -2.5, fy = ps.look * -5;
    const face = sp([[-66, -40], [-75, -6], [-71, 22], [-75, 46], [-65, 74], [-45, 95], [-28, 104], [-10, 100], [26, 84], [52, 57], [66, 22], [70, -20], [40, -70], [-20, -80]], true, 8);
    const cap = new Path2D();
    cap.moveTo(-82, -18); cap.bezierCurveTo(-92, -72, -52, -112, 0, -110); cap.bezierCurveTo(52, -110, 98, -72, 100, -10); cap.bezierCurveTo(102, 32, 94, 66, 76, 94);
    cap.quadraticCurveTo(60, 60, 60, 8); cap.lineTo(56, -14);
    cap.lineTo(47, 8); cap.quadraticCurveTo(42, -10, 35, -30); cap.quadraticCurveTo(29, -8, 17, 10); cap.quadraticCurveTo(13, -12, 3, -34);
    cap.quadraticCurveTo(-5, -6, -18, 12); cap.quadraticCurveTo(-22, -12, -32, -32); cap.quadraticCurveTo(-40, -8, -50, 8); cap.quadraticCurveTo(-52, -12, -60, -28);
    cap.quadraticCurveTo(-68, -10, -75, 4); cap.quadraticCurveTo(-81, -6, -82, -18); cap.closePath();
    part(face, COL.skin, 3);
    inside(face, () => { X.fillStyle = COL.skinSh; X.save(); X.translate(3, 10); X.fill(cap); X.restore(); X.fill(poly([[48, -40], [90, -40], [90, 120], [16, 120], [32, 86], [52, 54], [54, 10]])); });
    // blush
    X.fillStyle = `rgba(255,128,128,${0.3 + 0.4 * ps.blush})`; X.fill(ellP(-55 + fx, 58 + fy, 12, 7.5, -0.1)); X.fill(ellP(24 + fx, 62 + fy, 17, 9, 0.05));
    if (ps.blush > 0.5) for (let i = 0; i < 3; i++) { pen([[14 + i * 8 + fx, 67 + fy], [19 + i * 8 + fx, 57 + fy]], 1.8, '#e86a7a', { tin: 0.3, tout: 0.3 }); if (i < 2) pen([[-60 + i * 7 + fx, 62 + fy], [-56 + i * 7 + fx, 54 + fy]], 1.6, '#e86a7a', { tin: 0.3, tout: 0.3 }); }
    eye(-47 + fx, 28 + fy, 13.5, 21, -1, ps.eye); eye(15 + fx, 30 + fy, 21, 23, 1, ps.eye);
    pen([[-41 + fx, 54 + fy], [-46 + fx, 62 + fy], [-41 + fx, 64 + fy]], 2.1, '#c8745e', { tin: 0.2, tout: 0.2 });
    mouth(-23 + fx, 80 + fy * 0.8, ps.mouth);
    // far side lock
    { const s = wa * 6 * wv(1.5, 1.2), fl = tube([[-78, -16], [-85, 26], [-82 + s * 0.5, 58], [-76 + s, 84]], [15, 13, 9, 1.5], 6, true, false); part(fl, COL.hair, 2.6); crescent(fl, COL.hairSh, -5, 0); }
    part(cap, COL.hair, 3);
    crescent(cap, COL.hairSh, -13, -11);
    inside(cap, () => {
      // highlight ring
      const B = [], T = []; for (let i = 0; i <= 16; i++) { const x = -72 + i * 9.6, y = -66 + 0.0042 * x * x + (x > 40 ? (x - 40) * 0.3 : 0); T.push([x, y - (i % 2 ? 9 : 2)]); B.unshift([x + 3, y + (i % 2 ? 4 : 11)]); }
      X.fillStyle = COL.hairHi; X.fill(poly(T.concat(B)));
      X.fillStyle = COL.hairSh; X.fill(poly([[60, 0], [104, -20], [104, 100], [62, 100]]));
    });
    crescent(cap, COL.rim, 6, 3);
    for (const q of [[[8, -100], [20, -66], [34, -32]], [[-2, -102], [0, -68], [3, -36]], [[-12, -100], [-24, -66], [-32, -34]], [[-24, -96], [-46, -62], [-60, -30]], [[22, -98], [50, -66], [58, -20]]]) pen(q, 1.9, OUT, { tin: 0.5, tout: 0.2 });
    // near side lock (in front of the ear) and the ahoge
    { const s = wa * 11 * wv(1.5, 0.5), nl = tube([[60, -12], [69, 30], [68 + s * 0.4, 72], [62 + s, 116]], [26, 25, 18, 1.5], 6, true, false); part(nl, COL.hair, 2.8); crescent(nl, COL.hairSh, -9, 0); pen([[62, 0], [70, 40], [68 + s * 0.5, 84]], 1.7, OUT, { tin: 0.3, tout: 0.4 }); }
    { const s = wa * 8 * wv(1.9, 0.2), ah = tube([[2, -104], [10, -124], [26 + s * 0.5, -138], [46 + s, -134]], [13, 10, 7, 1.2], 6, true, false); part(ah, COL.hair, 2.4); }
    // brows over the fringe
    const br = ps.brow;
    pen([[-61 + fx, -5 - br + fy], [-48 + fx, -13 - br + fy], [-34 + fx, -9 - br * 0.8 + fy]], 3.2, '#4a2a34', { tin: 0.3, tout: 0.3 });
    pen([[-8 + fx, -9 - br * 0.8 + fy], [13 + fx, -17 - br + fy], [37 + fx, -8 - br * 0.7 + fy]], 3.6, '#4a2a34', { tin: 0.3, tout: 0.3 });
  }
  X.restore();
  hand(drawArm(SN, ps.nearW, 128, 120, [0.5, 1]), ps.nearA, ps.nearH, -1);
}
