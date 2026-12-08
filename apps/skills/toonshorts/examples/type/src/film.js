'use strict';
// Kinetic type, 4 s, 120 bpm (beats every 0.5 s). Main slams on 0.5 / 1.5 / 2.5 / 3.5.
// 0.0 READY / STEADY? bounce on the beat (full-width opener)
// 0.5 WHOO/OSH slams in on two huge lines and knocks READY away; 1.0 the plane punches through, letters split and spin
// 1.5 FLY slams in full width; the plane drags it like a rubber band (letters behind it stretch to ~2x), snaps at 2.5
// 2.5 GO drops in as an upright finish tape; the plane bends it and shoves both letters off the right edge
// 3.5 ZOOM! slams in from the left. A yellow speed streak and three evenly spaced "zoom" words trail the plane.
const cvs = document.getElementById('c'), X = cvs.getContext('2d');
const SLAMS = [0.5, 1.5, 2.5, 3.5];

// ------------------------------------------------------------------ word builders
function fitPx(str, width, px0 = 600) { let px = px0; while (measure(str, px).width > width) px -= 2; return px; }
// one line of letters centred on x = cx, each letter its own sprite
function lineOf(str, width, colFn, cx = 540) {
  const px = fitPx(str, width), total = measure(str, px).width; let x = cx - total / 2; const letters = [];
  [...str].forEach((ch, i) => { const a = measure(ch, px).width; letters.push({ ch, s: sprite(ch, px, colFn(ch, i), 0.05), cx: x + a / 2 }); x += a; });
  return { px, letters };
}
const READY = [
  Object.assign(lineOf('READY', 960, () => COL.yellow), { cy: 770, sy: 1.4 }),
  Object.assign(lineOf('STEADY?', 960, (c) => (c === '?' ? COL.coral : COL.white)), { cy: 1150, sy: 1.3 }),
];
const WH = [
  Object.assign(lineOf('WHOO', 990, () => COL.white), { cy: 620, sy: 1.3 }),
  Object.assign(lineOf('OSH', 960, (c, i) => (i === 2 ? COL.coral : COL.white)), { cy: 990, sy: 1.15 }),
];
const FLY = (() => { const px = fitPx('FLY', 980); return { px, sp: sprite('FLY', px, COL.yellow, 0.05), sy: 1.45 }; })();
const GO = ['G', 'O'].map((ch) => sprite(ch, 330, COL.coral, 0.05));
const ZOOM = Object.assign(lineOf('ZOOM!', 935, (c) => (c === '!' ? COL.coral : COL.white), 540), { cy: 650, sy: 1.35 });
const ZSMALL = [sprite('zoom', 52, COL.yellow, 0.08), sprite('zoom', 52, COL.white, 0.08), sprite('zoom', 52, COL.coral, 0.08)];
// low-contrast outline rows over the whole height, alternating slow scroll
const GHOST = (() => {
  const words = ['FLY', 'WHOOSH', 'GO', 'ZOOM', 'FLY', 'WHOOSH', 'GO', 'ZOOM', 'FLY'];
  return words.map((w, i) => {
    const str = (w + ' ').repeat(8), px = 165, wd = measure(str, px).width;
    const c = mkCanvas(wd * 2, px * 1.3), x = c.getContext('2d');
    x.font = FONT(px); x.lineWidth = 5; x.strokeStyle = COL.ghost; x.textBaseline = 'middle'; x.strokeText(str + str, 0, px * 0.65);
    return { c, w: wd, px, y: 95 + i * 218, sp: (i % 2 ? 1 : -1) * (36 + (i % 3) * 14) };
  });
})();

// ------------------------------------------------------------------ helpers
function slamShake(t) {
  let sx = 0, sy = 0;
  for (const s of [...SLAMS, 1.0]) { const d = t - s; if (d >= 0 && d < 0.3) { const a = 18 * Math.exp(-d * 14); sx += Math.sin(d * 97 + s) * a; sy += Math.cos(d * 83 + s * 3) * a; } }
  return [sx, sy];
}
function blit(s, x, y, rot = 0, sx = 1, sy = sx, alpha = 1) {
  if (alpha <= 0.002 || Math.abs(sx) < 0.002 || Math.abs(sy) < 0.002) return;
  X.save(); X.translate(x, y); if (rot) X.rotate(rot); X.scale(sx, sy); X.globalAlpha = clamp(alpha);
  X.drawImage(s.c, -s.ox, -s.oy); X.restore();
}
const slamScale = (k, from = 2.4) => lerp(from, 1, clamp(spring(k, 22, 7), -0.3, 1.3));

