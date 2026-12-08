'use strict';
// Static painted layers, built once from fixed seeds: sky+moon, far skyline, mid buildings, right near building, our rooftop, water tank.
const MOON = { x: 560, y: 830, r: 300 };
const WINS = [];   // every window that can be lit: {L, x, y, w, h, col, mode(1 on, 2 turns on when the plane passes), tOn, ph}
const L_SKY = layer(), L_FAR = layer(), L_MID = layer(), L_NR = layer(), L_ROOF = layer(), L_TANK = layer();

function cloud(ctx, cx, cy, w, h, seed, lit = 1) {
  const R = rng(seed), n = Math.max(5, Math.round(w / 60)), B = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1), env = Math.sin(PI * (0.08 + 0.84 * u)); B.push([cx - w / 2 + u * w + (R() - 0.5) * 30, cy - env * h * (0.25 + 0.3 * R()), (0.35 + 0.65 * env) * h * (0.55 + 0.35 * R())]); }
  const pass = (dx, dy, k, col) => { ctx.fillStyle = col; ctx.beginPath(); for (const b of B) { ctx.moveTo(b[0] + dx + b[2] * k, b[1] + dy); ctx.ellipse(b[0] + dx, b[1] + dy, b[2] * k * 1.25, b[2] * k * 0.8, 0, 0, TAU); } ctx.rect(cx - w / 2, cy - h * 0.12, w, h * 0.3); ctx.fill(); };
  const tmp = mk(W + MX * 2, H), t = tmp.getContext('2d'); t.translate(MX, 0);
  const sv = ctx; ctx = t;
  pass(0, 0, 1, '#2a2a72');
  t.globalCompositeOperation = 'source-atop';
  // lit side faces the moon
  const toMoon = Math.sign(MOON.x - cx) || 1;
  pass(toMoon * 10, -12, 0.86, lit > 0.5 ? '#44589a' : '#353a84');
  pass(toMoon * 22, -26, 0.62, lit > 0.5 ? '#6494b8' : '#4a5c9c');
  if (lit > 0.8) pass(toMoon * 30, -36, 0.36, '#a8d4d4');
  // soft flat underside
  t.fillStyle = vgrad(t, cy - h * 0.1, cy + h * 0.25, [[0, 'rgba(26,20,80,0)'], [1, 'rgba(26,20,80,0.9)']]); t.fillRect(cx - w, cy - h * 0.1, w * 2, h * 0.5);
  t.globalCompositeOperation = 'destination-out';
  t.fillStyle = vgrad(t, cy + h * 0.02, cy + h * 0.2, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); t.fillRect(cx - w, cy + h * 0.02, w * 2, h);
  ctx = sv; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'blur(1.2px)'; ctx.drawImage(tmp, 0, 0); ctx.restore();
}

