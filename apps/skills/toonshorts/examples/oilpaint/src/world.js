'use strict';
// The two worlds, as fixed stroke lists made once at load from a fixed seed.
//  BEFORE: dull dusty sky, pale sun, mesas, cracked grey-brown earth. Always painted (it is the under-layer).
//  AFTER : swirling blue/white/gold sky, hills, grass, flower bands and thousands of flower dabs. Every stroke has a
//          birth time = when the repaint wave reaches it, so the shader lays it over the old picture.
const HORIZON = 900, FEET = 1300, PLANT = [640, 1300], SUN = [205, 610];
const zOf = (y) => 1 / (0.25 + Math.max(0, y - HORIZON) / 1387);
const yOf = (z) => HORIZON + 1387 * (1 / z - 0.25);
const xOf = (gx, z) => 540 + gx * 260 / z;
function waveT(x, y) {
  const dy = y - PLANT[1], d = Math.hypot(x - PLANT[0], dy * (dy < 0 ? 2.2 : 1.5));
  return 4.05 + 2.25 * Math.pow(d / 1150, 0.85);
}
const skyT = (x, y) => 5.75 + 1.85 * clamp(Math.hypot(x - 640, (y - 900) * 1.05) / 1150);

const BEFORE = new Strokes(8192), AFTER = new Strokes(32768);
let AFTER_SPLIT = 0;

