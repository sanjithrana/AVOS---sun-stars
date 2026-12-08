'use strict';
// Timeline. Camera and the repaint wave run at the full 30 fps; the gardener is posed on 2s and every stroke is
// re-laid ("boils") in thirds every 3 frames. Everything is a pure function of t.
const L_BEFORE = new Layer(false), L_AFTER = new Layer(false), L_D1 = new Layer(true), L_D2 = new Layer(true);
L_BEFORE.set(BEFORE); L_AFTER.set(AFTER);
const D1 = new Strokes(8192), D2 = new Strokes(1024), DUMMY = new Strokes(4096);

function camera(t) {
  const K = [[0, 0], [1.9, 0.12, 'lin'], [2.55, 1], [4.0, 1.04, 'lin'], [8.0, 2], [10, 2.06, 'lin']];
  const f = kf(t, K);
  const A = [470, 1095, 1.36], B = [470, 1085, 1.85], C = [540, 960, 1.0];
  let c;
  if (f <= 1) c = [lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f)];
  else if (f <= 2) { const u = f - 1; c = [lerp(B[0], C[0], u), lerp(B[1], C[1], u), Math.exp(lerp(Math.log(B[2]), Math.log(C[2]), u))]; }
  else c = [C[0], C[1] + (f - 2) * 60, 1 + (f - 2) * 0.5];
  if (t < 2) c[2] += 0.04 * t;
  return c;
}

function pose(t) {
  const p = { viv: smooth(4.5, 5.6, t) };
  // two shuffling steps: back foot then front foot
  const s1 = inv(0.15, 0.55, t), s2 = inv(0.7, 1.1, t);
  const xb = lerp(-64, -30, eOut(s1)), xf = lerp(-2, 34, eOut(s2));
  p.x = 330 + kf(t, [[4.9, 0], [5.3, -16], [10, -16]]);
  const back = inv(4.95, 5.3, t);
  p.footB = [xb - 0 * back, -14 * Math.sin(PI * s1) - 10 * Math.sin(PI * inv(4.9, 5.15, t)), -0.25 * Math.sin(PI * s1)];
  p.footF = [xf, -14 * Math.sin(PI * s2) - 10 * Math.sin(PI * inv(5.05, 5.3, t)), -0.25 * Math.sin(PI * s2)];
  const body = lerp(-36, 0, (eOut(s1) + eOut(s2)) / 2);
  p.x += body * GK * 0.0; p.shiftX = body;
  p.bob = 5 * Math.sin(PI * s1) + 5 * Math.sin(PI * s2) + 1.6 * Math.sin(t * 2.2) + kf(t, [[1.3, 0], [1.62, -5], [2.0, 4], [2.4, 0]]);
  p.shrug = kf(t, [[1.3, 0], [1.62, 9], [2.0, -3], [2.3, 0]]) + 5 * smooth(4.05, 4.25, t) * (1 - smooth(4.5, 5.0, t));
  p.lean = kf(t, [[0, 0.46], [1.3, 0.47], [1.62, 0.40], [2.0, 0.54], [2.5, 0.50], [4.05, 0.52], [4.3, 0.30, 'out'], [5.0, 0.34], [7.0, 0.15], [8.3, 0.11], [10, 0.12]]) + 0.012 * Math.sin(t * 2.2);
  p.headAng = kf(t, [[0, 0.30], [1.3, 0.34], [1.62, 0.22], [2.0, 0.52], [2.5, 0.44], [4.05, 0.48], [4.3, 0.20, 'out'], [4.9, 0.22], [6.9, -0.52], [7.6, -0.50], [8.2, -0.60], [10, -0.58]]);
  p.sad = 1 - smooth(4.1, 4.4, t);
  p.eyeWide = smooth(4.08, 4.25, t) * (1 - smooth(7.3, 7.9, t));
  p.smile = kf(t, [[7.3, 0], [8.2, 1, 'back'], [10, 1]]);
  p.hatBack = kf(t, [[7.75, 0], [8.25, 1, 'back'], [10, 1]]);
  p.farArm = kf(t, [[7.2, 0], [7.8, 1], [8.45, 1], [9.0, 0.0], [10, 0]]);
  p.blink = (t > 0.8 && t < 0.92) || (t > 3.1 && t < 3.2) || (t > 6.0 && t < 6.1) || (t > 9.15 && t < 9.3) ? 1 : (t > 1.62 && t < 2.3 ? 0.75 : 0);
  p.sway = 0.5 * Math.sin(t * 2.6) + kf(t, [[4.05, 0], [4.25, -1.4], [4.6, 0.8], [5.0, 0]]) + 0.5 * smooth(6.5, 8, t) * Math.sin(t * 3.4);
  // near arm + can: hang, lift back (anticipation), tip with a shaky arm, lower
  const shake = smooth(2.75, 3.0, t) * (1 - smooth(3.95, 4.15, t));
  const hx = kf(t, [[0, 96], [2.0, 96], [2.4, 78, 'out'], [2.9, 158, 'back'], [4.0, 160], [4.5, 120, 'out'], [7.5, 104], [10, 100]]);
  const hy = kf(t, [[0, -152], [2.0, -152], [2.4, -176, 'out'], [2.9, -236, 'back'], [4.0, -232], [4.5, -180, 'out'], [7.5, -150], [10, -148]]);
  p.hand = [hx + shake * 3 * Math.sin(t * 31), hy + shake * 4 * Math.sin(t * 27 + 1) + 2 * Math.sin(t * 2.2)];
  p.canRot = kf(t, [[0, 0.06], [2.0, 0.06], [2.4, -0.22, 'out'], [2.9, 0.86, 'back'], [4.0, 0.90], [4.5, 0.2, 'out'], [5.2, 0.05], [10, 0.05]]) + shake * 0.035 * Math.sin(t * 29) + 0.03 * Math.sin(t * 1.7);
  p.x += p.shiftX * GK;
  return p;
}
const q2 = (t) => Math.floor(t * 15 + 1e-6) / 15;
const roseAt = (t) => { DUMMY.reset(); return gardener(DUMMY, pose(q2(t))).rose; };

function frame(t) {
  const cam = camera(t), step = Math.floor(t * 30 / 3 + 1e-6), tp = q2(t);
  D1.reset(); D2.reset();
  const sf = sunflower(D1, t);
  drops(D1, t, roseAt);
  gardener(D1, pose(tp));
  butterfly(D2, t, 0); butterfly(D2, t, 1); petals(D2, t);
  L_D1.set(D1); L_D2.set(D2);
  beginPaint(cam, t, step, 1 - smooth(4.0, 5.6, t));
  if (t < 8.2) L_BEFORE.draw();
  L_AFTER.draw(0, AFTER_SPLIT);
  L_D1.draw();
  L_AFTER.draw(AFTER_SPLIT);
  L_D2.draw();
  endPaint(smooth(4.2, 7.5, t));
}
window.DUR = 10;
window.seek = (t) => { frame(clamp(+t, 0, 9.9999)); gl.finish(); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