// ------------------------------------------------------------------ background
function background(t) {
  const g = X.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.bgD); g.addColorStop(0.25, COL.bg); g.addColorStop(0.8, COL.bg); g.addColorStop(1, COL.bgD);
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  for (const r of GHOST) { const off = ((t * r.sp) % r.w + r.w) % r.w; X.drawImage(r.c, -off, r.y - r.px * 0.65); }
  // beat ring
  for (let b = 0; b <= 8; b++) {
    const d = t - b * 0.5; if (d < 0 || d > 0.5) continue;
    const a = (1 - d / 0.5) * (SLAMS.includes(b * 0.5) ? 0.5 : 0.22);
    X.beginPath(); X.arc(540, 980, 120 + d * 1500, 0, TAU); X.lineWidth = 26 * (1 - d / 0.5) + 2; X.strokeStyle = `rgba(80,110,255,${a})`; X.stroke();
  }
  // confetti, jumps on each slam
  for (let i = 0; i < 40; i++) {
    const bx = hash(i * 3.1) * W, by = 120 + hash(i * 7.7) * 1720;
    let kick = 0; for (const s of SLAMS) { const d = t - s; if (d >= 0) kick += Math.exp(-d * 5) * Math.sin(d * 18) * 30; }
    const x = bx + Math.sin(t * 1.3 + i) * 14, y = by + Math.cos(t * 1.1 + i * 2) * 14 - kick * (hash(i) - 0.5) * 2;
    const c = [COL.yellow, COL.coral, COL.white][i % 3], r = 7 + hash(i * 5.3) * 9, rot = t * (1 + hash(i)) * 2 + i;
    X.save(); X.translate(x, y); X.rotate(rot); X.globalAlpha = 0.5; X.fillStyle = c;
    if (i % 3 === 0) { X.beginPath(); X.arc(0, 0, r * 0.7, 0, TAU); X.fill(); }
    else if (i % 3 === 1) { X.beginPath(); X.moveTo(0, -r); X.lineTo(r, r); X.lineTo(-r, r); X.closePath(); X.fill(); }
    else X.fillRect(-r, -r * 0.3, r * 2, r * 0.6);
    X.restore();
  }
}

// ------------------------------------------------------------------ READY / STEADY? opener
function ready(t) {
  READY.forEach((ln, li) => ln.letters.forEach((Lt, i) => {
    const n = li * 5 + i;
    let y = ln.cy - Math.abs(Math.sin((t * 2 + n * 0.07) * PI)) * 22, x = Lt.cx, r = Math.sin(t * 6 + n) * 0.04, a = 1;
    const d = t - (0.5 + i * 0.015 + li * 0.03);
    if (d > 0) { y += 500 * d + 3000 * d * d; x += (i - 3) * 240 * d; r += (n % 2 ? 1 : -1) * d * 7; a = 1 - smooth(0.2, 0.4, d); }
    blit(Lt.s, x, y, r, 1, ln.sy, a);
  }));
}

