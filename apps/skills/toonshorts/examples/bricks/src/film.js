// Brick Dino — a proud toy-brick T-rex stomps across a brick tabletop, sneezes itself to pieces and
// clicks back together all wrong. Characters move on 2s (12 poses/s) with tiny per-pose nudges; the
// camera moves smoothly at 30 fps. Everything is a pure function of t; the scatter is pre-computed
// from a fixed seed at load.
import * as THREE from 'three';
import { brickGeo, plastic, COL, PLATE, studioEnv, clamp, lerp, sstep, ease, easeOut, easeIn, backOut, track, hash, rng } from './kit.js';
import { buildDino, PIVOT, PARENT_A, PARENT_B, HOME_B, pv, EYE_CENTER } from './dino.js';
import { buildWorld, groundY } from './world.js';
import { makePost } from './post.js';
import * as TL from './timeline.js';

const W = 1080, H = 1920;
window.DUR = 10;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe8c9a4);
scene.environment = studioEnv(renderer);
scene.environmentIntensity = 0.75;

const hemi = new THREE.HemisphereLight(0xfff1e0, 0x6a5038, 0.45);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff0dc, 2.6);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.radius = 5;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xffe2c4, 1.1);
scene.add(rim, rim.target);

const world = buildWorld(scene);

// ------------------------------------------------------------------ dino bricks
const bricks = buildDino();
const PARTS = Object.keys(PIVOT);
for (const [i, b] of bricks.entries()) {
  b.i = i;
  b.mesh = new THREE.Mesh(brickGeo(b.kind, b.lx, b.lz, b.hp), plastic(COL[b.color]));
  b.mesh.castShadow = b.mesh.receiveShadow = true;
  b.mesh.matrixAutoUpdate = false;
  scene.add(b.mesh);
}
// sneeze spray: little clear round plates
const sprayMat = new THREE.MeshPhysicalMaterial({ color: 0xd4ecff, transparent: true, opacity: 0.55, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1 });
const spray = [];
for (let i = 0; i < 9; i++) {
  const m = new THREE.Mesh(brickGeo('round', 1, 1, 1), sprayMat);
  m.matrixAutoUpdate = false; m.castShadow = false; scene.add(m);
  spray.push({ mesh: m, i, spray: true, kind: 'round', lx: 1, lz: 1, hp: 1 });
}
// soft contact shadow blob under the dino
const blobTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.6, 'rgba(0,0,0,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t;
})();
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6 }));
blob.rotation.x = -Math.PI / 2; blob.renderOrder = 1; scene.add(blob);

// ------------------------------------------------------------------ helpers
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const E = (x, y, z, order = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, order));
const TRS = (p, q, s = 1) => new THREE.Matrix4().compose(p, q, new THREE.Vector3(s, s, s));
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

const A_LEG = 0.42, LEG_L = 9 * PLATE;
const STRIDE = 2 * LEG_L * Math.sin(A_LEG);
const X0 = -12.2, ZPATH = 0.3, YAW_A = -0.05;
const GROUND = 0.4;

