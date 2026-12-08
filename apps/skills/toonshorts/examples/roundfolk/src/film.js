// The Last Apple (roundfolk style, 12 s, three shots).
// A girl walks to an apple tree and spots one shiny apple far out of reach. She jumps for it and fails.
// An old man strolls in, thinks, taps the trunk once; the apple drops straight into her hands.
// Everything is a pure function of t. window.seek(t) draws the frame for time t.
import * as THREE from 'three';
import { clamp, lerp, sstep, easeOut, easeIn, track, outline } from './util.js';
import { person, act, faceAll, handPos, headPos } from './folk.js';
import { buildWorld, APPLE_HANG } from './world.js';
import { makePost } from './post.js';
import { drawPop } from './pops.js';

const W = 1080, H = 1920;
window.DUR = 12;
export const SHOTS = [0, 4.2, 8.2];        // shot start times (A walk-in, B the problem, C the fix)
export const T = { stop: 3.2, spot: 3.35, hops: [4.55, 5.05, 5.55], sweat: 6.05, gStop: 6.9, think: 7.3, idea: 7.75, tap: 8.45, drop: 8.75, catch: 9.2, laugh: 9.55, heart: 10.0 };
export const POPS = [
  { at: T.spot, icon: '!', who: 'girl' },
  { at: T.sweat, icon: 'sweat', who: 'girl', dur: 1.1 },
  { at: T.think, icon: '?', who: 'gramps', dur: 0.8 },
  { at: T.catch, icon: '!', who: 'girl', dur: 0.6 },
  { at: T.heart, icon: 'heart', who: 'girl', dur: 1.6 },
];

// ---------------------------------------------------------------- renderer, light, set
const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.body.appendChild(canvas);
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; ov.style.zIndex = 2; document.body.appendChild(ov);
const octx = ov.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#e6dcc0', 30, 170);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 500);
const SUN_DIR = new THREE.Vector3(-0.5, 0.72, 0.55).normalize();      // light comes from front-left, high
scene.add(new THREE.HemisphereLight('#b8d8ff', '#a08850', 1.5));
const sun = new THREE.DirectionalLight('#fff0d0', 3.0);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -10; c.right = 10; c.top = 10; c.bottom = -10; c.near = 1; c.far = 80; }
sun.target.position.set(0, 0, -1); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 40);
scene.add(sun, sun.target);

const world = buildWorld(scene, SUN_DIR);
const girl = person({ body: 'child', outfit: { kind: 'dress', top: '#f2b23a', bottom: '#d8822a', stripe: '#f8d27a' }, hair: { style: 'bun', col: '#3a2418' }, shoes: '#c84a3a', seed: 3 });
const gramps = person({ body: 'elder', outfit: { kind: 'coat', top: '#3f6aa8', buttons: '#f2d27a' }, hair: { style: 'bald', col: '#e8e4dc' }, hat: 'beanie', hatCol: '#d24a3a', seed: 8 });
scene.add(girl, gramps);
outline(scene);
const post = makePost(renderer, W, H);
post.finalMat.uniforms.uSat.value = 1.12;

