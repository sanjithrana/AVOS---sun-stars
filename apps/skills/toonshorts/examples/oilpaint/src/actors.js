'use strict';
// Painted actors. Each one is laid down every frame as a few hundred strokes that follow its form:
// a fat base stroke per limb, then lanes from light (top-left) to shadow, then small accents.
const LIGHT = [-0.6, -0.8];
const lite = (c, k = 0.3) => [c[0] + (1 - c[0]) * k * 0.9 + 0.03, c[1] + (1 - c[1]) * k * 0.85 + 0.02, c[2] + (1 - c[2]) * k * 0.6];
const dark = (c, k = 0.4) => [c[0] * (1 - k * 0.95), c[1] * (1 - k), c[2] * (1 - k * 0.72)];

// limb along points. r: radius number or [r0, r1]. lanes: form strokes across the width.
function limb(D, pts, r, col, o) {
  o = o || {}; const n = pts.length - 1, L = o.lanes === undefined ? 3 : o.lanes, th = o.thick === undefined ? 1 : o.thick;
  const rr = (s) => typeof r === 'number' ? r : lerp(r[0], r[1], s);
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[i + 1], ra = rr(i / n), rb = rr((i + 1) / n), rm = (ra + rb) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    let nx = -uy, ny = ux; if (nx * LIGHT[0] + ny * LIGHT[1] < 0) { nx = -nx; ny = -ny; }
    const e = rm * 0.35;
    D.seg(a[0] - ux * e, a[1] - uy * e, b[0] + ux * e * 1.6, b[1] + uy * e * 1.6, rm * 2, col, { thick: th * 0.7, boil: 0.5 });
    if (i > 0 || o.cap !== false) D.dab(a[0], a[1], ra * 1.03, ra * 1.03, 0, col, { thick: th * 0.6, boil: 0.4 });
    const sg = Math.sign(nx * -uy + ny * ux) || 1, bl = o.bulge === undefined ? 0.35 : o.bulge;
    for (let k = 0; k < L; k++) {
      const f = L === 1 ? 0.5 : k / (L - 1), off = (f - 0.5) * (2 - 2.1 / L) * rm * 0.92;
      const c = f > 0.5 ? mix3(col, o.hi || lite(col, 0.22), (f - 0.5) * 2) : mix3(o.sh || dark(col, 0.34), col, f * 2);
      D.seg(a[0] + nx * off + ux * e * 0.2, a[1] + ny * off + uy * e * 0.2, b[0] + nx * off + ux * e * 0.5, b[1] + ny * off + uy * e * 0.5, rm * 2 / L * 1.25, c, { thick: th, boil: 0.8, bend: bl * (f - 0.5) * 2 * sg });
    }
  }
  if (o.cap !== false) { const q = pts[n], r1 = rr(1); D.dab(q[0], q[1], r1 * 1.03, r1 * 1.03, 0, col, { thick: th * 0.6, boil: 0.4 }); D.dab(q[0] + LIGHT[0] * r1 * 0.3, q[1] + LIGHT[1] * r1 * 0.3, r1 * 0.5, r1 * 0.45, -0.6, o.hi || lite(col, 0.2), { boil: 0.6 }); }
}
// round form: base dab, light dab top-left, curved shadow stroke bottom-right
function ball(D, x, y, rx, ry, rot, col, o) {
  o = o || {};
  D.dab(x, y, rx, ry, rot, col, { thick: 0.8, boil: 0.4 });
  D.add(x + rx * 0.42, y + ry * 0.46, -0.72, (rx + ry) * 0.75, (rx + ry) * 0.26, o.sh || dark(col, 0.38), { bend: 1.3, boil: 0.7 });
  D.dab(x - rx * 0.28, y - ry * 0.32, rx * 0.5, ry * 0.42, rot - 0.5, o.hi || lite(col, 0.3), { boil: 0.7 });
}
function ik(S, Ht, l1, l2, dir) {
  let dx = Ht[0] - S[0], dy = Ht[1] - S[1], d = Math.hypot(dx, dy); const m = l1 + l2 - 1;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [[S[0] + Math.cos(a + k * dir) * l1, S[1] + Math.sin(a + k * dir) * l1], [S[0] + dx, S[1] + dy]];
}