(function buildSky() {
  const x = L_SKY.x; RS = rng(11);
  const stops = [[0, '#161038'], [380, '#231a5c'], [720, '#23407c'], [960, '#1f6f82'], [1100, '#5a5e9c'], [1230, '#b85c92'], [1400, '#d8708a'], [H, '#d8708a']];
  const colAt = (y) => { for (let i = 1; i < stops.length; i++) if (y <= stops[i][0]) return mixc(stops[i - 1][1], stops[i][1], (y - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; };
  x.fillStyle = colAt(0); x.fillRect(-MX, 0, W + MX * 2, H);
  for (let y = 0; y < 1500; y += 22) {   // painted bands, edges wander
    x.fillStyle = colAt(y + 11 + (RS() - 0.5) * 26);
    x.beginPath(); x.moveTo(-MX, y + 40);
    for (let px = -MX; px <= W + MX; px += 60) x.lineTo(px, y + (n1(px / 170 + y * 0.37, 3) - 0.5) * 20);
    x.lineTo(W + MX, y + 40); x.closePath(); x.fill();
  }
  gouache(x, -MX, 0, W + MX * 2, 1500, 21, 520, 0.035);
  // stars
  const R = rng(5);
  for (let i = 0; i < 90; i++) {
    const sx = -MX + R() * (W + MX * 2), sy = 20 + R() * 800, s = 1 + R() * 2.2;
    if (Math.hypot(sx - MOON.x, sy - MOON.y) < MOON.r + 120) continue;
    x.fillStyle = `rgba(${220 + R() * 35},${225 + R() * 30},255,${0.35 + R() * 0.6})`; x.fillRect(sx, sy, s, s);
    if (R() > 0.86) { x.fillRect(sx - 5, sy + s / 2 - 0.6, 10 + s, 1.2); x.fillRect(sx + s / 2 - 0.6, sy - 5, 1.2, 10 + s); }
  }
  // far cloud bank behind the moon
  cloud(x, 110, 800, 520, 150, 31, 1); cloud(x, 1030, 700, 460, 130, 32, 1); cloud(x, 300, 560, 300, 60, 36, 0.6); cloud(x, 900, 500, 240, 46, 37, 0.4);
  // moon: glow, disc, painted maria
  let g = x.createRadialGradient(MOON.x, MOON.y, MOON.r * 0.9, MOON.x, MOON.y, MOON.r * 2.2);
  g.addColorStop(0, 'rgba(190,240,228,0.3)'); g.addColorStop(0.35, 'rgba(120,200,210,0.12)'); g.addColorStop(1, 'rgba(90,160,200,0)');
  x.fillStyle = g; x.fillRect(-MX, 0, W + MX * 2, H);
  x.save(); x.shadowColor = 'rgba(210,250,236,0.8)'; x.shadowBlur = 30; ell(x, MOON.x, MOON.y, MOON.r, MOON.r, PAL.moon); x.restore();
  x.save(); x.beginPath(); x.arc(MOON.x, MOON.y, MOON.r, 0, TAU); x.clip();
  g = x.createRadialGradient(MOON.x + 90, MOON.y - 110, 40, MOON.x, MOON.y, MOON.r * 1.05);
  g.addColorStop(0, '#e6e4c6'); g.addColorStop(0.55, '#cfdcc2'); g.addColorStop(1, '#9cc6c0'); x.fillStyle = g; x.fillRect(MOON.x - MOON.r, MOON.y - MOON.r, MOON.r * 2, MOON.r * 2);
  const M = [[-90, -110, 95, 70, 0.3], [40, -40, 120, 80, -0.2], [-140, 30, 70, 90, 0.5], [110, 90, 80, 55, 0.2], [-30, 150, 90, 50, -0.3], [150, -150, 46, 36, 0], [-200, -60, 40, 54, 0.2], [20, -210, 60, 30, 0.1]];
  for (const m of M) { RS = rng(m[0] + 500); const P = []; for (let a = 0; a < 16; a++) { const an = a / 16 * TAU, k = 0.8 + 0.4 * RS(); P.push([MOON.x + m[0] + Math.cos(an) * m[2] * k, MOON.y + m[1] + Math.sin(an) * m[3] * k]); } poly(x, P, 'rgba(120,168,172,0.75)', 3); }
  for (let i = 0; i < 9; i++) { const a = R() * TAU, d = R() * 240; ell(x, MOON.x + Math.cos(a) * d, MOON.y + Math.sin(a) * d, 8 + R() * 16, 7 + R() * 12, 'rgba(132,176,176,0.6)'); }
  gouache(x, MOON.x - MOON.r, MOON.y - MOON.r, MOON.r * 2, MOON.r * 2, 77, 90, 0.05);
  x.restore();
  // thin clouds crossing the lower moon, and a nearer bank
  cloud(x, 700, 1010, 620, 90, 33, 1); cloud(x, 250, 960, 420, 80, 34, 1); cloud(x, 560, 640, 260, 34, 38, 1);
})();

// ---- roof furniture (small silhouettes with one lit edge)
function tankSmall(x, cx, by, s, col) {
  rect(x, cx - 22 * s, by - 16 * s, 4 * s, 16 * s, PAL.ink); rect(x, cx + 18 * s, by - 16 * s, 4 * s, 16 * s, PAL.ink);
  rect(x, cx - 28 * s, by - 62 * s, 56 * s, 48 * s, col); poly(x, [[cx - 30 * s, by - 62 * s], [cx, by - 82 * s], [cx + 30 * s, by - 62 * s]], col);
  x.fillStyle = 'rgba(150,220,220,0.35)'; x.fillRect(cx + 16 * s, by - 60 * s, 6 * s, 44 * s);
  x.fillStyle = 'rgba(8,4,40,0.45)'; x.fillRect(cx - 28 * s, by - 44 * s, 56 * s, 3 * s); x.fillRect(cx - 28 * s, by - 28 * s, 56 * s, 3 * s);
}
function antenna(x, cx, by, h, col) {
  x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, by); x.lineTo(cx, by - h); x.stroke();
  x.lineWidth = 2; for (let i = 0; i < 4; i++) { const y = by - h + 8 + i * 13, w = 26 - i * 4; x.beginPath(); x.moveTo(cx - w, y); x.lineTo(cx + w, y); x.stroke(); }
  x.beginPath(); x.moveTo(cx, by - h * 0.5); x.lineTo(cx + 22, by); x.stroke();
}
function acUnit(x, cx, by, s, col) {
  rect(x, cx - 26 * s, by - 30 * s, 52 * s, 30 * s, col);
  x.strokeStyle = 'rgba(8,4,40,0.6)'; x.lineWidth = 2 * s; x.beginPath(); x.arc(cx - 8 * s, by - 15 * s, 10 * s, 0, TAU); x.stroke();
  x.fillStyle = 'rgba(150,220,220,0.3)'; x.fillRect(cx - 26 * s, by - 30 * s, 52 * s, 3 * s);
}
function hut(x, cx, by, w, h, col) { rect(x, cx - w / 2, by - h, w, h, col); rect(x, cx - w / 2 - 5, by - h - 7, w + 10, 9, mixc(col, '#8fd0d8', 0.25)); rect(x, cx - 9, by - h * 0.62, 18, h * 0.62, 'rgba(8,4,40,0.55)'); }
function railing(x, x0, x1, by, col) { x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath(); x.moveTo(x0, by - 22); x.lineTo(x1, by - 22); for (let px = x0; px <= x1; px += 16) { x.moveTo(px, by - 22); x.lineTo(px, by); } x.stroke(); }

function windows(L, bx, top, w, bot, o) {
  const R = rng(o.seed), x = [L_FAR, L_MID, L_NR][L].x, cw = o.cw, ch = o.ch, ww = cw * o.fw, wh = ch * o.fh;
  const cols = Math.floor((w - o.m * 2) / cw), ox = bx + (w - cols * cw) / 2;
  for (let r = 0; top + o.m + r * ch + wh < bot; r++) for (let c = 0; c < cols; c++) {
    const wx = ox + c * cw + (cw - ww) / 2, wy = top + o.m + r * ch, q = R(), k = R(), ph = R();
    x.fillStyle = o.off; x.fillRect(wx, wy, ww, wh);
    if (o.sill) { x.fillStyle = 'rgba(140,200,220,0.22)'; x.fillRect(wx - 2, wy + wh, ww + 4, 2.5); }
    const col = k < 0.66 ? PAL.amber : k < 0.78 ? PAL.hot : k < 0.9 ? PAL.teal : PAL.mag;
    if (q < o.on) WINS.push({ L, x: wx, y: wy, w: ww, h: wh, col, mode: 1, tOn: -1, ph, big: o.big });
    else if (q < o.on + o.seq && wy < 1560) WINS.push({ L, x: wx, y: wy, w: ww, h: wh, col: k < 0.8 ? PAL.amber : col, mode: 2, tOn: passTime(wx + ww / 2) + 0.06 + R() * 0.3 + (wy - 1000) / 2600, ph, big: o.big });
  }
}
function building(L, bx, top, w, col, o = {}) {
  const x = [L_FAR, L_MID, L_NR][L].x, bot = o.bot || 1700; RS = rng(o.seed || 1);
  wobPath(x, [[bx, top], [bx + w, top], [bx + w, bot], [bx, bot]], 2);
  x.fillStyle = vgrad(x, top, bot, [[0, mixc(col, '#6fb8c8', o.lift ?? 0.16)], [0.25, col], [1, mixc(col, o.hz || PAL.haze, o.hazeAmt ?? 0.45)]]); x.fill();
  const sw = o.side || 0;
  if (sw) { x.fillStyle = 'rgba(8,4,44,0.34)'; x.fillRect(sw > 0 ? bx + w - sw : bx, top, Math.abs(sw), bot - top); }
  // moonlit edge and parapet
  rect(x, bx - 4, top - 9, w + 8, 11, mixc(col, '#9fd8dc', 0.3), 1.5);
  x.fillStyle = 'rgba(170,235,230,0.5)'; x.fillRect(bx - 4, top - 9, w + 8, 2.5);
  if (o.win) windows(L, bx + (sw < 0 ? -sw : 0), top + (o.wtop || 0), w - Math.abs(sw), bot, o.win);
}

(function buildFar() {
  const x = L_FAR.x, R = rng(91);
  let px = -MX;
  while (px < W + MX) {
    const w = 46 + R() * 86, tall = R() > 0.82, top = tall ? 930 + R() * 60 : 1030 + R() * 110, col = R() > 0.5 ? PAL.far : PAL.far2;
    building(0, px, top, w, col, { seed: 100 + px, bot: 1500, lift: 0.3, hazeAmt: 0.75, win: { seed: 200 + px, cw: 15, ch: 19, fw: 0.42, fh: 0.42, m: 8, off: 'rgba(14,10,60,0.35)', on: 0.2, seq: 0.34 } });
    if (R() > 0.6) antenna(x, px + w * 0.5, top - 8, 30 + R() * 50, '#2a3672');
    if (tall) { x.fillStyle = '#ff5a7a'; x.fillRect(px + w * 0.5 - 2, top - 16, 4, 4); }
    px += w + (R() > 0.7 ? 6 + R() * 16 : -4);
  }
  gouache(x, -MX, 900, W + MX * 2, 600, 23, 260, 0.04);
  // city haze over the far skyline
  x.save(); x.globalCompositeOperation = 'source-atop';
  x.fillStyle = vgrad(x, 1050, 1420, [[0, 'rgba(200,96,150,0)'], [1, 'rgba(214,104,150,0.6)']]); x.fillRect(-MX, 1050, W + MX * 2, 500); x.restore();
})();

(function buildMid() {
  const x = L_MID.x, M = PAL.mid;
  const win = (seed, o = {}) => Object.assign({ seed, cw: 27, ch: 36, fw: 0.5, fh: 0.56, m: 20, off: 'rgba(10,6,48,0.6)', on: 0.3, seq: 0.36, sill: 1 }, o);
  // back row of the mid layer
  building(1, 430, 1150, 190, M[1], { seed: 3, side: 30, win: win(303) });
  building(1, 838, 1070, 300, M[0], { seed: 6, side: -44, win: win(306, { cw: 30, ch: 40 }) });
  building(1, -MX, 1265, 190, M[2], { seed: 1, side: 26, win: win(301) });
  building(1, 96, 1300, 250, M[3], { seed: 2, side: -30, win: win(302) });
  building(1, 330, 1255, 150, M[4], { seed: 4, side: 22, win: win(304, { cw: 24 }) });
  building(1, 600, 1235, 190, M[2], { seed: 5, side: 30, win: win(305) });
  building(1, 760, 1310, 130, M[3], { seed: 7, side: -20, win: win(307, { cw: 24 }) });
  // roof furniture
  tankSmall(x, 500, 1142, 1.0, '#1a2250'); antenna(x, 585, 1142, 96, '#141a48'); railing(x, 432, 618, 1141, '#141a48');
  hut(x, 930, 1062, 70, 46, '#1a2152'); antenna(x, 1040, 1062, 120, '#141a48'); tankSmall(x, 1090, 1062, 1.15, '#1c2656'); acUnit(x, 872, 1062, 0.9, '#232c64');
  acUnit(x, 372, 1247, 0.8, '#232866'); antenna(x, 452, 1247, 60, '#141a48');
  tankSmall(x, 650, 1227, 0.9, '#221c56'); railing(x, 690, 790, 1226, '#161a4a'); acUnit(x, 745, 1227, 0.7, '#2a2466');
  hut(x, 820, 1302, 54, 36, '#1b2a54'); antenna(x, 20, 1257, 70, '#141a48'); acUnit(x, 70, 1257, 0.8, '#2a2466');
  // sign boards (the neon itself is drawn every frame)
  rect(x, 884, 1118, 74, 262, '#0f0c30'); x.strokeStyle = 'rgba(160,220,230,0.35)'; x.lineWidth = 2; x.strokeRect(884, 1118, 74, 262);
  x.strokeStyle = '#141a48'; x.lineWidth = 4; x.beginPath(); x.moveTo(612, 1235); x.lineTo(612, 1150); x.moveTo(770, 1235); x.lineTo(770, 1150); x.moveTo(612, 1235); x.lineTo(770, 1160); x.stroke();
  rect(x, 596, 1094, 190, 66, '#0f0c30'); x.strokeStyle = 'rgba(160,220,230,0.35)'; x.lineWidth = 2; x.strokeRect(596, 1094, 190, 66);
  gouache(x, -MX, 1040, W + MX * 2, 700, 25, 520, 0.05);
})();

(function buildNearRight() {
  const x = L_NR.x;
  building(2, 900, 1372, 280, '#191548', { seed: 9, bot: H, side: -40, lift: 0.1, hazeAmt: 0.15, win: { seed: 309, cw: 78, ch: 104, fw: 0.62, fh: 0.6, m: 34, off: 'rgba(8,5,40,0.75)', on: 0.5, seq: 0.4, big: 1 } });
  tankSmall(x, 1010, 1363, 1.5, '#15123e'); railing(x, 942, 1160, 1362, '#0f0c30');
  gouache(x, 880, 1340, 300, 600, 27, 120, 0.05);
})();

(function buildRoof() {
  const x = L_ROOF.x, R = rng(404); RS = rng(40);
  // our rooftop: parapet + wet floor
  poly(x, [[-MX, 1590], [W + MX, 1556], [W + MX, H], [-MX, H]], '#17123f', 2);
  x.fillStyle = vgrad(x, 1560, H, [[0, 'rgba(60,70,140,0.55)'], [0.25, 'rgba(30,26,84,0.4)'], [1, 'rgba(8,5,30,0.75)']]); x.fillRect(-MX, 1550, W + MX * 2, 400);
  // wet reflections: smeared vertical streaks of the city lights, broken by ripples
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) {
    const sx = -MX + R() * (W + MX * 2), sy = 1600 + R() * 120, hgt = 70 + R() * 220, wd = 8 + R() * 30, c = [PAL.amber, PAL.amber, PAL.mag, PAL.teal, PAL.cyan][Math.floor(R() * 5)];
    x.fillStyle = vgrad(x, sy, sy + hgt, [[0, rgba(c, 0.34)], [1, rgba(c, 0)]]); x.fillRect(sx, sy, wd, hgt);
  }
  // moon glitter on the wet roof
  for (let i = 0; i < 46; i++) { const sy = 1600 + R() * 280, sx = MOON.x + (R() - 0.5) * (200 + (sy - 1600) * 1.2), wd = 20 + R() * 70; x.fillStyle = `rgba(190,235,225,${0.08 + R() * 0.16})`; x.fillRect(sx, sy, wd, 3); }
  x.restore();
  x.fillStyle = 'rgba(10,6,36,0.5)'; for (let i = 0; i < 60; i++) x.fillRect(-MX + R() * (W + MX * 2), 1600 + R() * 300, 30 + R() * 140, 2.5);
  // parapet wall on the far edge of our roof
  poly(x, [[-MX, 1556], [W + MX, 1522], [W + MX, 1566], [-MX, 1600]], '#221c58', 2);
  x.strokeStyle = 'rgba(160,230,228,0.75)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-MX, 1556); x.lineTo(W + MX, 1522); x.stroke();
  // AC unit, vent pipe, laundry pole
  rect(x, 690, 1418, 190, 122, '#1d1a52'); rect(x, 684, 1410, 202, 12, '#3a4a86');
  x.strokeStyle = '#0d0926'; x.lineWidth = 5; x.beginPath(); x.arc(745, 1482, 40, 0, TAU); x.stroke(); x.lineWidth = 2.5; for (let a = 0; a < 6; a++) { x.beginPath(); x.moveTo(745, 1482); x.lineTo(745 + Math.cos(a * PI / 3) * 40, 1482 + Math.sin(a * PI / 3) * 40); x.stroke(); }
  x.fillStyle = '#0d0926'; for (let i = 0; i < 6; i++) x.fillRect(806, 1440 + i * 15, 58, 6);
  x.fillStyle = 'rgba(160,230,228,0.55)'; x.fillRect(684, 1410, 202, 3);
  rect(x, 556, 1440, 30, 110, '#262060'); rect(x, 544, 1424, 54, 20, '#33407e'); x.fillStyle = 'rgba(160,230,228,0.5)'; x.fillRect(544, 1424, 54, 3); x.fillStyle = 'rgba(160,230,228,0.25)'; x.fillRect(578, 1444, 5, 104);
  rect(x, 1008, 1330, 10, 220, '#0f0c30'); rect(x, 990, 1336, 46, 7, '#0f0c30');
  gouache(x, -MX, 1400, W + MX * 2, 520, 29, 260, 0.045);
})();

