// Mini Town — a tiny milk truck, a toy hill town, and a real-sized ginger cat who wants the milk.
// Everything is a pure function of t. window.seek(t) draws the frame for time t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, lerp, sstep, ease, easeOut, easeIn, backOut, track, SH } from './util.js';
import { buildWorld, road, Hf, PLAZA } from './world.js';
import { buildActors } from './actors.js';
import { makeHead, makePaw, poseLimb, SUN_DIR } from './cat.js';
import { makePost } from './post.js';

const W = 1080, H = 1920;
window.DUR = 10;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(new THREE.Color().setRGB(0.95, 0.86, 0.74), 70, 260);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x7a9a48, 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0b0, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 4;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.025;
const sc = sun.shadow.camera; sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42; sc.near = 1; sc.far = 160;
scene.add(sun); scene.add(sun.target);

const world = buildWorld(scene);
const actors = buildActors(scene, world);

// ------------------------------------------------------------------ the cat
const cat = makeHead();
scene.add(cat.root);
const CAT_R = 10.5;
cat.root.scale.setScalar(CAT_R);
const paw = makePaw();
scene.add(paw.paw, paw.fore, paw.upper, paw.elbow, paw.wrist);

// truck stop point (where the paw lands)
const STOP_S = actors.truckS(6.0);
const STOP = actors.roadPose(STOP_S, -0.55);
const F = new THREE.Vector3(Math.sin(STOP.yaw), 0, Math.cos(STOP.yaw));   // truck forward
const Lf = new THREE.Vector3(F.z, 0, -F.x);
const T0 = STOP.p.clone();
const CAT_X = T0.x + 6.0, CAT_Z = -52;

function catHeadY(t) {
  // hidden -> peeks up behind the ridge (5.0-6.3, with overshoot) -> settles; leans in at the end
  const rise = backOut(clamp((t - 5.0) / 1.25), 1.2);
  return lerp(-6, 16.5, rise) + Math.sin(t * 1.3) * 0.15 + ease(clamp((t - 7.4) / 0.8)) * 1.5;
}
const headC = (t, out = new THREE.Vector3()) => out.set(CAT_X + Math.sin(t * 0.7) * 0.2, catHeadY(t), CAT_Z);

// paw path (palm centre) as keyframes relative to the stop point
const A = (f, l, y) => [T0.x + F.x * f + Lf.x * l, T0.y + y, T0.z + F.z * f + Lf.z * l];
function pawPose(t) {
  const C = headC(t);
  const hold = [C.x + 8.6, C.y + 0.6, C.z + 16];
  const keys = [
    [0, A(4, 2, 30)],
    [4.6, A(3.6, 1.5, 24)],
    [5.0, A(3.4, 1.0, 13), easeIn],
    [5.4, A(3.0, 0.5, 5.0), easeOut],
    [5.62, A(2.7, 0.2, 1.35), easeIn],
    [5.8, A(2.7, 0.2, 1.62), easeOut],
    [6.0, A(2.65, 0.2, 1.55)],
    [6.3, A(2.6, 0.15, 1.6)],
    [6.62, A(4.0, 0.1, 1.9)],
    [7.25, A(8, -7, 10.5)],
    [7.9, hold],
  ];
  const p = track(keys, t);
  if (t > 7.9) { p[1] += Math.sin((t - 7.9) * 2.2) * 0.25; p[0] += Math.sin((t - 7.9) * 1.7) * 0.15; }
  // orientation: toes point back toward the truck (-F); pitch shows the beans on the way down
  const yawToes = Math.atan2(-F.x, -F.z);
  const pitch = track([[0, -1.15], [5.0, -1.15], [5.4, -0.9], [5.62, 0.05], [6.3, 0.0], [6.6, 0.25], [7.25, 0.6], [7.9, 0.85]], t);
  const roll = track([[0, 0.2], [5.6, 0], [6.6, 0], [7.9, -0.25]], t);
  const yawAdd = track([[0, 0], [6.6, 0], [7.9, -0.6]], t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yawToes + yawAdd, roll, 'YXZ'));
  return { p: new THREE.Vector3(...p), q };
}
const curlAt = (t) => track([[0, 0], [6.0, 0], [6.3, 0.85], [7.9, 0.75], [10, 0.75]], t);
const clawAt = (t) => track([[0, 0], [6.02, 0], [6.22, 1, backOut], [10, 1]], t);