// ---------------------------------------------------------------- the old gardener
const GK = 1.2;
function gardener(D, p) {
  const viv = p.viv, V = (dull, vivid) => mix3(dull, vivid, viv);
  const C = {
    shirt: V([0.62, 0.35, 0.27], [0.82, 0.27, 0.13]), trou: V([0.25, 0.26, 0.34], [0.15, 0.20, 0.47]),
    skin: V([0.67, 0.50, 0.40], [0.84, 0.54, 0.36]), nose: V([0.70, 0.45, 0.38], [0.90, 0.42, 0.33]),
    beard: V([0.84, 0.82, 0.76], [0.97, 0.96, 0.92]), beardSh: V([0.58, 0.58, 0.60], [0.66, 0.74, 0.88]),
    straw: V([0.76, 0.64, 0.38], [0.96, 0.76, 0.26]), strawSh: V([0.52, 0.42, 0.26], [0.70, 0.45, 0.13]), strawHi: V([0.88, 0.80, 0.58], [1.0, 0.92, 0.55]),
    band: V([0.45, 0.22, 0.18], [0.70, 0.12, 0.10]), boot: V([0.26, 0.18, 0.13], [0.33, 0.18, 0.09]),
    tin: V([0.50, 0.52, 0.53], [0.50, 0.60, 0.68]), tinHi: V([0.80, 0.80, 0.76], [0.90, 0.95, 0.96]), tinSh: V([0.27, 0.27, 0.30], [0.22, 0.28, 0.44]),
    rust: [0.55, 0.30, 0.16], ink: [0.13, 0.09, 0.10],
  };
  const T = (q) => [p.x + q[0] * GK, FEET + q[1] * GK];
  const TT = (a) => a.map(T);
  const th = p.lean, P = [0, -150 + p.bob];
  const M = [P[0] + 85 * Math.sin(th * 0.35) - 6, P[1] - 85 * Math.cos(th * 0.35)];
  const dU = [Math.sin(th * 1.5), -Math.cos(th * 1.5)];
  const N = [M[0] + 82 * dU[0], M[1] + 82 * dU[1] - p.shrug];
  const Sh = [N[0] - dU[0] * 20 + 6, N[1] - dU[1] * 20];
  const Hc = [N[0] + dU[0] * 46 + 16 - 10 * (0.5 - th), N[1] + dU[1] * 46];
  const ha = p.headAng, fx = [Math.cos(ha), Math.sin(ha)], fy = [-Math.sin(ha), Math.cos(ha)];
  const F = (a, b) => [Hc[0] + a * fx[0] + b * fy[0], Hc[1] + a * fx[1] + b * fy[1]];
  const hb = p.hatBack, hAng = ha * 0.85 - 0.34 * hb - 0.05, hC = F(-4 - 22 * hb, -36 + 2 * hb);
  const hx = [Math.cos(hAng), Math.sin(hAng)], hy = [-Math.sin(hAng), Math.cos(hAng)];
  const Hf = (a, b) => [hC[0] + a * hx[0] + b * hy[0], hC[1] + a * hx[1] + b * hy[1]];

  D.streak = 0.5;
  // shadow on the ground
  D.sd = 11;
  { const g = T([40, 8]), c = V([0.27, 0.20, 0.16], [0.06, 0.24, 0.17]); D.dab(g[0], g[1], 150, 20, 0, c, { thick: 0.15, boil: 0.5 }); D.dab(g[0] + 60, g[1] + 6, 110, 14, 0.03, c, { thick: 0.15, boil: 0.5 }); }

  // far arm (hand on the bent back, later pushing the hat)
  D.sd = 31;
  {
    const k = p.farArm, tgt = [lerp(P[0] - 52, F(-52 - 14 * hb, -46)[0], k), lerp(P[1] - 46, F(-52 - 14 * hb, -46)[1], k)];
    const [E1, Hn] = ik([Sh[0] - 14, Sh[1] + 4], tgt, 78, 72, 1), [E2] = ik([Sh[0] - 14, Sh[1] + 4], tgt, 78, 72, -1);
    const E = [lerp(E1[0], E2[0], k), lerp(E1[1], E2[1], k)];
    limb(D, TT([[Sh[0] - 14, Sh[1] + 4], E, Hn]), [22 * GK, 17 * GK], dark(C.shirt, 0.22), { lanes: 2 });
    const h = T(Hn); ball(D, h[0], h[1], 17 * GK, 16 * GK, 0, dark(C.skin, 0.12));
  }
  // legs + boots
  const leg = (foot, hipx, far) => {
    const hip = [P[0] + hipx, P[1] + 12], an = [foot[0], foot[1] - 26], kn = [(hip[0] + an[0]) / 2 + 13, (hip[1] + an[1]) / 2];
    const c = far ? dark(C.trou, 0.25) : C.trou;
    limb(D, TT([hip, kn, an]), [29 * GK, 22 * GK], c, { lanes: 3 });
    const b = T([foot[0] + 13, foot[1] - 15]), bc = far ? dark(C.boot, 0.2) : C.boot;
    D.dab(b[0], b[1], 38 * GK, 19 * GK, foot[2] || 0, bc, { boil: 0.4 });
    D.dab(b[0] + 12 * GK, b[1] - 2 * GK, 22 * GK, 14 * GK, 0, bc, { boil: 0.4 });
    D.seg(b[0] - 30 * GK, b[1] - 9 * GK, b[0] + 14 * GK, b[1] - 12 * GK, 9 * GK, lite(bc, 0.3), { boil: 0.7 });
    D.seg(b[0] - 36 * GK, b[1] + 15 * GK, b[0] + 38 * GK, b[1] + 15 * GK, 8 * GK, dark(bc, 0.55), { boil: 0.5, thick: 0.5 });
  };
  D.sd = 61; leg(p.footB, -12, true);
  D.sd = 91; leg(p.footF, 14, false);
  // torso: dungarees up to the belly, shirt above, a bent old back
  D.sd = 131;
  limb(D, TT([[P[0], P[1] + 10], [M[0] + 4, M[1] + 14]]), [60 * GK, 66 * GK], C.trou, { lanes: 4 });
  limb(D, TT([[M[0], M[1] + 6], [N[0] - dU[0] * 14, N[1] - dU[1] * 14]]), [66 * GK, 52 * GK], C.shirt, { lanes: 4 });
  { // hump highlight + strap + pocket
    const a = T([M[0] - 44, M[1] - 22]), b = T([N[0] - 40, N[1] + 6]); D.seg(a[0], a[1], b[0], b[1], 24 * GK, lite(C.shirt, 0.36), { bend: 0.5 });
    const s1 = T([N[0] + 4, N[1] + 2]), s2 = T([M[0] + 34, M[1] + 16]); D.seg(s1[0], s1[1], s2[0], s2[1], 17 * GK, C.trou, { bend: -0.25 }); D.seg(s1[0] - 4, s1[1] + 4, s2[0] - 5, s2[1], 6 * GK, lite(C.trou, 0.35), { bend: -0.25 });
    const b1 = T([M[0] + 36, M[1] + 20]); D.dab(b1[0], b1[1], 7 * GK, 7 * GK, 0, C.strawHi, {});
    const pk = T([P[0] + 18, P[1] - 32]); D.seg(pk[0] - 20 * GK, pk[1], pk[0] + 20 * GK, pk[1] + 3, 7 * GK, lite(C.trou, 0.3), {});
  }
  // head
  D.sd = 211;
  const hd = T(Hc), sk = C.skin;
  { const e = T(F(-30, -4)); D.dab(e[0], e[1], 22 * GK, 26 * GK, ha, C.beard, { boil: 0.6 }); }           // white hair at the back
  D.dab(hd[0], hd[1], 50 * GK, 51 * GK, ha, sk, { thick: 0.8, boil: 0.4 });
  { const q = T(F(22, 24)); D.add(q[0], q[1], ha - 0.5, 60 * GK, 22 * GK, dark(sk, 0.22), { bend: 1.0 }); }
  { const q = T(F(10, 0)); D.dab(q[0], q[1], 30 * GK, 22 * GK, ha - 0.3, lite(sk, 0.22), { boil: 0.6 }); }
  { const q = T(F(-20, 6)); D.dab(q[0], q[1], 11 * GK, 16 * GK, ha, dark(sk, 0.16), {}); D.dab(q[0] + 1, q[1] + 1, 5 * GK, 8 * GK, ha, dark(sk, 0.4), {}); }
  { // cheek, nose
    const sm = p.smile, q = T(F(24, 12 - 5 * sm)); D.dab(q[0], q[1], (13 + 3 * sm) * GK, (10 + 2 * sm) * GK, ha, mix3(sk, [0.93, 0.42, 0.36], 0.35 + 0.45 * sm * viv), {});
    const n = T(F(49, 5)); ball(D, n[0], n[1], 18 * GK, 15 * GK, ha, C.nose, { hi: lite(C.nose, 0.45) });
  }
  { // eye + brow
    const e = T(F(25, -11)), sm = p.smile, w = p.eyeWide;
    if (w > 0.05) D.dab(e[0], e[1], (7 + 5 * w) * GK, (8 + 6 * w) * GK, ha, [0.97, 0.96, 0.92], {});
    if (sm > 0.6 && w < 0.3) D.add(e[0], e[1] + 1, ha, 20 * GK, 6.5 * GK, C.ink, { bend: -1.5, thick: 0.5, boil: 0.4 });
    else D.dab(e[0] + 2 * w, e[1], 5.5 * GK, lerp(6.5, 1.6, p.blink) * GK, ha, C.ink, { thick: 0.5, boil: 0.3 });
    const up = 6 * w + 5 * sm, a = T(F(8, -22 - up - 5 * p.sad)), b = T(F(40, -25 - up + 6 * p.sad));
    D.seg(a[0], a[1], b[0], b[1], 11 * GK, C.beard, { bend: -0.5 - 0.6 * sm, boil: 0.6 });
  }
  // beard: hangs with gravity from the jaw, pointed, shadow lane under, cream lights on the left
  D.sd = 271;
  {
    const sw = p.sway, n = 9, sm = p.smile;
    if (sm > 0.35) { const m = T(F(27, 31)); D.dab(m[0], m[1], 13 * GK, (3 + 7 * sm) * GK, ha + 0.1, [0.42, 0.10, 0.10], { thick: 0.4 }); }
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) {
      if (pass === 2 && i % 2) continue;
      const f = i / (n - 1), a = lerp(-26, 44, f), top = T(F(a, 28 - 8 * Math.sin(f * PI) + (pass === 0 ? 4 : 0)));
      const len = (62 + 62 * Math.sin(Math.pow(f, 0.9) * PI)) * GK * (pass === 2 ? 0.62 : 1), dx = (f - 0.45) * -26 + sw * (0.4 + f) * 14 + (pass === 0 ? 9 : pass === 2 ? -5 : 0);
      const c = pass === 0 ? C.beardSh : pass === 1 ? mix3(C.beard, C.beardSh, 0.25 * h2(i, 3)) : lite(C.beard, 0.5);
      D.seg(top[0], top[1], top[0] + dx * GK, top[1] + len, (pass === 2 ? 10 : 21) * GK, c, { bend: (0.25 - f * 0.5) + sw * 0.3, boil: 0.9 });
    }
    // moustache
    const m0 = T(F(46, 19 - 2 * sm)), m1 = T(F(6, 27 - 13 * sm)); D.seg(m0[0], m0[1], m1[0], m1[1], 20 * GK, lite(C.beard, 0.3), { bend: 0.5 - 1.3 * sm, boil: 0.6 });
    const m2 = T(F(40, 25 - 2 * sm)), m3 = T(F(14, 33 - 12 * sm)); D.seg(m2[0], m2[1], m3[0], m3[1], 9 * GK, C.beardSh, { bend: 0.5 - 1.3 * sm, boil: 0.6 });
  }
  // straw hat
  D.sd = 331;
  {
    const cr = T(Hf(-4, -30)), br = T(Hf(0, 0)), a = hAng;
    D.dab(cr[0], cr[1], 55 * GK, 42 * GK, a, C.straw, { boil: 0.4 });
    D.add(cr[0] + 20 * GK, cr[1] + 6 * GK, a - 1.1, 60 * GK, 22 * GK, C.strawSh, { bend: 1.0 });
    D.dab(cr[0] - 16 * GK, cr[1] - 16 * GK, 26 * GK, 15 * GK, a - 0.4, C.strawHi, {});
    const b0 = T(Hf(-52, -13)), b1 = T(Hf(48, -13)); D.seg(b0[0], b0[1], b1[0], b1[1], 14 * GK, C.band, { bend: -0.22, boil: 0.5 });
    D.dab(br[0], br[1], 100 * GK, 22 * GK, a, C.straw, { boil: 0.4 });
    const u0 = T(Hf(-78, 9)), u1 = T(Hf(90, 9)); D.seg(u0[0], u0[1], u1[0], u1[1], 13 * GK, C.strawSh, { bend: 0.16, boil: 0.6 });
    const t0 = T(Hf(-84, -6)), t1 = T(Hf(40, -9)); D.seg(t0[0], t0[1], t1[0], t1[1], 11 * GK, C.strawHi, { bend: -0.16, boil: 0.6 });
    for (let i = 0; i < 6; i++) { const q0 = T(Hf(-70 + i * 28, -3)), q1 = T(Hf(-76 + i * 31, 12)); D.seg(q0[0], q0[1], q1[0], q1[1], 4 * GK, C.strawSh, { boil: 0.6, thick: 0.4 }); }
  }
  // near arm + watering can
  D.sd = 401;
  const [El, Hn] = ik(Sh, p.hand, 80, 76, 1);
  const hw = T(Hn), cr = p.canRot, cx = [Math.cos(cr), Math.sin(cr)], cy = [-Math.sin(cr), Math.cos(cr)];
  const Cn = (a, b) => [hw[0] + (a * cx[0] + b * cy[0]) * GK, hw[1] + (a * cx[1] + b * cy[1]) * GK];
  const cseg = (a, b, c, d, w, col, o) => { const q = Cn(a, b), r = Cn(c, d); D.seg(q[0], q[1], r[0], r[1], w * GK, col, o); };
  {
    cseg(-30, 46, -30, 112, 9, C.tinSh, { bend: 0.9, boil: 0.5 });                              // back handle
    limb(D, [Cn(56, 112), Cn(96, 68), Cn(132, 26)], [12 * GK, 8 * GK], C.tin, { lanes: 2, hi: C.tinHi, sh: C.tinSh });   // spout
    const cols = [C.tin, C.tinHi, lite(C.tin, 0.2), C.tin, C.tinSh, dark(C.tinSh, 0.25)];
    cseg(18, 30, 18, 132, 92, C.tin, { thick: 0.6, boil: 0.3 });
    for (let i = 0; i < 6; i++) { const bx = -24 + i * 16.8; cseg(bx, 30, bx, 132, 19, cols[i], { boil: 0.7 }); }
    cseg(-26, 128, 62, 128, 10, dark(C.tinSh, 0.3), { boil: 0.5 });
    cseg(-26, 36, 62, 36, 11, C.tinHi, { boil: 0.5 });
    { const q = Cn(18, 30); D.dab(q[0], q[1], 46 * GK, 9 * GK, cr, dark(C.tinSh, 0.4), { thick: 0.3 }); }
    { const q = Cn(34, 86); D.add(q[0], q[1], cr + 1.2, 34 * GK, 9 * GK, dark(C.tinSh, 0.2), { bend: 1.4 }); const r = Cn(42, 92); D.dab(r[0], r[1], 7 * GK, 4 * GK, cr + 1.2, C.tinHi, {}); }   // the dent
    { const q = Cn(-2, 108); D.dab(q[0], q[1], 9 * GK, 6 * GK, cr, C.rust, {}); const r = Cn(46, 56); D.dab(r[0], r[1], 6 * GK, 5 * GK, cr, C.rust, {}); }
    { const q = Cn(136, 22); D.dab(q[0], q[1], 9 * GK, 23 * GK, cr - 0.72, C.tinSh, {}); D.dab(q[0] - 2, q[1] - 3, 4 * GK, 16 * GK, cr - 0.72, C.tinHi, {}); }   // the rose
    cseg(-24, 14, 46, 22, 9, C.tinSh, { bend: -0.9, boil: 0.5 });                                // top handle
  }
  limb(D, TT([Sh, El, Hn]), [24 * GK, 18 * GK], lite(C.shirt, 0.10), { lanes: 3 });
  ball(D, hw[0], hw[1], 18 * GK, 17 * GK, 0, C.skin);
  D.streak = 1;
  return { rose: Cn(142, 20), head: hd, hatTop: T(Hf(-4, -72)) };
}

