'use strict';
// X-ray film: camera, background + scanner UI, scan sweep reveal, inset magnifier, bloom, grain.

const SX = 540, SY = 950;   // screen anchor of the camera centre
function camLerp(a, b, u) {
  const z = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), u));
  const w = Math.abs(1 / a[2] - 1 / b[2]) < 1e-6 ? u : (1 / a[2] - 1 / z) / (1 / a[2] - 1 / b[2]);
  return [lerp(a[0], b[0], w), lerp(a[1], b[1], w), z];
}
function camera(t, P) {
  const wide0 = [474, 1128, 1.18];
  const wide1 = [552, 1120, 0.97];
  const closeC = roomToWorld(P, 18, -6);
  const close = [closeC[0], closeC[1], 5.7];
  const follow = [540 + P.d * 0.8, 1028, 1.08];
  if (t < T.scan0) return camLerp(wide0, [wide0[0] + 6, wide0[1], 1.2], t / T.scan0);
  if (t < T.push0) return camLerp([wide0[0] + 6, wide0[1], 1.2], wide1, eInOut(inv(T.scan0, T.scan1, t)));
  if (t < T.out0) {
    const u = eInOut(inv(T.push0, T.push1, t));
    const c = [close[0], close[1], close[2] * (1 + 0.05 * inv(T.push1, T.out0, t))];
    // tiny shake when the mouse is launched
    const sh = 3 * bump(t, T.wake, T.wake + 0.02, T.wake + 0.08, T.wake + 0.2);
    const r = camLerp(wide1, c, u); r[0] += Math.sin(t * 90) * sh / r[2]; r[1] += Math.cos(t * 77) * sh / r[2];
    return r;
  }
  const u = eInOut(inv(T.out0, T.out1, t));
  const r = camLerp([close[0], close[1], close[2] * 1.05], follow, u);
  // end: settle a touch closer on cat + bowl
  const e = eInOut(inv(T.down0 - 0.2, 10, t));
  r[0] = lerp(r[0], 652, e); r[1] = lerp(r[1], 1050, e); r[2] = lerp(r[2], 1.1, e);
  // heavy steps: camera bump with each footfall during the big stand
  r[1] += 4 * bump(t, T.stand0, T.stand0 + 0.05, T.stand0 + 0.1, T.stand0 + 0.3) / r[2];
  return r;
}
function applyCam(g, c, rotA = 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.translate(SX, SY); g.scale(c[2], c[2]); if (rotA) g.rotate(rotA); g.translate(-c[0], -c[1]); }
const toScreen = (c, x, y) => [SX + (x - c[0]) * c[2], SY + (y - c[1]) * c[2]];

