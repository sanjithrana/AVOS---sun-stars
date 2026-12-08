// Clay Duck — a ball of yellow modelling clay tries to become a duck, gets it wrong twice, and a giant
// thumb fixes it with one press. The set is one ray-marched shader (shader.js); this file animates the
// blob poses (on 2s, with per-pose clay "chatter"), the thumb and the camera. Pure function of t.
import * as THREE from 'three';
import { FRAG, NS } from './shader.js';
import { makePost } from './post.js';
import * as TL from './timeline.js';

const W = 1080, H = 1920;
window.DUR = 10;
const params = new URLSearchParams(location.search);
const SS = +(params.get('ss') || 2);

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => { t = clamp(t); return t * t * t; };
const backOut = (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
const fract = (x) => x - Math.floor(x);
const hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453);
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b, ef] = keys[i];
      return lerp(a, b, (ef || ease)((t - t0) / Math.max(1e-6, t1 - t0)));
    }
  }
  return keys[keys.length - 1][1];
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));

// ------------------------------------------------------------------ renderer + set shader
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
document.body.appendChild(renderer.domElement);

const SLOTS = ['body', 'head', 'beakU', 'beakL', 'mouth', 'wingA', 'wingB', 'tail', 'footA', 'footB', 'eyeA', 'eyeB', 'pupA', 'pupB', 'lump1', 'lump2', 'tuft', 'lostEye', 'lostPup'];
const IDX = Object.fromEntries(SLOTS.map((n, i) => [n, i]));
const YEL = [0.90, 0.47, 0.014], ORA = [0.93, 0.17, 0.012], WHT = [0.92, 0.9, 0.84], BLK = [0.018, 0.018, 0.024], MOU = [0.2, 0.012, 0.02], LID = [0.9, 0.46, 0.014];
const SLOT_COL = { body: YEL, head: YEL, beakU: ORA, beakL: ORA, mouth: MOU, wingA: YEL, wingB: YEL, tail: YEL, footA: ORA, footB: ORA, eyeA: WHT, eyeB: WHT, pupA: BLK, pupB: BLK, lump1: YEL, lump2: YEL, tuft: YEL, lostEye: WHT, lostPup: BLK };
const SLOT_K = { body: 0.3, head: 0.2, beakU: 0.05, beakL: 0.05, mouth: 0.03, wingA: 0.06, wingB: 0.06, tail: 0.14, footA: 0.05, footB: 0.05, eyeA: 0.03, eyeB: 0.03, pupA: 0.015, pupB: 0.015, lump1: 0.28, lump2: 0.28, tuft: 0.07, lostEye: 0.03, lostPup: 0.015 };
const SLOT_GL = { pupA: 0.85, pupB: 0.85, lostPup: 0.85, eyeA: 0.3, eyeB: 0.3, lostEye: 0.3, mouth: 0.3 };

const U = {
  uCamPos: { value: V() }, uCamR: { value: V() }, uCamU: { value: V() }, uCamF: { value: V() }, uTan: { value: 0.23 }, uAspect: { value: W / H },
  uSeed: { value: 0 }, uEffort: { value: 0 }, uTrailX: { value: -9 }, uFlick: { value: 1 },
  uC: { value: SLOTS.map(() => V()) }, uR: { value: SLOTS.map(() => V(0.03, 0.03, 0.03)) }, uM: { value: SLOTS.map(() => new THREE.Matrix3()) },
  uK: { value: SLOTS.map((n) => SLOT_K[n]) }, uCol: { value: SLOTS.map((n) => V(...SLOT_COL[n])) }, uGl: { value: SLOTS.map((n) => SLOT_GL[n] || 0.04) },
  uBound: { value: new THREE.Vector4(0, 1, 0, 2) },
  uTexC: { value: V() }, uTexM: { value: new THREE.Matrix3() },
  uDentC: { value: V(0, 60, 0) }, uDentR: { value: V(0.5, 0.5, 0.3) }, uDentM: { value: new THREE.Matrix3() }, uDentOn: { value: 0 }, uPrintR: { value: 0.5 },
  uTP: { value: V(0, 40, 0) }, uTM: { value: new THREE.Matrix3() },
  uRingC: { value: [V(), V()] }, uRingR: { value: [new THREE.Vector2(0.2, 0), new THREE.Vector2(0.2, 0)] }, uRingM: { value: new THREE.Matrix3() },
  uGrooveR: { value: V() },
};
const setMat = new THREE.ShaderMaterial({
  uniforms: U, fragmentShader: FRAG,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  depthTest: false, depthWrite: false, blending: THREE.NoBlending,
});
const post = makePost(renderer, W, H, SS);