// ---------------------------------------------------------------- acting (where, which pose, which face)
// girl: walks in along the path at a steady pace, eases to a stop under the apple
const V0 = 1.0, X0 = -3.32;      // she stops at X0 + V0 * 2.9 = -0.42, right under the apple
function girlX(t) {
  const tc = 2.6;
  if (t < tc) return X0 + V0 * t;
  const u = clamp((t - tc) / 0.6);
  return X0 + V0 * tc + V0 * 0.6 * (u - u * u / 2);
}
function hopAt(t) { let h = 0; for (const h0 of T.hops) { const u = (t - h0) / 0.42; if (u > 0 && u < 1) h = 0.3 * Math.sin(Math.PI * u); } return h; }
function poseGirl(t) {
  girl.position.set(girlX(t), 0, 0.35);
  girl.rotation.y = track([[T.stop - 0.1, Math.PI / 2], [T.stop + 0.4, 0.35], [8.5, 0.35], [8.8, 0.1]], t);
  if (t < T.stop) return act(girl, { pose: 'walk', speed: 1.0 * (t < 2.6 ? 1 : 1 - (t - 2.6) / 0.6 * 0.6), expr: 'calm', look: [0.4, 0] }, t);
  if (t < T.spot) return act(girl, { expr: 'calm', nod: -0.1, look: [0.2, 0.4] }, t);
  if (t < 4.4) return act(girl, { pose: 'up', poseL: 'stand', expr: t < 3.6 ? 'shock' : 'happy', nod: -0.35, look: [0.2, 0.9], poseK: easeOut((t - T.spot) / 0.25) }, t);
  if (t < 6.0) return act(girl, { pose: 'up', expr: 'determined', nod: -0.3, look: [0.1, 0.9], hop: hopAt(t) }, t);
  if (t < 6.5) return act(girl, { expr: 'worried', nod: -0.15, look: [0, 0.5] }, t);
  if (t < 7.75) return act(girl, { expr: 'worried', turn: track([[6.5, 0], [6.8, 0.75]], t), look: [0.9, 0] }, t);
  if (t < 8.5) return act(girl, { expr: 'confused', turn: 0.75, look: [0.9, 0.1], tilt: 0.12 }, t);
  if (t < T.catch) return act(girl, { pose: 'hold', poseL: 'hold', expr: 'shock', nod: -0.35, look: [0, 0.9], poseK: 0.8 * easeOut((t - 8.5) / 0.25) }, t);
  if (t < T.laugh) return act(girl, { pose: 'hold', poseL: 'hold', poseK: 0.8, expr: 'shock', nod: -0.05 }, t);
  return act(girl, { pose: 'hold', poseL: 'hold', poseK: 0.8, expr: t < 10.8 ? 'laugh' : 'happy', hop: 0.12 * Math.max(0, Math.sin(Math.PI * clamp((t - T.laugh) / 0.35))), look: [0.3, 0] }, t);
}
// the old man: strolls in from the right, stops, looks at the girl, then at the apple, taps the trunk
function poseGramps(t) {
  const walkEnd = T.gStop;
  const x = t < walkEnd ? lerp(4.0, 0.62, clamp((t - 4.4) / (walkEnd - 4.4))) : track([[8.2, 0.62], [8.42, 0.42, easeOut], [9.0, 0.42], [9.5, 0.58]], t);
  gramps.position.set(x, 0, -0.35);
  gramps.visible = t > 4.2;
  gramps.rotation.y = track([[walkEnd - 0.1, -Math.PI / 2], [walkEnd + 0.3, -0.55], [8.2, -0.55], [8.35, -1.75], [9.3, -1.75], [9.6, -0.6]], t);
  if (t < walkEnd) return act(gramps, { pose: 'walk', speed: 0.85, expr: 'calm', look: [-0.6, 0] }, t);
  if (t < T.think) return act(gramps, { expr: 'calm', turn: -0.3, look: [-0.9, -0.2] }, t);
  if (t < T.idea) return act(gramps, { pose: 'chin', poseL: 'stand', expr: 'think', nod: -0.25, look: [-0.2, 0.9] }, t);
  if (t < 8.2) return act(gramps, { pose: 'point', poseL: 'stand', expr: 'smug', turn: -0.2, look: [-0.8, 0] }, t);
  if (t < 9.3) return act(gramps, { pose: 'point', poseL: 'stand', expr: t < 8.6 ? 'determined' : 'smug', lean: track([[8.25, 0], [8.45, 0.28, easeIn], [8.7, 0.05]], t), look: [-0.4, 0.3] }, t);
  return act(gramps, { expr: t < 10.8 ? 'laugh' : 'calm', look: [-0.8, 0], lean: -0.06, nod: t < 10.8 ? -0.12 : 0.05 }, t);
}
// the hero apple: hangs and jiggles after the tap, drops at T.drop, lands in her hands at T.catch
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function placeApple(t) {
  const ap = world.apple;
  if (t < T.drop) {
    const a = t - T.tap, jig = a > 0 ? Math.exp(-a * 4) * Math.sin(a * 30) * 0.06 : 0;
    ap.position.copy(APPLE_HANG).add(_a.set(jig, Math.abs(jig) * 0.3, 0));
    ap.rotation.set(0, 0, -jig * 2);
  } else {
    handPos(girl, 0, _a); handPos(girl, 1, _b); _a.add(_b).multiplyScalar(0.5); _a.y += 0.0; _a.z += 0.1;
    const u = clamp((t - T.drop) / (T.catch - T.drop));
    const p = APPLE_HANG.clone().lerp(_a, easeIn(u));
    p.y = lerp(APPLE_HANG.y, _a.y, u * u);                                  // falls with gravity
    if (t > T.catch) p.y += Math.max(0, Math.sin((t - T.catch) * 18)) * Math.exp(-(t - T.catch) * 8) * 0.05;   // small bounce in the hands
    ap.position.copy(p);
    ap.rotation.set(u * 2.5, 0, u * 1.5);
  }
  // the twig from the crown to the apple; it is gone once the apple drops
  const tw = world.twig, top = new THREE.Vector3(APPLE_HANG.x - 0.03, APPLE_HANG.y + 0.42, APPLE_HANG.z - 0.08);
  tw.visible = t < T.drop;
  const from = ap.position.clone().add(new THREE.Vector3(0, 0.12, 0));
  tw.position.copy(from).add(top).multiplyScalar(0.5);
  tw.scale.set(1, from.distanceTo(top), 1);
  tw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(from).normalize());
}

