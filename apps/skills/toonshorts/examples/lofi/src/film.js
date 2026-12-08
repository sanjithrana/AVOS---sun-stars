'use strict';
// Retro anime lo-fi, 4 s: night rooftops, a cat on a water tank watches a paper plane cross the moon. VHS finish.
const V = document.getElementById('c').getContext('2d');
const cS = mk(), S = cS.getContext('2d');             // the painted scene
const cB = mk(), B = cB.getContext('2d');             // after tape colour treatment
const cQ = mk(270, 480), Q = cQ.getContext('2d');     // quarter-size bloom buffer
const cX = mk(120, H), X = cX.getContext('2d');       // squeezed copy = smeared chroma
const cL = mk(432, H), LQ = cL.getContext('2d');      // slightly squeezed copy = soft luma
const cCat = mk(560, 760), CT = cCat.getContext('2d');
S.lineJoin = 'round'; S.lineCap = 'round';

// pre-made: glow sprites, grain tiles, scan lines
const GLOW = {};
for (const c of [PAL.amber, PAL.hot, PAL.teal, PAL.mag]) { const g = mk(64, 64), x = g.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, rgba(c, 0.55)); r.addColorStop(0.4, rgba(c, 0.18)); r.addColorStop(1, rgba(c, 0)); x.fillStyle = r; x.fillRect(0, 0, 64, 64); GLOW[c] = g; }
const GRAIN = [];
for (let k = 0; k < 4; k++) { const g = mk(640, 1100), x = g.getContext('2d'), im = x.createImageData(640, 1100), R = rng(900 + k); for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (R() - 0.5) * 150; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); GRAIN.push(g); }
const cScan = mk(8, H); { const x = cScan.getContext('2d'); x.fillStyle = 'rgba(6,2,30,1)'; for (let y = 0; y < H; y += 4) x.fillRect(0, y, 8, 1.6); }
const SEQ_W = WINS.filter((w) => w.mode === 2), ON_W = WINS.filter((w) => w.mode === 1);

function drawWindows(L, ox, t) {
  S.save(); S.translate(ox, 0);
  const one = (w, k) => {
    if (k <= 0) return;
    S.globalAlpha = Math.min(1, k); S.fillStyle = w.col; S.fillRect(w.x, w.y, w.w, w.h);
    if (w.big) {   // big near windows: curtain + sill shadow, painted
      S.fillStyle = 'rgba(120,40,60,0.35)'; S.fillRect(w.x, w.y, w.w * 0.3, w.h); S.fillStyle = 'rgba(255,255,255,0.25)'; S.fillRect(w.x + w.w * 0.3, w.y, w.w * 0.7, w.h * 0.12);
      S.fillStyle = 'rgba(20,10,50,0.8)'; S.fillRect(w.x + w.w * 0.48, w.y, 3, w.h); S.fillRect(w.x, w.y + w.h * 0.5, w.w, 3);
    }
    S.globalCompositeOperation = 'lighter'; S.globalAlpha = Math.min(1, k) * 0.9;
    const gs = Math.max(w.w, w.h) * (w.big ? 2.4 : 3.6) * (k > 1 ? k : 1); S.drawImage(GLOW[w.col], w.x + w.w / 2 - gs / 2, w.y + w.h / 2 - gs / 2, gs, gs);
    S.globalCompositeOperation = 'source-over';
  };
  for (const w of ON_W) if (w.L === L) one(w, 0.86 + 0.14 * Math.sin(t * 3 + w.ph * 40) - (w.ph > 0.93 ? 0.5 * (Math.floor(t * 9 + w.ph * 50) % 3 === 0) : 0));
  for (const w of SEQ_W) if (w.L === L) { const a = t - w.tOn; if (a > 0) one(w, a < 0.07 ? 0.5 : a < 0.3 ? 1.9 - a * 3 : 1); }
  S.restore(); S.globalAlpha = 1;
}

