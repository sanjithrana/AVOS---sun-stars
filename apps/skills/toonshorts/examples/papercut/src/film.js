// Chai Flood — a paper-cut diorama. A chai seller pours tea from high up; the pour never stops, the
// glass overflows, the lane floods into a paper river and his stall floats off like a boat while he
// keeps pouring. Puppets and water move on 2s (12 poses/s) with tiny per-pose hand jitter; the camera
// moves smoothly at 30 fps. Pure function of t.
import * as THREE from 'three';
import { initPaper, piece, strip, smoothOpen, clamp, lerp, sstep, ease, easeOut, easeIn, backOut, track, hash, TAU, ALL_PIECES } from './kit.js';
import { C, buildBackground, buildStall, buildDog, buildCow, buildCyclist, buildWave, L1, L2 } from './world.js';
import { makePost } from './post.js';
import * as TL from './timeline.js';

const W = 1080, H = 1920;
window.DUR = 10;

// soft PCF: 16 Vogel taps instead of 5, so wide radii stay smooth
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\) \* 0\.2;/,
  `shadow = 0.0;
				for ( int i = 0; i < 16; i ++ ) {
					shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * radius, shadowCoord.z ) );
				}
				shadow *= ( 1.0 / 16.0 );`);

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

initPaper();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9d2a8);

const hemi = new THREE.HemisphereLight(0xfff6ea, 0xd8c4a8, window.HEMI ?? 0.85);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff3e2, window.KEY ?? 4.4);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.radius = window.SHR ?? 9;
key.shadow.bias = -0.0002;
key.shadow.normalBias = 0.0;
Object.assign(key.shadow.camera, { left: -1300, right: 1300, top: 1500, bottom: -1500, near: 500, far: 5200 });
scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xffe0c0, 0.45);
fill.position.set(1500, 300, 2500);
scene.add(fill);

// world root: children use screen coords (y down) of the wide shot
const ROOT = new THREE.Group(); ROOT.position.set(-540, 960, 0); scene.add(ROOT);
const bg = buildBackground(ROOT);
const st = buildStall(ROOT);
const rig = st.seller;
const dog = buildDog(st.I);
const cow = buildCow(ROOT);
const cyc = buildCyclist(ROOT);
const WAVES = [
  { z: -150, col: C.teaD, rib: C.tea, lam: 300, A: 16, ph: 0.3, lvl: 1212, dir: -1, v: 60, t0: TL.WAVES[1], from: -1 },
  { z: -140, col: C.tea, rib: C.teaM, lam: 260, A: 18, ph: 1.3, lvl: 1252, dir: 1, v: 70, t0: TL.WAVES[3], from: 1 },
  { z: -40, col: C.teaM, rib: C.teaL, lam: 240, A: 16, ph: 2.1, lvl: 1296, dir: -1, v: 80, t0: TL.WAVES[4], from: -1 },
  { z: 50, col: C.tea, rib: C.teaL, col2: C.teaD, lam: 280, A: 20, ph: 0.7, lvl: 1350, dir: 1, v: 90, t0: TL.WAVES[0], from: 1, dur: 2.2 },
  { z: 72, col: C.teaD, rib: C.teaM, col2: C.tea, lam: 320, A: 22, ph: 2.6, lvl: 1430, dir: -1, v: 70, t0: TL.WAVES[2], from: -1 },
  { z: 100, col: C.teaM, rib: C.teaL, lam: 300, A: 24, ph: 1.9, lvl: 1530, dir: 1, v: 100, t0: TL.WAVES[5], from: 1 },
  { z: 130, col: C.tea, rib: C.teaL, col2: C.teaD, lam: 360, A: 26, ph: 0.2, lvl: 1670, dir: -1, v: 80, t0: TL.WAVES[6], from: -1 },
];
WAVES.forEach((w) => { w.g = buildWave(ROOT, w); });

