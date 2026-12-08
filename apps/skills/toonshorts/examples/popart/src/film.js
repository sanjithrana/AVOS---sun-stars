'use strict';
// Timeline. Everything is a pure function of t (seconds, 0..10).
// 0-2 wide jam | 2-4 panel: face, breath in | 4-5 panel: thumb on horn | 5-8 blast | 8-10 empty road, sunglasses, drive off
const cvs = document.getElementById('c'), X = cvs.getContext('2d');
const HOR = 720, RICK = { x: 500, y: 1090, s: 0.85 }, T_BLAST = 5;
const HW = { hatch: 190, taxi: 200, jeep: 190, truck: 210, bus: 330, cow: 130 };
const JAM = [
  { id: 'truckF', type: 'truck', x: 36, y: 850, s: 0.62, o: { col: PAL.cream, col2: PAL.cyan, shade: PAL.orange }, to: [150, 650], d: 0.10, dur: 1.7, spin: -2.4 },
  { id: 'bus', type: 'bus', x: 352, y: 852, s: 0.64, o: { col: PAL.red }, to: [330, 540], d: 0.06, dur: 2.0, spin: 1.3 },
  { id: 'carF', type: 'hatch', x: 722, y: 850, s: 0.62, o: { col: PAL.pink, shade: PAL.red, rack: 4, seed: 1 }, to: [690, 500], d: 0.03, dur: 1.6, spin: 3 },
  { id: 'taxiF', type: 'taxi', x: 990, y: 850, s: 0.62, o: {}, to: [940, 640], d: 0.12, dur: 1.7, spin: 2.4 },
  { id: 'taxiM', type: 'taxi', x: 122, y: 1090, s: 0.85, o: {}, to: [200, 520], d: 0.05, dur: 1.8, spin: -2.8 },
  { id: 'rick', type: 'rick', x: RICK.x, y: RICK.y, s: RICK.s },
  { id: 'cow', type: 'cow', x: 815, y: 1092, s: 0.9, flip: 1, o: {}, to: [846, 500], d: 0.0, dur: 2.3, spin: 2.2 },
  { id: 'jeep', type: 'jeep', x: 1075, y: 1090, s: 0.85, o: { col: PAL.orange }, to: [960, 770], d: 0.1, dur: 1.5, spin: 3.4 },
  { id: 'truckN', type: 'truck', x: 214, y: 1374, s: 1.04, o: { col: PAL.cyan, col2: PAL.red }, to: [450, 480], d: 0.08, dur: 1.9, spin: -1.8 },
  { id: 'carN', type: 'hatch', x: 770, y: 1374, s: 1.08, o: { col: PAL.red, shade: PAL.navy, seed: 3 }, to: [600, 620], d: 0.07, dur: 1.7, spin: 2.6 },
];

