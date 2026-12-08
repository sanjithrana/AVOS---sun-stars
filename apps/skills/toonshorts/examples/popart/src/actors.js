'use strict';
// Close-up rigs (front face, thumb + bulb horn), the sound burst, lettering shapes, street backdrop.

// ---- front face. o: puff, lid, low (lower lid), squeeze, brow (angle), browY, look, lookY, red, flare, mouth ('flat'|'o'|'purse'), mo, chest, t
function face(o) {
  const p = o.puff || 0, ch = -(o.chest || 0);
  // shoulders + shirt
  const shirt = smoothP([[-470, 700], [-430, 470 + ch], [-250, 372 + ch], [-120, 350 + ch], [0, 420 + ch], [120, 350 + ch], [250, 372 + ch], [430, 470 + ch], [470, 700]]);
  G.shape(rr(-105, 180, 210, 260, 40), PAL.skin, 8);
  G.save(); G.clip(rr(-105, 180, 210, 260, 40)); G.tone(rect(-110, 250, 220, 130), PAL.skinD, 9, 0.46); G.restore();
  G.shape(shirt, PAL.khaki, 9);
  G.save(); G.clip(shirt); G.tone(rect(-480, 380, 230, 400), PAL.khakiD, 10, 0.42); G.tone(rect(300, 420, 200, 300), PAL.khakiD, 10, 0.3); G.restore();
  G.shape(poly([[-128, 340 + ch], [-20, 440 + ch], [-150, 520 + ch], [-250, 380 + ch]]), PAL.khaki, 8);
  G.shape(poly([[128, 340 + ch], [20, 440 + ch], [150, 520 + ch], [250, 380 + ch]]), PAL.khaki, 8);
  G.shape(circ(0, 520 + ch, 13), PAL.cream, 5, 0.3); G.shape(circ(0, 610 + ch, 13), PAL.cream, 5, 0.3);
  G.shape(rr(170, 540 + ch, 120, 90, 10), PAL.khaki, 6, 0.3); G.shape(poly([[170, 540 + ch], [290, 540 + ch], [230, 580 + ch]]), PAL.khaki, 6, 0.3);
  // ears
  for (const s of [-1, 1]) { G.shape(ell(s * (268 + p * 26), -14, 42, 68), PAL.skin, 8); G.brush([[s * (262 + p * 26), -50], [s * (284 + p * 26), -14], [s * (262 + p * 26), 20]], 7); }
  // head
  const head = smoothP(mirror([[0, -338], [140, -320], [238, -216], [262, -50], [254 + 70 * p, 104 + 8 * p], [198 + 62 * p, 240 + 8 * p], [98 + 20 * p, 326], [0, 344]]));
  G.shape(head, PAL.skin, 10);
  G.save(); G.clip(head);
  G.dots(-360, -360, 360, 380, 15, PAL.skinD, (x, y) => 0.95 * smooth(-60, -330 - p * 60, x) * smooth(-380, -100, y) + 0.8 * smooth(250, 350, y));
  const red = o.red || 0;
  if (red > 0) for (const s of [-1, 1]) G.dots(s * 190 - 150, 0, s * 190 + 150, 300, 15, PAL.red, (x, y) => red * 1.15 * (1 - smooth(20, 150 + p * 40, Math.hypot(x - s * (176 + p * 40), y - 140))));
  if (red > 0.6) G.dots(-300, -340, 300, 100, 15, PAL.red, (x, y) => (red - 0.6) * 1.2 * smooth(60, -340, y));
  G.restore();
  for (const s of [-1, 1]) G.fill(ell(s * (150 + p * 46), 96, 26 + p * 16, 18 + p * 12, s * -0.5), PAL.skinL);
  // hair
  const hair = smoothP([[-274, -30], [-296, -200], [-236, -342], [-92, -418], [70, -424], [224, -364], [296, -212], [274, -30], [252, -160], [196, -248], [84, -282], [-50, -262], [-128, -300], [-178, -232], [-240, -150]]);
  G.fill(hair, INK);
  G.brush([[-200, -310], [-100, -380], [20, -390]], 16, 0, PAL.cyan); G.brush([[80, -385], [170, -350], [226, -290]], 12, 0, PAL.cyan); G.brush([[-250, -250], [-262, -180], [-256, -110]], 9, 0, PAL.cyan);
  // brows
  for (const s of [-1, 1]) G.at(s * 118, -168 + (o.browY || 0), s * (o.brow || 0), s, 1, () => G.brush([[-84, 4], [-10, -24], [84, 10]], 34, 0));
  // eyes
  const lid = o.lid || 0, low = o.low || 0, sq = o.squeeze || 0;
  for (const s of [-1, 1]) G.at(s * 114, -76, 0, 1, 1, () => {
    if (sq > 0.5) { G.brush([[s * 62, -34], [s * -46, 0], [s * 62, 34]], 17, 0); G.brush([[s * 70, -52], [s * 96, -66]], 7, 1); G.brush([[s * 76, 44], [s * 100, 58]], 7, 1); return; }
    const eye = smoothP([[-64, 2], [-24, -36], [28, -34], [64, -4], [26, 28], [-24, 26]]);
    G.fill(eye, PAL.white); G.save(); G.clip(eye);
    const lx = (o.look || 0) * 22, ly = (o.lookY || 0) * 10;
    G.fill(circ(lx, 2 + ly, 27), '#6a3716'); G.fill(circ(lx, 2 + ly, 14), INK); G.fill(circ(lx - 9, -8 + ly, 7), PAL.white);
    K.lineWidth = 4; K.stroke(circ(lx, 2 + ly, 27));
    G.fill(rect(-80, -44, 160, lid * 62), PAL.skin); G.fill(rect(-80, 34 - low * 30, 160, 40), PAL.skin);
    K.lineWidth = 7; K.stroke(poly([[-80, -44 + lid * 62], [80, -44 + lid * 62]], false));
    if (low > 0.05) { K.lineWidth = 5; K.stroke(poly([[-80, 34 - low * 30], [80, 34 - low * 30]], false)); }
    G.restore(); G.stroke(eye, 8);
    G.brush([[-58, 40], [0, 50], [56, 38]], 6);
    if (lid > 0.3 && !o.noBags) G.brush([[-40, 58], [4, 66], [44, 56]], 5);
  });
  // nose
  const fl = 1 + (o.flare || 0) * 0.7;
  G.brush([[-20, -70], [-30, 10], [-56 * fl, 66], [-44 * fl, 96], [-14, 92]], 10, 2);
  G.brush([[56 * fl, 66], [46 * fl, 96], [14, 92]], 9, 0); G.brush([[-16, 94], [0, 104], [16, 94]], 8);
  G.fill(ell(-26 * fl, 86, 13 * fl, 8 * fl), INK); G.fill(ell(26 * fl, 86, 13 * fl, 8 * fl), INK);
  G.fill(ell(10, 44, 9, 20, 0.2), PAL.skinL);
  // mouth
  const mo = o.mo || 0;
  if (o.mouth === 'o') { G.fill(ell(0, 228, 22 + mo * 20, 24 + mo * 26), INK); G.fill(ell(0, 240 + mo * 6, 12 + mo * 12, 9 + mo * 10), PAL.red); }
  else if (o.mouth === 'purse') { G.fill(ell(0, 226, 20, 11), INK); for (const s of [-1, 1]) { G.brush([[s * 26, 214], [s * 44, 204]], 6, 1); G.brush([[s * 28, 228], [s * 50, 230]], 6, 1); G.brush([[s * 24, 240], [s * 42, 252]], 6, 1); } }
  else { G.brush([[-54, 226], [0, 214], [54, 226]], 11); G.brush([[-24, 250], [0, 254], [24, 250]], 6); }
  G.brush([[-30, 300], [0, 308], [30, 300]], 6);
  // moustache
  const mu = smoothP(mirror([[0, 114], [70, 104], [150, 122], [216 + 40 * p, 114 - 12 * p], [266 + 46 * p, 66 - 26 * p], [240 + 46 * p, 152 - 8 * p], [154 + 22 * p, 190], [60, 172], [0, 150]]));
  G.fill(mu, INK); G.stroke(mu, 4);
  for (const s of [-1, 1]) G.brush([[s * 40, 130], [s * 112, 136], [s * (186 + 30 * p), 142]], 10, 0, PAL.cyan);
  // puff contour
  if (p > 0.3) for (const s of [-1, 1]) G.brush([[s * (214 + 64 * p), 40], [s * (236 + 70 * p), 130], [s * (196 + 60 * p), 218]], 9 * p, 0);
}