// the pour stream: rebuilt per pose
const streamMats = [];
let stream = null;
function buildStream(p0, p1, u) {
  if (stream) { st.I.remove(stream); stream.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); stream = null; }
  if (u <= 0) return;
  const g = new THREE.Group(); g.position.z = -36; st.I.add(g); stream = g;
  const [x0, y0] = p0, [x1, y1] = p1;
  const pts = [];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * u;
    // leaves the spout sideways a little, then falls (gravity curve)
    const x = lerp(x0, x1, 1 - Math.pow(1 - s, 2.2)) + Math.sin(s * 9 + y0) * 1.2;
    const y = lerp(y0, y1, s * s * 0.35 + s * 0.65);
    pts.push([x, y]);
  }
  const m = piece(g, strip(pts, (q) => 18 - q * 4, true), C.tea, { wob: 0.25, noTrack: true });
  const m2 = piece(g, strip(pts.slice(1, -2).map(([a, b]) => [a - 2, b]), 3, true), C.teaL, { z: 0.8, wob: 0.1, shadow: false, noTrack: true });
  // splash curls where it lands
  if (u >= 1) {
    const s1 = piece(g, strip([[x1 - 4, y1 + 2], [x1 - 14, y1 - 10], [x1 - 20, y1 - 4]], 4), C.foam, { z: 1.2, wob: 0.1, noTrack: true });
    const s2 = piece(g, strip([[x1 + 4, y1 + 2], [x1 + 15, y1 - 12], [x1 + 21, y1 - 6]], 4), C.foam, { z: 1.2, wob: 0.1, noTrack: true });
  }
}

// ------------------------------------------------------------------ jitter registry
const JIT = [];
function J(g, amt = 1) { JIT.push({ g, amt, p: g.position.clone(), r: g.rotation.z, s: g.scale.clone(), id: JIT.length + 1 }); }
[rig.S, rig.torso, rig.head, rig.armR.up, rig.armL.up, rig.mus, rig.mouth, st.stall, dog.D, dog.head, cow.G, cow.head, cyc.G, cyc.rider,
  st.awning, st.bulb, st.teaG, st.foamG, st.bigFoam, st.puddle, st.pool, ...st.curtains, ...st.spill, ...st.steam, ...st.flames, ...st.pouches, ...rig.brows].forEach((g) => J(g, 1));
[bg.sky, bg.far, bg.row, bg.mid, bg.lane, ...bg.clouds, ...bg.flags, ...bg.tufts, ...bg.tree.clusters, ...bg.laundry.flatMap((l) => l.clothes)].forEach((g) => J(g, 0.35));
WAVES.forEach((w) => { J(w.g, 1.2); w.g.userData.curls.forEach((c) => J(c, 1)); });
J(dog.tail, 1); J(cow.tail, 1); J(cow.muzzle, 0.6); J(cyc.arm, 1); J(cyc.bell, 1); J(cyc.head, 1); J(cyc.w1, 0.5); J(cyc.w2, 0.5);

function restAll() { for (const j of JIT) { j.g.position.copy(j.p); j.g.rotation.z = j.r; j.g.scale.copy(j.s); } }
function jitterAll(k) {
  for (const j of JIT) {
    j.g.position.x += (hash(k, j.id) - 0.5) * 1.6 * j.amt;
    j.g.position.y += (hash(k, j.id + 0.37) - 0.5) * 1.6 * j.amt;
    j.g.rotation.z += (hash(k, j.id + 0.71) - 0.5) * 0.008 * j.amt;
  }
}
// helpers in y-down coords
const setXY = (g, x, y) => { g.position.x = x; g.position.y = -y; };
const addXY = (g, x, y) => { g.position.x += x; g.position.y -= y; };
const setRot = (g, a) => { g.rotation.z = -a; };   // a: clockwise on screen
const addRot = (g, a) => { g.rotation.z -= a; };
const scl = (g, sx, sy = sx) => { g.scale.x *= Math.max(1e-3, sx); g.scale.y *= Math.max(1e-3, sy); g.visible = sx > 0.01 && sy > 0.01; };

