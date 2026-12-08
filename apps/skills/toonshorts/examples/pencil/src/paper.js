'use strict';
// The sketchbook page (made once at load): cream paper with fibre grain, faint ruled lines, spiral binding,
// a coffee ring and pencil shavings. Plus the "real" pink eraser and its crumbs, drawn smooth (not pencil).
const paperC = mk();
function roundPoly(pts, rad, ox = 0, oy = 0) {
  const p = new Path2D(), n = pts.length, l = pts[n - 1], f = pts[0];
  p.moveTo((l[0] + f[0]) / 2 + ox, (l[1] + f[1]) / 2 + oy);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; p.arcTo(a[0] + ox, a[1] + oy, (a[0] + b[0]) / 2 + ox, (a[1] + b[1]) / 2 + oy, rad[i]); }
  p.closePath(); return p;
}
function makePaper() {
  const x = paperC.getContext('2d'), id = x.createImageData(W, H), d = id.data, r = rng(77);
  const gw = 14, gh = 24, grid = new Float32Array((gw + 2) * (gh + 2)); for (let i = 0; i < grid.length; i++) grid[i] = r() - 0.5;
  for (let y = 0; y < H; y++) {
    const gy = y / H * gh, iy = Math.floor(gy), fy = gy - iy, sy = fy * fy * (3 - 2 * fy);
    for (let xx = 0; xx < W; xx++) {
      const gx = xx / W * gw, ix = Math.floor(gx), fx = gx - ix, sx = fx * fx * (3 - 2 * fx);
      const a = grid[iy * (gw + 2) + ix], b = grid[iy * (gw + 2) + ix + 1], c = grid[(iy + 1) * (gw + 2) + ix], e = grid[(iy + 1) * (gw + 2) + ix + 1];
      const blot = lerp(lerp(a, b, sx), lerp(c, e, sx), sy);
      const light = 1 - 0.085 * clamp(Math.hypot(xx - 330, y - 520) / 1700);       // desk lamp from the upper left
      const fine = (r() - 0.5) * 11 + blot * 9, i = (y * W + xx) * 4;
      d[i] = (245 + fine) * light; d[i + 1] = (237 + fine) * light; d[i + 2] = (219 + fine * 1.1) * light * (0.985 + blot * 0.03); d[i + 3] = 255;
    }
  }
  x.putImageData(id, 0, 0);
  // fibres
  x.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const px = r() * W, py = r() * H, a = r() * TAU, l = 5 + r() * 24, c = (r() - 0.5) * 0.9;
    x.strokeStyle = r() < 0.55 ? `rgba(255,252,240,${0.10 + r() * 0.16})` : `rgba(150,132,100,${0.05 + r() * 0.10})`;
    x.lineWidth = 0.6 + r() * 0.9; x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a + c) * l * 0.5, py + Math.sin(a + c) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  // faint ruled lines + margin line (printed, so they never boil)
  for (let y = 158; y < H; y += 64) {
    x.strokeStyle = 'rgba(108,138,172,0.20)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(62, y + 0.5); x.lineTo(W, y + 0.5); x.stroke();
  }
  x.strokeStyle = 'rgba(226,120,138,0.26)'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(121.5, 0); x.lineTo(121.5, H); x.stroke();
  // gutter shade near the binding
  let gr = x.createLinearGradient(0, 0, 120, 0); gr.addColorStop(0, 'rgba(70,52,34,0.26)'); gr.addColorStop(1, 'rgba(70,52,34,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 120, H);
  gr = x.createLinearGradient(0, H - 260, 0, H); gr.addColorStop(0, 'rgba(70,52,34,0)'); gr.addColorStop(1, 'rgba(70,52,34,0.10)');
  x.fillStyle = gr; x.fillRect(0, H - 260, W, 260);
  // coffee ring (lower left)
  {
    const cx = 168, cy = 1778, R = 128;
    x.save(); x.filter = 'blur(1.2px)';
    x.fillStyle = 'rgba(150,104,58,0.035)'; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
    for (let i = 0; i < 220; i++) {
      const a0 = i / 220 * TAU, k = 0.25 + 0.75 * n1(i / 13, 91) * (0.4 + 0.6 * n1(i / 47, 92));
      x.strokeStyle = `rgba(138,92,48,${0.05 + 0.26 * k})`; x.lineWidth = 2.5 + 5 * n1(i / 9, 93);
      x.beginPath(); x.ellipse(cx, cy, R + 2 * n1(i / 30, 94), R * 0.985, 0.2, a0, a0 + TAU / 220 + 0.012); x.stroke();
    }
    x.fillStyle = 'rgba(138,92,48,0.16)'; for (const [dx, dy, s] of [[150, -52, 5], [164, -30, 2.6], [-134, 96, 3.4]]) { x.beginPath(); x.ellipse(cx + dx, cy + dy, s, s * 0.9, 0, 0, TAU); x.fill(); }
    x.restore();
  }
  // pencil shavings + graphite dust (lower right)
  {
    const curl = (cx, cy, R, w, a0, a1, rot) => {
      x.save(); x.translate(cx, cy); x.rotate(rot);
      const band = (ox, oy) => { const p = new Path2D(), n = 22; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), rr = R + w + 3.2 * Math.abs(Math.sin(i * 1.9)); p.lineTo(Math.cos(a) * rr + ox, Math.sin(a) * rr * 0.72 + oy); } for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); p.lineTo(Math.cos(a) * R + ox, Math.sin(a) * R * 0.72 + oy); } p.closePath(); return p; };
      x.save(); x.filter = 'blur(4px)'; x.fillStyle = 'rgba(60,45,30,0.32)'; x.fill(band(5, 8)); x.restore();
      const p = band(0, 0), lg = x.createLinearGradient(-R, -R, R, R); lg.addColorStop(0, '#f1dfba'); lg.addColorStop(0.6, '#dcc193'); lg.addColorStop(1, '#c2a273');
      x.fillStyle = lg; x.fill(p);
      x.save(); x.clip(p); x.strokeStyle = 'rgba(140,105,60,0.35)'; x.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const a = lerp(a0, a1, i / 26); x.beginPath(); x.moveTo(Math.cos(a) * R, Math.sin(a) * R * 0.72); x.lineTo(Math.cos(a + 0.05) * (R + w + 4), Math.sin(a + 0.05) * (R + w + 4) * 0.72); x.stroke(); }
      x.restore();
      x.strokeStyle = '#4a4850'; x.lineWidth = 2.6; x.beginPath();                       // lacquer edge (dark graphite grey)
      for (let i = 0; i <= 22; i++) { const a = lerp(a0, a1, i / 22), rr = R + w + 3.2 * Math.abs(Math.sin(i * 1.9)); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.72); }
      x.stroke(); x.restore();
    };
    curl(888, 1716, 36, 20, 0.4, 5.3, 0.3); curl(968, 1772, 27, 16, 1.2, 6.4, -0.8); curl(822, 1790, 21, 13, -0.6, 3.6, 1.1);
    for (let i = 0; i < 90; i++) { const a = r() * TAU, dd = Math.pow(r(), 0.7) * 120; x.fillStyle = `rgba(50,50,58,${0.18 + r() * 0.4})`; x.beginPath(); x.arc(900 + Math.cos(a) * dd * 1.2, 1756 + Math.sin(a) * dd * 0.6, 0.6 + r() * 1.5, 0, TAU); x.fill(); }
  }
  // spiral binding down the left edge
  for (let y = 40; y < H; y += 62) {
    x.fillStyle = '#2b2521'; x.beginPath(); x.roundRect(27, y - 9, 19, 19, 6); x.fill();
    x.strokeStyle = 'rgba(255,250,235,0.5)'; x.lineWidth = 1.2; x.beginPath(); x.roundRect(26.5, y - 9.5, 20, 20, 6.5); x.stroke();
    for (const oy of [-3, 6]) {
      const wire = () => { x.beginPath(); x.moveTo(-14, y + oy - 4); x.bezierCurveTo(8, y + oy - 22, 40, y + oy - 16, 37, y + oy + 1); };
      x.save(); x.filter = 'blur(2.5px)'; x.translate(4, 6); x.strokeStyle = 'rgba(40,28,18,0.35)'; x.lineWidth = 6; wire(); x.stroke(); x.restore();
      x.strokeStyle = '#6c6c74'; x.lineWidth = 5.4; wire(); x.stroke();
      x.strokeStyle = '#a9a9b2'; x.lineWidth = 3; wire(); x.stroke();
      x.save(); x.translate(-0.6, -1.2); x.strokeStyle = 'rgba(248,248,252,0.85)'; x.lineWidth = 1.1; wire(); x.stroke(); x.restore();
    }
  }
  paperPat = X.createPattern(paperC, 'no-repeat');
}