// ---- thumb on the bulb horn. o: thumb (angle), squash 0..1, shake
function hornHand(o) {
  const s = o.squash || 0;
  // trumpet
  const tube = new Path2D(); tube.moveTo(150, 90); tube.bezierCurveTo(300, 90, 350, -30, 318, -150);
  G.stroke(tube, 74); G.stroke(tube, 56, PAL.yellow);
  C.save(); C.lineWidth = 16; C.strokeStyle = PAL.orange; C.setLineDash([2, 22]); C.lineCap = 'round'; C.stroke(tube); C.restore();
  const bell = poly([[274, -140], [364, -150], [470, -330], [220, -300]]);
  G.shape(bell, PAL.yellow, 9);
  G.save(); G.clip(bell); G.tone(rect(330, -340, 160, 220), PAL.orange, 10, 0.46); G.fill(poly([[280, -180], [300, -180], [270, -290], [250, -290]]), PAL.white); G.restore();
  G.shape(ell(345, -318, 132, 46, 0.12), PAL.yellow, 9); G.shape(ell(345, -316, 100, 28, 0.12), INK, 5, 0);
  // handlebar + clamp
  G.shape(rr(-760, 26, 640, 76, 20), INK, 6);
  G.brush([[-740, 44], [-140, 44]], 9, 3, PAL.grey);
  G.shape(rr(-176, 10, 96, 110, 14), PAL.cream, 8); G.shape(circ(-128, 40, 11), INK, 3, 0); G.shape(circ(-128, 90, 11), INK, 3, 0);
  // bulb
  const rx = 146 * (1 + 0.22 * s), ry = 142 * (1 - 0.44 * s), cy = 82 + 142 * 0.44 * s;
  const bulb = ell(64, cy, rx, ry);
  G.shape(bulb, INK, 9);
  G.fill(smoothP([[-30, cy - ry * 0.45], [20, cy - ry * 0.78], [80, cy - ry * 0.74], [40, cy - ry * 0.56], [0, cy - ry * 0.2]]), PAL.white);
  G.fill(ell(140, cy - ry * 0.5, 16, 10, 0.6), PAL.white);
  G.save(); G.clip(bulb); G.dots(-100, cy - 160, 240, cy + 160, 13, PAL.cyan, (x, y) => 0.75 * smooth(cy + ry * 0.1, cy + ry * 0.95, y) * smooth(-80, 120, x)); G.restore();
  if (s > 0.2) for (const k of [-1, 1]) G.brush([[64 + k * rx * 0.55, cy - ry * 0.75], [64 + k * rx * 0.86, cy - ry * 0.2], [64 + k * rx * 0.8, cy + ry * 0.3]], 8 * s, 0, PAL.white);
  // arm + cuff
  G.shape(poly([[-470, -60], [-330, -170], [-560, -640], [-800, -520]]), PAL.skin, 9);
  G.save(); G.clip(poly([[-470, -60], [-330, -170], [-560, -640], [-800, -520]])); G.tone(rect(-800, -640, 330, 600), PAL.skinD, 11, 0.42); G.restore();
  G.shape(poly([[-560, -300], [-380, -380], [-560, -760], [-860, -620]]), PAL.khaki, 9);
  G.brush([[-548, -306], [-470, -344], [-392, -378]], 12, 3);
  // back of the hand
  const back = smoothP([[-462, -30], [-450, -128], [-340, -176], [-224, -156], [-168, -84], [-176, 6], [-320, 20], [-462, 16]]);
  G.shape(back, PAL.skin, 9);
  G.save(); G.clip(back); G.tone(rect(-470, -180, 120, 220), PAL.skinD, 11, 0.42); G.restore();
  // thumb (behind the finger rolls, over the bulb)
  G.at(-214, -74, o.thumb || 0, 1, 1, () => {
    const th = smoothP([[-40, -50], [70, -56], [168, -50], [236, -28], [252, 6], [232, 38], [160, 48], [60, 54], [-40, 58]]);
    G.shape(th, PAL.skin, 9);
    G.save(); G.clip(th); G.tone(rect(-40, 20, 300, 50), PAL.skinD, 11, 0.42); G.restore();
    G.shape(roundPoly([[168, -52, 8], [226, -36, 16], [246, -4, 12], [206, -10, 10], [170, -20, 8]]), PAL.cream, 6, 0.3);
    G.brush([[92, -50], [100, -30], [94, -12]], 6); G.brush([[110, -52], [116, -36]], 5);
  });
  // four finger rolls gripping the bar
  for (let i = 0; i < 4; i++) {
    const x = -458 + i * 66, f = rr(x, -26 + (i === 0 ? 10 : 0), 62, 150 - (i === 0 ? 14 : 0), 31);
    G.shape(f, PAL.skin, 8);
    G.save(); G.clip(f); G.tone(rect(x, 70, 62, 60), PAL.skinD, 11, 0.42); G.restore();
    G.brush([[x + 14, 22], [x + 31, 14], [x + 48, 22]], 6); G.brush([[x + 16, 38], [x + 31, 32], [x + 46, 38]], 4);
  }
}