// truck in paw space at contact (so the hand-off is seamless)
const ATTACH_T = 6.3;
const attachLocal = (() => {
  const pp = pawPose(ATTACH_T);
  const pm = new THREE.Matrix4().compose(pp.p, pp.q, new THREE.Vector3(1, 1, 1));
  const tp = actors.roadPose(actors.truckS(ATTACH_T), -0.55);
  const tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(tp.slope), tp.yaw, 0, 'YXZ'));
  const tm = new THREE.Matrix4().compose(tp.p, tq, new THREE.Vector3(1, 1, 1));
  return pm.clone().invert().multiply(tm);
})();

const HANG = new THREE.Vector3(0, 1.5, -0.27);     // truck-local point the claw goes through (top of the big bottle)
function hookPose(t) {
  // 6.22-6.6: dragged along the road in paw space; from 6.6: dangles from the claw tip like a pendulum
  const pp = pawPose(t);
  const pm = new THREE.Matrix4().compose(pp.p, pp.q, new THREE.Vector3(1, 1, 1)).multiply(attachLocal);
  const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), sc = new THREE.Vector3();
  pm.decompose(pos, quat, sc);
  const tip = new THREE.Vector3(0, 0.75, 0).applyMatrix4(paw.toes[1].claw.matrixWorld);
  const tt = Math.max(0, t - 6.6);
  const swing = 0.55 * Math.exp(-tt * 0.8) * Math.sin(tt * 4.6) + 0.07 * Math.sin(t * 2.3);
  const swing2 = 0.25 * Math.exp(-tt * 0.8) * Math.sin(tt * 3.1 + 1);
  const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(swing, STOP.yaw + 0.5 * Math.sin(tt * 0.9), swing2, 'YXZ'));
  const hp = tip.clone().sub(HANG.clone().applyQuaternion(hq));
  const k = ease(clamp((t - 6.6) / 0.3));
  pos.lerp(hp, k); quat.slerp(hq, k);
  return { pos, quat, attach: sstep(6.22, 6.34, t) };
}