// ---- the real eraser. (x, y) = centre, rot, h = height above the page (shadow spreads), dirt 0..1
const ER_A = 108, ER_B = 39;
const ER_SPECK = (() => { const r = rng(31), a = []; for (let i = 0; i < 70; i++) a.push([(r() - 0.5) * 2 * ER_A, (r() - 0.5) * 2 * ER_B, 0.5 + r() * 1.1, r()]); return a; })();
function drawEraser(x, y, rot, h = 0, dirt = 0.3) {
  const c = X, sk = 22, th = 17, cs = Math.cos(rot), sn = Math.sin(rot);
  const wp = [[-ER_A + sk, -ER_B], [ER_A, -ER_B], [ER_A - sk, ER_B], [-ER_A, ER_B]].map(([px, py]) => [x + px * cs - py * sn, y + px * sn + py * cs]);
  const rad = [12, 13, 33, 12];
  c.save();
  c.save(); c.filter = `blur(${(6 + h * 0.1).toFixed(1)}px)`; c.fillStyle = `rgba(62,44,36,${(0.46 / (1 + h * 0.012)).toFixed(3)})`;
  c.fill(roundPoly(wp, rad, 6 + h * 0.4, th + 6 + h * 0.6)); c.restore();
  const side = roundPoly(wp, rad, 0, th), top = roundPoly(wp, rad);
  let lg = c.createLinearGradient(x, y - 40, x, y + 50); lg.addColorStop(0, '#cf7184'); lg.addColorStop(1, '#a9495f');
  c.fillStyle = lg; c.fill(side);
  lg = c.createLinearGradient(x + ER_B * sn, y - ER_B * cs, x - ER_B * sn, y + ER_B * cs); lg.addColorStop(0, '#f9b8c0'); lg.addColorStop(0.55, '#f2a0ac'); lg.addColorStop(1, '#e88b9a');
  c.fillStyle = lg; c.fill(top);
  c.save(); c.clip(top);
  for (const [sx, sy, sr, sv] of ER_SPECK) { c.fillStyle = sv < 0.5 ? 'rgba(255,235,238,0.5)' : 'rgba(190,90,110,0.35)'; c.beginPath(); c.arc(x + sx * cs - sy * sn, y + sx * sn + sy * cs, sr, 0, TAU); c.fill(); }
  // soft sheen band
  lg = c.createLinearGradient(x + ER_B * sn, y - ER_B * cs, x, y); lg.addColorStop(0, 'rgba(255,255,255,0.30)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = lg; c.fill(top);
  c.restore();
  // graphite dirt on the worn corner (and a little on the other end)
  c.save(); const both = new Path2D(); both.addPath(side); both.addPath(top); c.clip(both);
  for (const [q, rr, k] of [[2, 84, 1], [3, 44, 0.35]]) {
    const rg = c.createRadialGradient(wp[q][0], wp[q][1] + 4, 2, wp[q][0], wp[q][1] + 4, rr);
    rg.addColorStop(0, `rgba(66,64,76,${0.62 * dirt * k})`); rg.addColorStop(1, 'rgba(66,64,76,0)'); c.fillStyle = rg; c.fillRect(wp[q][0] - rr, wp[q][1] - rr, rr * 2, rr * 2 + 8);
  }
  c.restore();
  c.strokeStyle = 'rgba(255,238,240,0.55)'; c.lineWidth = 1.4; c.stroke(top);
  c.strokeStyle = 'rgba(120,40,60,0.28)'; c.lineWidth = 1.2; c.stroke(side);
  c.restore();
}
function drawCrumb(x, y, rot, s, tone) {
  X.save(); X.translate(x, y); X.rotate(rot);
  X.fillStyle = 'rgba(60,45,40,0.28)'; X.beginPath(); X.ellipse(1.5, 2.4, s * 1.1, s * 0.5, 0, 0, TAU); X.fill();
  X.fillStyle = tone < 0.4 ? '#7d6a70' : tone < 0.7 ? '#a48189' : '#5f5b63';
  X.beginPath(); X.ellipse(0, 0, s, s * 0.42, 0, 0, TAU); X.fill();
  X.fillStyle = 'rgba(255,225,230,0.35)'; X.beginPath(); X.ellipse(-s * 0.2, -s * 0.12, s * 0.5, s * 0.14, 0, 0, TAU); X.fill();
  X.restore();
}