// ---- lettering shapes (drawn, no font). Each returns a Path2D in a 100-high box.
const LET = {
  B: () => { const p = new Path2D(); p.moveTo(0, 0); p.lineTo(56, 0); p.quadraticCurveTo(96, 0, 96, 28); p.quadraticCurveTo(96, 46, 76, 50); p.quadraticCurveTo(102, 54, 102, 76); p.quadraticCurveTo(102, 100, 60, 100); p.lineTo(0, 100); p.closePath(); p.roundRect(34, 20, 26, 14, 6); p.roundRect(34, 62, 30, 16, 7); return p; },
  E: () => poly([[0, 0], [88, 0], [84, 25], [36, 25], [36, 38], [74, 38], [72, 61], [36, 61], [36, 75], [88, 75], [86, 100], [0, 100]]),
  P: () => { const p = new Path2D(); p.moveTo(0, 0); p.lineTo(58, 0); p.quadraticCurveTo(102, 0, 102, 34); p.quadraticCurveTo(102, 68, 58, 68); p.lineTo(36, 68); p.lineTo(36, 100); p.lineTo(0, 100); p.closePath(); p.roundRect(34, 22, 30, 22, 9); return p; },
  X: () => { const p = poly([[2, 0], [46, 0], [36, 64], [12, 64]]); p.roundRect(8, 76, 30, 24, 8); return p; },
};
function word(str, k, t) {       // centred on 0,0; k = pop scale
  let x = 0; const adv = { B: 112, E: 98, P: 110, X: 56 };
  const total = [...str].reduce((a, c) => a + adv[c], 0);
  x = -total / 2;
  [...str].forEach((c, i) => {
    const ki = clamp(k * 1.25 - i * 0.07), sc = eBack(ki, 2.6), bob = Math.sin(t * 22 + i * 1.7) * 4;
    G.at(x + adv[c] / 2, bob - Math.sin(i * 1.3) * 10, (hash(i * 3.3) - 0.5) * 0.22 + Math.sin(t * 17 + i) * 0.03, sc * (1 + i * 0.05), sc * (1 + i * 0.05), () => {
      G.translate(-adv[c] / 2, -50);
      const p = LET[c]();
      G.save(); G.translate(9, 11); G.fill(p, INK, 'evenodd'); K.lineWidth = 12; K.strokeStyle = INK; K.stroke(p); G.restore();
      G.fill(p, PAL.yellow, 'evenodd');
      C.save(); C.clip(p, 'evenodd'); C.fillStyle = pat(PAL.red, 6, 0.45); C.fillRect(-10, 52, 130, 60); C.restore();
      K.lineWidth = 7; K.strokeStyle = INK; K.stroke(p);
    });
    x += adv[c];
  });
}