// ------------------------------------------------------------------ A: the correct dino, walking & sneezing
function stepInfo(t) {
  // returns leg angles, root x, bob for the stomp walk
  let legL = -A_LEG, legR = A_LEG, liftL = 0, liftR = 0, steps = 0, swingU = 0, stance = 'R';
  TL.STEP_PLANTS.forEach((P, k) => {
    const u = clamp((t - (P - TL.STEP_LEN)) / TL.STEP_LEN);
    const e = ease(u);
    steps += e;
    if (t >= P - TL.STEP_LEN) {
      const sw = k % 2 === 0 ? 'L' : 'R';
      const a = lerp(-A_LEG, A_LEG, e), b = lerp(A_LEG, -A_LEG, e);
      const lift = Math.sin(Math.PI * u) * 1.1;
      if (sw === 'L') { legL = a; legR = b; liftL = lift; liftR = 0; } else { legR = a; legL = b; liftR = lift; liftL = 0; }
      if (u > 0 && u < 1) { swingU = u; stance = sw === 'L' ? 'R' : 'L'; }
    }
  });
  // settle: bring the back leg up next to the front one
  const last = TL.STEP_PLANTS[TL.STEP_PLANTS.length - 1];
  const sU = clamp((t - (last + 0.08)) / 0.3);
  if (sU > 0) { legL = lerp(legL, 0.06, ease(sU)); legR = lerp(legR, 0.0, ease(sU)); liftL = Math.sin(Math.PI * sU) * 0.8; }
  const stanceA = stance === 'L' ? legL : legR;
  const hip = LEG_L * Math.cos(Math.min(Math.abs(legL), Math.abs(legR))) - LEG_L;
  let stomp = 0;
  for (const P of TL.STEP_PLANTS) { const d = t - P; if (d >= 0 && d < 0.3) stomp = Math.max(stomp, Math.exp(-d * 14) * Math.cos(d * 24)); }
  return { legL, legR, liftL, liftR, x: X0 + steps * STRIDE, hip, stomp, swingU, stanceA };
}
const BURST_ROOT_X = X0 + TL.STEP_PLANTS.length * STRIDE;

function poseA(t) {
  const s = stepInfo(t);
  const walkW = 1 - sstep(2.3, 2.7, t);
  // sneeze build-up
  const headP = track([[2.5, 0.06], [2.86, 0.04], [2.96, 0.16, easeOut], [3.14, 0.08], [3.34, 0.26, easeOut], [3.5, 0.17], [3.64, 0.36, easeOut],
    [3.72, 0.34], [3.96, 0.6], [4.0, -0.42, easeIn], [4.08, -0.5]], t);
  const bodyP = track([[2.5, 0], [2.96, 0.03], [3.34, 0.06], [3.64, 0.1], [3.96, 0.2], [4.0, -0.16, easeIn], [4.08, -0.2]], t);
  const tailP = track([[2.5, 0], [3.64, -0.1], [3.96, -0.25], [4.0, 0.2, easeIn], [4.08, 0.25]], t);
  const armUp = track([[2.5, 0], [3.64, 0.3], [3.96, 0.8], [4.0, -0.6], [4.08, -0.7]], t);
  const sw = Math.sin(t * Math.PI / TL.STEP_LEN);
  const root = TRS(new THREE.Vector3(s.x, GROUND + s.hip + s.stomp * -0.12 * walkW, ZPATH), E(0, YAW_A, 0));
  const parts = {};
  const anim = {
    torso: E(0.0 + Math.sin(t * 5.7) * 0.03 * walkW, Math.sin(t * 5.7) * 0.04 * walkW, -0.04 * walkW + bodyP + s.stomp * 0.03),
    legL: E(0, 0, s.legL - bodyP), legR: E(0, 0, s.legR - bodyP),
    tail: E(0, Math.sin(t * 5.7 + 1) * 0.16 * walkW + Math.sin(t * 2.2) * 0.04, tailP - s.stomp * 0.05),
    head: E(0, -Math.sin(t * 5.7 + 1) * 0.06 * walkW, 0.06 * walkW + headP + s.stomp * -0.05),
    armL: E(0, 0, Math.sin(t * 11.4) * 0.25 * walkW + armUp), armR: E(0, 0, -Math.sin(t * 11.4) * 0.25 * walkW + armUp),
  };
  const lift = { legL: s.liftL, legR: s.liftR };
  for (const p of PARTS) {
    const par = PARENT_A[p];
    const rel = par ? pv(p).sub(pv(par)) : pv(p);
    if (lift[p]) rel.y += lift[p] * 0.7;
    parts[p] = (par ? parts[par] : root).clone().multiply(TRS(rel, anim[p]));
  }
  return { parts, root, s };
}