// ------------------------------------------------------------------ WHOO / OSH: slam at 0.5, punched at 1.0
const T_PUNCH = 1.0;
function whoosh(t) {
  if (t < 0.5) return;
  const ix = pX(T_PUNCH) + 60, iy = pY(T_PUNCH);
  WH.forEach((ln, li) => ln.letters.forEach((Lt, i) => {
    const n = li * 4 + i, t0 = 0.5 + n * 0.018, k = t - t0; if (k < 0) return;
    const sc = slamScale(k, 2.6), rot0 = (1 - clamp(spring(k, 20, 6))) * (n % 2 ? 0.25 : -0.25);
    const drop = (1 - clamp(spring(k, 22, 7), -0.5, 1.5)) * -140;
    const near = Math.exp(-Math.pow(Math.hypot(Lt.cx - pX(t), (ln.cy - pY(t)) * 0.6) / 260, 2)) * smooth(0.75, 0.98, t);
    const ti = T_PUNCH + Math.hypot(Lt.cx - ix, ln.cy - iy) / 2600;
    if (t < ti) { blit(Lt.s, Lt.cx + near * 12, ln.cy + drop - near * 16 * (li ? -1 : 1), rot0 + near * 0.1, sc, sc * ln.sy); return; }
    const d = t - ti, side = Math.sign(Lt.cx - ix + 0.1);
    const cutY = 18 * Math.sin(n * 1.7), slope = 0.2 * (n % 2 ? 1 : -1);
    for (const half of [-1, 1]) {
      const vx = side * (260 + hash(n * 9 + half) * 420) + 200, vy = half * (420 + hash(n * 3 + half) * 300) + (li ? 200 : -200);
      const x = Lt.cx + vx * d, y = ln.cy + vy * d + 1700 * d * d * (half > 0 ? 1 : 0.6) + half * 10;
      const r = half * side * (2.5 + hash(n + half) * 3) * d, sca = 1 + d * 0.3 * half;
      X.save(); X.translate(x, y); X.rotate(r); X.scale(sca, sca * ln.sy);
      const w = Lt.s.c.width, hgt = Lt.s.c.height;
      X.beginPath();
      if (half < 0) { X.moveTo(-w, -hgt); X.lineTo(w, -hgt); } else { X.moveTo(-w, hgt); X.lineTo(w, hgt); }
      X.lineTo(w, cutY + slope * w); X.lineTo(-w, cutY - slope * w); X.closePath(); X.clip();
      X.globalAlpha = 1 - smooth(0.35, 0.7, d);
      X.drawImage(Lt.s.c, -Lt.s.ox, -Lt.s.oy); X.restore();
    }
  }));
  const d = t - T_PUNCH;
  if (d >= 0 && d < 0.7) {
    if (d < 0.14) { X.save(); X.globalAlpha = 1 - d / 0.14; X.fillStyle = COL.white; X.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r = (k % 2 ? 70 : 210) * (0.6 + d * 4); X.lineTo(ix + Math.cos(a) * r, iy + Math.sin(a) * r); } X.closePath(); X.fill(); X.restore(); }
    for (let k = 0; k < 22; k++) {
      const a = hash(k * 4.4) * TAU, sp = 500 + hash(k * 2.2) * 1000, x = ix + Math.cos(a) * sp * d, y = iy + Math.sin(a) * sp * d + 900 * d * d;
      X.save(); X.translate(x, y); X.rotate(d * 12 + k); X.globalAlpha = 1 - d / 0.7; X.fillStyle = k % 3 ? COL.white : COL.yellow;
      X.beginPath(); X.moveTo(0, -14); X.lineTo(12, 9); X.lineTo(-10, 7); X.closePath(); X.fill(); X.restore();
    }
  }
}

// ------------------------------------------------------------------ FLY: full-width rubber band dragged by the plane
const FLY_T = 1.5, FLY_SNAP = 2.5;
const HOOK0 = pX(FLY_T);
function flyCy(t) { // sits at 1000; the GO slam at 2.5 knocks it down to 1190 (with overshoot)
  return 1000 + 190 * clamp(spring(t - 2.56, 18, 6), -0.3, 1.3);
}
function hook(t) {
  if (t < FLY_SNAP) return { hx: pX(t), dy: clamp(pY(t) - 1000, -220, 220) * 0.8 };
  const d = t - FLY_SNAP, e = Math.exp(-d * 8) * Math.cos(d * 24);
  return { hx: HOOK0 + (pX(FLY_SNAP) - HOOK0) * e, dy: clamp(pY(FLY_SNAP) - 1000, -220, 220) * 0.8 * e };
}
function fly(t) {
  if (t < FLY_T) return;
  const k = t - FLY_T, sp = FLY.sp, cw = sp.c.width, ch = sp.c.height;
  const sc = slamScale(k, 2.2), cy = flyCy(t);
  const left = 540 - cw / 2, right = 540 + cw / 2;
  const { hx: hx0, dy } = hook(t);
  const rightD = right + 0.5 * Math.max(-60, hx0 - HOOK0);   // the far end gives a little too, so Y is not crushed
  const hx = clamp(hx0, left + 80, rightD - 120), h0s = HOOK0 - left;
  X.save(); X.translate(540, cy); X.scale(sc, sc); X.rotate((1 - clamp(spring(k, 20, 6))) * -0.15); X.translate(-540, -cy);
  const Ns = 640, top = cy - sp.oy * FLY.sy;
  const mapX = (sx) => (sx <= h0s ? left + sx * (hx - left) / h0s : hx + (sx - h0s) * (rightD - hx) / (cw - h0s));
  const bump = (sx) => { const u = sx <= h0s ? sx / h0s : (cw - sx) / (cw - h0s); return u * u * (3 - 2 * u); };
  for (let i = 0; i < Ns; i++) {
    const s0 = i / Ns * cw, s1 = (i + 1) / Ns * cw, x0 = mapX(s0), x1 = mapX(s1);
    const stretch = (x1 - x0) / (s1 - s0), thin = Math.pow(Math.max(0.3, stretch), -0.3);
    const hh = ch * FLY.sy * thin, yy = top + dy * bump((s0 + s1) / 2) + (ch * FLY.sy - hh) / 2;
    X.drawImage(sp.c, s0, 0, s1 - s0 + 0.6, ch, x0, yy, x1 - x0 + 0.8, hh);
  }
  X.restore();
  // snap twang
  const d = t - FLY_SNAP;
  if (d > 0 && d < 0.3) {
    X.strokeStyle = COL.white; X.lineWidth = 10 * (1 - d / 0.3); X.lineCap = 'round';
    const x0 = pX(FLY_SNAP) - 40, y0 = pY(FLY_SNAP);
    for (let j = 0; j < 7; j++) { const a = PI + (j - 3) * 0.35, r0 = 40 + d * 400; X.beginPath(); X.moveTo(x0 + Math.cos(a) * r0, y0 + Math.sin(a) * r0); X.lineTo(x0 + Math.cos(a) * (r0 + 60), y0 + Math.sin(a) * (r0 + 60)); X.stroke(); }
  }
}