// ---------------------------------------------------------------- the twig that becomes a sunflower
const SF = { G: (t) => kf(t, [[4.5, 0], [5.1, 0.10, 'in'], [6.75, 1.05], [7.15, 0.985], [7.5, 1]]) };
function sunflowerGeo(t) {
  const tw = smooth(4.12, 4.7, t), G = SF.G(t), Ht = lerp(64, 668, G);
  const sway = Math.sin(t * 1.9) * 7 * G + Math.sin(t * 7) * 6 * smooth(4.6, 5.2, t) * (1 - smooth(6.8, 7.6, t));
  const B = PLANT, top = [B[0] + lerp(50, 14 + 16 * G + sway, tw), B[1] - lerp(62, Ht, tw)];
  const ct = [B[0] + lerp(-4, -16 * G, tw), B[1] - lerp(96, Ht * 0.5, tw)];
  const at = (s) => { const u = 1 - s; return [u * u * B[0] + 2 * u * s * ct[0] + s * s * top[0], u * u * B[1] + 2 * u * s * ct[1] + s * s * top[1]]; };
  return { tw, G, Ht, top, at, sway };
}
function sunflower(D, t) {
  const g = sunflowerGeo(t), { tw, G, at } = g;
  D.sd = 501;
  const dead = [0.21, 0.14, 0.10], green = [0.20, 0.50, 0.13];
  // shadow on the ground
  if (G > 0.05) D.dab(PLANT[0] + 60 * G + 20, PLANT[1] + 10, 30 + 110 * G, 7 + 9 * G, 0.02, [0.06, 0.24, 0.17], { thick: 0.15, boil: 0.5 });
  const n = 9, r0 = lerp(6.5, 13, G), r1 = lerp(4, 8, G);
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1) / n), f = (i + 0.5) / n, c = mix3(dead, green, smooth(0, 1, tw * 1.7 - f * 0.7)), r = lerp(r0, r1, f);
    D.seg(a[0], a[1], b[0] + (b[0] - a[0]) * 0.25, b[1] + (b[1] - a[1]) * 0.25, r * 2, c, { boil: 0.5 });
    if (r > 5) D.seg(a[0] - r * 0.45, a[1], b[0] - r * 0.45, b[1], r * 0.7, lite(c, 0.35), { boil: 0.7 });
  }
  // dry leaves of the dead twig shrink away as it wakes
  D.sd = 541;
  if (tw < 1) { const k = 1 - tw; for (const [s, a, l] of [[0.5, 2.3, 40], [1.0, 1.35, 44], [0.78, 0.5, 34]]) { const q = at(s); D.add(q[0] + Math.cos(a) * l * k / 2, q[1] + Math.sin(a) * l * k / 2, a, l * k, 15 * k, [0.40, 0.27, 0.13], { shape: 1 }); D.add(q[0] + Math.cos(a) * l * k / 2 - 2, q[1] + Math.sin(a) * l * k / 2 - 2, a, l * k * 0.6, 5 * k, [0.62, 0.45, 0.24], { shape: 1 }); } }
  // leaves
  D.sd = 561;
  const LV = [[0.20, 1, 0.08], [0.33, -1, 0.2], [0.47, 1, 0.34], [0.60, -1, 0.48], [0.73, 1, 0.6]];
  for (const [s, side, g0] of LV) {
    const k = eBack(inv(g0, g0 + 0.16, G)); if (k <= 0.01) { D.sd += 3; continue; }
    const q = at(s), L = 118 * k * (1 - 0.18 * s), a = (side > 0 ? -0.5 : PI + 0.5) + Math.sin(t * 2.3 + s * 9) * 0.07 + (1 - k) * side * -0.8;
    const cx = q[0] + Math.cos(a) * L * 0.52, cy = q[1] + Math.sin(a) * L * 0.52;
    D.dab(cx, cy, L * 0.55, L * 0.24, a, [0.17, 0.47, 0.14], { boil: 0.5 });
    D.add(cx - Math.sin(a) * L * 0.07 * side, cy + Math.cos(a) * L * 0.07 * side - L * 0.04, a, L * 0.7, L * 0.15, [0.46, 0.72, 0.20], { shape: 1, boil: 0.7 });
    D.seg(q[0], q[1], q[0] + Math.cos(a) * L * 0.95, q[1] + Math.sin(a) * L * 0.95, 4.5, [0.09, 0.30, 0.10], { thick: 0.4, boil: 0.5 });
  }
  // head
  D.sd = 601;
  const bud = eBack(inv(0.42, 0.6, G)); if (bud <= 0.01) return g;
  const open = inv(6.45, 7.35, t), hc = [g.top[0] + 6, g.top[1] - 6 + 4 * Math.sin(t * 2.6)], rd = lerp(26, 64, eOut(open)) * bud;
  const rot = Math.sin(t * 1.4) * 0.06 + (1 - eOut(open)) * 1.2;
  const NP = 18;
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < NP; i++) {
    const a = (i + ring * 0.5) / NP * TAU + rot, fr = Math.abs(((i / NP + 0.25) % 1) - 0.5) * 2;     // bloom from the bottom round to the top
    const o = eBack(inv(6.45 + 0.5 * (1 - fr) + ring * 0.1, 6.95 + 0.5 * (1 - fr) + ring * 0.1, t), 2.4); if (o <= 0.01) { D.sd += 2; continue; }
    const lp = (ring ? 54 : 74) * o, r = rd * 0.78 + lp / 2, px = hc[0] + Math.cos(a) * r, py = hc[1] + Math.sin(a) * r;
    const c = ring ? [1.0, 0.86, 0.12] : (i % 2 ? [0.99, 0.70, 0.04] : [0.96, 0.60, 0.03]);
    D.dab(px, py, lp / 2 + 5, ring ? 12 : 15, a, c, { boil: 0.6 });
    D.add(px - 3, py - 3, a, lp * 0.6, 6, ring ? [1.0, 0.95, 0.5] : [1.0, 0.84, 0.2], { shape: 1, boil: 0.6 });
  }
  if (open < 0.6) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rot; D.dab(hc[0] + Math.cos(a) * rd * 0.75, hc[1] + Math.sin(a) * rd * 0.75, rd * 0.6, rd * 0.36, a, [0.25, 0.54, 0.14], {}); } }
  D.sd = 681;
  D.dab(hc[0], hc[1], rd, rd, 0, [0.36, 0.20, 0.07], { boil: 0.4 });
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.3; D.add(hc[0] + Math.cos(a) * rd * 0.72, hc[1] + Math.sin(a) * rd * 0.72, a + PI / 2, rd * 0.5, rd * 0.26, i % 2 ? [0.62, 0.36, 0.07] : [0.50, 0.27, 0.06], { bend: -0.9, boil: 0.7 }); }
  D.dab(hc[0] + 2, hc[1] + 2, rd * 0.44, rd * 0.44, 0, [0.20, 0.10, 0.05], { boil: 0.4 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = rd * (0.12 + 0.045 * i); D.dab(hc[0] + Math.cos(a) * r - 2, hc[1] + Math.sin(a) * r - 2, rd * 0.085, rd * 0.07, a, i % 3 ? [0.86, 0.56, 0.10] : [0.98, 0.80, 0.25], { boil: 0.6 }); }
  g.head = hc; g.rd = rd;
  return g;
}