(function buildBefore() {
  const R = rng(1201), S = BEFORE, o = { mode: 2, thick: 0.8 };
  // sky: dull dusty layers, long flat strokes
  const skyC = (x, y) => {
    const v = clamp(y / 900), n = fbm(x / 420, y / 150, 2);
    let c = mix3([0.50, 0.49, 0.50], [0.76, 0.70, 0.58], Math.pow(v, 1.6));
    c = mix3(c, n > 0.5 ? [0.72, 0.69, 0.63] : [0.44, 0.44, 0.47], Math.abs(n - 0.5) * 0.9);
    return c;
  };
  for (let y = -70; y < 930; y += 25) for (let x = -160 - R() * 90; x < 1260; x += 105) {
    const xx = x + R() * 50, yy = y + R() * 18;
    S.add(xx, yy, (R() - 0.5) * 0.1, 210 + R() * 130, 46 + R() * 16, skyC(xx, yy), o);
  }
  for (let i = 0; i < 420; i++) {
    const xx = -100 + R() * 1280, yy = -40 + R() * 930;
    S.add(xx, yy, (R() - 0.5) * 0.14, 110 + R() * 200, 20 + R() * 22, mul3(skyC(xx, yy), 0.93 + R() * 0.14), o);
  }
  // pale sun behind the dust
  for (let k = 5; k >= 0; k--) {
    const r = 18 + k * 19, n = Math.max(5, Math.round(r * 0.22));
    for (let i = 0; i < n; i++) {
      const a = (i + R()) / n * TAU, c = k > 2 ? mix3([0.78, 0.72, 0.60], [0.70, 0.66, 0.58], (k - 3) / 3) : [0.88, 0.83, 0.69];
      S.add(SUN[0] + Math.cos(a) * r, SUN[1] + Math.sin(a) * r, a + PI / 2, r * 1.2 + 16, 20, c, { mode: 2, bend: -0.9, thick: 0.45, streak: 0.5 });
    }
  }
  S.dab(SUN[0], SUN[1], 30, 28, 0.3, [0.90, 0.86, 0.73], { mode: 2 });
  // mesas on the horizon
  const hb = (x) => HORIZON - (16 + 44 * fbm(x / 240, 0, 3) + 58 * smooth(0.60, 0.68, vnoise(x / 330, 1, 4)));
  for (let x = -150; x < 1240; x += 20) for (let y = hb(x) + 8; y < HORIZON + 8; y += 15) {
    const sl = (hb(x + 20) - hb(x - 20)) / 40;
    S.add(x + R() * 10, y + R() * 6, Math.atan(sl) * 0.7 + (R() - 0.5) * 0.3, 44 + R() * 30, 15 + R() * 6,
      mix3([0.50, 0.45, 0.45], [0.63, 0.56, 0.50], R() * 0.7 + 0.3 * inv(HORIZON - 90, HORIZON, y)), o);
  }
  // cracked earth
  const gC = (x, y) => {
    const z = zOf(y), n = fbm((x - 540) * z / 520, z * 2.3, 6), d = inv(HORIZON, 1920, y);
    let c = mix3([0.68, 0.60, 0.49], [0.47, 0.375, 0.285], Math.pow(d, 0.7));
    c = mix3(c, n > 0.5 ? [0.63, 0.50, 0.35] : [0.44, 0.40, 0.37], Math.abs(n - 0.5) * 1.1);
    return c;
  };
  for (let y = HORIZON - 4; y < 2010;) {
    const d = inv(HORIZON, 1920, y), rh = 9 + 30 * d;
    for (let x = -160 - R() * 60; x < 1250;) {
      const len = (5 + R() * 4) * rh * 0.9, yy = y + R() * rh * 0.7;
      S.add(x + len / 2, yy, (R() - 0.5) * 0.12, len, rh * 2.1, gC(x + len / 2, yy), o);
      x += len * 0.55;
    }
    y += rh;
  }
  const P = (i, j) => { const z = 1 + (j + (h2(i, j + 40) - 0.5) * 0.62) * 0.25; const gx = i + (j & 1) * 0.5 + (h2(i + 9, j) - 0.5) * 0.6; return [xOf(gx, Math.max(0.8, z)), yOf(Math.max(0.8, z)), z]; };
  const crack = (a, b) => {
    const z = (a[2] + b[2]) / 2; if (z > 3.75) return;
    const w = clamp(15 / z, 2.6, 13), far = smooth(2.2, 3.7, z);
    const mx = (a[0] + b[0]) / 2 + (R() - 0.5) * w * 2.2, my = (a[1] + b[1]) / 2 + (R() - 0.5) * w * 1.6;
    const dark = mix3([0.20, 0.145, 0.11], [0.48, 0.41, 0.34], far), lite = mix3([0.76, 0.67, 0.54], [0.66, 0.58, 0.48], far);
    for (const [p, q] of [[a, [mx, my]], [[mx, my], b]]) {
      if (Math.max(p[0], q[0]) < -200 || Math.min(p[0], q[0]) > 1280) continue;
      S.seg(p[0] + w * 0.45, p[1] + w * 0.75, q[0] + w * 0.45, q[1] + w * 0.75, w * 0.7, lite, { mode: 2, thick: 1, boil: 0.5 });
      S.seg(p[0], p[1], q[0], q[1], w * (0.75 + R() * 0.5), dark, { mode: 2, thick: 0.25, boil: 0.5 });
    }
  };
  for (let j = -1; j <= 11; j++) for (let i = -12; i <= 12; i++) {
    const a = P(i, j); crack(a, P(i + 1, j));
    if ((i + j) & 1) crack(a, P(i - (j & 1) + (h2(i, j) > 0.5 ? 1 : 0), j + 1));
  }
  // dead bushes: one big in the foreground, small ones far off
  const branch = (x, y, a, l, w, d) => {
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
    S.seg(x, y, x2, y2, w, [0.19, 0.13, 0.10], { mode: 2, thick: 0.9, boil: 0.5 });
    S.seg(x - w * 0.3, y - w * 0.15, x2 - w * 0.3, y2 - w * 0.15, w * 0.36, [0.52, 0.42, 0.31], { mode: 2, boil: 0.5 });
    if (d > 0) { const n = d > 2 ? 3 : 2; for (let k = 0; k < n; k++) branch(x2, y2, a + (k - (n - 1) / 2) * 0.75 + (R() - 0.5) * 0.4, l * (0.62 + R() * 0.2), w * 0.66, d - 1); }
  };
  S.dab(205, 1652, 150, 20, 0, [0.27, 0.20, 0.16], { mode: 2, thick: 0.2 });
  branch(150, 1650, -PI / 2 - 0.12, 100, 18, 4); branch(965, 1245, -PI / 2 + 0.2, 40, 8, 3); branch(60, 1120, -PI / 2, 26, 6, 3);
  // a few stones with a light top and a shadow
  for (let i = 0; i < 26; i++) {
    const z = 1.05 + R() * 2.2, x = xOf((R() - 0.5) * 5.2 * z / 1.86, z), y = yOf(z), s = 1.86 / z * (0.6 + R() * 0.7);
    if (Math.abs(x - 480) < 260 && Math.abs(y - 1290) < 60) continue;
    S.dab(x + 8 * s, y + 6 * s, 24 * s, 8 * s, 0, [0.25, 0.19, 0.15], { mode: 2, thick: 0.3 });
    S.dab(x, y - 6 * s, 20 * s, 13 * s, R() - 0.5, [0.42, 0.37, 0.34], { mode: 2 });
    S.dab(x - 5 * s, y - 10 * s, 11 * s, 6 * s, -0.3, [0.66, 0.60, 0.53], { mode: 2 });
  }
})();