// neon: abstract glyphs, never letters
function glyph(k, s) {
  S.beginPath();
  if (k === 0) S.arc(0, 0, s, 0, TAU);
  else if (k === 1) { S.moveTo(-s, s); S.lineTo(0, -s); S.lineTo(s, s); S.closePath(); }
  else if (k === 2) { S.moveTo(-s, -s * 0.6); S.lineTo(s, -s * 0.6); S.moveTo(-s, 0); S.lineTo(s, 0); S.moveTo(-s, s * 0.6); S.lineTo(s * 0.3, s * 0.6); }
  else if (k === 3) { S.moveTo(-s, -s); S.lineTo(s, -s); S.lineTo(-s, s); S.lineTo(s, s); }
  else if (k === 4) { S.moveTo(0, -s); S.lineTo(0, s); S.moveTo(-s, 0); S.lineTo(s, 0); S.moveTo(-s * 0.6, -s * 0.6); S.arc(0, 0, s * 0.85, -PI * 0.75, -PI * 0.25); }
  else { S.rect(-s, -s, s * 2, s * 2); S.moveTo(-s, s); S.lineTo(s, -s); }
}
function neon(list, col, I) {
  for (let pass = 0; pass < 2; pass++) {
    S.save();
    if (I > 0.15) { S.shadowColor = col; S.shadowBlur = pass ? 8 : 34; S.strokeStyle = pass ? mixc(col, '#ffffff', 0.7 * I) : col; S.globalAlpha = pass ? 1 : 0.95 * I; S.lineWidth = pass ? 3.5 : 8; }
    else { S.strokeStyle = mixc(col, '#150f3c', 0.72); S.lineWidth = 5; if (pass) { S.restore(); continue; } }
    for (const g of list) { S.save(); S.translate(g[0], g[1]); glyph(g[2], g[3]); S.stroke(); S.restore(); }
    S.restore();
  }
}
function flick(t) {  // the magenta sign: buzzes, drops out twice, catches again
  if (t > 1.5 && t < 1.62) return 0.08; if (t > 1.7 && t < 1.76) return 0.1; if (t > 1.9 && t < 2.2) return h2(Math.floor(t * 30), 3) > 0.45 ? 1 : 0.1;
  if (t > 3.2 && t < 3.3) return 0.1;
  return 0.9 + 0.1 * Math.sin(t * 40);
}