// ------------------------------------------------------------------ poses (local frame: +x forward, +y up, +z toward the camera side)
function mk(spec) {
  const o = {};
  for (const n of SLOTS) {
    const s = spec[n];
    if (s) o[n] = { c: V(...s.c), r: typeof s.r === 'number' ? V(s.r, s.r, s.r) : V(...s.r), q: Q(...(s.e || [0, 0, 0])) };
    else o[n] = { c: V(...(spec._hide || spec.body.c)), r: V(0.03, 0.03, 0.03), q: Q() };
  }
  return o;
}
const clone = (P) => { const o = {}; for (const n of SLOTS) o[n] = { c: P[n].c.clone(), r: P[n].r.clone(), q: P[n].q.clone() }; return o; };
function mixP(A, B, u) {
  const o = {};
  for (const n of SLOTS) o[n] = { c: A[n].c.clone().lerp(B[n].c, u), r: A[n].r.clone().lerp(B[n].r, u), q: A[n].q.clone().slerp(B[n].q, clamp(u)) };
  return o;
}
function squash(P, sy, pivotY = 0) {
  const sx = 1 / Math.sqrt(Math.max(sy, 0.05));
  for (const n of SLOTS) { const s = P[n]; s.c.x *= sx; s.c.z *= sx; s.c.y = pivotY + (s.c.y - pivotY) * sy; s.r.x *= sx; s.r.z *= sx; s.r.y *= sy; }
  return P;
}
function rotGroup(P, names, pivot, q) {
  for (const n of names) { const s = P[n]; s.c.sub(pivot).applyQuaternion(q).add(pivot); s.q.premultiply(q); }
  return P;
}
// eyes pressed onto the head: white ball half sunk in, pupil pressed on top; gaze = [forward, up, side] nudge
function setEyes(P, gaze = [0, 0, 0], open = 1) {
  const h = P.head, R = (h.r.x + h.r.y + h.r.z) / 3;
  for (const [e, p, sg] of [['eyeA', 'pupA', 1], ['eyeB', 'pupB', -1]]) {
    const dir = V(0.66, 0.3, 0.62 * sg).normalize();
    const er = 0.21 * open + 0.03 * (1 - open);
    P[e].c.copy(h.c).add(dir.clone().multiplyScalar(R - 0.05).applyQuaternion(h.q));
    P[e].r.set(er, er * 1.08, er); P[e].q.copy(h.q);
    const g = dir.clone().add(V(0.45 + gaze[0], gaze[1], gaze[2])).normalize();
    P[p].c.copy(P[e].c).add(g.multiplyScalar(0.135).applyQuaternion(h.q));
    P[p].r.set(0.105, 0.115, 0.105); P[p].q.copy(h.q);
  }
}
const BALL_R = 0.95;
const BALL = mk({ body: { c: [0, BALL_R, 0], r: BALL_R } });
const BLOB1 = mk({
  body: { c: [0.05, 0.76, 0], r: [1.22, 0.76, 1.05] },
  lump1: { c: [-0.48, 1.42, 0.05], r: [0.62, 0.6, 0.58] },
  lump2: { c: [0.72, 1.18, 0.12], r: [0.5, 0.46, 0.5] },
  tuft: { c: [-0.3, 2.05, 0.05], r: [0.26, 0.3, 0.26] },
});
const SAG = mk({
  body: { c: [0, 0.5, 0], r: [1.42, 0.52, 1.25] },
  lump1: { c: [-0.5, 0.72, 0.05], r: [0.6, 0.42, 0.55] },
  lump2: { c: [0.7, 0.62, 0.1], r: [0.5, 0.36, 0.48] },
  tuft: { c: [-0.55, 0.95, 0.05], r: [0.22, 0.16, 0.22] },
});
const WRONG = mk({
  body: { c: [0, 0.9, 0], r: [1.08, 0.86, 0.92] },
  head: { c: [0.72, 1.98, 0], r: [0.66, 0.64, 0.64] },
  beakU: { c: [-0.76, 1.98, 0], r: [0.58, 0.11, 0.38], e: [0, 0, 2.5] },       // the beak, sticking out of its back
  beakL: { c: [-0.78, 1.82, 0], r: [0.46, 0.09, 0.3], e: [0, 0, 2.5] },
  lump1: { c: [0.68, 2.78, 0.27], r: [0.075, 0.26, 0.075] },                    // legs (the lump slots turn orange) ...
  lump2: { c: [0.68, 2.78, -0.27], r: [0.075, 0.26, 0.075] },
  footA: { c: [0.74, 3.03, 0.31], r: [0.36, 0.075, 0.27], e: [0.22, 0, 0.12] }, // ... and webbed feet, on top of its head
  footB: { c: [0.74, 3.03, -0.31], r: [0.36, 0.075, 0.27], e: [-0.22, 0, 0.12] },
  wingA: { c: [-0.05, 0.98, 0.86], r: [0.5, 0.34, 0.14], e: [0, 0, -0.2] },
  wingB: { c: [-0.05, 0.98, -0.86], r: [0.5, 0.34, 0.14], e: [0, 0, -0.2] },
  tail: { c: [-1.08, 1.2, 0], r: [0.36, 0.28, 0.3], e: [0, 0, -0.5] },
  eyeA: { c: [1, 2, 0.4], r: 0.2 }, eyeB: { c: [1, 2, -0.4], r: 0.2 }, pupA: { c: [1, 2, 0.4], r: 0.1 }, pupB: { c: [1, 2, -0.4], r: 0.1 },
});
const PANCAKE = mk({
  body: { c: [0, 0.21, 0], r: [1.6, 0.22, 1.45] },
  head: { c: [0.45, 0.2, 0], r: [0.9, 0.2, 0.8] },
  beakU: { c: [-0.98, 0.3, -0.3], r: [0.42, 0.13, 0.34] },
  beakL: { c: [-1.02, 0.28, 0.36], r: [0.3, 0.12, 0.26] },
  footA: { c: [0.15, 0.3, 1.02], r: [0.36, 0.13, 0.26] },
  footB: { c: [0.3, 0.3, -1.05], r: [0.36, 0.13, 0.26] },
  eyeA: { c: [1.12, 0.33, 0.44], r: [0.27, 0.1, 0.27] }, pupA: { c: [1.12, 0.4, 0.44], r: [0.12, 0.055, 0.12] },
  eyeB: { c: [1.05, 0.33, -0.46], r: [0.27, 0.1, 0.27] }, pupB: { c: [1.05, 0.4, -0.46], r: [0.12, 0.055, 0.12] },
  wingA: { c: [-0.25, 0.25, 0.85], r: [0.5, 0.18, 0.3] }, wingB: { c: [-0.25, 0.25, -0.9], r: [0.5, 0.18, 0.3] },
  tail: { c: [-1.3, 0.22, 0], r: [0.3, 0.18, 0.3] },
});
const DUCK = mk({
  body: { c: [-0.05, 0.95, 0], r: [1.12, 0.9, 0.95], e: [0, 0, 0.08] },
  head: { c: [0.6, 2.02, 0], r: [0.68, 0.66, 0.66] },
  beakU: { c: [1.3, 1.99, 0], r: [0.4, 0.1, 0.3] },
  beakL: { c: [1.24, 1.88, 0], r: [0.32, 0.08, 0.24] },
  mouth: { c: [1.1, 1.93, 0], r: 0.04 },
  wingA: { c: [-0.72, 1.3, 0.74], r: [0.5, 0.32, 0.14], e: [0, 0.3, -0.35] },
  wingB: { c: [-0.3, 1.1, -0.88], r: [0.58, 0.36, 0.14], e: [0, 0, -0.3] },
  tail: { c: [-1.1, 1.5, 0], r: [0.42, 0.26, 0.3], e: [0, 0, -0.7] },
  footA: { c: [0.38, 0.08, 0.42], r: [0.42, 0.09, 0.28], e: [0, -0.25, 0] },
  footB: { c: [0.38, 0.08, -0.42], r: [0.42, 0.09, 0.28], e: [0, 0.25, 0] },
  tuft: { c: [0.5, 2.72, 0], r: [0.1, 0.2, 0.1], e: [0, 0, -0.4] },
  eyeA: { c: [1, 2, 0.4], r: 0.2 }, eyeB: { c: [1, 2, -0.4], r: 0.2 }, pupA: { c: [1, 2, 0.4], r: 0.1 }, pupB: { c: [1, 2, -0.4], r: 0.1 },
});
const DENT_PAN = { c: V(0, 0.76, 0.1), r: V(1.0, 0.85, 0.5), q: Q(-Math.PI / 2, 0, 0), pr: 0.6 };
const DENT_DUCK = { c: V(0.3, 0.84, 1.1), r: V(0.62, 0.62, 0.3), q: Q(0, 0.25, 0), pr: 0.55 };
const HEAD_W = ['head', 'eyeA', 'eyeB', 'pupA', 'pupB', 'footA', 'footB', 'lump1', 'lump2'];
const HEAD_D = ['head', 'eyeA', 'eyeB', 'pupA', 'pupB', 'beakU', 'beakL', 'mouth', 'tuft'];
const YAW = -0.42;
const X0 = -1.55;