// ------------------------------------------------------------------ B: the wrong rebuild
const B_X = BURST_ROOT_X + 4.0, B_Z = 0.6, B_YAW = window.B_YAW ?? -0.05;
function rootB(t) {
  let x = B_X, y = GROUND, z = B_Z, roll = 0, pitch = 0;
  const w = t - TL.WADDLE;
  if (w > 0) {
    const n = Math.min(w / 0.22, 3), k = Math.min(Math.floor(n), 2), u = n - k;
    const adv = (k + ease(u)) * 0.6;
    x += Math.cos(B_YAW) * adv; z -= Math.sin(B_YAW) * adv;
    y += Math.sin(Math.PI * u) * 0.3;
    roll = (k % 2 ? 1 : -1) * Math.sin(Math.PI * u) * 0.1;
    pitch = Math.sin(Math.PI * u) * 0.05;
  }
  // shrug bounce
  const sh = t - TL.SHRUG;
  if (sh > 0 && sh < 0.35) y += Math.sin(sh / 0.35 * Math.PI * 2) > 0 ? 0.12 : 0;
  return TRS(new THREE.Vector3(x, y, z), E(roll, B_YAW, pitch, 'YXZ'));
}
function poseB(t) {
  const root = rootB(t);
  const parts = {};
  const look = sstep(TL.LOOK, TL.LOOK + 0.25, t) * (1 - sstep(8.85, 9.05, t));
  const sh = t - TL.SHRUG; const shrug = (sh > 0 && sh < 0.4) ? Math.abs(Math.sin(sh / 0.4 * Math.PI * 2)) : 0;
  const wig = Math.sin(t * 9) * 0.12;
  const proud = sstep(9.1, 9.3, t);
  const anim = {
    torso: E(0, 0, 0),
    tail: E(0, Math.sin(t * 3) * 0.05, proud * -0.15 + Math.sin(t * 4.2) * 0.03),
    head: E(shrug * 0.15, 0, -look * 0.12 + proud * 0.08 + Math.sin(t * 2.3) * 0.02),
    legL: TRS(new THREE.Vector3(0, -shrug * 0.6, 0), E(0, 0, wig)), legR: TRS(new THREE.Vector3(0, -shrug * 0.6, 0), E(0, 0, -wig)),
    armL: E(0, 0, Math.sin(t * 6) * 0.05), armR: E(0, 0, shrug * 0.9),
  };
  for (const p of PARTS) {
    const par = PARENT_B[p];
    const a = anim[p].isMatrix4 ? anim[p] : TRS(new THREE.Vector3(), anim[p]);
    parts[p] = (par ? parts[par] : root).clone().multiply(HOME_B[p]).multiply(a);
  }
  return { parts, root };
}