// ---------------------------------------------------------------- camera: one designed angle per shot, always drifting
function shotCam(t) {
  if (t < SHOTS[1]) {
    // A: low three-quarter tracking shot beside the girl; at the stop it tilts up to find the apple
    const gx = girlX(t), up = sstep(3.0, 4.0, t);
    return { pos: [gx + 1.35, 0.85 + up * 0.1, 4.4 - t * 0.08], tgt: [gx + 0.2, lerp(0.8, 1.25, up), 0.2], fov: 40, focus: [gx, 0.95, 0.35] };
  }
  if (t < SHOTS[2]) {
    // B: wider eye-level two-shot; the tree, the girl and the empty space the old man walks into
    const u = (t - SHOTS[1]) / (SHOTS[2] - SHOTS[1]);
    return { pos: [lerp(0.55, 0.4, u), lerp(1.15, 1.25, u), lerp(5.6, 5.1, u)], tgt: [0.08, 1.15, -0.3], fov: 38, focus: [0.0, 1.0, 0.0] };
  }
  // C: low angle close two-shot, looking up past the girl to the apple and the old man
  const u = (t - SHOTS[2]) / (window.DUR - SHOTS[2]);
  return { pos: [lerp(0.2, 0.1, u), lerp(1.0, 1.05, u), lerp(4.3, 3.9, u)], tgt: [0.05, 1.16, -0.25], fov: 46, focus: [-0.2, 0.95, 0.2] };
}
function camShake(t) {   // a short hand-held kick on the tap and on the catch
  let s = 0;
  for (const [t0, amp] of [[T.tap, 0.035], [T.catch, 0.02]]) { const a = t - t0; if (a > 0 && a < 0.5) s += Math.sin(a * 55) * amp * (1 - a / 0.5); }
  return s;
}

// ---------------------------------------------------------------- draw
const _h = new THREE.Vector3();
function screenOf(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
function draw(t) {
  world.update(t, { shakeAt: T.tap });
  poseGirl(t); poseGramps(t);
  scene.updateMatrixWorld(true);
  placeApple(t);
  const c = (window.CAM_OVERRIDE && window.CAM_OVERRIDE(t)) || shotCam(t);
  const k = camShake(t);
  camera.fov = c.fov; camera.position.set(c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]);
  camera.lookAt(c.tgt[0], c.tgt[1], c.tgt[2]); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  faceAll(scene, camera);
  const pc = post.common;
  pc.uFocus.value = new THREE.Vector3(...c.focus).applyMatrix4(camera.matrixWorldInverse).z * -1;
  pc.uRange.value = 1.1; pc.uK.value = 7; pc.uTilt.value = 0;
  post.render(scene, camera, t);
  // overlay: emotion pops above heads
  octx.clearRect(0, 0, W, H);
  for (const ev of POPS) {
    const f = ev.who === 'girl' ? girl : gramps;
    if (!f.visible) continue;
    headPos(f, _h); _h.y += 0.62 * f.userData.scale;
    const [x, y] = screenOf(_h);
    drawPop(octx, ev, t - ev.at, clamp(x + 90, 120, 960), clamp(y, 300, 1400));
  }
}

renderer.compile(scene, camera);
window.seek = async (t) => {
  draw(clamp(+t, 0, window.DUR));
  renderer.getContext().finish();
  await new Promise((r) => requestAnimationFrame(() => r()));
};
window.__state = { girl, gramps, world, camera, shotCam };