function sky(horizon, drift = 0) {
  G.fill(rect(-300, -300, W + 600, horizon + 300), PAL.sky);
  G.dots(-60, 380, W + 60, horizon, 16, PAL.white, (x, y) => 0.9 * smooth(400, horizon - 40, y));
  skyCloud(250 - drift, horizon - 330, 0.9); skyCloud(860 - drift * 0.7, horizon - 290, 0.7);
}
function road(horizon, scroll, t) {
  G.fill(rect(-300, horizon, W + 600, H - horizon + 300), PAL.road);
  G.dots(-60, horizon, W + 60, H + 40, 17, '#f0a34a', (x, y) => 0.62 * smooth(horizon + 420, horizon + 20, y) + 0.8 * smooth(1500, 1960, y));
  G.shape(rect(-300, horizon - 6, W + 600, 30), PAL.cream, 5, 0.4);
  for (let i = -3; i < 24; i++) { const x = i * 64 - ((scroll % 128) + 128) % 128; G.fill(rect(x, horizon + 24, 64, 16), (i & 1) ? INK : PAL.yellow); }
  K.lineWidth = 4; K.strokeStyle = INK; K.stroke(rect(-300, horizon + 24, W + 600, 16));
  for (const [y, w] of [[1486, 150], [1710, 190]]) for (let i = -2; i < 8; i++) {
    const x = i * w * 1.9 - ((scroll * (y > 1600 ? 1.25 : 1)) % (w * 1.9) + w * 1.9) % (w * 1.9);
    G.shape(poly([[x + 10, y], [x + w + 10, y], [x + w, y + (y > 1600 ? 26 : 18)], [x, y + (y > 1600 ? 26 : 18)]]), PAL.white, 4.5, 0.5);
  }
  for (let i = 0; i < 4; i++) {
    const x = ((i * 610 + 180 - scroll) % 2400 + 2400) % 2400 - 400, y = [1590, 1800, 1560, 1840][i];
    if (i % 2) { G.shape(ell(x, y, 62, 18), PAL.grey, 4.5, 0.5); G.stroke(ell(x, y, 44, 11), 3); }
    else { G.brush([[x - 70, y], [x - 20, y + 10], [x + 10, y - 6], [x + 70, y + 8]], 5); G.brush([[x - 20, y + 10], [x - 34, y + 30]], 4, 1); }
  }
}
function heat(x, y, t, seed, h = 70, s = 1) {
  for (let k = 0; k < 3; k++) {
    const ph = (t * 0.6 + k / 3 + hash(seed + k)) % 1, yy = y - ph * h, pts = [];
    for (let i = 0; i < 5; i++) pts.push([x + (k - 1) * 22 * s + Math.sin(i * 1.7 + t * 6 + k * 2) * 7 * s, yy - i * 13 * s]);
    G.brush(pts, 5.5 * s * Math.sin(ph * PI), 0);
  }
}
function honkMarks(x, y, s, on) {
  if (on <= 0) return;
  for (let k = -1; k <= 1; k++) G.brush([[x + 8 * s, y + k * 9 * s], [x + (26 + on * 10) * s, y + k * 22 * s]], 5 * s, 1);
}
function exhaust(x, y, s, t, seed) {
  for (let k = 0; k < 2; k++) { const ph = (t * 1.1 + k / 2 + hash(seed)) % 1; puff(x - (14 + ph * 56) * s, y - ph * 34 * s, (5 + ph * 13) * s * (1 - ph * ph * 0.7), PAL.white, seed + k); }
}

// driver (profile) acting for the wide shots
function drv(t) {
  const d = { lid: 0.55 + 0.45 * blinkAt(t, 1.7, 0.3), brow: 2, tilt: 0.14 + Math.sin(t * 1.6) * 0.025, headY: 3, smile: -1.5, look: 0.4, hand: [116, -200 + Math.max(0, Math.sin(t * 14)) * -3] };
  if (t > 1.2 && t < 2.2) { const k = Math.sin(inv(1.2, 2.2, t) * PI); d.chest = k * 3; d.tilt += k * 0.06; }
  if (t >= 2.55) { const k = eBack(inv(2.55, 2.75, t)); d.lid = 0.5; d.brow = lerp(2, -4, k); d.tilt = lerp(0.14, 0, k); d.headY = 0; }
  if (t >= 2.95) { const k = eOut(inv(2.95, 3.7, t)); d.puff = k; d.tilt = -0.2 * k; d.chest = -7 * k; d.lid = 0.1; d.brow = -2 - 3 * k; if (t > 3.75) d.lid = 1; }
  if (t >= 4.0) { const up = eOut(inv(4.05, 4.5, t)), dn = eIn(inv(4.78, 4.86, t)); d.hand = [124, -206 - 44 * up * (1 - dn)]; }
  if (t >= T_BLAST) {
    const r = smooth(5.9, 6.5, t); d.puff = 1 - r; d.lid = r < 0.5 ? 1 : 0.05; d.tilt = lerp(-0.2, -0.3, r); d.chest = -7 * (1 - r); d.brow = lerp(-5, 3, r) * -1 + 0; d.brow = lerp(-5, -1, r);
    d.smile = lerp(-1.5, 3, r); d.look = 0.6; d.lookY = -r; d.hand = [124, -206];
  }
  return d;
}

