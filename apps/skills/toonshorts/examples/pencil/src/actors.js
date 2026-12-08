'use strict';
// Drawn things: the bird (a posable character), the cage (back and front halves), background doodles, feathers.
const BS = 1.65;                       // bird scale
const CX = 440, CR = 350, CRY = 40, TOPY = 720, BASEY = 1370, TRAY = 40;   // cage cylinder

// ---------------- bird ----------------
// pose p: x,y = feet; rot, sq (squash), crouch, hdx/hdy (head offset = neck stretch), ha (head angle), look[x,y],
// lid, sad, wide, joy, happy (closed smiling eye), beak (open), wing (0 folded..1 spread), wingF (-1 down..1 up),
// wingLift, tail, crest, feet: 'perch' | 'ground' | 'air'
function birdSetup(p) { push(); translate(p.x, p.y); if (p.fly) { rotate(p.spin); translate(0, 98 * BS); } scale(p.flip ? -BS : BS, BS); translate(0, -(38 - p.crouch * 24)); }
function bodyXf(p) { rotate(p.rot); scale(1 + p.sq * 0.6, 1 - p.sq); }
function headXf(p) { translate(40 + p.hdx, -150 + p.hdy); rotate(p.ha); }
function beakInfo(p) { birdSetup(p); bodyXf(p); headXf(p); const b = tp([86, 10]), c = tp([0, 0]), ang = Math.atan2(M[1], M[0]); pop(); return { b, c, ang }; }
function headNudge(p, dx, dy) { birdSetup(p); bodyXf(p); const a = M[0], b = M[1], c = M[2], d = M[3], det = a * d - b * c; pop(); p.hdx += (d * dx - c * dy) / det; p.hdy += (-b * dx + a * dy) / det; }