function posePaw(t) {
  // paw
  const pp = pawPose(t);
  paw.paw.position.copy(pp.p); paw.paw.quaternion.copy(pp.q);
  const curl = curlAt(t), claw = clawAt(t);
  paw.toes.forEach((toe, i) => { toe.pivot.rotation.x = curl * (i === 1 || i === 2 ? 1 : 0.8) + Math.sin(t * 3 + i) * 0.02; toe.claw.scale.setScalar(i === 1 || i === 2 ? Math.max(0.001, claw) : 0.001); });
  paw.paw.updateMatrixWorld(true);
}
function updateCat(t) {
  const C = headC(t);
  cat.root.position.copy(C);
  cat.root.visible = t > 4.9;
  // face the town, slight curious tilt; looks down at the truck
  const tp = actors.state.truckPos;
  const lookYaw = Math.atan2(tp.x - C.x, tp.z - C.z) * 0.35;
  cat.head.rotation.set(0.12 + sstep(7.4, 8.2, t) * 0.05, lookYaw, Math.sin(t * 0.9) * 0.05 + sstep(8.6, 9.4, t) * 0.12, 'YXZ');
  // ears: forward, flick at 8.5
  cat.ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = -s * (0.38 - 0.08 * Math.sin(Math.max(0, t - 8.45) * 18) * Math.exp(-Math.max(0, t - 8.45) * 4) * (t > 8.45 ? 1 : 0)); e.rotation.x = -0.12 + 0.05 * Math.sin(t * 2 + i); });
  // eyes: track the truck; pupils go big (hunting) then relax
  cat.root.updateMatrixWorld(true);
  cat.eyes.forEach((e) => {
    const inv = new THREE.Matrix4().copy(e.c.matrixWorld).invert();
    const gz = t < 9.0 ? tp.clone() : tp.clone().lerp(shot5Pos(t), ease(clamp((t - 9.0) / 0.3)));
    const lp = gz.applyMatrix4(inv);
    const len = Math.max(1e-3, lp.length());
    const yaw = clamp(Math.atan2(lp.x, lp.z), -0.5, 0.5), pitch = clamp(-Math.asin(clamp(lp.y / len, -1, 1)), -0.45, 0.45);
    e.ball.rotation.set(pitch * 0.8, yaw * 0.8, 0, 'YXZ');
    // lids: open wide, slow happy blink at the end (9.0 -> 9.9)
    const blink = track([[0, 0], [9.3, 0], [9.68, 1], [9.82, 1], [10, 0.6]], t);
    const wide = sstep(5.6, 6.0, t) * (1 - sstep(8.6, 9.2, t));
    const quick = (t > 6.85 && t < 7.05) ? Math.sin((t - 6.85) / 0.2 * Math.PI) : 0;
    const close = Math.max(blink, quick * 0.9);
    e.lids[0].rotation.x = lerp(-1.18 - wide * 0.15, 0.1, close);
    e.lids[1].rotation.x = lerp(1.0 + wide * 0.1, 0.42, close);
  });
  cat.eyeM.uniforms.uPupil.value = 0.35 + 0.6 * sstep(5.5, 6.1, t) * (1 - sstep(8.7, 9.3, t));
  cat.whiskers.rotation.z = Math.sin(t * 3.1) * 0.015;
  cat.whiskers.position.y = Math.sin(t * 5.3) * 0.004;

  const pp = pawPose(t);
  paw.paw.updateMatrixWorld(true);
  const wristP = new THREE.Vector3(0, 0.6, -1.0).applyMatrix4(paw.paw.matrixWorld);
  const C2 = headC(t);
  const shoulder = new THREE.Vector3(C2.x + 11, C2.y - 12, C2.z + 2);
  // elbow: above and behind the paw, off the top of frame in the town shots
  // elbow: a gentle raised bend between the wrist and the shoulder (behind the ridge)
  const span = wristP.distanceTo(shoulder);
  const ePos = new THREE.Vector3().lerpVectors(wristP, shoulder, 0.45); ePos.y += span * 0.13;
  poseLimb(paw.fore, wristP, ePos, 1.75);
  poseLimb(paw.upper, ePos, shoulder, 2.0);
  paw.elbow.position.copy(ePos); paw.elbow.scale.setScalar(2.0);
  paw.elbow.material.uniforms.uObjScale.value.setScalar(2.0); paw.elbow.material.uniforms.uFurLen.value = 0.22 / 2.0; paw.elbow.material.uniforms.uDensity.value = 15;
  paw.wrist.position.copy(wristP); paw.wrist.scale.setScalar(1.8);
  paw.wrist.material.uniforms.uObjScale.value.setScalar(1.8); paw.wrist.material.uniforms.uFurLen.value = 0.2 / 1.8; paw.wrist.material.uniforms.uDensity.value = 15;
  const vis = t > 4.3;
  for (const o of [paw.paw, paw.fore, paw.upper, paw.elbow, paw.wrist]) o.visible = vis;

  // giant soft shadow on the town: slides in (3.5-4.6), then follows the paw's ground projection
  const proj = (P) => { const g = Hf(P.x, P.z); const k = Math.max(0, (P.y - g) / SUN_DIR.y); return new THREE.Vector3(P.x - SUN_DIR.x * k, g, P.z - SUN_DIR.z * k); };
  const gp = proj(pp.p), ge = proj(ePos);
  const slide = ease(clamp((t - 3.45) / 1.3));
  const tpp = actors.state.truckPos;
  const pre = tpp.clone().addScaledVector(Lf, lerp(14, 0.5, slide)).addScaledVector(F, lerp(8, 1.2, slide));
  const follow = sstep(4.9, 5.45, t);
  const a = pre.clone().lerp(gp, follow);
  const b = pre.clone().addScaledVector(F, 5).addScaledVector(Lf, 2).lerp(ge, follow);
  const hgt = Math.max(0, pp.p.y - Hf(pp.p.x, pp.p.z));
  const radius = lerp(5.0, 2.1 + hgt * 0.12, follow);
  const strength = 0.68 * sstep(3.45, 4.2, t) * (1 - sstep(6.9, 7.6, t) * 0.7);
  SH.uShA.value.set(a.x, a.z, b.x, b.z);
  SH.uShB.value.set(radius, lerp(1.8, 0.9 + hgt * 0.1, follow), strength, 0);
}