// ---- the cat (drawn on 2s): back view, head turns to follow the plane
const CAT = { x: 262, y: 1338 };
function catShape(c, o, dx, dy, col) {
  const bx = 280 + dx, by = 560 + dy; c.fillStyle = col; c.strokeStyle = col;
  // tail hangs down the side of the tank, tip swings
  c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx + 84, by - 26);
  c.bezierCurveTo(bx + 170, by - 10, bx + 150 + o.sway * 22, by + 80, bx + 176 + o.sway * 46, by + 132);
  c.stroke(); c.lineWidth = 19; c.beginPath(); c.moveTo(bx + 176 + o.sway * 46, by + 132); c.quadraticCurveTo(bx + 200 + o.sway * 70, by + 176, bx + 226 + o.sway * 86 + o.tip * 14, by + 150 - o.tip * 10); c.stroke();
  // body (pear) + haunches
  c.beginPath(); c.moveTo(bx - 112, by); c.bezierCurveTo(bx - 140, by - 100, bx - 86, by - 196 - o.breath, bx - 50, by - 222 - o.breath);
  c.lineTo(bx + 50, by - 222 - o.breath); c.bezierCurveTo(bx + 86, by - 196 - o.breath, bx + 140, by - 100, bx + 112, by); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(bx - 84, by - 36, 56, 48, 0, 0, TAU); c.ellipse(bx + 84, by - 36, 56, 48, 0, 0, TAU); c.fill();
  // head
  const hx = bx + o.yaw * 20, hy = by - 268 - o.pitch * 12 - o.breath;
  c.beginPath(); c.ellipse(hx, hy, 84, 68, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(hx - 82, hy + 8); c.lineTo(hx - 100, hy + 34); c.lineTo(hx - 62, hy + 44); c.moveTo(hx + 82, hy + 8); c.lineTo(hx + 100, hy + 34); c.lineTo(hx + 62, hy + 44); c.fill();
  // ears
  for (const s of [-1, 1]) {
    const tw = (s === 1 ? o.twR : o.twL), ex = hx + s * 48 - o.yaw * 12, hw = 30 * (1 - 0.3 * s * o.yaw);
    const tx = ex + s * 14 - o.yaw * 14 + tw * s * 22, ty = hy - 122 + o.pitch * 14 + Math.abs(tw) * 12;
    c.beginPath(); c.moveTo(ex - hw, hy - 44); c.quadraticCurveTo(ex - hw * 0.4 + (tx - ex) * 0.5, hy - 96, tx, ty); c.quadraticCurveTo(ex + hw * 0.5 + (tx - ex) * 0.4, hy - 92, ex + hw, hy - 40); c.closePath(); c.fill();
  }
  // muzzle shows when the head turns into profile
  const m = clamp((Math.abs(o.yaw) - 0.3) / 0.7), sg = Math.sign(o.yaw);
  if (m > 0) {
    c.beginPath(); c.ellipse(hx + sg * (66 + m * 24), hy + 18 - o.pitch * 10, 14 + m * 22, 22, sg * -0.3 * o.pitch, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(hx + sg * 40, hy - 40); c.lineTo(hx + sg * (88 + m * 26), hy + 6 - o.pitch * 12); c.lineTo(hx + sg * 50, hy + 30); c.fill();
  }
  return { hx, hy, m, sg };
}
function drawCat(t, ox) {
  const tc = Math.floor(t * 12 + 1e-6) / 12, p = planeAt(tc);
  const dxp = p[0] - CAT.x;
  const o = {
    yaw: clamp(dxp / 300, -1, 1), pitch: Math.exp(-Math.pow(dxp / 280, 2)),
    sway: Math.sin(tc * 2.6 + 0.4), tip: Math.sin(tc * 5.2), breath: 2.5 * Math.sin(tc * 2.1),
    twL: (tc > 0.24 && tc < 0.42) ? 1 : 0, twR: ((tc > 2.9 && tc < 3.08) || (tc > 3.4 && tc < 3.5)) ? 1 : 0,
  };
  CT.setTransform(1, 0, 0, 1, 0, 0); CT.clearRect(0, 0, 560, 760); CT.globalCompositeOperation = 'source-over';
  const hd = catShape(CT, o, 0, 0, '#d8fff4');                       // moon rim colour
  CT.globalCompositeOperation = 'source-atop';
  catShape(CT, o, -9, 8, '#0d0926');                                 // the dark body, shifted: leaves the rim
  CT.fillStyle = vgrad(CT, 300, 600, [[0, 'rgba(60,50,130,0)'], [1, 'rgba(70,56,140,0.5)']]); CT.fillRect(0, 300, 560, 300);
  // eye + whiskers when in profile
  if (hd.m > 0.25) {
    const ex = hd.hx + hd.sg * (46 + hd.m * 10), ey = hd.hy - 6 - o.pitch * 8, blink = (tc > 2.5 && tc < 2.6) ? 0.15 : 1;
    CT.save(); CT.shadowColor = '#ffd27a'; CT.shadowBlur = 14; CT.fillStyle = '#ffe08a'; CT.beginPath(); CT.ellipse(ex, ey, 10 * hd.m + 3, 13 * blink, hd.sg * 0.3, 0, TAU); CT.fill(); CT.restore();
    CT.fillStyle = '#0d0926'; CT.beginPath(); CT.ellipse(ex + hd.sg * 3, ey, 3.2, 11 * blink, hd.sg * 0.3, 0, TAU); CT.fill();
    CT.globalCompositeOperation = 'source-over'; CT.strokeStyle = 'rgba(200,240,232,0.8)'; CT.lineWidth = 2;
    for (let i = -1; i <= 1; i++) { CT.beginPath(); CT.moveTo(hd.hx + hd.sg * (80 + hd.m * 22), hd.hy + 24 - o.pitch * 10 + i * 4); CT.lineTo(hd.hx + hd.sg * (128 + hd.m * 30), hd.hy + 20 - o.pitch * 14 + i * 14); CT.stroke(); }
  }
  // soft shadow on the lid, then the cat
  S.fillStyle = 'rgba(6,3,26,0.55)'; S.beginPath(); S.ellipse(CAT.x + ox - 6, CAT.y + 4, 150, 16, 0, 0, TAU); S.fill();
  S.drawImage(cCat, CAT.x + ox - 280, CAT.y - 560);
}

function drawPlane(t) {
  const [x, y] = planeAt(t), rot = planeRot(t) + 0.03 * Math.sin(t * 9);
  // faint trail from both wing tips
  S.save(); S.lineCap = 'round';
  for (let k = 1; k < 20; k++) {
    const t0 = t - 0.12 - k * 0.03, a = planeAt(t0), b = planeAt(t0 + 0.022), al = 0.34 * (1 - k / 20);
    S.strokeStyle = `rgba(248,239,214,${al})`; S.lineWidth = 3.4 - k * 0.1;
    S.beginPath(); S.moveTo(a[0], a[1] - 18); S.lineTo(b[0], b[1] - 18); S.moveTo(a[0] + 6, a[1] + 16); S.lineTo(b[0] + 6, b[1] + 16); S.stroke();
  }
  S.restore();
  S.save(); S.translate(x, y); S.rotate(rot); S.scale(1.08, 1.08); S.lineJoin = 'round';
  const top = [[-100, -40], [100, 6], [-66, 2]], keel = [[-66, 2], [100, 6], [-82, 36]], back = [[-100, -40], [-66, 2], [-98, -12]], low = [[-66, 2], [100, 6], [-104, 14]];
  const P = (A) => { S.beginPath(); S.moveTo(A[0][0], A[0][1]); for (let i = 1; i < A.length; i++) S.lineTo(A[i][0], A[i][1]); S.closePath(); };
  S.save(); S.shadowColor = 'rgba(16,8,60,0.75)'; S.shadowBlur = 18; S.fillStyle = '#1a1248'; P([[-104, -44], [106, 6], [-86, 40]]); S.fill(); S.restore();
  P(low); S.fillStyle = '#d9c8b0'; S.fill();
  P(keel); S.fillStyle = '#8f86c0'; S.fill();
  P(back); S.fillStyle = '#b9a7c4'; S.fill();
  P(top); S.fillStyle = PAL.cream; S.fill();
  S.strokeStyle = '#1a1248'; S.lineWidth = 3; for (const A of [low, keel, back, top]) { P(A); S.stroke(); }
  S.strokeStyle = '#ffcf8a'; S.lineWidth = 3.2; S.beginPath(); S.moveTo(-96, -37); S.lineTo(96, 4.5); S.stroke();   // warm rim
  S.strokeStyle = 'rgba(255,255,255,0.8)'; S.lineWidth = 1.6; S.beginPath(); S.moveTo(-60, 1); S.lineTo(92, 5.5); S.stroke();
  S.restore();
}

function laundry(t, ox) {
  S.save(); S.translate(ox, 0);
  const A = [446, 1392], Bp = [1012, 1340], sag = 46, pt = (u) => [lerp(A[0], Bp[0], u), lerp(A[1], Bp[1], u) + sag * 4 * u * (1 - u) + 3 * Math.sin(t * 3 + u * 7)];
  S.strokeStyle = '#0d0926'; S.lineWidth = 3; S.beginPath(); for (let i = 0; i <= 20; i++) { const p = pt(i / 20); i ? S.lineTo(p[0], p[1]) : S.moveTo(p[0], p[1]); } S.stroke();
  const items = [[0.16, 62, 84, '#8a4a86', 0], [0.36, 78, 70, '#d9cfc0', 1], [0.6, 54, 96, '#2f8a92', 0], [0.8, 70, 60, '#c98a52', 1]];
  for (const it of items) {
    const p = pt(it[0]), sw = 0.08 * Math.sin(t * 2.6 + it[0] * 9) + 0.05 * Math.sin(t * 5.3 + it[0] * 4), w = it[1], h = it[2];
    S.save(); S.translate(p[0], p[1]); S.transform(1, 0, sw * 1.6, 1, 0, 0);
    S.fillStyle = mixc(it[3], '#141040', 0.45);
    S.beginPath();
    if (it[4]) { S.moveTo(-w / 2, 0); S.lineTo(w / 2, 0); S.lineTo(w / 2 + 4 * Math.sin(t * 4), h); S.lineTo(-w / 2, h - 4); }
    else { S.moveTo(-w / 2 - 16, 4); S.lineTo(-w / 4, 0); S.lineTo(w / 4, 0); S.lineTo(w / 2 + 16, 4); S.lineTo(w / 2 + 12, 28); S.lineTo(w / 2, 24); S.lineTo(w / 2 + 3 * Math.sin(t * 4), h); S.lineTo(-w / 2, h); S.lineTo(-w / 2, 24); S.lineTo(-w / 2 - 12, 28); }
    S.closePath(); S.fill();
    S.fillStyle = rgba('#bfeee6', 0.5); S.fillRect(-w / 2, 0, w, 3);
    S.fillStyle = 'rgba(8,4,40,0.3)'; S.fillRect(-w / 2, h * 0.45, w, h * 0.12);
    S.restore();
  }
  S.restore();
}
function steam(t, ox) {
  S.save(); S.translate(ox, 0);
  for (let i = 0; i < 14; i++) {
    const u = ((t * 0.34 + i / 14) % 1), x = 571 + Math.sin(u * 5 + i * 2.1 + t * 0.8) * (10 + 50 * u) + 34 * u * u, y = 1420 - u * 300, r = 20 + 70 * u, a = 0.2 * Math.sin(PI * Math.min(1, u * 1.15));
    const g = S.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(214,214,240,${a})`); g.addColorStop(1, 'rgba(214,214,240,0)'); S.fillStyle = g; S.fillRect(x - r, y - r, r * 2, r * 2);
  }
  S.restore();
}
function rain(t) {
  S.save(); S.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const sp = 1500 + 900 * h2(i, 1), len = 38 + 60 * h2(i, 2), x0 = h2(i, 3) * 1400 - 100, y0 = ((h2(i, 4) * 2400 + t * sp) % 2400) - 240;
    const x = x0 - y0 * 0.11; S.strokeStyle = `rgba(200,232,245,${0.12 + 0.2 * h2(i, 5)})`; S.lineWidth = 1.8 + h2(i, 6) * 1.6;
    S.beginPath(); S.moveTo(x, y0); S.lineTo(x - len * 0.11, y0 + len); S.stroke();
  }
  // splashes on the tank lid and the parapet
  for (let i = 0; i < 26; i++) {
    const per = 0.5 + h2(i, 9) * 0.5, u = ((t + h2(i, 8) * 3) % per) / per; if (u > 0.5) continue;
    const onLid = i < 8, x = onLid ? 110 + h2(i, 10) * 300 : h2(i, 10) * 1080, y = onLid ? 1332 + h2(i, 11) * 16 : 1548 - (x / 1080) * 30 + h2(i, 11) * 8, k = u / 0.5;
    S.strokeStyle = `rgba(210,240,240,${0.6 * (1 - k)})`; S.lineWidth = 1.8; S.beginPath(); S.ellipse(x, y, 4 + 14 * k, 1.5 + 4 * k, 0, PI, TAU); S.stroke();
  }
  S.restore();
}

function frame(t) {
  const f = Math.round(t * 30), cam = (t / 4 - 0.5) * 2;    // -1 .. 1 slow drift to the right
  const off = (d) => -cam * d;
  S.setTransform(1, 0, 0, 1, 0, 0); S.globalAlpha = 1; S.globalCompositeOperation = 'source-over';
  S.drawImage(L_SKY.c, -MX + off(5), 0);
  // moon breathing glow
  S.globalCompositeOperation = 'lighter'; { const mx = MOON.x + off(5), g = S.createRadialGradient(mx, MOON.y, MOON.r * 0.6, mx, MOON.y, MOON.r * 1.7); const a = 0.035 + 0.025 * Math.sin(t * 1.7); g.addColorStop(0, `rgba(200,240,225,${a})`); g.addColorStop(1, 'rgba(200,240,225,0)'); S.fillStyle = g; S.fillRect(0, 300, W, 1100); }
  S.globalCompositeOperation = 'source-over';
  S.drawImage(L_FAR.c, -MX + off(12), 0); drawWindows(0, off(12), t);
  S.drawImage(L_MID.c, -MX + off(26), 0); drawWindows(1, off(26), t);
  // neon signs on the mid layer
  S.save(); S.translate(off(26), 0);
  neon([[921, 1158, 0, 20], [921, 1220, 1, 20], [921, 1282, 3, 18], [921, 1342, 2, 20]], PAL.neonM, flick(t));
  neon([[636, 1127, 4, 18], [691, 1127, 5, 16], [746, 1127, 1, 18]], PAL.cyan, 0.92 + 0.08 * Math.sin(t * 31));
  neon([[150, 1356, 0, 14], [150, 1356, 4, 6]], '#ffb347', 0.9);
  S.restore();
  S.drawImage(L_NR.c, -MX + off(38), 0); drawWindows(2, off(38), t);
  S.drawImage(L_ROOF.c, -MX + off(52), 0);
  // the flickering sign's glow on the wet roof
  S.globalCompositeOperation = 'lighter'; { const I = flick(t), gx = 921 + off(40); S.fillStyle = vgrad(S, 1570, 1800, [[0, rgba(PAL.neonM, 0.3 * I)], [1, rgba(PAL.neonM, 0)]]); S.fillRect(gx - 34, 1570, 68, 230); }
  S.globalCompositeOperation = 'source-over';
  laundry(t, off(52)); steam(t, off(52));
  S.drawImage(L_TANK.c, -MX + off(64), 0);
  drawCat(t, off(64));
  drawPlane(t);
  rain(t);
  post(t, f);
}

// ---- VHS finish
function post(t, f) {
  // bloom: quarter size, crushed, blurred, added back
  Q.globalCompositeOperation = 'source-over'; Q.filter = 'brightness(0.62) contrast(2.6) blur(4px)'; Q.drawImage(cS, 0, 0, 270, 480); Q.filter = 'none';
  S.globalCompositeOperation = 'lighter'; S.globalAlpha = 0.34; S.drawImage(cQ, 0, 0, W, H); S.globalAlpha = 1; S.globalCompositeOperation = 'source-over';
  // soft luma (slight horizontal squeeze) + smeared, delayed chroma
  LQ.drawImage(cS, 0, 0, 432, H); X.drawImage(cS, 0, 0, 120, H);
  B.globalCompositeOperation = 'source-over'; B.globalAlpha = 1; B.imageSmoothingQuality = 'high';
  B.drawImage(cL, 0, 0, W, H); B.globalAlpha = 0.45; B.drawImage(cS, 0, 0); B.globalAlpha = 1;
  B.globalCompositeOperation = 'color'; B.drawImage(cX, 7, 0, W, H);
  B.globalCompositeOperation = 'lighter'; B.globalAlpha = 0.07; B.drawImage(cL, -9, 0, W, H);         // faint ghost
  B.globalAlpha = 1; B.globalCompositeOperation = 'screen'; B.fillStyle = 'rgba(44,22,70,0.5)'; B.fillRect(0, 0, W, H);   // lifted, purple blacks
  B.globalCompositeOperation = 'overlay'; B.globalAlpha = 0.2; B.drawImage(GRAIN[f % 4], -((h2(f, 1) * 190) | 0), -((h2(f, 2) * 270) | 0), 1280, 2200);
  B.globalCompositeOperation = 'source-over'; B.globalAlpha = 0.2; B.drawImage(cScan, 0, 0, W, H); B.globalAlpha = 1;
  // tape wobble: rows slide sideways a little everywhere, a lot near the bottom edge
  V.setTransform(1, 0, 0, 1, 0, 0); V.globalAlpha = 1; V.globalCompositeOperation = 'source-over'; V.fillStyle = '#0b0820'; V.fillRect(0, 0, W, H);
  const SH = 6;
  for (let y = 0; y < H; y += SH) {
    let dx = 1.3 * Math.sin(y * 0.013 + t * 6.3) * n1(y * 0.01 + t * 3, 5);
    const bt = inv(1808, 1900, y); if (bt > 0) dx += bt * bt * (26 * (n1(y * 0.09 + f * 1.7, 7) - 0.35) + 12 * Math.sin(t * 9 + y * 0.05));
    V.drawImage(cB, 0, y, W, SH, dx - 3, y, W + 6, SH);
  }
  // tracking noise: bright broken streaks in the bottom band + one stray line higher up
  V.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const y = 1850 + h2(i, f) * 66, x = h2(i, f + 9) * 1200 - 100, w = 30 + h2(i, f + 3) * 260; V.fillStyle = `rgba(235,230,255,${0.1 + 0.4 * h2(i, f + 5)})`; V.fillRect(x, y, w, 2 + h2(i, f + 7) * 3); }
  { const y = 1500 + ((f * 37) % 300); for (let i = 0; i < 5; i++) { const x = h2(i, f + 40) * 1000; V.fillStyle = 'rgba(235,230,255,0.25)'; V.fillRect(x, y + h2(i, f + 41) * 4, 40 + h2(i, f + 42) * 160, 2); } }
  V.globalCompositeOperation = 'source-over';
  const vg = V.createRadialGradient(540, 980, 620, 540, 980, 1240); vg.addColorStop(0, 'rgba(10,4,34,0)'); vg.addColorStop(1, 'rgba(10,4,34,0.55)'); V.fillStyle = vg; V.fillRect(0, 0, W, H);
}

window.DUR = 4;
window.planeAt = planeAt; window.planeRot = planeRot;
window.seek = (t) => { frame(clamp(+t, 0, 3.9999)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