function legs(p) {
  const lh = 38 - p.crouch * 24, o = { w: 3.4, a: 0.95, wob: 0.5, tin: 0.04, tout: 0.04 };
  if (p.feet === 'air') {
    for (const ox of [-14, 8]) { stroke(spline([[ox, -6], [ox - 14, 12], [ox - 30, 19]]), o); stroke([[ox - 30, 19], [ox - 43, 15]], o); stroke([[ox - 30, 19], [ox - 42, 24]], o); stroke([[ox - 30, 19], [ox - 38, 30]], { ...o, w: 2.6 }); }
    return;
  }
  for (const ox of [-13, 13]) {
    stroke(spline([[ox, -10], [ox - 3 - 12 * p.crouch, lh * 0.45], [ox, lh]]), o);
    if (p.feet === 'perch') { stroke(ell(ox - 1, lh + 5, 9, 8, 0, -PI * 0.95, PI * 0.3), { ...o, w: 3 }); stroke(ell(ox + 7, lh + 5, 8, 8, 0, -PI * 0.9, PI * 0.25), { ...o, w: 2.6 }); }
    else { stroke([[ox, lh], [ox + 23, lh + 3]], o); stroke([[ox, lh], [ox + 17, lh + 9]], o); stroke([[ox, lh], [ox + 19, lh - 5]], { ...o, w: 2.6 }); stroke([[ox, lh], [ox - 11, lh + 4]], o); }
  }
}
function tail(p) {
  const L = [74, 90, 78];
  for (let k = 0; k < 3; k++) {
    push(); translate(-70, -40); rotate(PI - 0.34 + (k - 1) * 0.21 + p.tail);
    const l = L[k], leaf = spline([[0, -8], [l * 0.5, -11], [l, 0], [l * 0.5, 10], [0, 8]], false, 6);
    knock(leaf); if (k === 0) hatch(leaf, { ang: 0.2, gap: 5, w: 1.6, a: 0.4 });
    stroke(leaf, { w: 3.6, a: 0.95, wob: 0.8, tin: 0.03, tout: 0.03 }); stroke([[8, 0], [l * 0.86, 0]], { w: 1.8, a: 0.55, wob: 0.5 });
    pop();
  }
}
function wingFolded(p) {
  push(); translate(12, -94); rotate(p.wingLift || 0);
  const wg = spline([[2, -2], [-32, -10], [-74, 8], [-112, 54], [-70, 58], [-28, 50], [0, 30]], true, 7);
  knock(wg);
  hatch(spline([[-18, 24], [-74, 32], [-112, 54], [-70, 58], [-28, 50], [0, 32]], true, 4), { ang: 0.5, gap: 5.5, w: 1.8, a: 0.45 });
  stroke(wg, { w: 4, a: 1, wob: 1, sketch: 0.4, tin: 0.03, tout: 0.03 });
  stroke(spline([[-6, 14], [-44, 18], [-88, 42]]), { w: 2.4, a: 0.7 });
  for (const [x, y] of [[-28, 30], [-50, 36], [-73, 44]]) stroke(ell(x, y, 12, 9, 0.3, 0.1, PI * 0.9), { w: 2.2, a: 0.7, wob: 0.4 });
  pop();
}
function wingSpread(p, far) {
  const f = p.wingF, up = f >= 0, L = (far ? 138 : 156) * p.wing + 26, ang = PI + f * 1.2 + (far ? (up ? 0.24 : -0.24) : 0);
  push(); translate(far ? 18 : 2, far ? -104 : -94); rotate(ang); if (up) scale(1, -1);
  const nF = 5, cw = 50 * (0.6 + 0.4 * p.wing);
  const lead = spline([[0, -9], [L * 0.45, -16], [L * 0.85, -9], [L + 6, 6]], false, 6);
  const val = []; for (let k = 0; k <= nF; k++) { const u = k / nF; val.push([lerp(L + 6, 2, u), lerp(6, cw, Math.pow(u, 0.6))]); }
  const lobes = []; let poly = lead.slice();
  for (let k = 0; k < nF; k++) {
    const a = val[k], b = val[k + 1], u = k / nF, lobe = spline([a, [(a[0] + b[0]) / 2 + 9 * (1 - u) + 3, (a[1] + b[1]) / 2 + 13], b], false, 5);
    lobes.push(lobe); poly = poly.concat(lobe);
  }
  poly.push([0, cw * 0.7]);
  knock(poly);
  if (far) hatch(poly, { ang: 0.9, gap: 6, w: 1.8, a: 0.42 });
  else hatch(lead.concat([[L * 0.85, 4], [L * 0.45, 0], [0, 6]]), { ang: 1.2, gap: 5, w: 1.6, a: 0.45 });
  const O = { w: far ? 3.2 : 4, a: far ? 0.8 : 1, wob: 0.9, tin: 0.04, tout: 0.04 };
  stroke(lead, { ...O, sketch: 0.4 });
  for (const lb of lobes) stroke(lb, O);
  for (let k = 1; k < nF; k++) stroke([val[k], [val[k][0] - 12 - 5 * k, 3]], { w: 2, a: 0.6, wob: 0.5, tout: 0.5 });
  stroke(spline([[6, 13], [L * 0.4, 9], [L * 0.74, 7]]), { w: 2.2, a: 0.65 });
  pop();
}
function birdEye(p) {
  const ex = 16, ey = -6, rx = 18.5 * (1 + 0.12 * p.wide), ry = 22 * (1 + 0.16 * p.wide);
  if (p.happy) { stroke(ell(ex, ey + 5, rx * 0.95, ry * 0.72, 0, PI * 1.06, PI * 1.94), { w: 4.8, a: 1, wob: 0.5, tin: 0.1, tout: 0.1 }); return; }
  const E = ell(ex, ey, rx, ry, 0, 0, TAU, 26);
  knock(E);
  const pr = 12.5 - 2.4 * p.wide, pcx = ex + p.look[0] * (rx - pr - 1) * 0.85, pcy = ey + p.look[1] * (ry - pr - 1) * 0.85;
  fillG(ell(pcx, pcy, pr, pr * 1.08, 0, 0, TAU, 18), 0.96); stroke(ell(pcx, pcy, pr, pr * 1.08), { w: 2.2, a: 0.85, wob: 0.35, tin: 0, tout: 0 });
  holeG(ell(pcx - 4.2, pcy - 4.6, 4.2, 4.2, 0, 0, TAU, 10)); holeG(ell(pcx + 3.6, pcy + 3.8, 1.5, 1.5, 0, 0, TAU, 8));
  stroke(E, { w: 3, a: 0.95, wob: 0.5, tin: 0.02, tout: 0.02 });
  if (p.lid > 0.03 || p.sad > 0.05) {
    const yl = (x) => ey - ry * 1.06 + 2.12 * ry * p.lid - p.sad * 7 * ((x - ex) / rx);
    const lid = ell(ex, ey, rx * 1.05, ry * 1.05, 0, 0, TAU, 26).map(([x, y]) => [x, Math.min(y, yl(x))]);
    knock(lid); hatch(lid, { ang: 0.3, gap: 4.5, w: 1.6, a: 0.42 });
    const pts = []; for (let i = 0; i <= 10; i++) { const x = ex - rx + 2 * rx * i / 10, y = yl(x); if (((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2 <= 1.03) pts.push([x, y]); }
    if (pts.length > 1) stroke(pts, { w: 4.2, a: 1, wob: 0.4, tin: 0.05, tout: 0.05 });
    stroke(ell(ex, ey, rx, ry, 0, PI, TAU), { w: 2.6, a: 0.85, wob: 0.4 });
  }
}
function birdBeak(p) {
  push(); translate(45, 11); rotate(p.beak * 0.62);
  const lo = [[0, -1], [34, 2], [-2, 11]];
  knock(lo); hatch(lo, { ang: -0.3, gap: 4, w: 1.5, a: 0.5 });
  stroke([[34, 2], [-2, 11]], { w: 3.2, a: 0.95, wob: 0.35 }); stroke([[0, 0], [34, 2]], { w: 2.6, a: 0.9, wob: 0.35 });
  pop();
  const up = spline([[42, -10], [62, -7], [86, 10]], false, 6);
  knock(up.concat([[46, 11]]));
  stroke(up, { w: 3.9, a: 1, wob: 0.45, tin: 0.05, tout: 0.05 }); stroke([[86, 10], [45, 11]], { w: 3, a: 0.95, wob: 0.35 });
  stroke([[56, -1], [60, 0.5]], { w: 2.4, a: 0.85, wob: 0.2 });
  stroke(spline([[46, 12], [40, 15], [35, 12 - p.joy * 6]]), { w: 2.6, a: 0.85, wob: 0.3 });
}
function drawBird(p, only) {
  SEED = 5000;
  const O = { w: 5.6, a: 1, wob: 1.3, sketch: 0.5, tin: 0.04, tout: 0.05, acc: 0.7 };
  birdSetup(p);
  if (!only) { push(); bodyXf(p); tail(p); if (p.wing > 0.15) wingSpread(p, true); pop(); legs(p); }
  bodyXf(p);
  const Hx = 40 + p.hdx, Hy = -150 + p.hdy, Nx = 18, Ny = -108, vx = Nx - Hx, vy = Ny - Hy, dist = Math.hypot(vx, vy);
  if (!only) {
    const body = spline([[-84, -52], [-70, -100], [-20, -128], [40, -112], [74, -66], [62, -14], [18, 10], [-36, 6], [-74, -20]], true, 7);
    knock(body);
    hatch(spline([[76, -62], [64, -12], [18, 12], [-38, 8], [-16, -12], [26, -14], [48, -36], [58, -64]], true, 4), { ang: -0.95, gap: 5.5, w: 1.9, a: 0.6, bend: 0.5, seed: 5100 });
    hatch(spline([[66, -30], [56, -8], [18, 12], [-20, 9], [8, -4], [40, -12]], true, 4), { ang: -0.35, gap: 5, w: 1.9, a: 0.6, seed: 5140 });
    hatch(spline([[50, -6], [18, 12], [-38, 8], [-62, -8], [-20, 0], [20, 2]], true, 4), { ang: 0.5, gap: 5, w: 1.9, a: 0.5, seed: 5170 });
    stroke(body, O);
    for (const [x, y, r] of [[34, -78, 9], [52, -60, 8], [26, -54, 8], [44, -40, 7]]) stroke(ell(x, y, r, r * 0.8, 0.2, 0.15, PI * 0.9), { w: 2, a: 0.6, wob: 0.4 });
    if (p.wing > 0.15) wingSpread(p, false); else wingFolded(p);
    if (dist > 58) {                                                     // stretched neck
      const ux = -vx / dist, uy = -vy / dist, px_ = -uy, py_ = ux;
      knock([[Nx + px_ * 36, Ny + py_ * 36], [Hx + px_ * 30, Hy + py_ * 30], [Hx - px_ * 30, Hy - py_ * 30], [Nx - px_ * 36, Ny - py_ * 36]]);
      const inBody = (x, y) => ((x + 6) / 80) ** 2 + ((y + 60) / 68) ** 2 < 1;
      for (const sgn of [1, -1]) {
        const pts = [];
        for (let i = 0; i <= 14; i++) { const f = i / 14, x = lerp(Nx, Hx, f) + px_ * sgn * lerp(36, 29, f), y = lerp(Ny, Hy, f) + py_ * sgn * lerp(36, 29, f); if (!inBody(x, y) && Math.hypot(x - Hx, y - Hy) > 49) pts.push([x, y]); }
        if (pts.length > 1) stroke(pts, { ...O, w: 4 });
      }
      const st = inv(70, 170, dist);
      for (let i = 1; i <= 3; i++) { const f = 0.3 + i * 0.16, cx = lerp(Nx, Hx, f), cy = lerp(Ny, Hy, f); if (!inBody(cx, cy)) stroke([[cx + px_ * 22, cy + py_ * 22], [cx + px_ * 4 + ux * 5, cy + py_ * 4 + uy * 5]], { w: 2, a: 0.5 * st + 0.2, wob: 0.4 }); }
    }
  }
  push(); headXf(p);
  if (!only) {
    for (let k = 0; k < 3; k++) {                                        // crest feathers (behind the head)
      push(); translate(-6, -46); rotate(-PI / 2 - 0.18 - k * 0.4 - p.crest);
      const l = [34, 38, 28][k], leaf = spline([[0, -4], [l * 0.5, -7], [l, 0], [l * 0.5, 5], [0, 4]], false, 5);
      knock(leaf); stroke(leaf, { w: 3.2, a: 0.95, wob: 0.6, tin: 0.03, tout: 0.03 }); pop();
    }
    knock(ell(0, 0, 52, 52));
    const bl = tp([22, 26]), rg = X.createRadialGradient(bl[0], bl[1], 1, bl[0], bl[1], 21 * BS);
    rg.addColorStop(0, 'rgba(238,118,140,0.62)'); rg.addColorStop(1, 'rgba(238,128,146,0)'); X.fillStyle = rg; X.fillRect(bl[0] - 40, bl[1] - 40, 80, 80);
    const nd = Math.atan2(vy, vx) - p.ha - 0.1, gp = lerp(0.72, 0.56, inv(48, 110, dist));
    stroke(ell(0, 0, 52, 52, 0, nd + gp, nd + TAU - gp), O);
    stroke(ell(1, 1, 56, 55, 0, nd + 1.2, nd + TAU - 1.6), { w: 1, a: 0.2, wob: 1.6 });           // construction
    stroke(ell(0, 4, 51, 15, 0, PI * 1.05, PI * 1.95), { w: 0.9, a: 0.16, wob: 1.2 });
    hatch(ell(4, 30, 34, 16, 0.2, 0.1, PI * 0.95).concat([[-20, 30]]), { ang: -0.8, gap: 6, w: 1.6, a: 0.3, seed: 5300 });
    birdEye(p);
    if (!p.happy) stroke(spline([[-2, -38 - p.wide * 4 + p.sad * 8], [14, -43 - p.wide * 6], [33, -37 - p.sad * 7 - p.wide * 5]]), { w: 3.2, a: 0.9, wob: 0.4 });
    for (const [x, y, a] of [[24, 24, 0.5], [30, 28, 0.5], [18, 29, 0.4]]) stroke([[x - 3, y + 3], [x + 3, y - 3]], { w: 1.6, a, wob: 0.2 });
  }
  birdBeak(p);
  pop(); pop();
}
function birdShadow(x, y, s, rot) {
  SEED = 7000; push(); translate(x, y); rotate(rot); scale(s);
  hatch(ell(0, 0, 70, 30), { ang: -0.6, gap: 6, w: 1.6, a: 0.3, seed: 7001 });
  hatch(ell(-10, -38, 26, 46, -0.3), { ang: -0.6, gap: 7, w: 1.5, a: 0.24, seed: 7031 });
  hatch(ell(-14, 36, 24, 40, 0.3), { ang: -0.6, gap: 7, w: 1.5, a: 0.24, seed: 7061 });
  pop();
}
function featherDraw(x, y, rot, len, seed, a = 1) {
  SEED = seed; push(); translate(x, y); rotate(rot);
  const vane = spline([[-len * 0.42, 0], [-len * 0.2, -len * 0.17], [len * 0.2, -len * 0.16], [len * 0.5, 0], [len * 0.2, len * 0.15], [-len * 0.2, len * 0.13]], true, 6);
  knock(vane);
  hatch(vane.filter((q) => q[1] >= -1), { ang: 1.0, gap: 5, w: 1.5, a: 0.4 * a });
  stroke(vane, { w: 2.8, a: 0.9 * a, wob: 0.7, tin: 0.02, tout: 0.02 });
  stroke(spline([[-len * 0.66, 2], [0, -1], [len * 0.48, 0]]), { w: 2.4, a: 0.9 * a, wob: 0.4 });
  for (let k = 0; k < 4; k++) { const xx = lerp(-0.24, 0.3, k / 3) * len; stroke([[xx, 0], [xx + len * 0.1, -len * 0.11]], { w: 1.5, a: 0.5 * a, wob: 0.3 }); }
  pop();
}

// ---------------- cage ----------------
const barX = (i) => CX + CR * Math.sin((-90 + 18 * i) * PI / 180);
function barPts(i) {
  const th = (-90 + 18 * i) * PI / 180, x = CX + CR * Math.sin(th), f = CRY * Math.cos(th), dx = x - CX;
  return spline([[CX + dx * 0.03, 512], [CX + dx * 0.5, 548], [CX + dx * 0.87, 630], [x, TOPY + f]], false, 8).concat([[x, BASEY + f]]);
}
function cageBackA() {              // parts the eraser can rub away: perch, far ring, construction lines
  SEED = 2000;
  stroke([[CX, 462], [CX, 1474]], { w: 0.9, a: 0.26, wob: 1.6, tin: 0.3, tout: 0.3 });
  stroke(ell(CX, TOPY, CR + 13, CRY + 7), { w: 0.9, a: 0.22, wob: 1.6 });
  stroke(ell(CX, BASEY, CR + 15, CRY + 8), { w: 0.9, a: 0.22, wob: 1.6 });
  stroke(ell(CX, TOPY, CR, CRY, 0, PI, TAU), { w: 2.6, a: 0.55 });
  const py = 1200, x0 = CX - 312, x1 = CX + 312;
  knock([[x0, py - 8], [x1, py - 8], [x1, py + 9], [x0, py + 9]]);
  hatch([[x0, py + 1], [x1, py + 1], [x1, py + 9], [x0, py + 9]], { ang: 1.1, gap: 5, w: 1.6, a: 0.45, seed: 2200 });
  stroke([[x0 - 4, py - 8], [x1 + 4, py - 8]], { w: 3, a: 0.8 }); stroke([[x0 - 2, py + 9], [x1 + 2, py + 9]], { w: 3.4, a: 0.85, sketch: 0.5 });
  stroke(ell(x0, py, 5, 9), { w: 2.4, a: 0.8, wob: 0.3 }); stroke(ell(x1, py, 5, 9), { w: 2.4, a: 0.8, wob: 0.3 });
}
function cageBackB() {              // floor, far rim, seed cup
  SEED = 2400;
  hatch(ell(CX, BASEY, CR - 8, CRY - 4), { ang: 0.1, gap: 8, w: 1.8, a: 0.34, seed: 2100 });
  hatch(ell(CX + 110, BASEY + 6, CR - 140, CRY - 14), { ang: 0.55, gap: 6, w: 1.8, a: 0.36, seed: 2140 });
  stroke(ell(CX, BASEY, CR, CRY, 0, PI, TAU), { w: 2.8, a: 0.7 });
  const ux = CX - 262, cup = [[ux - 36, 1326], [ux + 36, 1326]].concat(ell(ux, 1360, 30, 9, 0, 0, PI, 8));
  knock(cup); hatch(cup, { ang: -1.1, gap: 4.5, w: 1.6, a: 0.5, seed: 2170 });
  stroke(cup.concat([cup[0]]), { w: 3, a: 0.85, wob: 0.6, tin: 0.02, tout: 0.02 }); stroke(ell(ux, 1326, 36, 10), { w: 2.2, a: 0.8, wob: 0.4, tin: 0.02, tout: 0.02 });
  for (const [x, y] of [[ux - 14, 1323], [ux - 2, 1327], [ux + 11, 1322], [ux + 4, 1319]]) stroke([[x, y], [x + 6, y + 1]], { w: 2.4, a: 0.8, wob: 0.2 });
}
function cageFront() {
  SEED = 3000;
  const up = ell(CX, BASEY, CR, CRY, 0, 0, PI), lo = ell(CX, BASEY + TRAY, CR, CRY, 0, 0, PI), face = up.concat(lo.slice().reverse());
  knock(face);
  hatch(face, { ang: -1.25, gap: 6, w: 1.9, a: 0.5, seed: 3010 });
  hatch(face.filter((q) => q[0] > CX + 60).concat([[CX + 60, BASEY + TRAY + CRY], [CX + 60, BASEY + CRY]]), { ang: -0.4, gap: 5, w: 1.9, a: 0.5, seed: 3050 });
  stroke(up, { w: 4, a: 0.95, sketch: 0.5, tin: 0.03, tout: 0.03 }); stroke(lo, { w: 4.6, a: 1, sketch: 0.5, tin: 0.03, tout: 0.03, acc: 0.6 });
  stroke([[CX - CR, BASEY], [CX - CR, BASEY + TRAY]], { w: 3.8, a: 0.95, wob: 0.5 }); stroke([[CX + CR, BASEY], [CX + CR, BASEY + TRAY]], { w: 4.2, a: 1, wob: 0.5 });
  for (const x of [CX - 230, CX + 230]) stroke(ell(x, BASEY + TRAY + CRY * 0.74, 22, 12, 0, 0, PI), { w: 3.4, a: 0.95, wob: 0.5 });
  for (let i = 0; i <= 10; i++) stroke(barPts(i), { w: 3.5, a: 0.74, wob: 1.5, sketch: 0.45, tin: 0.02, tout: 0.03, seed: 3200 + i });
  stroke(ell(CX, TOPY, CR, CRY, 0, 0, PI), { w: 3.6, a: 0.85, sketch: 0.4, tin: 0.03, tout: 0.03 });
  stroke(ell(CX, TOPY + 14, CR - 1, CRY, 0, 0.05, PI - 0.05), { w: 2.2, a: 0.65 });
  const cap = ell(CX, 506, 22, 12);
  knock(cap); hatch(cap, { ang: -0.7, gap: 3.5, w: 1.5, a: 0.5, seed: 3300 }); stroke(cap, { w: 3.2, a: 0.9, wob: 0.5, tin: 0.02, tout: 0.02 });
  stroke(ell(CX, 475, 19, 21), { w: 3.2, a: 0.9, wob: 0.6, sketch: 0.5, tin: 0.02, tout: 0.02 });
}

// ---------------- background doodles ----------------
function gull(x, y, s, fl) {
  stroke(spline([[x - 27 * s, y - 5 * s + fl * 9 * s], [x - 13 * s, y - 12 * s - fl * 3 * s], [x, y]]), { w: 2, a: 0.7, tin: 0.35, tout: 0.08, wob: 0.6 });
  stroke(spline([[x, y], [x + 13 * s, y - 13 * s - fl * 3 * s], [x + 28 * s, y - 4 * s + fl * 9 * s]]), { w: 2, a: 0.7, tin: 0.08, tout: 0.35, wob: 0.6 });
}
function bgDoodles(tq) {
  SEED = 900;
  push(); translate(884, 566); scale(0.92);
  const cl = spline([[-96, 14], [-88, -14], [-54, -22], [-38, -48], [0, -54], [28, -34], [58, -42], [88, -18], [96, 10], [60, 20], [0, 22], [-60, 22]], true, 6);
  stroke(cl, { w: 1.8, a: 0.6, wob: 1.4, sketch: 0.7, tin: 0.02, tout: 0.02 });
  hatch([[-86, 4], [90, 2], [62, 20], [-62, 22]], { ang: -0.5, gap: 5, w: 1.3, a: 0.34, seed: 930 });
  pop();
  const G = [[812, 482, 0.9], [930, 470, 0.72], [968, 660, 0.6]];
  for (let i = 0; i < 3; i++) gull(G[i][0] + 5 * Math.sin(tq * 0.9 + i), G[i][1] + 4 * Math.sin(tq * 1.7 + i * 2), G[i][2], Math.sin(tq * 5.2 + i * 2.1));
  for (let i = 0; i < 3; i++) {       // shading swatches (a sketchbook habit)
    const x = 330 + i * 84, y = 1560, s = 62, box = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
    hatch(box, { ang: -0.8, gap: 6.5 - i * 1.6, w: 1.5, a: 0.42 + 0.14 * i, seed: 940 + i * 5, cross: i ? 1.3 : 0 });
    stroke(box.concat([box[0]]), { w: 1.4, a: 0.55, wob: 1.2, tin: 0.02, tout: 0.02, sketch: 0.5 });
  }
  hatch(ell(CX + 60, 1468, 410, 24), { ang: -0.42, gap: 5, w: 2, a: 0.55, seed: 960, cross: 0.9 });   // cage shadow
}