// ---------- background: gradient, world grid, scanner UI ticks (no words)
function drawGrid(c) {
  X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'lighter';
  const step = 60 * c[2];
  const ox = ((SX - c[0] * c[2]) % step + step) % step, oy = ((SY - c[1] * c[2]) % step + step) % step;
  const i0x = Math.round((SX - c[0] * c[2] - ox) / step), i0y = Math.round((SY - c[1] * c[2] - oy) / step);
  for (let x = ox, i = 0; x < W; x += step, i++) { const major = ((i - i0x) % 4 + 4) % 4 === 0; X.fillStyle = major ? 'rgba(60,120,220,0.11)' : 'rgba(60,120,220,0.05)'; X.fillRect(x, 0, major ? 1.6 : 1, H); }
  for (let y = oy, i = 0; y < H; y += step, i++) { const major = ((i - i0y) % 4 + 4) % 4 === 0; X.fillStyle = major ? 'rgba(60,120,220,0.11)' : 'rgba(60,120,220,0.05)'; X.fillRect(0, y, W, major ? 1.6 : 1); }
  X.restore();
}
function drawUI(t, P) {
  const g = X; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
  const C = COL.cyan;
  // corner brackets of the scan window
  for (const [x, y, sx, sy] of [[96, 462, 1, 1], [984, 462, -1, 1], [96, 1444, 1, -1], [984, 1444, -1, -1]]) {
    const p = new Path2D(); p.moveTo(x, y + sy * 54); p.lineTo(x, y); p.lineTo(x + sx * 54, y);
    gline(g, p, C, 2, 0.55);
  }
  // side rulers
  for (let i = 0; i <= 48; i++) { const y = 480 + i * 19.5, L = i % 4 === 0 ? 16 : 7; gline(g, seg(100, y, 100 + L, y), C, 1, 0.3); gline(g, seg(980, y, 980 - L, y), C, 1, 0.3); }
  // moving marker on the ruler (follows the scan or the action)
  const my = 960 + Math.sin(t * 1.3) * 300;
  gline(g, poly([[122, my], [134, my - 7], [134, my + 7]]), COL.green, 1.6, 0.7);
  // breathing trace bottom-left
  const tr = new Path2D();
  for (let i = 0; i <= 90; i++) {
    const x = 130 + i * 4, tt = t - (90 - i) * 0.02;
    const awake = tt > T.big ? 1 : 0;
    const v = Math.sin(tt * TAU / 2.4 - 0.6) * (awake ? 0.4 : 1) * 14 + (awake ? Math.exp(-Math.pow(((tt * 2.2) % 1) - 0.5, 2) * 200) * -26 : 0);
    if (i) tr.lineTo(x, 540 + v); else tr.moveTo(x, 540 + v);
  }
  const ta = 1 - smooth(T.out0, T.out0 + 0.3, t);
  gline(g, tr, COL.green, 1.8, 0.75 * ta);
  gline(g, seg(130, 572, 490, 572), C, 1, 0.25 * ta); gline(g, seg(130, 508, 130, 572), C, 1, 0.25 * ta);
  for (let i = 0; i < 10; i++) gline(g, seg(130 + i * 40, 572, 130 + i * 40, 566), C, 1, 0.3 * ta);
  // activity bars bottom-right
  const act = 0.15 + 0.35 * clamp(P.rise) + 0.3 * P.walking + 0.4 * bump(t, T.lev1, T.lev1 + 0.05, T.lev1 + 0.2, T.lev1 + 0.5);
  for (let i = 0; i < 16; i++) {
    const h = 6 + 34 * act * (0.4 + 0.6 * hash(i * 13 + Math.floor(t * 12)));
    g.fillStyle = rgba(i % 5 === 0 ? COL.green : C, 0.5); g.fillRect(130 + i * 52, 1436 - h, 30, h);
  }
  // crosshair reticle that tracks the cat's head in wide shots
  g.restore();
}
function drawReticle(g, c, P, t, a) {
  if (a <= 0) return;
  const [x, y] = toScreen(c, P.hx, P.hy);
  const r = P.hr * c[2] * 1.45 + 6 * Math.sin(t * 3);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a0 = i * PI / 2 + t * 0.4 + 0.2;
    const p = new Path2D(); p.arc(x, y, r, a0, a0 + 0.9);
    gline(g, p, COL.cyan, 1.6, 0.45 * a);
  }
  for (let i = 0; i < 4; i++) { const an = i * PI / 2 + t * 0.4; gline(g, seg(x + Math.cos(an) * (r - 12), y + Math.sin(an) * (r - 12), x + Math.cos(an) * (r + 12), y + Math.sin(an) * (r + 12)), COL.cyan, 1.6, 0.6 * a); }
  g.restore();
}