const rootX = (t) => track([[0, X0], [TL.ROLL_STOP, 0.38, easeOut], [1.2, -0.07], [TL.SETTLE, 0]], t);

function wrongPose(t) {
  const P = clone(WRONG);
  const hy = track([[TL.TRY2.lookA - 0.05, 0], [TL.TRY2.lookA + 0.2, 0.75], [TL.TRY2.lookB - 0.05, 0.75], [TL.TRY2.lookB + 0.22, -0.7], [TL.TRY2.lookUp - 0.1, -0.7], [TL.TRY2.lookUp + 0.15, 0.1]], t);
  const pitch = sstep(TL.TRY2.lookUp, TL.TRY2.lookUp + 0.2, t) * 0.42;
  const up = sstep(TL.TRY2.lookUp, TL.TRY2.lookUp + 0.2, t);
  setEyes(P, [0, 0.55 * up, hy * 0.5], 1 + 0.12 * up);
  rotGroup(P, HEAD_W, P.head.c.clone(), Q(0, hy, 0).multiply(Q(0, 0, pitch)));
  // the misplaced beak flaps
  let fl = 0;
  for (const f of [TL.TRY2.flap1, TL.TRY2.flap2]) { const d = t - f; if (d >= -0.01 && d < 0.3) fl = Math.max(fl, d < 0.09 ? 1 : (d < 0.17 ? 0.25 : (d < 0.25 ? 0.8 : 0))); }
  rotGroup(P, ['beakU'], V(-0.4, 1.62, 0), Q(0, 0, -0.5 * fl));
  rotGroup(P, ['beakL'], V(-0.4, 1.62, 0), Q(0, 0, 0.12 * fl));
  // body leans with the look
  rotGroup(P, SLOTS, V(0, 0, 0), Q(0, 0, -0.04 * hy));
  return P;
}
function duckPose(t) {
  const P = clone(DUCK);
  const E = TL.END;
  const blink = (t >= E.blink1 - 0.01 && t < E.blink1 + 0.15) || (t >= E.blink2 - 0.01 && t < E.blink2 + 0.12) ? 1 : 0;
  // quack: dip, then head up and beak wide
  const qa = sstep(E.quackAntic, E.quack, t) * (1 - sstep(E.quack, E.quack + 0.09, t));
  const qo = sstep(E.quack - 0.02, E.quack + 0.1, t) * (1 - sstep(E.quackEnd, E.quackEnd + 0.12, t));
  const sqz = 0;                                        // eyes squeezed shut with pride while quacking
  setEyes(P, [0, 0.1 + 0.2 * qo, 0], 1);
  const open = qo * (0.8 + 0.2 * Math.sin((t - E.quack) * 40));
  rotGroup(P, ['beakU'], V(0.98, 1.95, 0), Q(0, 0, 0.75 * open));
  rotGroup(P, ['beakL'], V(0.98, 1.9, 0), Q(0, 0, -0.7 * open));
  P.mouth.c.set(1.14, 1.93 + 0.02 * open, 0); P.mouth.r.set(0.04 + 0.2 * open, 0.04 + 0.15 * open, 0.04 + 0.16 * open);
  rotGroup(P, HEAD_D, V(0.35, 1.6, 0), Q(0, 0, -0.16 * qa + 0.14 * qo));
  // wings lift a little with the quack
  rotGroup(P, ['wingA'], V(-0.4, 1.5, 0.7), Q(-0.5 * qo, 0, 0));
  rotGroup(P, ['wingB'], V(-0.3, 1.4, -0.8), Q(0.5 * qo, 0, 0));
  // tail wiggle
  const wEnv = sstep(E.wiggle - 0.02, E.wiggle + 0.08, t) * (1 - sstep(E.wiggleEnd - 0.1, E.wiggleEnd, t));
  const wig = wEnv * Math.sin((t - E.wiggle) * Math.PI * 2 * 3.0 + 0.4) + 0.5 * sstep(9.86, 9.9, t) * (1 - sstep(9.93, 9.97, t));
  rotGroup(P, ['tail'], V(-0.75, 1.2, 0), Q(0, 0.75 * wig, 0));
  rotGroup(P, SLOTS, V(0, 0, 0), Q(0, -0.07 * wig, 0));
  return { P, blink: Math.max(blink, sqz), qa, qo };
}