// one jam vehicle on the ground (idle)
function jamIdle(it, t, i) {
  const sh = it.type === 'cow' ? 0 : Math.sin(t * 40 + i * 2.1) * 1.3 * it.s;
  G.tone(ell(it.x, it.y + 3, HW[it.type] * it.s, 13 * it.s), INK, 6, 0.5);
  if (it.type !== 'cow') exhaust(it.x - HW[it.type] * it.s, it.y - 40 * it.s, it.s, t, i * 3.3);
  G.save(); G.translate(it.x, it.y + sh); G.scale(it.flip ? -it.s : it.s, it.s); G.lw = 1 / Math.sqrt(it.s);
  VEH[it.type](Object.assign({ spin: 0, tail: Math.sin(t * 5), chew: Math.max(0, Math.sin(t * 9)), eye: 0 }, it.o));
  G.lw = 1; G.restore();
  if (it.type !== 'cow') honkMarks(it.x + (HW[it.type] + 4) * it.s, it.y - 80 * it.s, it.s, Math.sin(t * 7 + i * 1.9) > 0.55 ? 1 : 0);
}
function drawRick(x, y, s, rot, t, extra = {}) {
  G.tone(ell(x, y + 3, 205 * s, 13 * s), INK, 6, 0.5);
  G.save(); G.translate(x, y); G.rotate(rot); G.scale(s * (extra.sx || 1), s * (extra.sy || 1)); G.lw = extra.lw || 1 / Math.sqrt(s);
  rickshaw(Object.assign({ t, spin: 0, driver: drv(t) }, extra));
  G.lw = 1; G.restore();
}

function wideIdle(t) {
  const z = lerp(1, 1.06, smooth(0, 2.4, t));
  G.save(); G.translate(540, 980); G.scale(z); G.translate(-540, -980);
  sky(HOR); street(HOR, 70, 1, t); road(HOR, 0, t);
  heat(250, 640, t, 1, 80); heat(640, 690, t, 5, 70); heat(930, 700, t, 9, 60);
  JAM.forEach((it, i) => {
    if (it.type === 'rick') {
      exhaust(it.x - 200 * it.s, it.y - 60 * it.s, it.s, t, 2.2);
      drawRick(it.x, it.y + Math.sin(t * 36) * 1.4, it.s, 0, t, { hornPress: t > 4.86 ? 1 : 0 });
      if (t < 2.4) heat(it.x - 20, it.y - 300, t, 14, 60, 0.9);
      // bored sigh
      const sg = inv(1.25, 1.9, t); if (sg > 0 && sg < 1) puff(it.x + 96 + sg * 40, it.y - 236 - sg * 26, 6 + sg * 12, PAL.white, 3);
    } else jamIdle(it, t, i);
  });
  G.restore();
}