// ---- comic sound burst
function burst(cx, cy, r, t, seed = 0) {
  const j = Math.floor(t * 12) + seed;
  G.save(); G.translate(14, 18); G.fill(star(cx, cy, 15, r * 0.66, r * 1.04, j, 0.1), INK); G.restore();
  G.shape(star(cx, cy, 15, r * 0.66, r * 1.04, j, 0.1), PAL.red, 10);
  const mid = star(cx, cy, 13, r * 0.5, r * 0.84, j + 40, 0.3);
  G.shape(mid, PAL.yellow, 8, 0.3);
  G.save(); G.clip(mid); G.dots(cx - r, cy - r, cx + r, cy + r, 17, PAL.orange, (x, y) => 0.9 * smooth(r * 0.42, r * 0.84, Math.hypot(x - cx, y - cy))); G.restore();
  const core = star(cx, cy, 11, r * 0.32, r * 0.56, j + 80, 0.7);
  G.shape(core, PAL.white, 7, 0.3);
}
// radial flat rays (colour plate only)
function rays(cx, cy, n, rot, col, r = 2600, duty = 0.5) {
  const p = new Path2D();
  for (let i = 0; i < n; i++) { const a0 = rot + i / n * TAU, a1 = a0 + TAU / n * duty; p.moveTo(cx, cy); p.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); p.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r); p.closePath(); }
  C.fillStyle = col; C.fill(p);
}
// ink speed lines pointing at a centre
function speedLines(cx, cy, n, rIn, rOut, seed, col = INK, w = 0.014, jitter = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = (i + (hash(seed + i * 1.7) - 0.5) * 0.9) / n * TAU, ri = rIn * (1 + (hash(seed + i * 5.1) - 0.3) * jitter), ww = w * (0.5 + hash(seed + i * 2.3));
    G.fill(poly([[cx + Math.cos(a) * ri, cy + Math.sin(a) * ri], [cx + Math.cos(a - ww) * rOut, cy + Math.sin(a - ww) * rOut], [cx + Math.cos(a + ww) * rOut, cy + Math.sin(a + ww) * rOut]]), col);
  }
}