// ---------------------------------------------------------------- drops, splashes, butterflies, petals
const DROPS = [2.98, 3.24, 3.50, 3.78], FALL = 0.36;
function drops(D, t, roseAt) {
  D.sd = 701;
  DROPS.forEach((td, i) => {
    const tl = td + FALL, gx = PLANT[0] - 10 + i * 7 - (i === 3 ? 16 : 0), gy = PLANT[1] - 2;
    if (t >= td - 0.14 && t < tl) {
      const r = roseAt(Math.min(t, td)), u = inv(td, tl, t), grow = inv(td - 0.14, td, t);
      const x = lerp(r[0], gx, u), y = lerp(r[1] + 6, gy - 8, u * u), sp = u * 2;
      D.dab(x, y, 15 * grow, (19 + 11 * sp) * grow, 0, [0.20, 0.50, 0.88], { boil: 0.3 });
      D.dab(x + 1, y + 5, 11 * grow, (13 + 6 * sp) * grow, 0, [0.55, 0.82, 0.98], { boil: 0.3 });
      D.dab(x - 4, y - 4, 4.5 * grow, 7 * grow, 0.3, [1, 1, 1], { boil: 0.3 });
    }
    if (t >= tl) {
      // the wet mark and the first green: laid once, they stay
      if (i === 0) D.dab(gx + 8, gy + 4, 52, 13, 0, [0.25, 0.17, 0.12], { birth: tl, dur: 0.25, mode: 1, thick: 0.4 });
      D.dab(gx + 4, gy + 5, 22 + i * 13, 6 + i * 3, 0, i % 2 ? [0.30, 0.62, 0.20] : [0.17, 0.48, 0.16], { birth: tl + 0.02, dur: 0.3, mode: 1 });
      for (let k = 0; k < 6; k++) {
        const a = -PI + 0.35 + (k + 0.5 * h2(k, i)) / 6 * (PI - 0.7), l = 30 + 22 * h2(k + 3, i) + i * 5, bx = gx + Math.cos(a) * 10, by = gy;
        D.add(bx + Math.cos(a) * l / 2, by + Math.sin(a) * l / 2, a, l, 9, h2(k, i + 7) > 0.5 ? [0.36, 0.72, 0.22] : [0.60, 0.84, 0.28], { birth: tl + 0.01 * k, dur: 0.13, boil: 0.6 });
      }
      // flying droplets
      const u = (t - tl) / 0.42;
      if (u < 1) for (let k = 0; k < 5; k++) {
        const a = -PI / 2 + (k - 2) * 0.42, v = 60 + 30 * h2(k, i + 20), x = gx + Math.cos(a) * v * u * 1.2, y = gy + Math.sin(a) * v * u * 1.7 + 130 * u * u;
        D.dab(x, y, 6 * (1 - u * 0.6), 7 * (1 - u * 0.6), 0, k % 2 ? [0.62, 0.86, 0.97] : [0.50, 0.80, 0.30], { boil: 0.2 });
      }
    }
  });
}
function butterfly(D, t, i) {
  const t0 = 7.3 + i * 0.5, u = inv(t0, t0 + 2.2, t); if (t < t0) return;
  const e = eOut(u), st = i ? [-90, 760] : [1170, 900], en = i ? [470, 690] : [845, 880];
  const x = lerp(st[0], en[0], e) + 34 * Math.sin(t * 2.1 + i * 2), y = lerp(st[1], en[1], e) + 26 * Math.sin(t * 3.3 + i) - 30 * Math.sin(e * PI);
  const hd = Math.atan2(26 * 3.3 * Math.cos(t * 3.3 + i) * 0.3 + (en[1] - st[1]) * (1 - e) * 0.4, (en[0] - st[0]) * (1 - e) + 34 * 2.1 * Math.cos(t * 2.1 + i * 2)) * 0.35 + (i ? 0.2 : PI - 0.2);
  const fl = 0.22 + 0.78 * Math.abs(Math.sin(t * 19 + i * 1.7)), s = 1.7;
  const c1 = i ? [0.97, 0.30, 0.55] : [0.99, 0.50, 0.06], c2 = i ? [1.0, 0.70, 0.80] : [0.99, 0.80, 0.16], ink = [0.12, 0.08, 0.12];
  D.sd = 801 + i * 20;
  const ax = [Math.cos(hd), Math.sin(hd)], nx = [-ax[1], ax[0]];
  for (const sd of [-1, 1]) {
    const w = 26 * s * fl;
    D.dab(x + ax[0] * 5 * s + nx[0] * sd * w * 0.62, y + ax[1] * 5 * s + nx[1] * sd * w * 0.62, 17 * s, w * 0.72, hd + sd * 0.35, ink, { boil: 0.3, thick: 0.5 });
    D.dab(x + ax[0] * 5 * s + nx[0] * sd * w * 0.58, y + ax[1] * 5 * s + nx[1] * sd * w * 0.58, 14 * s, w * 0.56, hd + sd * 0.35, c1, { boil: 0.3 });
    D.dab(x - ax[0] * 9 * s + nx[0] * sd * w * 0.42, y - ax[1] * 9 * s + nx[1] * sd * w * 0.42, 10 * s, w * 0.4, hd - sd * 0.5, c2, { boil: 0.3 });
  }
  D.seg(x - ax[0] * 15 * s, y - ax[1] * 15 * s, x + ax[0] * 16 * s, y + ax[1] * 16 * s, 6 * s, ink, { boil: 0.2, thick: 0.6 });
}
function petals(D, t, head) {
  D.sd = 861;
  for (let i = 0; i < 12; i++) {
    const t0 = 6.9 + i * 0.22 + h2(i, 5) * 0.2, a = t - t0; if (a < 0) { D.sd += 1; continue; }
    const x0 = 640 + (h2(i, 1) - 0.5) * 240, y0 = 640 + h2(i, 2) * 60;
    const x = x0 + 46 * Math.sin(a * 1.6 + i) + (h2(i, 3) - 0.4) * 60 * a, y = y0 + a * (70 + 50 * h2(i, 4)) + 10 * Math.sin(a * 3 + i), k = eOut(inv(0, 0.3, a));
    if (y > 1500) { D.sd += 1; continue; }
    D.dab(x, y, 13 * k, 6.5 * k * (0.5 + 0.5 * Math.abs(Math.sin(a * 2.2 + i))), a * 1.4 + i, i % 3 ? [1.0, 0.82, 0.12] : [1.0, 0.93, 0.5], { boil: 0.3 });
  }
}