// ---------- the scan bar (a vertical sheet of light sweeping left -> right)
function scanWorldX(t) { return lerp(40, 1110, eInOut(inv(T.scan0, T.scan1, t)) * 0.92 + inv(T.scan0, T.scan1, t) * 0.08); }
function drawScanBar(g, sx, a) {
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const vy = g.createLinearGradient(0, 440, 0, 1480);
  vy.addColorStop(0, 'rgba(0,0,0,0)'); vy.addColorStop(0.06, 'rgba(255,255,255,1)'); vy.addColorStop(0.94, 'rgba(255,255,255,1)'); vy.addColorStop(1, 'rgba(0,0,0,0)');
  // wide soft wash behind the bar (already scanned region tint)
  const gw = g.createLinearGradient(sx - 260, 0, sx + 30, 0);
  gw.addColorStop(0, 'rgba(40,160,255,0)'); gw.addColorStop(0.88, `rgba(40,170,255,${0.14 * a})`); gw.addColorStop(1, 'rgba(40,170,255,0)');
  g.fillStyle = gw; g.fillRect(sx - 260, 440, 290, 1040);
  const gb = g.createLinearGradient(sx - 40, 0, sx + 40, 0);
  gb.addColorStop(0, 'rgba(60,200,255,0)'); gb.addColorStop(0.5, `rgba(150,235,255,${0.55 * a})`); gb.addColorStop(1, 'rgba(60,200,255,0)');
  g.fillStyle = gb; g.fillRect(sx - 40, 440, 80, 1040);
  g.fillStyle = `rgba(235,252,255,${0.95 * a})`; g.fillRect(sx - 2.5, 450, 5, 1020);
  // rail caps
  for (const y of [452, 1468]) { dot(g, sx, y, 30, COL.cyan, a); g.fillStyle = `rgba(200,245,255,${a})`; g.fillRect(sx - 16, y - 2, 32, 4); }
  g.restore();
}
// faint idle sweep line (horizontal) while the scanner warms up
function drawIdleLine(g, t) {
  const a = 1 - smooth(T.scan0 - 0.3, T.scan0, t);
  if (a <= 0) return;
  const y = 520 + ((t * 0.55 + 0.25) % 1) * 900;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createLinearGradient(0, y - 24, 0, y + 24);
  gr.addColorStop(0, 'rgba(60,200,255,0)'); gr.addColorStop(0.5, `rgba(120,225,255,${0.22 * a})`); gr.addColorStop(1, 'rgba(60,200,255,0)');
  g.fillStyle = gr; g.fillRect(110, y - 24, 860, 48);
  g.fillStyle = `rgba(190,245,255,${0.4 * a})`; g.fillRect(110, y - 0.75, 860, 1.5);
  g.restore();
}

function drawFloor(g) {
  const gr = g.createLinearGradient(-300, 0, 1500, 0);
  gr.addColorStop(0, 'rgba(40,140,255,0)'); gr.addColorStop(0.3, 'rgba(60,170,255,0.5)'); gr.addColorStop(0.7, 'rgba(60,170,255,0.5)'); gr.addColorStop(1, 'rgba(40,140,255,0)');
  g.fillStyle = gr; g.fillRect(-300, FLOOR - 1, 1800, 2.5);
  const g2 = g.createLinearGradient(0, FLOOR, 0, FLOOR + 70);
  g2.addColorStop(0, 'rgba(40,120,230,0.10)'); g2.addColorStop(1, 'rgba(40,120,230,0)');
  g.fillStyle = g2; g.fillRect(-300, FLOOR, 1800, 70);
  for (let x = -280; x < 1500; x += 40) { g.fillStyle = 'rgba(80,170,255,0.25)'; g.fillRect(x, FLOOR + 6, 1.5, 8); }
}

// big glowing "z"s above the sleeping cat
function drawSleepZ(g, P, t) {
  const a = 1 - smooth(T.lev1 - 0.1, T.lev1, t);
  if (a <= 0) return;
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.32 + i / 3) % 1);
    const [x0, y0] = P.HW(P.hr * 0.5, -P.hr * 1.2);
    drawZ(g, x0 + 10 + u * 90 + Math.sin(u * 5 + i) * 14, y0 + 20 - u * 240, 14 + u * 34, Math.sin(u * PI) * 0.85 * a, COL.white);
  }
}