// per-brick extras inside the head: eye squash (blink/squint), pupil look, nostril flare
const EC = EYE_CENTER();
function eyeState(t, phase) {
  let sy = 1, px = 0.3, py = 0.08;
  if (phase === 'A') {
    if (t > 2.5 && t < 2.95) { px = 0.42; py = -0.3; }                 // cross-eyed at the twitching nose
    if (t >= 2.95 && t < 3.72) { px = 0.35; py = 0.32; sy = 0.6; }     // sniff squint
    if (t >= 3.72 && t < 4.0) { sy = 0.22; }                             // scrunch
    if (t >= 4.0) sy = 0.12;
    if (t > 1.3 && t < 1.42) sy = 0.12;                                  // walk blink
  } else {
    px = 0; py = 0;
    if (t < TL.LOOK) { px = 0.25; py = 0.0; }
    for (const b of TL.BLINK) if (t >= b && t < b + 0.17) sy = 0.12;
    if (t >= TL.LOOK + 0.1 && t < 8.9) { px = 0.42; py = -0.32; }        // looks at the legs on its back
    if (t >= 8.9) { px = 0.0; py = 0.05; }                             // ...then at us
  }
  return { sy, px, py };
}
function brickExtra(b, t, phase) {
  if (b.part !== 'head') return null;
  if (b.tag === 'eye' || b.tag === 'pupil') {
    const e = eyeState(t, phase);
    const m = T(EC.x, EC.y, 0).multiply(new THREE.Matrix4().makeScale(1, Math.max(0.08, e.sy), 1)).multiply(T(-EC.x, -EC.y, 0));
    if (b.tag === 'pupil') m.multiply(T(e.px, e.py, 0));
    return m;
  }
  if (b.tag === 'nostril' && phase === 'A') {
    const f = TL.SNIFFS.some((s) => t >= s - 0.04 && t < s + 0.1) ? 1.45 : 1;
    const tw = (t > 2.55 && t < 2.92) ? (Math.floor(t * 12) % 2 ? 0.12 : -0.05) : 0;
    const P = new THREE.Vector3(b.x, b.y * PLATE, b.z).sub(pv('head'));
    return T(P.x, P.y + tw, P.z).multiply(new THREE.Matrix4().makeScale(f, 1, f)).multiply(T(-P.x, -P.y, -P.z));
  }
  if (b.tag === 'brow') {
    const up = phase === 'A' ? (t > 2.5 && t < 4.0 ? -0.12 : 0) : (t > TL.LOOK && t < 8.9 ? 0.25 : 0);
    return T(0, up, 0);
  }
  if (b.tag === '' && phase === 'A' && b.x >= 9 && b.y >= 28 && t > 2.55 && t < 2.92) {
    return T(0, Math.floor(t * 12) % 2 ? 0.06 : 0, 0);                  // snout twitch
  }
  return null;
}
function brickWorld(b, parts, t, phase) {
  const m = parts[phase === 'B' && b.partB ? b.partB : b.part].clone();
  const ex = (phase === 'B' && b.partB) ? null : brickExtra(b, t, phase);
  if (ex) m.multiply(ex);
  return m.multiply(phase === 'B' && b.localB ? b.localB : b.local);
}
// stop-motion: the animator's hand nudges every touched brick a hair each pose
function nudge(m, i, t) {
  const k = Math.floor(t * TL.POSE_FPS + 1e-4);
  const d = new THREE.Vector3((hash(i, k) - 0.5) * 0.03, (hash(i + 7, k) - 0.5) * 0.012, (hash(i + 13, k) - 0.5) * 0.03);
  const r = E((hash(i + 3, k) - 0.5) * 0.012, (hash(i + 5, k) - 0.5) * 0.02, (hash(i + 9, k) - 0.5) * 0.012);
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  m.decompose(p, q, s);
  return TRS(p.add(d), q.multiply(r), 1).scale(s);
}