// 2-bone IK in the seller's local coords (y down). bend = +1/-1 picks the elbow side.
function ik(arm, sx, sy, tx, ty, bend, handAng) {
  let dx = tx - sx, dy = ty - sy; let d = Math.hypot(dx, dy);
  d = clamp(d, Math.abs(L1 - L2) + 2, L1 + L2 - 1);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const up = base + bend * a;
  const ex = sx + Math.cos(up) * L1, ey = sy + Math.sin(up) * L1;
  const fo = Math.atan2(ty - ey, tx - ex);
  setXY(arm.up, sx, sy); setRot(arm.up, up);
  setRot(arm.fo, fo - up);
  setRot(arm.ha, handAng - fo);
}

// ------------------------------------------------------------------ the story, per pose
const SEL = [470, 1200];      // seller hip in stall coords
const toS = ([x, y]) => [x - SEL[0], y - SEL[1]];
let lastStream = null;
function setTime(t) {
  const tq = TL.quant(t), k = Math.round(tq * TL.POSE_FPS);
  restAll();

  // ---- stall lift + bob
  const lu = clamp((tq - TL.LIFT[0]) / (TL.LIFT[1] - TL.LIFT[0]));
  const lift = 82 * backOut(lu, 1.4);
  const after = Math.max(0, tq - TL.LIFT[0]);
  const bob = lu > 0 ? Math.sin(after * TAU / 1.6) * 9 * sstep(0, 0.6, after) : 0;
  const rock = lu > 0 ? (0.07 * Math.sin(after * 7.5) * Math.exp(-after * 2.2) + 0.028 * Math.sin(after * TAU / 2.1 + 0.6) * sstep(0.3, 1.0, after)) : 0;
  addXY(st.stall, 0, -lift + bob); addRot(st.stall, rock);

  // ---- seller
  const hand = track([[0, [664, 1000]], [TL.ANTIC, [664, 1000]], [TL.ANTIC + 0.25, [672, 1036]], [TL.RAISE[1], [812, 664], easeOut], [TL.RAISE[1] + 0.25, [798, 688]], [10, [798, 688]]], tq);
  // showing off: kettle bounces higher while the eyes are closed
  const show = sstep(1.9, 2.4, tq) * (1 - sstep(4.3, 4.8, tq));
  hand[1] += -Math.abs(Math.sin(tq * 3.2)) * 18 * show;
  hand[0] += Math.sin(tq * 2.1) * 6 * sstep(1.5, 2, tq);
  const kAng = track([[0, 0], [TL.ANTIC, 0], [TL.ANTIC + 0.25, 0.12], [TL.RAISE[1], -0.15], [TL.POUR, -0.15], [TL.POUR + 0.2, -1.42, easeOut], [TL.POUR + 0.38, -1.32]], tq) + Math.sin(tq * 3.3) * 0.03 * sstep(1.6, 2, tq);
  const shrug = track([[TL.SHRUG[0], 0], [TL.SHRUG[0] + 0.15, 1, easeOut], [TL.SHRUG[0] + 0.32, 1], [TL.SHRUG[1], 0]], tq);
  const anticSquash = track([[TL.ANTIC, 0], [TL.ANTIC + 0.25, 1], [TL.RAISE[0] + 0.2, -0.6, easeOut], [TL.RAISE[1] + 0.3, 0]], tq);
  addXY(rig.S, 0, anticSquash * 6);
  rig.torso.scale.y *= 1 + Math.sin(tq * 3.6) * 0.008 - anticSquash * 0.015;
  const shR = toS([470 + 92, 1200 - 236 - shrug * 16]), shL = toS([470 - 92, 1200 - 236 - shrug * 16]);
  ik(rig.armR, shR[0] + 470 - 470, shR[1], ...toS(hand), 1, kAng);
  const hipHand = toS([392 + Math.sin(tq * 2) * 2, 1190 - shrug * 6]);
  ik(rig.armL, -92, shL[1], hipHand[0], hipHand[1], window.LB ?? 1, Math.PI * 0.1);
  // head
  const proud = sstep(TL.EYES_CLOSE - 0.15, TL.EYES_CLOSE + 0.1, tq);
  const headTilt = track([[0, 0.04], [TL.ANTIC, 0.04], [TL.RAISE[1], -0.06], [TL.EYES_CLOSE, 0.1], [TL.ONE_EYE, 0.1], [TL.ONE_EYE + 0.2, 0.02], [TL.SHRUG[0], -0.09], [TL.SHRUG[1], -0.05]], tq);
  addRot(rig.head, -headTilt + Math.sin(tq * 3.4) * 0.03 * proud);
  addXY(rig.head, 0, -shrug * 10 - proud * 4);
  // eyes
  const blink = TL.BLINK.some((b) => tq >= b && tq < b + 0.12);
  const closed = (tq >= TL.EYES_CLOSE && tq < TL.ONE_EYE) || blink;
  const oneEye = tq >= TL.ONE_EYE;
  rig.eyeOpen[0].visible = !closed && !oneEye; rig.eyeClosed[0].visible = closed || oneEye;
  rig.eyeOpen[1].visible = !closed; rig.eyeClosed[1].visible = closed && !oneEye;
  // pupils: look at the glass, then (one eye) side-glance at the viewer/river
  const look = tq < TL.EYES_CLOSE ? (tq < TL.RAISE[0] ? [5, 4] : [4, -2]) : [-1, 3];
  rig.pupils.forEach((p) => setXY(p, look[0], look[1]));
  rig.eyeOpen[1].scale.setScalar(oneEye ? 1.12 : 1);
  const browUp = track([[0, 0], [TL.RAISE[0], 0], [TL.RAISE[1], 8], [TL.EYES_CLOSE + 0.3, 5], [TL.ONE_EYE, 5], [TL.ONE_EYE + 0.15, 14]], tq) + shrug * 6;
  addXY(rig.brows[1], 0, -browUp);
  addXY(rig.brows[0], 0, -(oneEye ? 2 + shrug * 6 : browUp));
  if (oneEye) addRot(rig.brows[1], 0.12);
  rig.mouth.scale.y *= 1 + proud * 0.25 - shrug * 0.4;
  rig.mouth.scale.x *= 1 + proud * 0.15;
  addRot(rig.mus, Math.sin(tq * 6.1) * 0.02 * proud);

  // ---- kettle stream + glass
  st.I.updateMatrixWorld(true);
  const tip = rig.spout.getWorldPosition(new THREE.Vector3());
  const tipL = st.I.worldToLocal(tip.clone());
  const level = clamp((tq - TL.POUR_HIT) / (TL.FILL_END - TL.POUR_HIT));
  const [GX, GT] = st.glassPos;
  const GH = 80;
  const surf = GT + GH * (1 - level) - 4;
  const su = clamp((tq - TL.POUR) / (TL.POUR_HIT - TL.POUR));
  buildStream([tipL.x, -tipL.y], [GX + 2, Math.min(surf, GT + 2) + 4], su);
  scl(st.teaG, 1, Math.max(0.02, level));
  st.teaG.visible = level > 0.02;
  setXY(st.foamG, GX, surf + 4); st.foamG.visible = level > 0.15;
  const ov = clamp((tq - TL.OVERFLOW) / 0.25);
  scl(st.bigFoam, 1.35 * backOut(ov, 2.2) * (1 + Math.sin(tq * 7) * 0.04), 1.35 * backOut(ov, 2.2));
  st.spill.forEach((s, i) => scl(s, 1, easeOut(clamp((tq - TL.OVERFLOW - i * 0.08) / 0.4))));
  scl(st.puddle, easeOut(clamp((tq - TL.PUDDLE[0]) / (TL.PUDDLE[1] - TL.PUDDLE[0]))), 1);
  st.curtains.forEach((c, i) => {
    const o = TL.DRIP[0] + hash(i, 3) * 0.5;
    const u = clamp((tq - o) / (TL.DRIP[1] - TL.DRIP[0] - 0.4));
    scl(c, 1 + Math.sin(tq * 5 + i) * 0.04 * u, easeOut(u));
    addRot(c, Math.sin(tq * 4.3 + i * 1.7) * 0.02 * u);
  });
  scl(st.pool, easeOut(clamp((tq - 4.3) / 0.8)), 1 + Math.sin(tq * 5) * 0.08);

  // ---- props that always move a little
  addRot(st.bulb, Math.sin(tq * 2.6) * 0.06 + rock * 2.2 + Math.sin(tq * 9) * 0.02 * sstep(TL.LIFT[0], TL.LIFT[1], tq));
  st.flames.forEach((f, i) => scl(f, 1, 0.8 + hash(k, i + 40) * 0.5));
  st.steam.forEach((s, i) => { addRot(s, Math.sin(tq * 3 + i * 2) * 0.12); addXY(s, 0, -((tq * 18 + i * 13) % 20)); });
  st.pouches.forEach((p, i) => addRot(p, Math.sin(tq * 2.2 + i) * 0.03 + rock * 1.5));
  bg.flags.forEach((f, i) => addRot(f, Math.sin(tq * 4 + i * 0.9) * 0.12));
  bg.laundry.forEach((l) => l.clothes.forEach((c, i) => addRot(c, Math.sin(tq * 3 + i * 1.3) * 0.07)));
  bg.tree.clusters.forEach((c, i) => { addRot(c, Math.sin(tq * 1.8 + i) * 0.015); });
  bg.tufts.forEach((c, i) => addRot(c, Math.sin(tq * 2.2 + i) * 0.03));
  bg.clouds.forEach((c, i) => addXY(c, tq * (5 + i * 3), 0));

  // ---- sailing: the street slides past once the stall floats
  const sail = Math.max(0, tq - TL.SAIL[0]); const sd = sail < 0.8 ? sail * sail / 1.6 : sail - 0.4;
  addXY(bg.far, -sd * 14, 0); addXY(bg.row, -sd * 42, 0); addXY(bg.lane, -sd * 42, 0); addXY(bg.mid, -sd * 66, 0);

  // ---- water strips
  WAVES.forEach((w, i) => {
    const dur = w.dur ?? 1.5;
    const u = clamp((tq - w.t0) / dur);
    const g = w.g;
    if (u <= 0) { g.visible = false; return; }
    g.visible = true;
    const y = lerp(2250, w.lvl, easeOut(u)) + Math.sin(tq * TAU / 1.3 + i * 1.1) * 7 * u;
    const slide = w.dir * ((w.v * tq) % w.lam) + w.from * (1 - easeOut(u)) * 900;
    setXY(g, slide, y);
    g.userData.curls.forEach((c, j) => {
      const pop = clamp((tq - w.t0 - 0.3 - (j % 5) * 0.09) / 0.25);
      scl(c, backOut(pop, 2.5), backOut(pop, 2.5));
      addRot(c, Math.sin(tq * 3 + j) * 0.08);
    });
  });

  // ---- dog
  const wake = tq >= TL.DOG_WAKE;
  dog.eyeC.visible = !wake; dog.eyeO.visible = wake;
  dog.earDown.visible = !wake; dog.earUp.visible = wake;
  const headUp = track([[TL.DOG_WAKE, 0], [TL.DOG_WAKE + 0.15, 1, easeOut], [TL.DOG_WAKE + 0.3, 0.85]], tq);
  addXY(dog.head, 4 * headUp, -26 * headUp); addRot(dog.head, -0.25 * headUp);
  dog.body.scale.y = wake ? 1 : 1 + Math.sin(tq * 2.4) * 0.035;
  const hop = clamp((tq - TL.DOG_HOP[0]) / (TL.DOG_HOP[1] - TL.DOG_HOP[0]));
  if (hop > 0) {
    const e = ease(hop);
    addXY(dog.D, lerp(0, -128, e), lerp(0, -272, e) - Math.sin(Math.PI * hop) * 110);
    addRot(dog.D, Math.sin(Math.PI * hop) * -0.35);
    dog.D.position.z = hop < 0.55 ? 34 : -15;
    const sq = hop < 0.15 ? 1 - hop * 2 : (hop > 0.9 ? 0.85 : 1.08);
    dog.D.scale.set(1.45 / Math.sqrt(sq), 1.45 * sq, 1);
  }
  // pre-hop crouch
  const crouch = clamp((tq - (TL.DOG_HOP[0] - 0.2)) / 0.2) * (hop > 0 ? 0 : 1);
  dog.D.scale.y *= 1 - crouch * 0.12;
  addRot(dog.tail, wake ? Math.sin(tq * 18) * 0.35 : Math.sin(tq * 1.5) * 0.05);

  // ---- cow + cyclist ride the front waves
  cow.G.visible = tq >= TL.COW[0]; cyc.G.visible = tq >= TL.CYC[0];
  const cu = clamp((tq - TL.COW[0]) / (TL.COW[1] - TL.COW[0]));
  setXY(cow.G, lerp(1330, 815, 1 - Math.pow(1 - cu, 1.6)), 1505 + Math.sin(tq * TAU / 1.4 + 1) * 8);
  addRot(cow.G, Math.sin(tq * TAU / 1.9) * 0.04);
  addXY(cow.muzzle, 0, Math.abs(Math.sin(tq * 7)) * 4);
  const moo = tq >= TL.MOO && tq < TL.MOO + 0.6 ? 1 : 0;
  addRot(cow.head, -0.12 * moo); addXY(cow.muzzle, 0, moo * 6);
  addRot(cow.tail, Math.sin(tq * 5) * 0.25);
  const yu = clamp((tq - TL.CYC[0]) / (TL.CYC[1] - TL.CYC[0]));
  setXY(cyc.G, lerp(-260, 225, 1 - Math.pow(1 - yu, 1.5)), 1505 + Math.sin(tq * TAU / 1.25) * 9);
  addRot(cyc.G, Math.sin(tq * TAU / 1.7 + 0.5) * 0.05);
  addRot(cyc.w1, tq * 1.2); addRot(cyc.w2, tq * 1.2);
  const ring = tq >= TL.BELL[0] && tq < TL.BELL[1] + 0.25;
  if (ring) { addRot(cyc.arm, Math.sin(tq * 60) * 0.06); addRot(cyc.bell, Math.sin(tq * 70) * 0.3); }
  addRot(cyc.head, Math.sin(tq * 2) * 0.05);

  jitterAll(k);
  return { tq, k };
}