function lostEye(t, P) {
  const T1 = TL.TRY1;
  const E0 = V(-0.42, 1.5, 0.6), E1 = V(-0.05, 0.95, 1.02), E2 = V(0.15, 0.3, 1.08), E3 = V(0.3, 0.17, 1.42), E4 = V(0.8, 0.17, 2.0);
  const e = P.lostEye, p = P.lostPup;
  if (t < 1.93) return;
  let c, r = 0.2, look = V(0.25, -0.1, 0.95), sy = 1;
  if (t < T1.eyeSlide) { c = E0.clone(); r = lerp(0.04, 0.2, backOut((t - 1.93) / 0.14)); }
  else if (t < T1.eyeDrop) {
    const u = easeIn((t - T1.eyeSlide) / (T1.eyeDrop - T1.eyeSlide)) * 0.75 + 0.25 * (t - T1.eyeSlide) / (T1.eyeDrop - T1.eyeSlide);
    c = u < 0.5 ? E0.clone().lerp(E1, u * 2) : E1.clone().lerp(E2, u * 2 - 1);
    sy = 1 + 0.35 * Math.sin(Math.PI * u); look = V(0.15, -0.55 - 0.3 * u, 0.8);
  } else if (t < T1.eyeDrop + 0.12) { c = E2.clone().lerp(E3, (t - T1.eyeDrop) / 0.12); look = V(0.2, -0.3, 0.9); }
  else {
    const u = easeOut((t - T1.eyeDrop - 0.12) / 0.4);
    c = E3.clone().lerp(E4, u); c.y += 0.12 * Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u);
    look = V(0.25, lerp(-0.3, 0.8, u), lerp(0.9, 0.55, u));
  }
  e.c.copy(c); e.r.set(r, r * sy, r);
  p.c.copy(c).add(look.normalize().multiplyScalar(r * 0.66)); p.r.set(r * 0.52, r * 0.55, r * 0.52);
}