// ------------------------------------------------------------------ scatter (pre-computed, seeded)
const R = rng(2026);
const G = 110;
const A_BURST = poseA(TL.BURST);
const FORGOTTEN = bricks.find((b) => b.kind === 'slope' && b.color === 'orange' && b.part === 'torso' && b.x === -0.5);
const placed = [];
function restFor(item, cx, cz, rad, bias, fixed) {
  const g = brickGeo(item.kind, item.lx, item.lz, item.hp); const bb = g.boundingBox;
  const fr = Math.max(item.lx, item.lz) * 0.55 + 0.25;
  let best = null;
  for (let tries = 0; tries < 60; tries++) {
    const r = rad[0] + (rad[1] - rad[0]) * Math.pow(R(), 0.9), a = R() * Math.PI * 2;
    let x = cx + Math.cos(a) * r * 0.85 + bias, z = cz + 1.2 + Math.sin(a) * r * 0.65;
    x = clamp(x, cx - 8.5, cx + 8.5); z = clamp(z, -5, 9);
    if (fixed) { x = fixed.x; z = fixed.z; }
    const ok = placed.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + fr);
    if (ok || tries === 59) { best = { x, z }; break; }
  }
  placed.push({ x: best.x, z: best.z, r: fr });
  const roll = R();
  let base = new THREE.Quaternion();
  if (!item.spray && item.lx + item.lz > 2) {
    if (roll < 0.17) base = E(Math.PI / 2, 0, 0); else if (roll < 0.27) base = E(0, 0, Math.PI / 2); else if (roll < 0.33) base = E(Math.PI, 0, 0);
  }
  const yaw = R() * Math.PI * 2;
  const q = E(0, yaw, 0).multiply(base);
  // lift so the lowest corner sits on the ground
  let minY = Infinity;
  for (const cx_ of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz_ of [bb.min.z, bb.max.z]) {
    minY = Math.min(minY, new THREE.Vector3(cx_, cy, cz_).applyQuaternion(q).y);
  }
  const pos = new THREE.Vector3(best.x, groundY(best.x, best.z) - minY, best.z);
  return { pos, q };
}
const scatterItems = [...bricks, ...spray];
// a few pieces fly at the lens and land big and soft right in front of the camera
const NEAR = new Map();
{
  const pick = [bricks.find((b) => b.part === 'torso' && b.color === 'yellow' && b.lx * b.lz >= 4),
    bricks.find((b) => b.part === 'legL' && b.kind === 'box'), bricks.find((b) => b.part === 'head' && b.lx * b.lz >= 6),
    bricks.find((b) => b.part === 'tail' && b.kind === 'box' && b.lz === 2)];
  const spots = [[1.2, 19.0], [4.6, 17.6], [8.6, 19.6], [1.8, 15.6]];
  pick.forEach((b, i) => b && NEAR.set(b, { x: B_X - 3.4 + spots[i][0], z: spots[i][1] }));
}
const cxB = B_X - 3.0, czB = ZPATH;
// nostril point at burst for the spray
const nost = new THREE.Vector3(9.2, 31 * PLATE, 0).sub(pv('head')).applyMatrix4(A_BURST.parts.head);
for (const it of scatterItems) {
  let S;
  if (it.spray) S = TRS(nost.clone().add(new THREE.Vector3(0, 0.1 * it.i, (it.i - 4) * 0.15)), new THREE.Quaternion());
  else S = brickWorld(it, A_BURST.parts, TL.BURST, 'A');
  const sp = new THREE.Vector3(), sq = new THREE.Quaternion(), ss = new THREE.Vector3(); S.decompose(sp, sq, ss); ss.set(1, 1, 1);
  let rest;
  if (it === FORGOTTEN) {
    rest = { pos: new THREE.Vector3(cxB - 7.5, GROUND, 4.2), q: E(0, 0.35, 0) };
    placed.push({ x: rest.pos.x, z: rest.pos.z, r: 1.6 });
  } else if (it.spray) rest = restFor(it, cxB + 9, czB + 1, [0.5, 3.5], 0);
  else if (NEAR.has(it)) rest = restFor(it, 0, 0, [0, 0], 0, NEAR.get(it));
  else rest = restFor(it, cxB, czB, [0.8, 8.5], 0.5);
  const h = (NEAR.has(it) ? 5.5 : 2.2) + R() * 3.8 + Math.max(0, 6 - sp.y) * 0.2;
  const v0 = Math.sqrt(2 * G * h);
  const Tf = (v0 + Math.sqrt(v0 * v0 + 2 * G * Math.max(0, sp.y - rest.pos.y))) / G;
  const dirXZ = new THREE.Vector3(rest.pos.x - sp.x, 0, rest.pos.z - sp.z); const dl = dirXZ.length() || 1; dirXZ.multiplyScalar(1 / dl);
  const drift = Math.min(0.8, dl * 0.12);
  const land = rest.pos.clone().addScaledVector(dirXZ, -drift);
  const axis = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
  it.sc = { sp, sq, ss, rest, v0, Tf, land, drift, dirXZ, axis, w: (8 + R() * 14) * (R() < 0.5 ? -1 : 1), b1: 0.14 + R() * 0.05, b2: 0.09, h1: 0.25 + R() * 0.3 };
}
function scatterPose(it, t) {
  const c = it.sc; const tau = t - TL.BURST + 0.045;
  const pos = new THREE.Vector3(); let q;
  const tEnd = c.Tf + c.b1 + c.b2;
  if (tau < c.Tf) {
    const u = tau / c.Tf;
    pos.set(lerp(c.sp.x, c.land.x, u), c.sp.y + c.v0 * tau - 0.5 * G * tau * tau, lerp(c.sp.z, c.land.z, u));
  } else if (tau < tEnd) {
    const tb = tau - c.Tf;
    const inB1 = tb < c.b1; const u = inB1 ? tb / c.b1 : (tb - c.b1) / c.b2;
    const hh = inB1 ? c.h1 : c.h1 * 0.3;
    const dd = inB1 ? u * 0.7 : 0.7 + u * 0.3;
    pos.copy(c.land).addScaledVector(c.dirXZ, c.drift * dd); pos.y = lerp(c.land.y, c.rest.pos.y, 1) + 4 * hh * u * (1 - u);
  } else pos.copy(c.rest.pos);
  const spun = c.sq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(c.axis, c.w * Math.min(tau, c.Tf)));
  q = spun.slerp(c.rest.q, sstep(c.Tf * 0.55, tEnd, tau));
  if (tau >= tEnd) q = c.rest.q.clone();
  const m = TRS(pos, q); m.scale(c.ss);
  // the forgotten brick rocks in the silence
  if (it === FORGOTTEN && t > TL.ROCK[0] && t < TL.ROCK[1] + 0.2) {
    const u = t - TL.ROCK[0];
    const a = 0.22 * Math.exp(-u * 3.2) * Math.sin(u * 15);
    const piv = new THREE.Vector3(c.rest.pos.x, GROUND, c.rest.pos.z);
    return T(piv.x, piv.y, piv.z).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0.94, 0, 0.34).normalize(), a)).multiply(T(-piv.x, -piv.y, -piv.z)).multiply(m);
  }
  return m;
}