// ------------------------------------------------------------------ cameras
const camera = new THREE.PerspectiveCamera(40, W / H, 0.5, 600);
const post = makePost(renderer, W, H);
const SHOTS = [2.5, 5.0, 7.8, 8.9];
function shot5Pos(t) { const C = headC(t); return new THREE.Vector3(C.x + 1.5, C.y - 1.0, C.z + 60 - (t - 8.9) * 2.5); }

function eyeWorld(t) {
  // a point on the cat's eye (viewer-left eye) for focus pulls
  cat.root.updateMatrixWorld(true);
  return new THREE.Vector3().setFromMatrixPosition(cat.eyes[0].c.matrixWorld);
}
function shotCam(t) {
  const tp = actors.state.truckPos.clone();
  if (t < SHOTS[0]) {
    // 1: high angled view of the town, slow push + drift; truck drives up the S-road
    const u = t / SHOTS[0];
    const pos = new THREE.Vector3(lerp(10.5, 8.5, u), lerp(12.5, 11.5, u), lerp(29, 27, u));
    const tgt = new THREE.Vector3(lerp(1.0, -0.8, u), 1.0, lerp(13.5, 12.0, u));
    return { pos, tgt, fov: 38, fpt: tp.clone().add(new THREE.Vector3(0, 0.5, 0)), range: 1.6, K: 24, tilt: 12 };
  }
  if (t < SHOTS[1]) {
    // 2: tracking alongside the truck (market behind it), camera tilts up a touch as the shadow arrives
    const u = (t - SHOTS[0]) / (SHOTS[1] - SHOTS[0]);
    const a = road.at(actors.truckS(t));
    const fw = new THREE.Vector3(Math.sin(a.yaw), 0, Math.cos(a.yaw));
    const lf = new THREE.Vector3(fw.z, 0, -fw.x);
    const pos = tp.clone().addScaledVector(lf, -7.8 + u * 0.8).addScaledVector(fw, 2.2 - u * 0.8).add(new THREE.Vector3(0, 5.8 - u * 0.5, 0));
    const tgt = tp.clone().addScaledVector(lf, 1.2).add(new THREE.Vector3(0, 0.3 + sstep(4.0, 5.0, t) * 0.8, 0));
    return { pos, tgt, fov: 32, fpt: tp.clone().add(new THREE.Vector3(0, 0.5, 0)), range: 1.2, K: 22, tilt: 9 };
  }
  if (t < SHOTS[2]) {
    // 3: from the left-front over the town toward the ridge: paw lands, cat rises, hook, lift; focus pulls to the face
    const u = (t - SHOTS[1]) / (SHOTS[2] - SHOTS[1]);
    const pos = T0.clone().add(new THREE.Vector3(lerp(-6.5, -5.5, u), lerp(7.5, 8.2, u), lerp(18, 16.5, u)));
    const tgt = T0.clone().add(new THREE.Vector3(lerp(2.0, 3.5, u), lerp(3.5, 9.5, ease(clamp((t - 6.6) / 1.2))), -20));
    const pull = ease(clamp((t - 6.95) / 0.75));
    const fpt = tp.clone().add(new THREE.Vector3(0, 0.6, 0)).lerp(eyeWorld(t), pull);
    return { pos, tgt, fov: 42, fpt, range: lerp(1.4, 4, pull), K: lerp(22, 12, pull), tilt: 8 };
  }
  if (t < SHOTS[3]) {
    // 4: at the market among the angry crowd; the bottle rolls in; the cat soft behind
    const u = (t - SHOTS[2]) / (SHOTS[3] - SHOTS[2]);
    const pos = new THREE.Vector3(PLAZA.x - 0.5, PLAZA.y + 1.0 + u * 0.08, PLAZA.z + 8.8 - u * 0.35);
    const C = headC(t);
    const dir = new THREE.Vector3(C.x - 3 - pos.x, 0, C.z - pos.z).normalize();
    const tgt = pos.clone().addScaledVector(dir, 60); tgt.y = pos.y + 60 * Math.tan(5.2 * Math.PI / 180);
    const fpt = new THREE.Vector3(PLAZA.x - 0.3, PLAZA.y + 0.3, PLAZA.z + 2.6);
    return { pos, tgt, fov: 48, fpt, range: 1.6, K: 16, tilt: 6 };
  }
  // 5: close on the cat over the ridge, truck dangling from its paw; it looks at us and slow-blinks
  const C = headC(t);
  const pos = shot5Pos(t);
  const tgt = C.clone().add(new THREE.Vector3(4.6, 1.4, 0));
  return { pos, tgt, fov: 36, fpt: eyeWorld(t), range: 3.5, K: 14, tilt: 5 };
}
const DUR = 10;