// ------------------------------------------------------------------ GO: upright finish tape, bent then shoved off
const GO_T = 2.5, GO_X = 930, GO_HOME = [800, 1165];
const GO_HIT = (() => { for (let tt = GO_T; tt < 4; tt += 0.005) if (pX(tt) + 120 > GO_X - 70) return tt; return 9; })();
function go(t) {
  if (t < GO_T) return;
  const k = t - GO_T, sc = slamScale(k, 2.4), nose = pX(t) + 120, py = pY(t);
  [0, 1].forEach((i) => {
    const drop = (1 - clamp(spring(k - i * 0.05, 22, 7), -0.5, 1.5)) * -180;
    let x = GO_X, y = GO_HOME[i] + drop, rot = (1 - clamp(spring(k, 20, 6))) * (i ? 0.3 : -0.3);
    const push = Math.max(0, nose - (GO_X - 70));
    if (push > 0) {
      x = GO_X + push * (i ? 0.78 : 0.9) + push * push * 0.0018;
      const bend = clamp(push / 160);
      y = lerp(GO_HOME[i], py + (i ? 175 : -175), bend * 0.8) + drop;
      rot = (i ? -1 : 1) * 0.55 * bend + Math.sin(t * 30 + i) * 0.04;
    }
    const sq = push > 0 ? 1 - clamp(push / 400) * 0.25 : 1;
    blit(GO[i], x, y, rot, sc * sq, sc * 1.1 / sq);
  });
  const d = t - GO_HIT;
  if (d > 0 && d < 0.4) {
    X.fillStyle = COL.yellow; X.globalAlpha = 1 - d / 0.4;
    for (let j = 0; j < 10; j++) { const a = j / 10 * TAU, r = 40 + d * 420; X.beginPath(); X.arc(GO_X - 70 + Math.cos(a) * r * 0.5, pY(GO_HIT) + Math.sin(a) * r, 11 * (1 - d / 0.4) + 2, 0, TAU); X.fill(); }
    X.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ ZOOM!: slides in from the left on 3.5
function zoom(t) {
  if (t < 3.42) return;
  ZOOM.letters.forEach((Lt, i) => {
    const k = t - (3.5 + i * 0.03); if (k < -0.08) return;
    const arrive = clamp(spring(k, 24, 7), -0.4, 1.06);
    const x = lerp(-600, Lt.cx, arrive), sx = 1 + Math.max(0, 1 - arrive) * 1.2;
    if (k < 0.15) { X.fillStyle = 'rgba(255,250,240,0.6)'; for (let j = 0; j < 3; j++) X.fillRect(x - 420, ZOOM.cy - 80 + j * 80, 320 * (1 - Math.max(0, k) / 0.15), 12); }
    const a = clamp(lerp(0.2, 1, arrive), 0, 1.12);
    blit(Lt.s, x, ZOOM.cy + Math.sin(t * 14 + i) * 3, (1 - clamp(arrive)) * -0.15, sx * a, ZOOM.sy * a);
  });
}

// ------------------------------------------------------------------ speed streak + evenly spaced "zoom" words
function pathBack(t, dist) { // point on the path `dist` px of arc length behind the plane's centre (null if before t=0)
  let acc = 0, prev = plane(t);
  for (let tt = t - 0.01; tt >= 0; tt -= 0.01) {
    const q = plane(tt); acc += Math.hypot(q.x - prev.x, q.y - prev.y); prev = q;
    if (acc >= dist) return q;
  }
  return null;
}
function streak(t) {
  const pts = [];
  for (let dd = 95; dd <= 420; dd += 15) { const q = pathBack(t, dd); if (!q) break; pts.push(q); }
  if (pts.length < 2) return;
  const Lp = [], Rp = [];
  pts.forEach((q, i) => { const w = 16 * (1 - i / (pts.length - 1)) + 1, nx = -Math.sin(q.rot), ny = Math.cos(q.rot); Lp.push([q.x + nx * w, q.y + ny * w]); Rp.unshift([q.x - nx * w, q.y - ny * w]); });
  X.beginPath(); [...Lp, ...Rp].forEach(([x, y], i) => (i ? X.lineTo(x, y) : X.moveTo(x, y))); X.closePath();
  const g = X.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
  g.addColorStop(0, 'rgba(255,214,40,0.95)'); g.addColorStop(1, 'rgba(255,214,40,0)');
  X.fillStyle = g; X.fill();
  X.strokeStyle = 'rgba(255,255,255,0.8)'; X.lineWidth = 4; X.beginPath(); pts.slice(0, 10).forEach((q, i) => (i ? X.lineTo(q.x, q.y) : X.moveTo(q.x, q.y))); X.stroke();
}
function trail(t) {
  [470, 700, 930].forEach((dd, k) => {
    const q = pathBack(t, dd); if (!q) return;
    const s = 1 - k * 0.15, a = 1 - k * 0.25;
    blit(ZSMALL[k], q.x, q.y + Math.sin(t * 9 + k * 2) * 10, q.rot + Math.sin(t * 16 + k) * 0.06, s, s, a);
  });
}

// ------------------------------------------------------------------ the plane: white vector dart, hard shadow, ~240 px
function drawPlane(t) {
  const p = plane(t), roll = Math.sin(t * 7) * 0.03 * Math.sin(clamp(t / 4) * PI), sc = 240 / 224;
  X.save(); X.translate(p.x, p.y); X.rotate(p.rot + roll); X.scale(sc, sc);
  const parts = [
    [[[112, 0], [-108, 36], [-80, 6]], '#c9d3ff'],
    [[[112, 0], [-80, 6], [-94, 28]], '#97a6f2'],
    [[[112, 0], [-112, -40], [-80, 6]], COL.white],
  ];
  X.fillStyle = COL.shadow;
  for (const [pts] of parts) { X.beginPath(); pts.forEach(([x, y], j) => (j ? X.lineTo(x + 14, y + 18) : X.moveTo(x + 14, y + 18))); X.closePath(); X.fill(); }
  for (const [pts, c] of parts) { X.beginPath(); pts.forEach(([x, y], j) => (j ? X.lineTo(x, y) : X.moveTo(x, y))); X.closePath(); X.fillStyle = c; X.fill(); }
  X.strokeStyle = 'rgba(22,49,196,0.35)'; X.lineWidth = 3; X.beginPath(); X.moveTo(100, -2); X.lineTo(-92, -26); X.stroke();
  X.restore();
}

// ------------------------------------------------------------------ frame
function frame(t) {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1;
  background(t);
  const [sx, sy] = slamShake(t);
  X.save(); X.translate(sx, sy);
  ready(t); zoom(t); fly(t); go(t);
  if (t < T_PUNCH) whoosh(t);
  X.restore();
  streak(t); trail(t); drawPlane(t);
  if (t >= T_PUNCH) { X.save(); X.translate(sx, sy); whoosh(t); X.restore(); }
}
window.DUR = 4;
window.planePos = (t) => plane(t);
window.seek = (t) => { frame(clamp(+t, 0, 4)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