// ------------------------------------------------------------------ rebuild order + click times
const PART_ORDER = ['torso', 'armR', 'legR', 'legL', 'tail', 'head', 'armL'];
const B_HOME = poseB(TL.REBUILD[1]);
const rebuild = bricks.filter((b) => b !== FORGOTTEN).map((b) => {
  const m = brickWorld(b, B_HOME.parts, TL.REBUILD[1], 'B');
  const p = new THREE.Vector3().setFromMatrixPosition(m);
  return { b, y: p.y, o: b.tag === 'foot' ? -1 : PART_ORDER.indexOf(b.part) };
});
// eyes/pupils come with their head; place pupils after eyes
rebuild.sort((a, c) => a.o - c.o || (a.b.tag === 'pupil') - (c.b.tag === 'pupil') || a.y - c.y || a.b.i - c.b.i);
const nSpecial = rebuild.filter((r) => r.b.part === 'armL').length;
rebuild.forEach((r, k) => { r.b.click = TL.clickTime(k, rebuild.length, nSpecial); });
window.__clicks = rebuild.map((r) => +r.b.click.toFixed(3));

function strayPose(t) {
  // the forgotten brick: rest -> three hops after the waddling dino
  const c = FORGOTTEN.sc; const rest = c.rest;
  const hops = TL.STRAY_HOPS;
  if (t < hops[0] - 0.2) return null;
  let from = rest.pos.clone();
  for (let k = 0; k < hops.length; k++) {
    const t1 = hops[k], t0 = t1 - 0.2;
    const end = new THREE.Vector3(B_X - 4.2, GROUND, 3.0);
    const tgt = rest.pos.clone().lerp(end, (k + 1) / hops.length); tgt.y = GROUND;
    if (t < t0) return TRS(from, E(0, 0.35 + k * 0.2, 0));
    if (t < t1) {
      const u = (t - t0) / 0.2;
      const p = from.clone().lerp(tgt, ease(u)); p.y += Math.sin(Math.PI * u) * 1.4;
      return TRS(p, E(0, 0.35 + (k + u) * 0.2, Math.sin(Math.PI * u) * -0.4));
    }
    from = tgt;
  }
  return TRS(from, E(0, 0.35 + hops.length * 0.2, 0));
}