// ---- comic panel (tilted box with gutter + border)
function panel(q, k, inside) {
  const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
  const s = lerp(0.2, 1, eBack(k, 2.2));
  G.save(); G.translate(cx, cy); G.rotate((1 - eOut(k)) * -0.16); G.scale(s); G.translate(-cx, -cy);
  const p = poly(q);
  G.save(); G.translate(16, 22); G.fill(p, INK); K.lineWidth = 30; K.strokeStyle = INK; K.stroke(p); G.restore();
  G.stroke(p, 34, PAL.cream);
  G.save(); G.clip(p); G.translate(cx, cy); inside(); G.restore();
  G.stroke(p, 13);
  G.restore();
}
const BIG = rect(-900, -900, 1800, 1800);
function faceShot(t) {
  const narrow = eBack(inv(2.55, 2.72, t)), inh = inv(2.95, 3.72, t), hold = t >= 3.75 ? 1 : 0;
  // background changes on each beat
  if (t < 2.55) { G.fill(BIG, PAL.cyan); G.dots(-520, -540, 520, 540, 20, PAL.white, (x, y) => 0.85 * smooth(220, 640, Math.hypot(x, y * 0.9))); }
  else if (t < 2.95) { G.fill(BIG, PAL.yellow); G.dots(-520, -540, 520, 540, 20, PAL.orange, (x, y) => 0.9 * smooth(240, 620, Math.hypot(x, y * 0.9))); speedLines(0, -40, 26, 470, 1000, Math.floor(t * 12), INK, 0.016); }
  else {
    G.fill(BIG, PAL.red); rays(0, 60, 16, t * 0.5, PAL.yellow, 1400, 0.42);
    G.dots(-520, -540, 520, 540, 20, PAL.orange, (x, y) => 0.8 * smooth(300, 660, Math.hypot(x, y * 0.9)));
    // air being sucked in
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * TAU + hash(i) * 0.3, ph = ((t - 2.95) * (hold ? 0.6 : 1.9) + hash(i * 3.1)) % 1, r0 = lerp(760, 300, ph), r1 = r0 + 150 * (1 - ph * 0.5);
      G.fill(ribbon([[Math.cos(a) * r1, 180 + Math.sin(a) * r1], [Math.cos(a + 0.05) * r0, 180 + Math.sin(a + 0.05) * r0]], 16 * (1 - ph * 0.6), 1), i % 3 ? PAL.white : INK);
    }
  }
  const o = { lid: 0.5 + 0.5 * blinkAt(t, 3, 0.75), look: Math.sin((t - 2) * 5) * 0.8, brow: -0.06, browY: 8, mouth: 'flat', t };
  if (t >= 2.55) { o.lid = lerp(0.5, 0.56, narrow); o.low = 0.62 * narrow; o.brow = 0.3 * narrow; o.browY = 8 + 16 * narrow; o.look = 0; o.noBags = 1; }
  if (t >= 2.95) {
    const k = eOut(inh);
    o.puff = k * (1 + 0.04 * Math.sin(t * 30)); o.lid = lerp(0.56, 0.02, eOut(inv(2.95, 3.1, t))); o.low = 0; o.brow = lerp(0.3, -0.12, k); o.browY = lerp(24, -34, k);
    o.mouth = 'o'; o.mo = Math.sin(inh * PI) * 0.9 + 0.2; o.flare = k; o.chest = 46 * k; o.red = 0.75 * k; o.lookY = -0.4 * k;
  }
  if (hold) { o.squeeze = 1; o.puff = 1.06 + 0.035 * Math.sin(t * 70); o.red = 1; o.mouth = 'purse'; o.brow = 0.34; o.browY = 6; o.flare = 1; o.chest = 50; }
  const lift = t >= 2.95 ? eOut(inh) : 0, sh = hold ? Math.sin(t * 95) * 5 : 0;
  const push = lerp(0.9, 0.96, inv(2, 4, t)) * (1 + lift * 0.05);
  G.at(sh, 40 - lift * 34 + (t < 2.55 ? Math.sin(t * 2.4) * 5 : 0), (t < 2.55 ? 0.035 : 0) - lift * 0.02 + (hold ? Math.sin(t * 80) * 0.006 : 0), push, push, () => face(o));
  // marks: sweat while bored, anger cross when he decides, drops flying when holding
  if (t < 2.55) { const u = inv(2.05, 2.55, t); drop(262, -230 + u * 150, 1.9, 0.1); }
  if (t >= 2.6 && t < 3.3) { const k = eBack(inv(2.6, 2.72, t)); G.at(250, -330, 0.2, k * 1.1, k * 1.1, () => { for (let i = 0; i < 4; i++) G.at(0, 0, i * PI / 2, 1, 1, () => G.shape(ribbon([[16, 50], [16, 16], [50, 16]], 15, 3), PAL.red, 4, 0.4)); }); }
  if (hold) for (let i = 0; i < 5; i++) { const u = ((t - 3.75) * 2.2 + i * 0.21) % 1, a = -2.6 + i * 0.5 + (i > 2 ? 0.5 : 0); drop(Math.cos(a) * (330 + u * 150), -40 + Math.sin(a) * (330 + u * 150), 1.5 * (1 - u * 0.5), a + PI / 2); }
}
function hornShot(t) {
  const up = eBack(inv(4.06, 4.42, t), 1.4), dn = eIn(inv(4.76, 4.85, t));
  const sq = t < 4.84 ? 0 : eElastic(inv(4.84, 5.1, t)) * 1.0;
  G.fill(BIG, PAL.yellow); rays(64, 82, 14, 0.2 + t * 0.25, PAL.red, 1500, 0.45);
  G.dots(-520, -540, 520, 540, 20, PAL.orange, (x, y) => 0.85 * smooth(260, 640, Math.hypot(x - 64, y - 82)));
  if (t > 4.84) speedLines(64, 60, 30, 330, 1100, Math.floor(t * 24), INK, 0.02);
  const tr = (t > 4.42 && t < 4.78) ? Math.sin(t * 85) * 0.022 : 0;
  const ang = lerp(lerp(0.03, -0.78, up) + tr, 0.05 + Math.asin(clamp(118 * sq / 240, 0, 1)), dn);
  const zoom = 0.86 + 0.05 * inv(4, 5, t) + sq * 0.03;
  G.at(60, 60, -0.05, zoom, zoom, () => {
    hornHand({ thumb: ang, squash: sq });
    // anticipation arc over the lifted thumb
    if (up > 0.3 && dn < 1) for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 4; i++) { const a = -0.95 + i * 0.2 + k * 0.03, r = 270 + k * 34; pts.push([-214 + Math.cos(a) * r, -74 + Math.sin(a) * r]); } G.brush(pts, 9 - k * 2, dn > 0 ? 2 : 0); }
    if (sq > 0) {
      twinkle(26, -40 + 118 * sq, 90 * (1 - inv(4.9, 5.0, t) * 0.5), t * 9, PAL.white);
      for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.16, r0 = 70 + sq * 30, r1 = r0 + 130 + hash(i) * 80; G.fill(ribbon([[345 + Math.cos(a) * r0, -330 + Math.sin(a) * r0 * 0.8], [345 + Math.cos(a) * r1, -330 + Math.sin(a) * r1]], 22, 1), i % 2 ? PAL.white : INK); }
    }
  });
}