const thumbY = (t) => track([[TL.THUMB.enter, 9.6], [TL.THUMB.touch, 2.85, easeIn], [TL.THUMB.flat, 0.27, easeOut], [TL.THUMB.lift - 0.2, 0.2], [TL.THUMB.lift, 0.24], [TL.THUMB.gone, 9.6, easeIn]], t);

// Everything about the clay at (quantised) time t, in world space.
function state(t) {
  const k = Math.round(t * TL.POSE_FPS);
  const alt = k % 2 ? 1 : -1;
  const T1 = TL.TRY1, T2 = TL.TRY2, TH = TL.THUMB, PP = TL.POP;
  let P, sy = 1, effort = 0, jump = 0, blink = 0, dent = null, groove = 0, tailGroove = 0, rings = null, yawAdd = 0;
  const x = rootX(t);
  let roll = -(x - X0) / BALL_R - 0.6;
  if (t < T1.scrunch) {
    P = clone(BALL);
    const d = t - TL.ROLL_STOP;
    sy = d > 0 ? 1 - 0.14 * Math.exp(-d * 6) * Math.cos(d * 21) : 1 - 0.03;
  } else if (t < T1.end) {
    if (t < T1.bulge) { const u = (t - T1.scrunch) / (T1.bulge - T1.scrunch); P = clone(BALL); sy = 1 - 0.3 * easeOut(u) + alt * 0.035 * u; effort = 0.5 * u; }
    else if (t < T1.hold) { const u = (t - T1.bulge) / (T1.hold - T1.bulge); P = mixP(BALL, BLOB1, backOut(u, 1.2)); sy = lerp(0.7, 1.16, easeOut(u)); effort = 0.5 * (1 - u); }
    else if (t < T1.sag) { const d = t - T1.hold; P = clone(BLOB1); sy = 1 + 0.16 * Math.exp(-d * 7) * Math.cos(d * 18) - 0.07 * sstep(T1.sag - 0.2, T1.sag, t); }
    else if (t < T1.round) { const u = (t - T1.sag) / (T1.round - T1.sag); P = mixP(BLOB1, SAG, ease(u)); sy = 0.93; }
    else { const u = (t - T1.round) / (T1.end - T1.round); P = mixP(SAG, BALL, ease(u)); sy = 0.93 + 0.07 * u + 0.07 * Math.sin(Math.PI * u); }
  } else if (t < TH.touch) {
    if (t < T2.pop) { const u = (t - T2.scrunch) / (T2.pop - T2.scrunch); P = clone(BALL); sy = 1 - 0.46 * easeOut(u) + alt * 0.05 * u; effort = u; }
    else if (t < T2.hold) { const u = (t - T2.pop) / (T2.hold - T2.pop); P = mixP(BALL, WRONG, backOut(u, 1.5)); setEyesBlend(P, u); sy = lerp(0.54, 1.14, easeOut(u)); effort = 1 - u; }
    else { const d = t - T2.hold; P = wrongPose(t); sy = 1 + 0.12 * Math.exp(-d * 7) * Math.cos(d * 19) - 0.1 * sstep(TH.touch - 0.35, TH.touch, t); groove = 0.6; }
  } else if (t < PP.quiver) {
    const u = t >= TH.flat ? 1 : clamp((2.85 - thumbY(t)) / (2.85 - 0.3));
    P = mixP(squash(wrongPose(t), 0.9), PANCAKE, Math.pow(u, 0.8));
    if (t >= TH.flat) { dent = DENT_PAN; const g = 1 + 0.04 * sstep(TH.flat, TH.lift - 0.2, t); for (const n of SLOTS) { P[n].c.x *= g; P[n].c.z *= g; } P.body.r.x *= g; P.body.r.z *= g; }
    groove = 0.6 * (1 - u);
  } else if (t < PP.pop) {
    const u = (t - PP.quiver) / (PP.pop - PP.quiver);
    P = clone(PANCAKE); dent = DENT_PAN; sy = 1 + 0.45 * u * u + alt * 0.13 * u;
  } else {
    const D = duckPose(t); blink = D.blink;
    const u = (t - PP.pop) / 0.25;
    if (u < 1) {
      const e = backOut(u, 1.4);
      P = mixP(PANCAKE, D.P, e);
      dent = { c: DENT_PAN.c.clone().lerp(DENT_DUCK.c, e), r: DENT_PAN.r.clone().lerp(DENT_DUCK.r, e), q: DENT_PAN.q.clone().slerp(DENT_DUCK.q, clamp(e)), pr: lerp(DENT_PAN.pr, DENT_DUCK.pr, e) };
      groove = e;
    } else { P = D.P; dent = DENT_DUCK; groove = 1; }
    tailGroove = groove;
    const d = t - PP.pop, air = PP.land - PP.pop;
    if (d < air) jump = 0.4 * Math.sin(Math.PI * d / air);
    sy = track([[PP.pop, 1.3], [PP.pop + 0.13, 1.2], [PP.land - 0.08, 1.05], [PP.land, 0.78], [PP.land + 0.1, 1.1], [PP.land + 0.2, 0.96], [PP.land + 0.3, 1.0]], t);
    sy *= 1 + 0.012 * Math.sin(t * 5.2) - 0.1 * D.qa + 0.07 * D.qo * (1 - sstep(TL.END.quack + 0.1, TL.END.quackEnd, t));
    // quack rings
    rings = [];
    for (const [i, t0] of [TL.END.quack + 0.02, TL.END.quack + 0.19].entries()) {
      const u2 = (t - t0) / 0.42;
      rings.push(u2 >= 0 && u2 < 1 ? { s: 0.2 + 0.5 * easeOut(u2), R: 0.14 + 0.24 * easeOut(u2), r: 0.075 * Math.pow(1 - u2, 0.55), i } : null);
    }
  }
  squash(P, sy);
  lostEye(t, P);            // the stray eye is placed after the squash: once it has dropped it is not part of the body
  // clay chatter: every pose the pieces sit a hair differently
  for (const [i, n] of SLOTS.entries()) {
    const s = P[n]; if (s.r.x < 0.06) continue;
    const a = n === 'lostEye' || n === 'lostPup' ? 0 : 1;
    s.r.x *= 1 + a * (hash(k, i) - 0.5) * 0.035; s.r.y *= 1 + a * (hash(k, i + 40) - 0.5) * 0.035; s.r.z *= 1 + a * (hash(k, i + 80) - 0.5) * 0.035;
    s.c.x += a * (hash(k, i + 120) - 0.5) * 0.016; s.c.y += a * (hash(k, i + 160) - 0.5) * 0.012;
  }
  // root: yaw toward the camera, position on the table
  const rq = Q(0, YAW + yawAdd, 0), rp = V(x, jump, 0);
  for (const n of SLOTS) { const s = P[n]; s.c.applyQuaternion(rq).add(rp); s.q.premultiply(rq); }
  if (t > T1.eyeDrop) { P.lostEye.c.sub(rp); P.lostPup.c.sub(rp); }
  let D = null;
  if (dent) {
    const c = dent.c.clone(); const sx = 1 / Math.sqrt(sy); c.x *= sx; c.z *= sx; c.y *= sy;
    D = { c: c.applyQuaternion(rq).add(rp), r: dent.r, q: rq.clone().multiply(dent.q), pr: dent.pr };
  }
  // texture frame: rolls with the ball, then stays with the body
  const texQ = rq.clone().multiply(Q(0, 0, t < TL.SETTLE ? roll : -(0 - X0) / BALL_R - 0.6));
  // thumb
  const ty = thumbY(t);
  const thumb = t > TH.enter - 0.2 && t < TH.gone + 0.05
    ? { p: V(0.02 + 0.5 * sstep(2.5, 9, ty), ty, 0.1 + 1.3 * sstep(1.5, 9.6, ty)), q: Q(-0.14, 0, -0.2) }
    : { p: V(0, 40, 0), q: Q() };
  let R = null;
  if (rings) {
    const hq = rq.clone().multiply(Q(0, -0.35, 0)).multiply(Q(0, 0, 0.45));
    const axis = V(1, 0, 0).applyQuaternion(hq);
    const tip = P.beakU.c.clone().lerp(P.beakL.c, 0.5).add(axis.clone().multiplyScalar(0.25));
    R = { q: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis), list: rings.map((r) => r && { c: tip.clone().add(axis.clone().multiplyScalar(r.s)), R: r.R, r: r.r }) };
  }
  const legs = t >= T2.pop && t < PP.quiver ? 1 : 0;
  return { k, P, legs, effort, blink, dent: D, groove, tailGroove, thumb, rings: R, texQ, x, sy };
}
function setEyesBlend(P, u) { /* during the pop into the wrong duck the eyes ride the head */ const B = clone(P); setEyes(B, [0, 0, 0], 1); for (const n of ['eyeA', 'eyeB', 'pupA', 'pupB']) { P[n].c.copy(B[n].c); P[n].r.copy(B[n].r).multiplyScalar(clamp(u * 1.4)).max(V(0.03, 0.03, 0.03)); } }