// ------------------------------------------------------------------ pose everything for time t
function setTime(t) {
  const tq = TL.quant(t);
  let parts = null, phase = 'A';
  if (tq < TL.BURST) { const a = poseA(tq); parts = a.parts; world.dinoX = a.s.x; }
  else { phase = 'B'; parts = poseB(tq).parts; world.dinoX = -99; }
  world.update(t);
  for (const b of bricks) {
    let m;
    if (phase === 'A') m = nudge(brickWorld(b, parts, tq, 'A'), b.i, tq);
    else if (b === FORGOTTEN) m = strayPose(tq) || scatterPose(b, tq);
    else if (tq < b.click - TL.HOP) m = scatterPose(b, tq);
    else {
      const target = brickWorld(b, parts, tq, 'B');
      if (tq < b.click) {
        const u = (tq - (b.click - TL.HOP)) / TL.HOP;
        const from = scatterPose(b, b.click - TL.HOP);
        const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(); from.decompose(p0, q0, s0);
        const p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s1 = new THREE.Vector3(); target.decompose(p1, q1, s1);
        const e = ease(u);
        const p = p0.clone().lerp(p1, e); p.y += Math.sin(Math.PI * u) * (1.4 + Math.max(0, p1.y - p0.y) * 0.35);
        m = TRS(p, q0.slerp(q1, easeOut(u))); m.scale(s1);
      } else {
        const pop = (tq - b.click) < 0.05 ? 0.14 : 0;     // lands a hair high, then pressed in
        m = T(0, pop, 0).multiply(nudge(target, b.i, tq));
      }
    }
    b.mesh.matrix.copy(m); b.mesh.matrixWorld.copy(m);
  }
  for (const s of spray) {
    const vis = tq >= TL.BURST;
    s.mesh.visible = vis;
    if (vis) { const m = scatterPose(s, tq); s.mesh.matrix.copy(m); s.mesh.matrixWorld.copy(m); }
  }
  // contact blob
  if (phase === 'A') { const a = poseA(tq); const p = new THREE.Vector3().setFromMatrixPosition(a.root); blob.position.set(p.x + 0.5, GROUND + 0.02, ZPATH); blob.scale.set(13, 8, 1); blob.material.opacity = 0.55; }
  else { const p = new THREE.Vector3().setFromMatrixPosition(rootB(tq)); blob.position.set(p.x, GROUND + 0.02, B_Z); blob.scale.set(12, 7, 1); blob.material.opacity = 0.5 * sstep(7.0, 7.6, tq); }
  return { tq, phase };
}

