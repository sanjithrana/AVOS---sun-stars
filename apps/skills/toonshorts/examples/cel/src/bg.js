'use strict';
// Golden-hour world: sky, sun with hard glow rings, cumulus clouds in three flat tones, city in aerial perspective, rooftop.
const HOR = 1640, SUNP = [150, 1392];
const SKY = mk(), CLB = mk(W + 120, H), CLA = mk(W + 120, H), CITY = mk();
const curbTop = (x) => 1700 + 0.045 * x, railTop = (x) => 1296 - 0.075 * x;

function paintSky() {
  X = SKY.getContext('2d');
  const g = X.createLinearGradient(0, 0, 0, HOR);
  [[0, '#14297a'], [0.2, '#1f47a8'], [0.4, '#3f7fd4'], [0.56, '#86bbec'], [0.68, '#f6dcc0'], [0.78, '#ffc784'], [0.9, '#ffa658'], [1, '#ff8f4a']].forEach((s) => g.addColorStop(s[0], s[1]));
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  // soft warm spill around the sun, then hard rings (cel glow)
  const r = X.createRadialGradient(SUNP[0], SUNP[1], 0, SUNP[0], SUNP[1], 900); r.addColorStop(0, 'rgba(255,226,150,0.75)'); r.addColorStop(0.35, 'rgba(255,190,110,0.32)'); r.addColorStop(1, 'rgba(255,170,90,0)');
  X.fillStyle = r; X.fillRect(0, 0, W, H);
  [[330, 0.1], [215, 0.16], [138, 0.3], [92, 0.55]].forEach((k) => { X.fillStyle = `rgba(255,240,196,${k[1]})`; X.fill(circleP(SUNP[0], SUNP[1], k[0])); });
  X.fillStyle = '#fffdf0'; X.fill(circleP(SUNP[0], SUNP[1], 60));
  const rr = rng(5);
  for (let i = 0; i < 16; i++) { const x = rr() * W, y = 30 + rr() * 380, s = 2 + rr() * 5; X.fillStyle = `rgba(255,255,255,${0.35 + rr() * 0.5})`; X.fill(star4(x, y, s, 0, 0.3)); }
}
// one cumulus: puffs stacked into a mound; every puff is a ball in shadow / mid / lit flat tones, light from the low left
function cumulus(o) {
  const r = rng(o.seed), C = [], pk = o.peak ?? 0.5;
  for (let i = 0; i < o.n; i++) {
    const u = (i + r()) / o.n, x = o.cx + (u - 0.5) * o.w, v = u < pk ? (pk - u) / pk : (u - pk) / (1 - pk), prof = Math.pow(1 - Math.pow(v, 1.8), 0.8);
    const top = o.h * prof * (0.7 + 0.3 * r());
    let y = o.base, xx = x;
    while (o.base - y <= top) { const f = (o.base - y) / Math.max(1, top), rad = lerp(o.r1, o.r0, Math.pow(f, 0.8)) * (0.72 + 0.56 * r()); C.push([xx, y, rad]); y -= rad * 0.72; xx += (r() - 0.5) * rad * 0.7; }
  }
  const U = new Path2D(); for (const c of C) { U.moveTo(c[0] + c[2], c[1]); U.arc(c[0], c[1], c[2], 0, TAU); }
  const k = o.k ?? 1, D = [[58, 24, o.mid], [128, 54, o.sh], [236, 100, o.deep]];
  // whole-form shading: the lit rim keeps the scalloped silhouette, tones step inward away from the sun
  X.fillStyle = o.lit; X.fill(U);
  X.save(); X.clip(U); for (const d of D) { X.save(); X.translate(d[0] * k, d[1] * k); X.fillStyle = d[2]; X.fill(U); X.restore(); }
  // the foot of the cloud sinks into shade
  X.fillStyle = o.deep; const P = []; for (let x = o.cx - o.w; x <= o.cx + o.w; x += 50) P.push([x, o.base - o.h * 0.07 - n1(x / 110, o.seed) * o.h * 0.09]); P.push([o.cx + o.w, o.base + 500], [o.cx - o.w, o.base + 500]); X.fill(poly(P));
  X.restore();
}
function paintClouds() {
  const warm = { lit: '#fff6dc', mid: '#ffd09c', sh: '#f2a48e', deep: '#b98bb6' }, far = { lit: '#ffe9c4', mid: '#fcc496', sh: '#eda58f', deep: '#c093b4' }, high = { lit: '#fff3e0', mid: '#fbcdb8', sh: '#c9a6d4', deep: '#9a93d0' };
  X = CLB.getContext('2d'); X.translate(60, 0);
  cumulus({ cx: 1000, base: 1640, w: 520, h: 1000, n: 9, r0: 34, r1: 92, seed: 31, peak: 0.55, k: 0.8, ...far });
  cumulus({ cx: 820, base: 1650, w: 520, h: 300, n: 9, r0: 28, r1: 70, seed: 41, k: 0.6, ...far });
  cumulus({ cx: 660, base: 640, w: 300, h: 40, n: 9, r0: 15, r1: 32, seed: 32, k: 0.25, ...high });
  cumulus({ cx: 810, base: 470, w: 240, h: 30, n: 8, r0: 12, r1: 25, seed: 33, k: 0.2, ...high });
  cumulus({ cx: 960, base: 800, w: 280, h: 50, n: 9, r0: 16, r1: 38, seed: 34, k: 0.3, ...high });
  X = CLA.getContext('2d'); X.translate(60, 0);
  cumulus({ cx: 330, base: 1640, w: 500, h: 1300, n: 9, r0: 46, r1: 120, seed: 37, peak: 0.5, ...warm });
  cumulus({ cx: 540, base: 1640, w: 440, h: 820, n: 8, r0: 40, r1: 104, seed: 38, peak: 0.45, k: 0.85, ...warm });
  cumulus({ cx: 120, base: 1640, w: 520, h: 720, n: 9, r0: 38, r1: 100, seed: 39, peak: 0.5, k: 0.8, ...warm });
  cumulus({ cx: 400, base: 1650, w: 760, h: 330, n: 12, r0: 30, r1: 80, seed: 40, k: 0.6, ...warm });
}
function paintCity() {
  X = CITY.getContext('2d');
  const r = rng(77);
  const row = (col, lit, wmin, wmax, hmin, hmax, wins, base) => {
    let x = -30;
    while (x < W + 20) {
      const w = wmin + r() * (wmax - wmin), near = Math.exp(-Math.pow((x - SUNP[0]) / 190, 2));
      let h = (hmin + Math.pow(r(), 1.6) * (hmax - hmin)) * (1 - near * 0.55);
      const top = base - h;
      X.fillStyle = col; X.fillRect(x, top, w + 1, 400);
      X.fillStyle = lit; X.fillRect(x, top, Math.max(4, w * 0.16), 400);
      if (r() < 0.35) { X.fillStyle = col; X.fillRect(x + w * 0.3, top - 14, w * 0.3, 14); if (r() < 0.5) X.fillRect(x + w * 0.44, top - 46, 3, 34); }
      if (wins) { X.fillStyle = wins; for (let yy = top + 12; yy < base - 6; yy += 17) for (let xx = x + w * 0.26; xx < x + w - 9; xx += 13) if (r() < 0.32) X.fillRect(xx, yy, 6, 8); }
      x += w + (r() < 0.25 ? r() * 16 : 0);
    }
  };
  row('#eea078', '#ffc892', 22, 54, 50, 170, null, HOR);
  row('#c9788a', '#f0a688', 34, 80, 70, 260, null, HOR + 8);
  row('#84507e', '#c57f8c', 60, 130, 90, 360, '#ffe2a0', HOR + 20);
  // haze eats the feet of the city
  X.globalCompositeOperation = 'source-atop'; const g = X.createLinearGradient(0, HOR - 300, 0, HOR + 30); g.addColorStop(0, 'rgba(255,186,110,0)'); g.addColorStop(1, 'rgba(255,186,110,0.4)'); X.fillStyle = g; X.fillRect(0, HOR - 300, W, 400);
  const sg = X.createRadialGradient(SUNP[0], SUNP[1], 0, SUNP[0], SUNP[1], 420); sg.addColorStop(0, 'rgba(255,240,190,0.95)'); sg.addColorStop(1, 'rgba(255,220,150,0)'); X.fillStyle = sg; X.fillRect(0, 900, 700, 900);
  X.globalCompositeOperation = 'source-over';
  // ---- rooftop floor
  const fl = poly([[0, curbTop(0) + 50], [W, curbTop(W) + 50], [W, H], [0, H]]);
  const fg = X.createLinearGradient(0, 1740, 0, H); fg.addColorStop(0, '#eebc98'); fg.addColorStop(1, '#d59a86'); X.fillStyle = fg; X.fill(fl);
  X.save(); X.clip(fl);
  X.strokeStyle = '#c08a7c'; X.lineWidth = 2.5;
  for (const y of [1800, 1868, 1990, 2240]) { X.beginPath(); X.moveTo(-1333, HOR); X.lineTo(W + 20, y); X.stroke(); }
  for (let i = 0; i < 8; i++) { const bx = -260 + i * 210; X.beginPath(); X.moveTo(4200, HOR); X.lineTo(bx, H + 10); X.stroke(); }
  // shadows thrown by the balusters and the girl (sun low on the left, beyond the railing)
  X.fillStyle = '#c48a8e';
  for (let x = 30; x < W + 100; x += 84) { const y = curbTop(x) + 50; X.fill(poly([[x - 2, y], [x + 9, y], [x + 300, H + 20], [x + 262, H + 20]])); }
  X.fill(poly([[0, curbTop(0) + 50], [W, curbTop(W) + 50], [W, curbTop(W) + 74], [0, curbTop(0) + 66]]));
  X.restore();
  // ---- curb
  part(poly([[-10, curbTop(-10) + 12], [W + 10, curbTop(W + 10) + 12], [W + 10, curbTop(W + 10) + 54], [-10, curbTop(-10) + 54]]), '#b47f92', 2.5);
  part(poly([[-10, curbTop(-10) - 4], [W + 10, curbTop(W + 10) - 4], [W + 10, curbTop(W + 10) + 14], [-10, curbTop(-10) + 14]]), '#f8d2aa', 2.5);
  // ---- railing
  const metal = '#47507a', dark = '#2e3358', lit = '#ffdca6';
  for (let x = 30; x < W + 40; x += 84) {
    const post = Math.round((x - 30) / 84) % 4 === 0, w = post ? 20 : 7, p = poly([[x, railTop(x) + 6], [x + w, railTop(x + w) + 6], [x + w, curbTop(x + w) + 2], [x, curbTop(x) + 2]]);
    part(p, metal, post ? 2.6 : 2); tone(p, poly([[x + w * 0.55, 1000], [x + w, 1000], [x + w, 1800], [x + w * 0.55, 1800]]), dark);
    tone(p, poly([[x, 1000], [x + (post ? 4 : 2.4), 1000], [x + (post ? 4 : 2.4), 1800], [x, 1800]]), lit);
  }
  const bar = (f0, th, lw) => { const y = (x) => lerp(railTop(x), curbTop(x), f0); const p = poly([[-10, y(-10)], [W + 10, y(W + 10)], [W + 10, y(W + 10) + th], [-10, y(-10) + th]]); part(p, metal, lw); tone(p, poly([[-10, y(-10) + th * 0.55], [W + 10, y(W + 10) + th * 0.55], [W + 10, y(W + 10) + th + 2], [-10, y(-10) + th + 2]]), dark); tone(p, poly([[-10, y(-10)], [W + 10, y(W + 10)], [W + 10, y(W + 10) + 4], [-10, y(-10) + 4]]), lit); };
  bar(0.86, 10, 2); bar(0, 22, 3);
}
paintSky(); paintClouds(); paintCity();
// lens glow from the low sun: laid over the finished frame
function lensGlow(t) {
  const k = 1 + 0.04 * Math.sin(t * 2.4);
  X.save(); X.globalCompositeOperation = 'screen';
  let g = X.createRadialGradient(SUNP[0], SUNP[1], 0, SUNP[0], SUNP[1], 760 * k); g.addColorStop(0, 'rgba(255,232,170,0.62)'); g.addColorStop(0.25, 'rgba(255,190,110,0.3)'); g.addColorStop(0.6, 'rgba(255,150,90,0.1)'); g.addColorStop(1, 'rgba(255,140,90,0)');
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  X.fillStyle = 'rgba(255,236,190,0.5)'; X.fill(poly([[SUNP[0] - 400, SUNP[1]], [SUNP[0], SUNP[1] - 5 * k], [SUNP[0] + 430, SUNP[1]], [SUNP[0], SUNP[1] + 5 * k]]));
  // ghosts along the line through the frame centre
  const cx = 540, cy = 960, G = [[0.8, 16, '160,220,255', 0.22], [1.25, 58, '255,160,170', 0.12], [1.6, 26, '190,255,220', 0.16], [2.0, 90, '255,210,150', 0.08]];
  for (const q of G) { const x = SUNP[0] + (cx - SUNP[0]) * q[0] * 2, y = SUNP[1] + (cy - SUNP[1]) * q[0] * 2; X.fillStyle = `rgba(${q[2]},${q[3]})`; X.fill(circleP(x, y, q[1])); X.fillStyle = `rgba(${q[2]},${q[3] * 0.8})`; X.fill(circleP(x, y, q[1] * 0.7)); }
  X.restore();
}
function drawWorld(t) {
  X.drawImage(SKY, 0, 0); X.drawImage(CLB, -60 - t * 2.5, 0); X.drawImage(CLA, -60 - t * 5, 0);
  // the sun burns through the cloud foot
  [[250, 0.14], [160, 0.22], [104, 0.4]].forEach((k) => { X.fillStyle = `rgba(255,236,180,${k[1]})`; X.fill(circleP(SUNP[0], SUNP[1], k[0])); });
  X.fillStyle = '#fffdf0'; X.fill(circleP(SUNP[0], SUNP[1], 62));
  X.drawImage(CITY, 0, 0);
}