let dropPos = new THREE.Vector3();
function setTime(t) {
  world.update(t);
  posePaw(t);
  const lookT = pawPose(Math.max(t, 5.2)).p;
  actors.update(t, { hook: hookPose(t), lookTarget: lookT, angryTarget: headC(t), dropPos });
  updateCat(t);
}
// where the small bottle leaves the truck (deterministic: evaluate once at load)
setTime(6.719);
dropPos = actors.state.bottleDropPos.clone();

function draw(t) {
  setTime(t);
  const c = (window.CAM_OVERRIDE && window.CAM_OVERRIDE(t)) || shotCam(t);
  camera.fov = c.fov; camera.position.copy(c.pos); camera.lookAt(c.tgt); camera.updateProjectionMatrix();
  // sun shadow frustum follows the action
  const ctr = c.tgt.clone(); ctr.y = 0;
  sun.target.position.copy(ctr);
  sun.position.copy(ctr).addScaledVector(SUN_DIR, 80);
  sun.target.updateMatrixWorld();
  const pc = post.common;
  camera.updateMatrixWorld();
  const fp = c.fpt.clone().project(camera);
  const fdist = c.fpt.clone().applyMatrix4(camera.matrixWorldInverse).z * -1;
  pc.uFocus.value = c.focus || fdist; pc.uRange.value = c.range; pc.uK.value = c.K; pc.uTilt.value = c.tilt;
  pc.uBandY.value = clamp(fp.y * 0.5 + 0.5, 0.15, 0.85);
  // fade-in on frame 0 is not wanted (thumbnail); tiny dip at cuts only via camera
  post.render(scene, camera, t);
}

renderer.compile(scene, camera);
window.seek = async (t) => {
  draw(t);
  renderer.getContext().finish();
  await new Promise((r) => requestAnimationFrame(() => r()));
};
window.__proj = (pts) => pts.map((p) => { const v = new THREE.Vector3(...p).project(camera); return [Math.round((v.x * 0.5 + 0.5) * W), Math.round((0.5 - v.y * 0.5) * H)]; });
window.__state = { eyeWorld, cat, camera, PLAZA, actors, T0, F, STOP_S, pawPose, headC };