// ------------------------------------------------------------------ camera (smooth, 30 fps)
const camera = new THREE.PerspectiveCamera(30, W / H, 1, 400);
const post = makePost(renderer, W, H);
const CAM_AZ = window.CAM_AZ ?? 0.5, CAM_EL = window.CAM_EL ?? 0.24, CAM_D = window.CAM_D ?? 70;
function smoothRootX(t) { return stepInfo(t).x; }
function shotCam(t) {
  let tx = lerp(smoothRootX(Math.min(t, 2.7)) + 3.0, B_X - 3.4, sstep(3.9, 5.6, t));
  tx += sstep(6.8, 8.0, t) * 0.9 + sstep(9.25, 10.0, t) * 1.5;
  const push = sstep(2.4, 3.9, t) * 0.18 - sstep(4.0, 4.6, t) * 0.18;
  const ty = 7.2 + sstep(2.4, 3.9, t) * 0.8 - sstep(4.0, 4.8, t) * 2.5 + sstep(6.6, 8.0, t) * 3.0;
  const tgt = new THREE.Vector3(tx, ty, 0);
  const az = lerp(CAM_AZ, 0.24, sstep(4.6, 7.6, t));
  const dir = new THREE.Vector3(Math.sin(az), CAM_EL, Math.cos(az)).normalize();
  const dist = CAM_D * (1 - push) + sstep(4.0, 5.0, t) * 6 - sstep(6.6, 8.2, t) * 1.5;
  const pos = tgt.clone().addScaledVector(dir, dist);
  pos.x += Math.sin(t * 0.6) * 0.6;
  // handheld: a slow, slightly irregular drift of the camera on the set
  pos.x += (Math.sin(t * 1.7 + 0.3) + 0.6 * Math.sin(t * 3.1 + 1.1)) * 0.07;
  pos.y += (Math.sin(t * 2.3 + 2.0) + 0.5 * Math.sin(t * 4.3)) * 0.06;
  tgt.x += Math.sin(t * 1.3 + 0.7) * 0.05; tgt.y += Math.sin(t * 1.9 + 2.2) * 0.05;
  // sneeze jolt (camera operator flinch)
  const j = t - TL.BURST; if (j > 0 && j < 0.4) { pos.y += Math.sin(j * 60) * 0.25 * Math.exp(-j * 9); pos.x += Math.sin(j * 47) * 0.2 * Math.exp(-j * 9); }
  // stomp micro-shake (table jolts)
  for (const P of TL.STEP_PLANTS) { const d = t - P; if (d > 0 && d < 0.2) pos.y += Math.sin(d * 70) * 0.06 * Math.exp(-d * 18); }
  const fpt = t < 4.0 ? new THREE.Vector3(stepInfo(TL.quant(t)).x + 2.5, 6, ZPATH + 2) : (t < 7.0 ? new THREE.Vector3(B_X - 2.5, 2, 1.5) : new THREE.Vector3().setFromMatrixPosition(rootB(TL.quant(t))).add(new THREE.Vector3(-2.5, 5, 1.5)));
  return { pos, tgt, fov: 30, fpt, range: 2.6, K: 60, tilt: 0 };
}

function draw(t) {
  const st = setTime(t);
  const c = (window.CAM_OVERRIDE && window.CAM_OVERRIDE(t)) || shotCam(t);
  camera.fov = c.fov; camera.position.copy(c.pos); camera.lookAt(c.tgt); camera.updateProjectionMatrix();
  const ctr = c.tgt.clone(); ctr.y = 0;
  key.target.position.copy(ctr); key.position.copy(ctr).add(new THREE.Vector3(-28, 46, 30)); key.target.updateMatrixWorld();
  rim.target.position.copy(ctr); rim.position.copy(ctr).add(new THREE.Vector3(18, 20, -40)); rim.target.updateMatrixWorld();
  camera.updateMatrixWorld();
  const pc = post.common;
  const fdist = c.fpt.clone().applyMatrix4(camera.matrixWorldInverse).z * -1;
  pc.uFocus.value = fdist; pc.uRange.value = c.range; pc.uK.value = c.K; pc.uTilt.value = c.tilt;
  // stop-motion light flicker, per pose
  const k = Math.floor(st.tq * TL.POSE_FPS + 1e-4);
  post.finalMat.uniforms.uExposure.value = 1.0 + (hash(k, 99) - 0.5) * 0.035;
  post.render(scene, camera, t);
}

renderer.compile(scene, camera);
window.seek = async (t) => {
  draw(t);
  renderer.getContext().finish();
  await new Promise((r) => requestAnimationFrame(() => r()));
};
window.__dbg = { bricks, poseA, poseB, camera, count: bricks.length };