const TANK = { x: 250, top: 1345, rx: 196, ry: 34 };
(function buildTank() {
  const x = L_TANK.x, T = TANK, R = rng(8); RS = rng(80);
  // legs + braces
  x.strokeStyle = '#0b0822'; x.lineWidth = 14; x.beginPath();
  for (const lx of [T.x - 150, T.x + 150]) { x.moveTo(lx, 1720); x.lineTo(lx, H + 10); }
  x.moveTo(T.x - 150, 1760); x.lineTo(T.x + 150, 1900); x.moveTo(T.x + 150, 1760); x.lineTo(T.x - 150, 1900); x.stroke();
  // body
  x.beginPath(); x.moveTo(T.x - T.rx, T.top); x.lineTo(T.x - T.rx, 1730); x.ellipse(T.x, 1730, T.rx, T.ry, 0, PI, 0, true); x.lineTo(T.x + T.rx, T.top); x.closePath();
  const g = x.createLinearGradient(T.x - T.rx, 0, T.x + T.rx, 0);
  g.addColorStop(0, '#0e0b2c'); g.addColorStop(0.35, '#1b1c50'); g.addColorStop(0.72, '#2c3c78'); g.addColorStop(0.9, '#5f9cae'); g.addColorStop(1, '#27336c');
  x.fillStyle = g; x.fill();
  x.save(); x.clip();
  x.fillStyle = 'rgba(8,4,36,0.55)'; for (const by of [1420, 1560, 1690]) { x.beginPath(); x.ellipse(T.x, by, T.rx, T.ry, 0, 0, PI); x.lineTo(T.x - T.rx, by - 12); x.ellipse(T.x, by - 12, T.rx, T.ry, 0, PI, 0, true); x.fill(); }
  for (let i = 0; i < 9; i++) { const sx = T.x - T.rx + R() * T.rx * 2, sy = 1430 + R() * 120; x.fillStyle = `rgba(190,110,90,${0.12 + R() * 0.14})`; x.fillRect(sx, sy, 5 + R() * 8, 60 + R() * 150); }
  x.fillStyle = vgrad(x, 1500, 1760, [[0, 'rgba(214,104,150,0)'], [1, 'rgba(214,104,150,0.22)']]); x.fillRect(0, 1500, 500, 300);
  gouache(x, T.x - T.rx, T.top, T.rx * 2, 420, 83, 120, 0.06);
  x.restore();
  // ladder
  x.strokeStyle = '#0b0822'; x.lineWidth = 5; x.beginPath(); x.moveTo(96, 1340); x.lineTo(96, 1760); x.moveTo(132, 1345); x.lineTo(132, 1760); for (let y = 1380; y < 1760; y += 34) { x.moveTo(96, y); x.lineTo(132, y); } x.stroke();
  // lid: wet, catches the moon
  ell(x, T.x, T.top, T.rx + 8, T.ry + 4, '#141238');
  ell(x, T.x, T.top - 6, T.rx + 8, T.ry + 2, '#3b4f8a');
  x.save(); x.beginPath(); x.ellipse(T.x, T.top - 6, T.rx + 8, T.ry + 2, 0, 0, TAU); x.clip();
  x.fillStyle = 'rgba(200,240,232,0.5)'; x.beginPath(); x.ellipse(T.x + 90, T.top - 4, 90, 12, -0.05, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,200,120,0.25)'; x.beginPath(); x.ellipse(T.x - 110, T.top + 6, 60, 8, 0, 0, TAU); x.fill(); x.restore();
  x.strokeStyle = 'rgba(190,240,232,0.85)'; x.lineWidth = 3; x.beginPath(); x.ellipse(T.x, T.top - 6, T.rx + 8, T.ry + 2, 0, PI * 1.05, PI * 1.98); x.stroke();
})();