// ---------- inset magnifier on the mouse
function insetGeom(t) {
  const on = eBack(inv(T.out0 + 0.25, T.out0 + 0.6, t), 1.5) * (1 - smooth(10.4, 10.5, t));
  const grow = eInOut(inv(T.down0 - 0.1, T.down1 + 0.2, t));
  return { on, x: lerp(396, 410, grow), y: lerp(610, 650, grow), r: lerp(150, 180, grow) * on };
}
function drawInset(g, t, P, ig) {
  if (ig.on <= 0.01) return;
  const Mo = mousePose(t);
  const hd = localToRoom(Mo, 2, -24);
  const [wx, wy] = roomToWorld(P, hd[0], hd[1]);
  const c = [wx, wy, 3.1];
  // clear the disc in the light layer, then draw the head interior there
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const disc = circ(ig.x, ig.y, ig.r);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(disc);
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = 'rgba(8,24,50,0.5)'; g.fill(disc);
  g.clip(disc);
  g.translate(ig.x, ig.y); g.scale(c[2], c[2]); g.rotate(-P.ha); g.translate(-c[0], -c[1]);
  LW = Math.pow(c[2], -0.8);
  shell(g, headPath(P), COL.amber, 0.8, 17, { fill: 0.065 });
  LW = 1;
  drawRoomInHead(g, P, t, 1, c[2]);
  g.restore();
  // ring with ticks + leader line to the head
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  gline(g, circ(ig.x, ig.y, ig.r), COL.cyan, 3, 0.9);
  gline(g, circ(ig.x, ig.y, ig.r + 10), COL.cyan, 1, 0.4);
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU + t * 0.2, L = i % 4 ? 5 : 11; gline(g, seg(ig.x + Math.cos(a) * (ig.r + 10), ig.y + Math.sin(a) * (ig.r + 10), ig.x + Math.cos(a) * (ig.r + 10 + L), ig.y + Math.sin(a) * (ig.r + 10 + L)), COL.cyan, 1, 0.5); }
  g.restore();
}
function drawLeader(g, cam, P, ig) {
  if (ig.on <= 0.05) return;
  const [rx, ry] = toScreen(cam, ...roomToWorld(P, -20, 0));
  const a = Math.atan2(ry - ig.y, rx - ig.x);
  const ex = ig.x + Math.cos(a) * (ig.r + 12), ey = ig.y + Math.sin(a) * (ig.r + 12);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const p = new Path2D(); p.moveTo(ex, ey); p.lineTo(rx, ry);
  g.setLineDash([6, 6]); gline(g, p, COL.cyan, 1.4, 0.6 * ig.on); g.setLineDash([]);
  gline(g, circ(rx, ry, 9), COL.cyan, 1.6, 0.8 * ig.on);
  g.restore();
}