const _m4 = new THREE.Matrix4();
function invRot(q, m3) { _m4.makeRotationFromQuaternion(q.clone().invert()); m3.setFromMatrix4(_m4); }

function apply(st) {
  const lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9);
  for (const [i, n] of SLOTS.entries()) {
    const s = st.P[n];
    U.uC.value[i].copy(s.c); U.uR.value[i].copy(s.r).max(V(0.02, 0.02, 0.02)); invRot(s.q, U.uM.value[i]);
    if (s.r.x > 0.05) { const m = Math.max(s.r.x, s.r.y, s.r.z); lo.min(s.c.clone().subScalar(m)); hi.max(s.c.clone().addScalar(m)); }
  }
  const bc = lo.clone().add(hi).multiplyScalar(0.5);
  U.uBound.value.set(bc.x, bc.y, bc.z, hi.clone().sub(lo).length() * 0.5 + 0.1);
  for (const [e, w] of [['eyeA', WHT], ['eyeB', WHT]]) U.uCol.value[IDX[e]].set(...w).lerp(V(...LID), st.blink);
  if (st.blink > 0.5) for (const p of ['pupA', 'pupB']) {
    const i = IDX[p], e = st.P[p === 'pupA' ? 'eyeA' : 'eyeB'];
    const out = st.P[p].c.clone().sub(e.c).normalize();
    U.uC.value[i].copy(e.c).add(out.multiplyScalar(e.r.x * 0.93)); U.uR.value[i].set(0.15, 0.022, 0.15);
  }
  U.uTexC.value.copy(st.P.body.c); invRot(st.texQ, U.uTexM.value);
  if (st.dent) { U.uDentC.value.copy(st.dent.c); U.uDentR.value.copy(st.dent.r); invRot(st.dent.q, U.uDentM.value); U.uDentOn.value = 1; U.uPrintR.value = st.dent.pr; }
  else { U.uDentC.value.set(0, 60, 0); U.uDentOn.value = 0; }
  U.uTP.value.copy(st.thumb.p); invRot(st.thumb.q, U.uTM.value);
  for (let i = 0; i < 2; i++) {
    const r = st.rings && st.rings.list[i];
    if (r) { U.uRingC.value[i].copy(r.c); U.uRingR.value[i].set(r.R, r.r); } else U.uRingR.value[i].set(0.2, 0);
  }
  if (st.rings) invRot(st.rings.q, U.uRingM.value);
  for (const n of ['lump1', 'lump2']) { U.uCol.value[IDX[n]].set(...(st.legs ? ORA : YEL)); U.uK.value[IDX[n]] = st.legs ? 0.05 : 0.28; }
  U.uSeed.value = st.k; U.uEffort.value = st.effort * 0.55;
  U.uGrooveR.value.set(st.groove, st.tailGroove, 0);
}