// ---- street backdrop
const BLD = (() => {
  const r = rng(77), a = []; let x = -260;
  const cols = [PAL.pink, PAL.cream, PAL.yellow, '#ff9f8a', PAL.white, '#8fd9f2'];
  while (x < 3200) { const w = 150 + Math.floor(r() * 120); a.push({ x, w, h: 170 + Math.floor(r() * 100), col: cols[a.length % cols.length], kind: Math.floor(r() * 3), seed: Math.floor(r() * 1000) }); x += w - 4; }
  return a;
})();
function building(b) {
  const { w, h, seed } = b;
  const body = rect(0, -h, w, h);
  G.shape(body, b.col, 5, 0.5);
  G.save(); G.clip(body); G.tone(rect(w * 0.68, -h, w * 0.4, h), PAL.navy, 6, 0.3); G.restore();
  G.shape(rect(-6, -h - 12, w + 12, 14), PAL.cream, 4, 0.4);
  // rooftop things
  if (b.kind === 0) { G.shape(rr(w * 0.2, -h - 52, 46, 40, 6), INK, 3, 0); G.stroke(poly([[w * 0.2 + 8, -h - 12], [w * 0.2 + 8, -h - 20]], false), 4); G.brush([[w * 0.2 + 6, -h - 46], [w * 0.2 + 22, -h - 46]], 4, 0, PAL.cyan); }
  else if (b.kind === 1) { G.stroke(poly([[w * 0.7, -h - 12], [w * 0.7, -h - 40]], false), 4); G.shape(ell(w * 0.7 + 6, -h - 44, 20, 12, -0.6), PAL.cream, 3.5, 0.3); }
  else { G.shape(rect(w * 0.5, -h - 40, 50, 28), b.col, 4, 0.3); G.fill(rect(w * 0.5 + 16, -h - 34, 16, 22), INK); }
  // windows
  const cols = Math.max(2, Math.floor(w / 62)), rows = Math.floor((h - 96) / 62), gx = w / cols;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * gx + gx / 2 - 19, y = -h + 20 + j * 62, k = hash(seed + i * 7 + j * 13);
    G.shape(rr(x, y, 38, 44, 4), k > 0.55 ? PAL.navy : PAL.cyan, 3.5, 0.3);
    if (k > 0.55) { G.fill(rect(x + 3, y + 3, 14, 38), k > 0.8 ? PAL.red : PAL.cream); }
    else { K.lineWidth = 2.5; K.stroke(poly([[x + 19, y], [x + 19, y + 44]], false)); G.fill(poly([[x + 4, y + 30], [x + 14, y + 6], [x + 20, y + 6], [x + 10, y + 30]]), PAL.white); }
    G.fill(rect(x - 4, y + 44, 46, 6), PAL.cream); K.lineWidth = 2.5; K.stroke(rect(x - 4, y + 44, 46, 6));
    if (k < 0.12) { G.shape(rr(x + 6, y + 50, 26, 16, 3), PAL.white, 3, 0); }
  }
  // shop floor: opening, sign, awning
  G.fill(rr(14, -70, w - 28, 70, 4), PAL.navy); G.stroke(rr(14, -70, w - 28, 70, 4), 4);
  for (let i = 0; i < 3; i++) G.shape(rr(24 + i * (w - 60) / 3, -30 - hash(seed + i) * 14, (w - 70) / 3, 30 + hash(seed + i) * 14, 4), [PAL.yellow, PAL.red, PAL.cream, PAL.cyan][(seed + i) % 4], 3, 0.2);
  const sg = rr(10, -108, w - 20, 26, 4); G.shape(sg, [PAL.yellow, PAL.red, PAL.cyan, PAL.white][seed % 4], 4, 0.3);
  for (let i = 0; i < Math.floor((w - 50) / 16); i++) G.fill(rr(22 + i * 16, -102 + (hash(seed + i * 3) > 0.5 ? 0 : 4), 8 + hash(seed + i) * 4, 10 + hash(seed + i * 5) * 5, 2), INK);
  const aw = poly([[6, -82], [w - 6, -82], [w + 8, -52], [-8, -52]]);
  G.fill(aw, PAL.cream); G.save(); G.clip(aw);
  for (let i = 0; i < 12; i++) G.fill(poly([[-10 + i * 30, -82], [5 + i * 30, -82], [3 + i * 30, -52], [-14 + i * 30, -52]]), seed % 2 ? PAL.red : PAL.cyan);
  G.restore(); G.stroke(aw, 4.5);
}
function skyCloud(x, y, s) { G.at(x, y, 0, s, s, () => G.cloud([[0, 0, 40], [-50, 14, 30], [52, 12, 32], [-14, -22, 30], [28, -16, 28], [-90, 24, 18], [92, 24, 18]], PAL.white, 5)); }
function street(horizon, scroll, scale = 1, t = 0) {
  G.save(); G.translate(0, horizon); G.scale(scale);
  for (const b of BLD) { const x = b.x - scroll; if (x > W / scale + 40 || x + b.w < -40) continue; G.save(); G.translate(x, 0); building(b); G.restore(); }
  // poles and wires
  for (let i = 0; i < 8; i++) {
    const x = 130 + i * 470 - scroll; if (x < -500 || x > W / scale + 500) continue;
    K.lineWidth = 2.5; K.strokeStyle = INK;
    for (const dy of [-244, -232, -214]) { const p = new Path2D(); p.moveTo(x, dy); p.quadraticCurveTo(x + 235, dy + 46 + (dy + 244) * 0.5, x + 470, dy); K.stroke(p); }
    G.shape(rect(x - 6, -260, 12, 260), PAL.grey, 4, 0.4); G.shape(rect(x - 34, -250, 68, 8), INK, 3, 0); G.shape(rr(x - 16, -214, 32, 26, 4), PAL.cream, 3.5, 0.3);
    for (let k = 0; k < 2; k++) { const bx = x + 150 + k * 30 + i * 13, by = -244 + 36 - 6; G.fill(ell(bx, by - 2 + Math.max(0, Math.sin(t * 3 + k + i)) * -2, 8, 6), INK); G.fill(circ(bx + 6, by - 8, 4), INK); }
  }
  G.restore();
}