const BANDMASK = (() => {
  const g = X.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0.12)'); g.addColorStop(360 / H, 'rgba(0,0,0,0.2)'); g.addColorStop(470 / H, 'rgba(0,0,0,1)');
  g.addColorStop(1460 / H, 'rgba(0,0,0,1)'); g.addColorStop(1560 / H, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0.15)');
  return g;
})();
function frame(t) {
  const P = catPose(t);
  const cam = camera(t, P);
  P.camZ = cam[2];
  const catLW = Math.pow(cam[2], -0.8);
  const fi = Math.floor(t * 30 + 1e-6);
  // background
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; X.filter = 'none';
  X.drawImage(BG, 0, 0);
  drawGrid(cam);
  drawUI(t, P);
  // light layer
  S.setTransform(1, 0, 0, 1, 0, 0); S.globalCompositeOperation = 'source-over'; S.clearRect(0, 0, W, H);
  S.globalCompositeOperation = 'lighter'; S.lineJoin = 'round'; S.lineCap = 'round';
  applyCam(S, cam);
  drawFloor(S);
  LW = catLW;
  drawCatShell(S, P, t);
  LW = 1;
  drawSleepZ(S, P, t);
  // bowl revealed by the bar
  const bwx = scanWorldX(t);
  const bowlA = t > T.scan1 ? 1 : smooth(BOWL_X - 100, BOWL_X + 40, bwx);
  applyCam(S, cam);
  drawBowl(S, t, bowlA, P);
  // ping when the bowl appears
  const pu = inv(T.bowl, T.bowl + 0.7, t);
  if (pu > 0 && pu < 1) { gline(S, circ(BOWL_X, FLOOR - 40, 60 + 160 * eOut(pu)), COL.white, 3, (1 - pu) * 0.8); gline(S, circ(BOWL_X, FLOOR - 40, 40 + 100 * eOut(pu)), COL.cyan, 2, (1 - pu) * 0.6); }
  // mechanism layer, revealed by the scan
  M.setTransform(1, 0, 0, 1, 0, 0); M.globalCompositeOperation = 'source-over'; M.clearRect(0, 0, W, H);
  const barS = toScreen(cam, bwx, 0)[0];
  const revealed = t >= T.scan1;
  if (t > T.scan0 || revealed) {
    M.globalCompositeOperation = 'lighter'; M.lineJoin = 'round'; M.lineCap = 'round';
    applyCam(M, cam);
    LW = catLW;
    drawCatMech(M, P, t);
    LW = 1;
    M.setTransform(1, 0, 0, 1, 0, 0);
    if (!revealed) {
      M.globalCompositeOperation = 'destination-in';
      const gm = M.createLinearGradient(barS - 30, 0, barS + 6, 0);
      gm.addColorStop(0, 'rgba(0,0,0,1)'); gm.addColorStop(1, 'rgba(0,0,0,0)');
      M.fillStyle = gm; M.fillRect(0, 0, W, H);
    }
    S.setTransform(1, 0, 0, 1, 0, 0);
    S.drawImage(cM, 0, 0);
    if (!revealed) { // flash: freshly scanned parts burn brighter just behind the bar
      S.save(); S.beginPath(); S.rect(barS - 150, 0, 150, H); S.clip(); S.globalAlpha = 0.8; S.drawImage(cM, 0, 0); S.restore();
    }
  }
  const scanA = bump(t, T.scan0 - 0.1, T.scan0 + 0.05, T.scan1 - 0.12, T.scan1 + 0.05);
  drawScanBar(S, barS, scanA);
  drawIdleLine(S, t);
  drawReticle(S, cam, P, t, (1 - smooth(T.push0 - 0.2, T.push0, t)) * smooth(0.0, 0.4, t) * 0.8 + 0 * smooth(T.out1, T.out1 + 0.3, t));
  const ig = insetGeom(t);
  drawLeader(S, cam, P, ig);
  drawInset(S, t, P, ig);
  // keep the top / bottom bands calm: dim anything that reaches into them
  S.setTransform(1, 0, 0, 1, 0, 0); S.globalCompositeOperation = 'destination-in';
  S.fillStyle = BANDMASK; S.fillRect(0, 0, W, H);
  S.globalCompositeOperation = 'lighter';
  // composite light + bloom
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'lighter';
  X.drawImage(cS, 0, 0);
  B1.globalCompositeOperation = 'source-over'; B1.filter = 'none'; B1.clearRect(0, 0, cB1.width, cB1.height);
  B1.filter = 'blur(3px)'; B1.drawImage(cS, 0, 0, cB1.width, cB1.height); B1.filter = 'none';
  B2.globalCompositeOperation = 'source-over'; B2.filter = 'none'; B2.clearRect(0, 0, cB2.width, cB2.height);
  B2.filter = 'blur(4px)'; B2.drawImage(cB1, 0, 0, cB2.width, cB2.height); B2.filter = 'none';
  const bk = lerp(1, 0.5, clamp((cam[2] - 1.2) / 2.5));
  X.globalAlpha = 0.85 * bk; X.drawImage(cB1, 0, 0, W, H);
  X.globalAlpha = 0.7 * bk; X.drawImage(cB2, 0, 0, W, H);
  X.globalAlpha = 1;
  // vignette + scanlines, then grain
  X.globalCompositeOperation = 'source-over'; X.drawImage(VIG, 0, 0);
  X.globalCompositeOperation = 'overlay'; X.globalAlpha = 0.22; X.drawImage(GRAIN[fi % 4], 0, 0, W, H);
  X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
}
window.DUR = 10;
window.bench = (n = 10) => { const a = performance.now(); for (let i = 0; i < n; i++) frame(i * 0.97 % 10); return (performance.now() - a) / n; };
window.seek = (t) => { frame(clamp(+t, 0, 9.9999)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