// ------------------------------------------------------------------ camera (smooth, 30 fps)
const camera = new THREE.PerspectiveCamera(18, W / H, 100, 12000);
const D0 = 960 / Math.tan(THREE.MathUtils.degToRad(9));
const post = makePost(renderer, W, H);
function shotCam(t) {
  const inn = sstep(TL.PUSH[0], TL.PUSH[1], t) * (1 - sstep(TL.PULL[0], TL.PULL[1], t));
  const endPush = sstep(7.8, 10, t);
  const zoom = 1 + 0.42 * inn + 0.05 * endPush;
  let cx = lerp(540, 615, inn), cy = lerp(960, 960, inn) + endPush * 10;
  cx += Math.sin(t * 0.9) * 3; cy += Math.sin(t * 1.3 + 1) * 3;
  const tgt = new THREE.Vector3(cx - 540, 960 - cy, 0);
  const pos = tgt.clone().add(new THREE.Vector3(Math.sin(t * 0.7) * 8, 0, D0 / zoom));
  return { pos, tgt };
}

function draw(t) {
  const st_ = setTime(t);
  const c = shotCam(t);
  camera.position.copy(c.pos); camera.lookAt(c.tgt); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  key.target.position.set(0, 0, 0); key.position.set(-1100, 1900, 2300).multiplyScalar(window.LSC ?? 1); key.target.updateMatrixWorld();
  const pc = post.common;
  pc.uFocus.value = c.pos.z + 55; pc.uRange.value = 90; pc.uK.value = window.DOFK ?? 55; pc.uTilt.value = 0; pc.uMax.value = 9;
  post.finalMat.uniforms.uExposure.value = (window.EXPO ?? 1.06) * (1 + (hash(st_.k, 99) - 0.5) * 0.03);
  post.render(scene, camera, t);
}

renderer.compile(scene, camera);
window.seek = async (t) => {
  draw(t);
  renderer.getContext().finish();
  await new Promise((r) => requestAnimationFrame(() => r()));
};
window.__dbg = { scene, st, rig, camera, pieces: ALL_PIECES };