// ---- 5-8 s: the blast
function flyState(it, t) {
  const u = inv(T_BLAST + it.d, T_BLAST + it.d + it.dur, t), e = 1 - Math.pow(1 - u, 2.2);
  const hx = it.x, hy = it.y - 100 * it.s, ox = hx - (RICK.x + 60), oy = hy - (RICK.y - 160), ol = Math.hypot(ox, oy) || 1;
  const cx = hx + ox / ol * 240, cy = hy + oy / ol * 120 - 260;
  const x = (1 - e) * (1 - e) * hx + 2 * (1 - e) * e * cx + e * e * it.to[0], y = (1 - e) * (1 - e) * hy + 2 * (1 - e) * e * cy + e * e * it.to[1];
  const s = it.s * (lerp(1, 0.13, Math.pow(u, 1.25)) + 0.3 * Math.sin(clamp(u * 5) * PI) * (1 - u));
  return { u, x, y, s, rot: it.spin * TAU * e * 0.9 + (it.flip ? -0.2 : 0.2) * Math.sin(clamp(u * 6) * PI) };
}
function drawFlying(it, t, i) {
  const f = flyState(it, t);
  if (f.u <= 0) { jamIdle(it, T_BLAST, i); return; }
  if (f.u >= 1) { const v = (t - (T_BLAST + it.d + it.dur)) / 0.42; if (v < 1) twinkle(it.to[0], it.to[1], 46 * Math.sin(v * PI) + 4, v * 1.5, v < 0.5 ? PAL.white : PAL.yellow); return; }
  // speed trail
  const g = flyState(it, t - 0.09), dx = g.x - f.x, dy = g.y - f.y, dl = Math.hypot(dx, dy);
  if (dl > 12) for (let k = -1; k <= 1; k++) { const nx = -dy / dl * k * 46 * f.s / it.s * it.s, ny = dx / dl * k * 46 * f.s; G.fill(ribbon([[f.x + nx, f.y + ny], [f.x + nx + dx * 2.6, f.y + ny + dy * 2.6]], (20 - Math.abs(k) * 6) * f.s / it.s, 1), k ? PAL.white : PAL.cream); }
  G.save(); G.translate(f.x, f.y); G.rotate(f.rot); G.scale(it.flip ? -f.s : f.s, f.s); G.translate(0, 100); G.lw = clamp(1 / Math.sqrt(f.s), 1, 2.2);
  VEH[it.type](Object.assign({ spin: t * 20, scared: 1, leg: 1, eye: 1, tail: Math.sin(t * 20) }, it.o));
  G.lw = 1; G.restore();
}
function blast(t) {
  const u = t - T_BLAST, bx = RICK.x + 150, by = RICK.y - 190;
  const shake = Math.exp(-u * 3.2) * 20, shx = Math.sin(t * 91) * shake, shy = Math.cos(t * 77) * shake;
  const calm = smooth(6.5, 7.6, t);
  const pz = eInOut(inv(6.7, 8.0, t)), zz = (1.06 - 0.06 * eOut(inv(0, 0.5, u))) * (1 + 0.7 * pz);
  G.save(); G.translate(540 + shx, 980 + shy); G.scale(zz); G.translate(-lerp(540, RICK.x + 20, pz), -lerp(980, RICK.y - 130, pz));
  // starburst sky
  G.fill(rect(-300, -300, W + 600, HOR + 300), PAL.yellow);
  rays(bx, by, 20, u * 0.22, lerp3(PAL.red, PAL.orange, calm), 2600, 0.5);
  G.dots(-60, -60, W + 60, HOR, 18, PAL.red, (x, y) => (0.85 - 0.5 * calm) * smooth(300, 900, Math.hypot(x - bx, y - by)));
  if (calm > 0) { C.save(); C.globalAlpha = calm * 0.55; C.fillStyle = PAL.yellow; C.fillRect(-300, -300, W + 600, HOR + 300); C.restore(); }
  // black skyline
  const sk = new Path2D(); sk.moveTo(-300, HOR);
  for (let i = 0; i < 26; i++) { const x = -260 + i * 62, h = 26 + hash(i * 3.7) * 58; sk.lineTo(x, HOR - h); sk.lineTo(x + 62, HOR - h); }
  sk.lineTo(1400, HOR); sk.closePath(); G.fill(sk, INK);
  for (let i = 0; i < 26; i++) if (hash(i * 9.1) > 0.4) G.fill(rect(-240 + i * 62, HOR - 24 - hash(i * 3.7) * 20, 12, 12), PAL.yellow);
  road(HOR, 0, t);
  // shock rings on the ground
  for (let k = 0; k < 3; k++) { const v = inv(k * 0.16, k * 0.16 + 0.9, u); if (v > 0 && v < 1) { K.lineWidth = 22 * (1 - v); K.strokeStyle = INK; K.stroke(ell(RICK.x, RICK.y + 6, 120 + v * 900, 20 + v * 190)); G.stroke(ell(RICK.x, RICK.y + 6, 100 + v * 900, 14 + v * 190), 12 * (1 - v), PAL.white); } }
  // the sound shape
  const bk = u < 1.35 ? eBack(inv(0, 0.26, u), 2.4) : 1 - eIn(inv(1.35, 1.75, u));
  if (bk > 0.01 && u < 1.75) burst(bx, by, 470 * bk * (1 + 0.03 * Math.sin(t * 40)), t);
  const far = JAM.filter((it) => it.y < 900), mid = JAM.filter((it) => it.y >= 900 && it.y < 1200 && it.type !== 'rick'), near = JAM.filter((it) => it.y >= 1200);
  far.forEach((it, i) => drawFlying(it, t, i));
  // rickshaw: recoil then settle
  const rec = Math.exp(-u * 4) * Math.cos(u * 22);
  drawRick(RICK.x - 14 * Math.exp(-u * 3), RICK.y + Math.sin(t * 60) * 2.5 * Math.exp(-u * 1.5), RICK.s, -0.07 * rec, t, { hornPress: u < 1.3 ? 1 : 0, swing: 10 * rec, sy: 1 - 0.05 * rec });
  // horn rings in the air
  for (let k = 0; k < 4; k++) { const v = (u * 1.6 + k / 4) % 1; if (u < 1.5) { const p = new Path2D(); p.arc(bx - 20, by + 20, 60 + v * 240, -0.9, 0.5); K.lineWidth = 14 * (1 - v); K.strokeStyle = INK; K.stroke(p); } }
  mid.forEach((it, i) => drawFlying(it, t, i + 4));
  if (u > 0.06 && u < 1.6) { const k = u < 1.25 ? inv(0.06, 0.4, u) : 1 - inv(1.25, 1.6, u); G.at(bx - 10, by - 150, -0.1, 1.5, 1.5, () => word('BEEPX', k, t)); }
  near.forEach((it, i) => drawFlying(it, t, i + 8));
  // bits raining back
  const hb = inv(1.7, 2.35, u); if (hb > 0) { const land = 1250, yy = hb < 1 ? lerp(380, land, hb * hb) : land - Math.abs(Math.sin((u - 2.35) * 9)) * 70 * Math.exp(-(u - 2.35) * 3); hubcap(820 + (u - 1.7) * 60, yy, 26, u * 9 * (hb < 1 ? 1 : Math.exp(-(u - 2.35)))); }
  const sl = inv(2.0, 2.5, u); if (sl > 0) { const yy = sl < 1 ? lerp(380, 1330, sl * sl) : 1330 - Math.abs(Math.sin((u - 2.5) * 10)) * 30 * Math.exp(-(u - 2.5) * 4); slipper(250, yy, sl < 1 ? u * 12 : 0.1, 1.2); }
  // settling dust
  if (u > 0.2) for (let k = 0; k < 5; k++) { const v = inv(0.2 + k * 0.05, 2.2 + k * 0.1, u); if (v < 1) puff([120, 330, 760, 960, 420][k] + (k % 2 ? 1 : -1) * v * 60, [900, 1380, 1400, 1120, 1160][k] - v * 60, (30 + k * 5) * Math.sin(Math.pow(v, 0.5) * PI), PAL.cream, k); }
  G.restore();
  if (u < 0.5) speedLines(bx, by, 44, 560, 1500, Math.floor(t * 15), INK, 0.011, 0.35);
  if (u < 0.1) { C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.globalAlpha = 0.9 * (1 - u / 0.1); C.fillStyle = PAL.white; C.fillRect(0, 0, W, H); C.restore(); }
}
function lerp3(a, b, t) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const ch = (s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t)); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; }