(function buildAfter() {
  const R = rng(4407), S = AFTER;
  // ---- sky: swirling flow field
  const VORT = [{ x: SUN[0], y: SUN[1], r: 250, s: 1 }, { x: 905, y: 770, r: 190, s: -1 }, { x: 640, y: 420, r: 260, s: 1 }];
  const flow = (x, y) => {
    let dx = 1, dy = 0.16 * Math.sin(x / 170 + y / 230), best = null, bw = 0;
    for (const v of VORT) {
      const ex = x - v.x, ey = y - v.y, d = Math.hypot(ex, ey) + 1e-3, w = Math.exp(-(d * d) / (v.r * v.r)) * (v === VORT[2] ? 0.9 : 3.2);
      dx += w * (-ey / d) * v.s; dy += w * (ex / d) * v.s;
      if (w > bw) { bw = w; best = { v, d, w }; }
    }
    return { a: Math.atan2(dy, dx), best };
  };
  const skyC = (x, y, pick) => {
    const v = clamp(y / 900);
    let c = v < 0.55 ? mix3([0.10, 0.25, 0.60], [0.19, 0.44, 0.80], v / 0.55) : mix3([0.19, 0.44, 0.80], [0.56, 0.78, 0.88], (v - 0.55) / 0.45);
    c = mix3(c, [0.93, 0.86, 0.62], smooth(0.9, 1.0, v) * 0.7);
    const calm = smooth(380, 520, y);                         // the top band stays quiet
    if (pick < 0.20) c = mix3(c, [0.93, 0.95, 0.97], 0.22 + 0.45 * calm * R());
    else if (pick < 0.36) c = mix3(c, [0.06, 0.13, 0.46], 0.25 + 0.3 * calm);
    else if (pick < 0.45) c = mix3(c, [0.25, 0.70, 0.78], 0.35);
    const ds = Math.hypot(x - SUN[0], y - SUN[1]);
    if (ds < 300) {
      const g = ds < 75 ? [1.0, 0.92, 0.50] : pick < 0.5 ? [0.99, 0.76, 0.20] : pick < 0.8 ? [0.98, 0.60, 0.16] : [1.0, 0.95, 0.72];
      c = mix3(c, g, ds < 75 ? 1 : Math.pow(1 - (ds - 75) / 225, 1.5) * (0.55 + 0.45 * R()));
    }
    const dc = Math.hypot(x - 905, y - 770);
    if (dc < 170) c = mix3(c, pick < 0.6 ? [0.97, 0.96, 0.93] : [0.80, 0.86, 0.95], (1 - dc / 170) * 0.85);
    return c;
  };
  const sky = [];
  const skyStroke = (x, y, len, wid, thick) => {
    const f = flow(x, y); let bend = 0;
    if (f.best && f.best.w > 0.25) {
      const v = f.best.v, n = [-Math.sin(f.a), Math.cos(f.a)];
      bend = clamp(len / Math.max(60, f.best.d), 0, 1.5) * Math.sign(n[0] * (x - v.x) + n[1] * (y - v.y)) * clamp(f.best.w);
      len = Math.min(len, 80 + f.best.d * 1.3);
    }
    sky.push([x, y, f.a + (R() - 0.5) * 0.08, len, wid, skyC(x, y, R()), { birth: skyT(x, y) + R() * 0.16, dur: 0.30 + R() * 0.18, bend, thick }]);
  };
  for (let y = -70; y < 925; y += 24) for (let x = -160 - R() * 80; x < 1260; x += 88) skyStroke(x + R() * 40, y + R() * 16, 200 + R() * 140, 44 + R() * 16, 0.9);
  for (let i = 0; i < 760; i++) skyStroke(-100 + R() * 1280, -40 + R() * 940, 120 + R() * 190, 20 + R() * 20, 1);
  for (const [v, cs] of [[VORT[1], [[0.97, 0.96, 0.93], [0.84, 0.89, 0.96]]], [VORT[2], [[0.17, 0.40, 0.78], [0.24, 0.50, 0.84]]], [VORT[0], [[1.0, 0.90, 0.45], [0.99, 0.80, 0.26]]]])
    sky.push([v.x, v.y, 0.4, 56, 50, cs[0], { birth: skyT(v.x, v.y) + 0.18, dur: 0.3, shape: 1, thick: 1 }]);
  for (const [v, cs] of [[VORT[1], [[0.97, 0.96, 0.93], [0.84, 0.89, 0.96]]], [VORT[2], [[0.17, 0.40, 0.78], [0.24, 0.50, 0.84]]], [VORT[0], [[1.0, 0.90, 0.45], [0.99, 0.80, 0.26]]]])
    for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 6 + k * 5.5, x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r; sky.push([x, y, a + PI / 2, 60 + r * 0.6, 26, cs[k % 2], { birth: skyT(x, y) + 0.2 + k * 0.01, dur: 0.3, bend: -1.2, thick: 1 }]); }
  sky.sort((a, b) => a[6].birth - b[6].birth);
  for (const s of sky) S.add(...s);
  S.dab(SUN[0], SUN[1], 46, 44, 0.4, [1.0, 0.95, 0.62], { birth: skyT(SUN[0], SUN[1]) + 0.25, mode: 1, dur: 0.4, thick: 1 });
  // ---- hills
  const ha = (x) => HORIZON - (26 + 62 * fbm(x / 300, 0, 7) + 30 * vnoise(x / 120, 3, 8));
  for (let x = -150; x < 1240; x += 20) for (let y = ha(x) + 8; y < HORIZON + 10; y += 15) {
    const sl = (ha(x + 20) - ha(x - 20)) / 40, k = inv(ha(x), HORIZON, y), p = R();
    const c = mix3(p < 0.3 ? [0.36, 0.44, 0.74] : [0.46, 0.52, 0.80], p < 0.5 ? [0.36, 0.62, 0.40] : [0.52, 0.72, 0.38], k * 0.9);
    S.add(x + R() * 10, y + R() * 6, Math.atan(sl) * 0.8 + (R() - 0.5) * 0.3, 44 + R() * 30, 15 + R() * 6, c, { birth: waveT(x, HORIZON) + 0.05 + R() * 0.2 + (1 - k) * 0.25, dur: 0.22 });
  }
  // ---- grass under-layer
  const gC = (x, y, p) => {
    const z = zOf(y), n = fbm((x - 540) * z / 420, z * 2.6, 11), d = inv(HORIZON, 1920, y);
    let c = mix3([0.60, 0.74, 0.30], [0.13, 0.40, 0.15], Math.pow(d, 0.65));
    c = mix3(c, n > 0.5 ? [0.74, 0.80, 0.26] : [0.07, 0.33, 0.24], Math.abs(n - 0.5) * 1.2);
    if (p < 0.14) c = mix3(c, [0.90, 0.86, 0.35], 0.4); else if (p < 0.3) c = mul3(c, 0.72);
    return c;
  };
  const gr = [];
  for (let y = HORIZON - 2; y < 2010;) {
    const d = inv(HORIZON, 1920, y), rh = 8 + 24 * d;
    for (let x = -160 - R() * 60; x < 1250;) {
      const len = (3.2 + R() * 3) * rh, yy = y + R() * rh * 0.7, xx = x + len / 2;
      gr.push([xx, yy, (R() - 0.5) * (0.2 + 0.7 * d), len, rh * 2.2, gC(xx, yy, R()), { birth: waveT(xx, yy) + R() * 0.10, dur: 0.20 + R() * 0.12, thick: 1 }]);
      x += len * 0.5;
    }
    y += rh * 0.9;
  }
  gr.sort((a, b) => a[6].birth - b[6].birth);
  for (const s of gr) S.add(...s);
  // ---- far flower bands (rows of colour near the horizon)
  const FL = { mar: [0.96, 0.53, 0.05], mar2: [1.0, 0.76, 0.14], pop: [0.86, 0.11, 0.09], pop2: [0.97, 0.28, 0.14], lav: [0.50, 0.36, 0.78], lav2: [0.70, 0.58, 0.93], day: [0.97, 0.96, 0.90], yel: [1.0, 0.86, 0.18] };
  const bandC = [FL.lav, FL.mar, FL.pop, FL.yel, FL.lav2, FL.pop2, FL.mar2, FL.day];
  for (let y = HORIZON + 6; y < 1040; y += 7 + (y - HORIZON) * 0.045) for (let x = -150 - R() * 30; x < 1240;) {
    const sz = 0.5 + (y - HORIZON) / 140, len = (18 + R() * 26) * sz, n = fbm(x / 260 + y * 0.004, y / 26, 13);
    const c = n > 0.36 ? bandC[Math.floor(n * 31 + y * 0.045) % 8] : null;
    if (c && R() < 0.82) S.add(x + len / 2, y, (R() - 0.5) * 0.2, len, (6 + R() * 5) * sz, mul3(c, 0.9 + R() * 0.15), { birth: waveT(x, y) + 0.08 + R() * 0.2, dur: 0.15, thick: 1 });
    x += len * 0.95;
  }
  // ---- flowers, far to near
  const stemC = [0.16, 0.42, 0.14];
  let split = -1;
  for (let z = 3.25; z > 0.93; z *= 0.952) {
    const half = 720 * z / 260;
    for (let gx = -half + R() * 0.3; gx < half; gx += 0.30 + R() * 0.06) {
      const zz = z * (1 + (R() - 0.5) * 0.04), x = xOf(gx, zz), y = yOf(zz), s = 1.86 / zz * (0.85 + R() * 0.35);
      if (split < 0 && y > FEET + 4) split = S.n;
      const tb = waveT(x, y) + 0.10 + R() * 0.32, pick = R();
      const n = fbm(gx * 0.32, zz * 1.8, 21);
      // keep the stage around the gardener and the sunflower readable: low, cool flowers there
      const stage = Math.pow(clamp(1 - Math.hypot((x - 470) / 330, (y - 1215) / 120)), 0.5);
      if (R() < stage * 0.62) { continue; }
      // skip a little pocket right at the plant so the stem reads
      if (Math.hypot(x - PLANT[0], (y - PLANT[1]) * 2) < 40) continue;
      let type = ['mar', 'pop', 'lav', 'mar', 'grass', 'pop', 'lav', 'day'][Math.floor(n * 26) % 8];
      if (pick < 0.09) type = ['lav', 'mar', 'pop', 'day', 'grass'][Math.floor(R() * 5)];
      if (stage > 0.3 && (type === 'pop' || type === 'mar') && R() < 0.75) type = R() < 0.6 ? 'lav' : 'day';
      const hgt = (type === 'lav' ? 62 : type === 'pop' ? 50 : 40) * s * (0.85 + R() * 0.3) * (1 - 0.35 * stage);
      const lean = (R() - 0.5) * 0.3, tx = x + Math.sin(lean) * hgt, ty = y - Math.cos(lean) * hgt;
      const rv = { birth: tb, dur: 0.18, thick: 0.8 };
      for (let k = 0; k < 2; k++) { const a = -PI / 2 + (R() - 0.5) * 0.9, l = (26 + R() * 22) * s; S.add(x + (R() - 0.5) * 22 * s + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2, a, l, 7 * s, mix3(stemC, [0.45, 0.68, 0.22], R()), rv); }
      if (type === 'grass') continue;
      S.seg(x, y, tx, ty, 5 * s, stemC, rv);
      const pp = (dx, dy, rx, ry, rot, c, dl) => S.dab(tx + dx * s, ty + dy * s, rx * s, ry * s, rot, c, { birth: tb + 0.12 + (dl || 0), dur: 0.30, mode: 1, thick: 1 });
      if (type === 'mar') { pp(0, 0, 20, 17, R(), mul3(FL.mar, 0.80)); const a0 = R() * 6; for (let k = 0; k < 5; k++) { const a = a0 + k / 5 * TAU; pp(Math.cos(a) * 11, Math.sin(a) * 9.5, 10, 7.5, a + 1.2, k % 2 ? FL.mar : FL.mar2, 0.03 + k * 0.012); } pp(-1, -1, 7, 6, 0, [1.0, 0.84, 0.25], 0.1); }
      else if (pp && type === 'pop') { pp(-7, 1, 15, 13, -0.5, mul3(FL.pop, 0.82)); pp(8, 0, 15, 13, 0.5, FL.pop); pp(0, -6, 14, 11, 0, FL.pop2, 0.05); pp(0, 2, 5, 4.5, 0, [0.12, 0.07, 0.10], 0.09); }
      else if (type === 'lav') { for (let q = 0; q < 2; q++) { const ox = (q ? 13 : -3) + R() * 4, oy = q ? 12 : 0; for (let k = 0; k < 4; k++) pp(ox + (R() - 0.5) * 4, oy + k * 11 - 6, 8 - k * 0.4, 6.5, R(), k % 2 ? FL.lav : FL.lav2, k * 0.03); } }
      else { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + R(); pp(Math.cos(a) * 10, Math.sin(a) * 9, 9, 6, a, k % 2 ? FL.day : [0.86, 0.88, 0.95], k * 0.015); } pp(0, 0, 6, 5.5, 0, FL.yel, 0.09); }
    }
  }
  AFTER_SPLIT = split < 0 ? S.n : split;
})();