// ------------------------------------------------------------------ camera (smooth, 30 fps)
function shotCam(t) {
  const TH = TL.THUMB;
  const tx = lerp(-0.42, 0, sstep(0.1, 1.5, t)) + 0.3 * sstep(7.4, 8.6, t);
  const ty = track([[0, 1.3], [1.5, 1.35], [3.6, 1.35], [4.0, 1.78], [5.2, 1.78], [5.9, 1.95], [6.3, 1.4], [7.4, 1.3], [7.9, 1.55], [10, 1.55]], t);
  const dist = track([[0, 17.2], [1.6, 15.2], [3.6, 14.8], [4.0, 16.4], [5.2, 16.2], [5.9, 16.8], [6.6, 15.6], [7.4, 15.0], [7.9, 16.2], [10, 15.8]], t);
  const az = 0.10 + 0.07 * Math.sin(t * 0.42 + 0.3) + 0.05 * sstep(7.2, 8.4, t);
  const el = 0.36 + 0.02 * Math.sin(t * 0.31 + 1.0);
  const tgt = V(tx, ty, 0);
  const pos = tgt.clone().add(V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist));
  // hand-held breathing
  pos.x += (Math.sin(t * 1.7 + 0.3) + 0.6 * Math.sin(t * 3.1 + 1.1)) * 0.035;
  pos.y += (Math.sin(t * 2.3 + 2.0) + 0.5 * Math.sin(t * 4.3)) * 0.03;
  // the table jolts when the thumb lands, and when the duck lands
  for (const [t0, a] of [[TH.flat - 0.06, 0.16], [TL.POP.land, 0.07], [TL.ROLL_STOP, 0.03]]) { const d = t - t0; if (d > 0 && d < 0.45) { pos.y += Math.sin(d * 58) * a * Math.exp(-d * 11); tgt.y -= Math.sin(d * 58) * a * 0.5 * Math.exp(-d * 11); } }
  return { pos, tgt, fov: 26 };
}