// ---- 8-10 s: empty road, sunglasses, putter off
function finale(t) {
  const u = t - 8, go = Math.max(0, u - 0.82), scroll = 400 * go * go, hz = 1010;
  const close = 1 - eInOut(inv(0.78, 1.25, u)), punch = (1 + 0.16 * (1 - eOut(inv(0, 0.24, u)))) * (1 + 0.38 * close);
  G.save(); G.translate(540, lerp(1050, 960, close)); G.scale(punch); G.translate(-lerp(540, 560, close), -lerp(1050, 900, close));
  sky(hz, scroll * 0.05);
  // parachutes far in the sky
  G.at(965 - u * 42, 640 + u * 22, Math.sin(t * 2.2) * 0.14, 0.5, 0.5, () => { parachute(0, PAL.red); G.at(0, 186, 0, -1, 1, () => { G.lw = 1.5; cow({ leg: 0.25, eye: 0, tail: Math.sin(t * 4), chew: Math.max(0, Math.sin(t * 9)) }); G.lw = 1; }); });
  G.at(200 - u * 8, 600 + u * 20, Math.sin(t * 2.6 + 1) * 0.16, 0.24, 0.24, () => { parachute(0, PAL.yellow); G.at(0, 186, 0, 1, 1, () => { G.lw = 2; carHatch({ col: PAL.pink, shade: PAL.red, spin: 0, seed: 1 }); G.lw = 1; }); });
  G.lw = 0.9; street(hz, 420 + scroll * 0.32, 1.22, t); G.lw = 1;
  road(hz, scroll, t);
  hubcap(900 - scroll, 1500, 30, 0.4); slipper(1500 - scroll, 1560, 0.2, 1.5);
  if (go > 0.15) for (let i = 0; i < 9; i++) { const x = (((i * 331 - t * 1900) % 1700) + 1700) % 1700 - 300, y = [1085, 1140, 1560, 1650, 1245, 1470, 1780, 1110, 1610][i]; G.brush([[x, y], [x + 190 + i * 16, y]], 7 * Math.min(1, go * 2), 0, i % 3 ? PAL.white : INK); }
  // driver acting
  const d = { lid: 0.08 + blinkAt(u, 9, 8.9), brow: -1, smile: 3, tilt: -0.22, look: 0.6, lookY: -0.8, hand: [124, -206] };
  const dn = eInOut(inv(0.16, 0.3, u)), upk = eBack(inv(0.3, 0.52, u), 1.3), back = eInOut(inv(0.64, 0.84, u));
  d.tilt = lerp(-0.22, 0, eInOut(inv(0.2, 0.45, u))) + 0.1 * Math.sin(inv(0.5, 0.75, u) * PI) - 0.04 * smooth(0.85, 1.1, u);
  d.lookY = lerp(-0.8, 0, inv(0.2, 0.4, u));
  let hx = lerp(124, 132, dn), hy = lerp(-206, -168, dn);
  if (u >= 0.3) { hx = lerp(132, 86, upk); hy = lerp(-168, -238, upk); d.held = u < 0.52 ? 1 : 0; d.heldRot = lerp(0.9, 0, upk); }
  if (u >= 0.52) d.glasses = 1;
  if (u >= 0.64) { hx = lerp(86, 124, back); hy = lerp(-238, -206, back); }
  d.hand = [hx, hy];
  d.smile = u > 0.52 ? 4.5 : 2.5;
  // rickshaw
  const s = 2.1, rx = 430 + 80 * smooth(0.82, 2, u), ry = 1408;
  const putter = go > 0 ? Math.abs(Math.sin(t * 26)) * -7 * Math.min(1, go * 3) : Math.sin(t * 36) * 1.5;
  const lean = -0.05 * Math.sin(inv(0.82, 1.5, u) * PI) - 0.012 * (go > 0 ? 1 : 0);
  if (go > 0) for (let k = 0; k < 5; k++) { const v = ((t * 3.4 + k / 5) % 1); puff(rx - 215 * s - v * 330 * Math.min(1, go * 2 + 0.3), ry - 66 * s - v * 70 - Math.sin(v * 9 + k) * 10, (12 + v * 40) * (1 - v * v * 0.6), PAL.white, k); }
  else exhaust(rx - 215 * s, ry - 60 * s, s * 0.9, t, 2.2);
  G.tone(ell(rx, ry + 6, 210 * s, 24), INK, 8, 0.5);
  G.save(); G.translate(rx, ry + putter); G.rotate(lean); G.scale(s); G.lw = 0.64;
  rickshaw({ t, spin: go > 0 ? scroll / 70 : 0, driver: d, swing: go > 0 ? -6 - Math.sin(t * 13) * 3 : 0 });
  G.lw = 1; G.restore();
  // glint on the glasses
  const gl = inv(0.52, 0.9, u);
  if (gl > 0 && gl < 1) { const gx = rx + (46 + 44) * s, gy = ry + putter + (-262 - 24) * s; twinkle(gx, gy, 62 * Math.sin(gl * PI), gl * 2.2, PAL.white); twinkle(gx + 70, gy - 60, 30 * Math.sin(clamp(gl * 1.4) * PI), -gl * 3, PAL.yellow); }
  G.restore();
}

function frame(t) {
  G.begin();
  if (t < T_BLAST) {
    wideIdle(t);
    if (t >= 2) {
      const k1 = inv(2.0, 2.2, t);
      G.wash(PAL.navy, 0.5 * eOut(k1));
      C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.globalAlpha = eOut(k1); C.fillStyle = pat(PAL.navy, 9, 0.5); C.fillRect(0, 0, W, H); C.restore();
      panel([[64, 480], [1016, 452], [1026, 1452], [54, 1480]], k1, () => faceShot(t));
      if (t >= 4) panel([[92, 520], [1040, 492], [1008, 1486], [44, 1440]], inv(4.0, 4.16, t), () => hornShot(t));
      if (t > 4.9) { const f = inv(4.9, 5.0, t); C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.globalAlpha = f * f; C.fillStyle = PAL.white; C.fillRect(0, 0, W, H); C.restore(); }
    }
  } else if (t < 8) blast(t);
  else finale(t);
  present(X, 3, 2);
}
window.DUR = 10;
window.seek = (t) => { frame(clamp(+t, 0, 9.9999)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