function draw(t) {
  const tq = TL.quant(Math.min(t, 9.999));
  const st = state(tq);
  apply(st);
  const c = (window.CAM_OVERRIDE && window.CAM_OVERRIDE(t)) || shotCam(t);
  const f = c.tgt.clone().sub(c.pos).normalize();
  const r = f.clone().cross(V(0, 1, 0)).normalize();
  const u = r.clone().cross(f);
  U.uCamPos.value.copy(c.pos); U.uCamF.value.copy(f); U.uCamR.value.copy(r); U.uCamU.value.copy(u);
  U.uTan.value = Math.tan((c.fov * Math.PI / 180) / 2);
  U.uTrailX.value = Math.max(...[0, 0.2, 0.4, 0.6, 0.85, tq].filter((s) => s <= tq + 1e-6).map(rootX));
  // stop-motion light flicker per pose
  U.uFlick.value = 1 + (hash(st.k, 99) - 0.5) * 0.05;
  const focusPt = V(st.x, 1.0, 0.45);
  post.common.uFocus.value = focusPt.sub(c.pos).dot(f);
  post.common.uRange.value = 1.25; post.common.uK.value = 30;
  post.render(setMat, t);
}

window.seek = async (t) => {
  draw(t);
  renderer.getContext().finish();
  await new Promise((r) => requestAnimationFrame(() => r()));
};
window.__dbg = { state, U };
draw(0);
