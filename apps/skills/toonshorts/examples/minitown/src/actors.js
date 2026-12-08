// Moving things in the town: the milk truck, other toy vehicles, tiny people, the runaway milk bottle.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, sstep, rng, std, srgb, ease, easeOut, fract, hash1, patch } from './util.js';
import { road, Hf, PLAZA, BOTTLE_LANE } from './world.js';

const UP = new THREE.Vector3(0, 1, 0);

function phys(color, o = {}) {
  // glossy toy plastic / painted metal
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, ...o });
  return patch(m);
}

export function bottleGeometry(scale = 1) {
  const pts = [[0, 0], [0.15, 0], [0.17, 0.02], [0.172, 0.27], [0.16, 0.33], [0.11, 0.41], [0.088, 0.455], [0.088, 0.5], [0.0, 0.5]]
    .map(([r, y]) => new THREE.Vector2(r * scale, y * scale));
  return new THREE.LatheGeometry(pts, 28);
}

// ------------------------------------------------------------------ milk truck
export function makeTruck() {
  const g = new THREE.Group();           // root on the road, +z forward
  const body = new THREE.Group(); g.add(body);   // bounces
  const white = phys(srgb(0.98, 0.97, 0.95));
  const blue = phys(srgb(0.12, 0.38, 0.85));
  const dark = std(srgb(0.12, 0.12, 0.14), { roughness: 0.6 });
  const glass = phys(srgb(0.12, 0.2, 0.35), { roughness: 0.08, clearcoat: 1 });
  const add = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  add(new RoundedBoxGeometry(0.64, 0.12, 1.55, 1, 0.03), dark, 0, 0.2, 0);
  // cab
  add(new RoundedBoxGeometry(0.68, 0.5, 0.5, 3, 0.1), white, 0, 0.48, 0.5);
  add(new RoundedBoxGeometry(0.7, 0.14, 0.52, 2, 0.05), blue, 0, 0.3, 0.5);
  add(new RoundedBoxGeometry(0.56, 0.2, 0.04, 1, 0.02), glass, 0, 0.58, 0.75);
  for (const s of [-1, 1]) add(new RoundedBoxGeometry(0.04, 0.18, 0.26, 1, 0.015), glass, s * 0.34, 0.58, 0.52);
  // driver
  const skin = std(srgb(0.98, 0.76, 0.6)), cap = std(srgb(0.15, 0.4, 0.85));
  add(new THREE.SphereGeometry(0.085, 14, 10), skin, 0.12, 0.6, 0.55);
  add(new THREE.SphereGeometry(0.09, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), cap, 0.12, 0.63, 0.55);
  // headlights, grille, bumper
  const lamp = new THREE.MeshStandardMaterial({ color: srgb(1, 0.95, 0.7), emissive: srgb(1, 0.85, 0.5), emissiveIntensity: 0.6 });
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.055, 12, 8), lamp, s * 0.22, 0.34, 0.76);
  add(new RoundedBoxGeometry(0.7, 0.07, 0.07, 1, 0.03), phys(srgb(0.8, 0.8, 0.82), { metalness: 0.6 }), 0, 0.19, 0.78);
  // cargo box with stripe
  add(new RoundedBoxGeometry(0.72, 0.62, 1.02, 3, 0.08), white, 0, 0.56, -0.27);
  add(new RoundedBoxGeometry(0.74, 0.1, 1.04, 2, 0.04), blue, 0, 0.42, -0.27);
  // painted milk drop on the side
  for (const s of [-1, 1]) {
    const drop = add(new THREE.SphereGeometry(0.11, 16, 12), blue, s * 0.365, 0.64, -0.27); drop.scale.set(0.2, 1.15, 1);
  }
  // the BIG milk bottle on the roof
  const milk = phys(srgb(1, 1, 0.99), { roughness: 0.2, clearcoat: 1 });
  const bottle = add(bottleGeometry(1.25), milk, 0, 0.86, -0.27);
  add(new THREE.CylinderGeometry(0.118, 0.118, 0.06, 20), phys(srgb(0.9, 0.15, 0.15)), 0, 0.86 + 0.6, -0.27);
  add(new THREE.CylinderGeometry(0.218, 0.218, 0.08, 28), blue, 0, 0.86 + 0.2, -0.27);
  // rack with 3 small bottles at the back step (one will fall)
  add(new RoundedBoxGeometry(0.6, 0.04, 0.16, 1, 0.01), dark, 0, 0.27, -0.86);
  const smallB = [];
  for (let i = 0; i < 3; i++) {
    const b = add(bottleGeometry(0.5), milk, (i - 1) * 0.18, 0.29, -0.86);
    add(new THREE.CylinderGeometry(0.046, 0.046, 0.035, 12), phys(srgb(0.9, 0.15, 0.15)), 0, 0.25, 0, b);
    smallB.push(b);
  }
  // wheels
  const wheels = [];
  const tyre = new THREE.CylinderGeometry(0.15, 0.15, 0.11, 20); tyre.rotateZ(Math.PI / 2);
  const hubG = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12); hubG.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.31, 0.5], [0.31, 0.5], [-0.31, -0.55], [0.31, -0.55]]) {
    const w = new THREE.Group(); w.position.set(x, 0.15, z); g.add(w);
    add(tyre, dark, 0, 0, 0, w); add(hubG, std(srgb(0.95, 0.95, 0.95)), 0, 0, 0, w);
    const spoke = add(new THREE.BoxGeometry(0.125, 0.03, 0.1), std(srgb(0.6, 0.6, 0.6)), 0, 0, 0, w);
    wheels.push(w);
  }
  return { g, body, wheels, smallB, bottle };
}

// ------------------------------------------------------------------ generic toy cars
function makeCar(kind, color) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const paint = phys(color);
  const glass = phys(srgb(0.15, 0.22, 0.35), { roughness: 0.1, clearcoat: 1 });
  const dark = std(srgb(0.1, 0.1, 0.12));
  const add = (geo, mat, x, y, z, p = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  let len;
  if (kind === 'bus') {
    len = 1.9;
    add(new RoundedBoxGeometry(0.66, 0.6, 1.9, 3, 0.1), paint, 0, 0.5, 0);
    add(new RoundedBoxGeometry(0.68, 0.2, 1.7, 2, 0.06), glass, 0, 0.62, 0.0);
    add(new RoundedBoxGeometry(0.7, 0.06, 1.92, 1, 0.03), phys(srgb(0.98, 0.98, 0.95)), 0, 0.47, 0);
  } else if (kind === 'van') {
    len = 1.1;
    add(new RoundedBoxGeometry(0.56, 0.5, 1.1, 3, 0.1), paint, 0, 0.42, 0);
    add(new RoundedBoxGeometry(0.58, 0.16, 0.9, 2, 0.05), glass, 0, 0.52, 0.05);
  } else {
    len = 0.95;
    add(new RoundedBoxGeometry(0.54, 0.24, 0.95, 3, 0.09), paint, 0, 0.27, 0);
    add(new RoundedBoxGeometry(0.46, 0.22, 0.5, 3, 0.09), glass, 0, 0.45, -0.06);
    add(new RoundedBoxGeometry(0.47, 0.06, 0.46, 2, 0.03), paint, 0, 0.56, -0.06);
  }
  const tyre = new THREE.CylinderGeometry(0.12, 0.12, 0.09, 16); tyre.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * (kind === 'bus' ? 0.31 : 0.25), 0.12, sz * len * 0.33); g.add(w);
    add(tyre, dark, 0, 0, 0, w); wheels.push(w);
  }
  return { g, body, wheels, len };
}

// ------------------------------------------------------------------ the whole cast
export function buildActors(scene, world) {
  const R = rng(9001);
  const truck = makeTruck();
  scene.add(truck.g);

  // ---- truck drive plan: arc-length s(t). Cruise, slow when the shadow comes, brake hard at the paw.
  const T = {
    s0: 27, v: 2.1,
  };
  function truckS(t) {
    // integrate a speed profile: cruise 2.1, ease to 1.3 at 3.8-4.6 (shadow), 1.3 until 5.45, brake to 0 by 5.85
    const v0 = T.v;
    const seg = (a, b, va, vb, x) => { // distance travelled in [a, min(x,b)] with smooth speed va->vb
      if (x <= a) return 0; const xe = Math.min(x, b), L = b - a, u = (xe - a) / L;
      // integral of lerp(va,vb,smooth(u)) du * L ; smooth = 3u^2-2u^3 -> integral = u^3 - u^4/2
      const I = u * u * u - u * u * u * u / 2;
      return L * (va * u + (vb - va) * I);
    };
    let s = T.s0 + v0 * Math.min(t, 3.8);
    s += seg(3.8, 4.6, v0, 1.35, t);
    if (t > 4.6) s += 1.35 * (Math.min(t, 5.5) - 4.6);
    s += seg(5.5, 5.85, 1.35, 0, t);
    return s;
  }
  const HOOK_S = truckS(6.0);

  // ---- vehicles: [kind, color, s0, speed, dir(+1 with truck / -1 opposite)]
  const vcols = [srgb(0.92, 0.18, 0.15), srgb(1, 0.78, 0.1), srgb(0.1, 0.65, 0.65), srgb(0.95, 0.45, 0.1), srgb(0.35, 0.3, 0.85), srgb(0.2, 0.7, 0.3), srgb(0.95, 0.4, 0.6)];
  const vplan = [
    ['car', vcols[0], 31.5, 2.1, 1], ['bus', vcols[1], 54, 1.6, -1], ['car', vcols[2], 44, 2.4, -1], ['van', vcols[3], 14, 2.1, 1],
    ['car', vcols[4], 64, 2.2, -1], ['car', vcols[5], 72, 1.4, 1], ['van', vcols[6], 28, 2.0, -1], ['car', vcols[3], 8, 2.0, 1],
    ['car', vcols[1], 85, 2.0, -1], ['bus', vcols[0], 92, 1.5, 1],
  ];
  const vehicles = vplan.map(([kind, col, s0, v, dir], i) => {
    const c = makeCar(kind, col); scene.add(c.g);
    return { ...c, s0, v, dir, i };
  });

  // ---- people
  const P = [];
  const shirt = [[0.95, 0.2, 0.2], [0.2, 0.5, 0.95], [1, 0.8, 0.1], [0.2, 0.75, 0.35], [0.95, 0.45, 0.75], [1, 0.55, 0.1], [0.55, 0.3, 0.85], [1, 1, 1], [0.1, 0.7, 0.75]];
  const pants = [[0.15, 0.2, 0.4], [0.3, 0.25, 0.2], [0.2, 0.2, 0.22], [0.5, 0.4, 0.3], [0.1, 0.35, 0.6]];
  const skins = [[0.98, 0.78, 0.62], [0.85, 0.6, 0.42], [0.62, 0.42, 0.28], [0.95, 0.72, 0.55]];
  const hairs = [[0.15, 0.1, 0.06], [0.35, 0.2, 0.08], [0.9, 0.75, 0.4], [0.08, 0.08, 0.08], [0.6, 0.3, 0.15], [0.85, 0.85, 0.85]];
  const pick = (a) => a[Math.floor(R() * a.length)];
  const person = (o) => P.push({ shirt: pick(shirt), pants: pick(pants), skin: pick(skins), hair: pick(hairs), sc: 0.62 + R() * 0.1, ph: R() * 10, look: 0, ...o });
  // plaza: shoppers in front of stalls, vendors behind, walkers in a ring
  for (const st of world.stalls) {
    const toC = Math.atan2(PLAZA.x - st.x, PLAZA.z - st.z);
    const fx = Math.sin(toC), fz = Math.cos(toC), rx = Math.cos(toC), rz = -Math.sin(toC);
    person({ kind: 'stand', x: st.x - fx * 0.42, z: st.z - fz * 0.42, yaw: toC });
    for (let k = 0; k < 2; k++) { const o = (k - 0.5) * 0.5 + (R() - 0.5) * 0.15; person({ kind: 'stand', x: st.x + fx * 0.62 + rx * o, z: st.z + fz * 0.62 + rz * o, yaw: toC + Math.PI }); }
  }
  for (let k = 0; k < 18; k++) person({ kind: 'ring', r: 1.4 + R() * 1.6, a0: R() * 6.28, w: (R() < 0.5 ? -1 : 1) * (0.12 + R() * 0.1) });
  for (let k = 0; k < 10; k++) { const a = R() * 6.28, r = 1.2 + R() * 2.2; person({ kind: 'stand', x: PLAZA.x + Math.cos(a) * r, z: PLAZA.z + Math.sin(a) * r, yaw: R() * 6.28 }); }
  // the shot-4 crowd: a loose cluster on the plaza, toward its north side
  for (let k = 0; k < 16; k++) { const x = PLAZA.x - 2.7 + (k % 6) * 0.72 + (R() - 0.5) * 0.35, z = PLAZA.z + 1.9 + Math.floor(k / 6) * 0.75 + (R() - 0.5) * 0.4; if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 1.05) continue; person({ kind: 'stand', x, z, yaw: Math.PI + (R() - 0.5) * 1.5 }); }
  // sidewalks along the road (both sides), walking along s
  for (let k = 0; k < 70; k++) {
    const s0 = 6 + R() * 62, side = R() < 0.5 ? 1 : -1;
    person({ kind: 'walk', s0, side, lat: 1.45 + R() * 0.3, v: (R() < 0.5 ? -1 : 1) * (0.32 + R() * 0.16) });
  }
  // small groups by houses
  for (let k = 0; k < 40; k++) {
    const hs = world.houses[Math.floor(R() * world.houses.length)];
    const cy = Math.cos(hs.yaw), sy = Math.sin(hs.yaw), lz = hs.d / 2 + 0.45, lx = (R() - 0.5) * hs.w;
    const x = hs.x + lx * cy + lz * sy, z = hs.z - lx * sy + lz * cy;
    if (road.nearest(x, z).d < 1.3) continue;
    person({ kind: 'stand', x, z, yaw: hs.yaw + (R() - 0.5) * 2 });
  }
  // a crowd that gathers near the hook point (shot 4 foreground) - on the sidewalks around it
  {
    for (let k = 0; k < 16; k++) {
      const s = HOOK_S - 9.5 + R() * 6.5, side = R() < 0.6 ? 1 : -1;
      person({ kind: 'walk', s0: s, side, lat: 1.4 + R() * 0.45, v: (R() < 0.5 ? -1 : 1) * (0.2 + R() * 0.15), crowd: true });
    }
  }
  const NP = P.length;
  P.forEach((p, i) => {
    p.tLook = 3.85 + R() * 0.45;
    p.tAngry = 7.15 + R() * 0.5;
    p.angryAmp = 0.7 + R() * 0.3;
    p.hz = 7 + R() * 3;
  });

  // geometry for people (unit = person scale 1, ~0.57 tall)
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 8);
  const legG = cap(0.036, 0.12); legG.translate(0, -0.095, 0);
  const armG = cap(0.026, 0.12); armG.translate(0, -0.085, 0);
  const torsoG = cap(0.068, 0.1);
  const headG = new THREE.SphereGeometry(0.068, 14, 10);
  const hairG = new THREE.SphereGeometry(0.072, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); hairG.rotateX(-0.25);
  const mk = (geo, n, rough = 0.6) => { const m = new THREE.InstancedMesh(geo, std(0xffffff, { roughness: rough }), n); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
  const legs = mk(legG, NP * 2), arms = mk(armG, NP * 2), torsos = mk(torsoG, NP), heads = mk(headG, NP, 0.5), hairM = mk(hairG, NP, 0.8);
  const col = new THREE.Color();
  P.forEach((p, i) => {
    torsos.setColorAt(i, col.setRGB(...p.shirt, THREE.SRGBColorSpace));
    heads.setColorAt(i, col.setRGB(...p.skin, THREE.SRGBColorSpace));
    hairM.setColorAt(i, col.setRGB(...p.hair, THREE.SRGBColorSpace));
    for (let k = 0; k < 2; k++) { legs.setColorAt(i * 2 + k, col.setRGB(...p.pants, THREE.SRGBColorSpace)); arms.setColorAt(i * 2 + k, col.setRGB(...p.shirt, THREE.SRGBColorSpace)); }
  });
  for (const m of [legs, arms, torsos, heads, hairM]) m.instanceColor.needsUpdate = true;

  // ---- runaway bottle
  const runB = new THREE.Mesh(bottleGeometry(0.66), phys(srgb(1, 1, 0.99), { roughness: 0.2, clearcoat: 1 }));
  const runCap = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.035, 12), phys(srgb(0.9, 0.15, 0.15)));
  runCap.position.y = 0.33; runCap.scale.setScalar(1.3); runB.add(runCap);
  runB.castShadow = true; scene.add(runB);

  // ---- exhaust puffs
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 2), new THREE.MeshStandardMaterial({ color: srgb(0.92, 0.92, 0.95), roughness: 1, transparent: true, opacity: 0.75, depthWrite: false }), 10);
  scene.add(puffs);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3(), V2 = new THREE.Vector3();

  function roadPose(s, lat) {
    const a = road.at(s);
    const p = a.p.clone().addScaledVector(a.left, lat);
    p.y = Hf(p.x, p.z) + 0.06;
    p.y = Math.max(p.y, a.p.y + 0.06);
    return { p, yaw: a.yaw, slope: a.slope, a };
  }

  const state = { truckPos: new THREE.Vector3(), truckYaw: 0, truckS: 0, bottleDropPos: new THREE.Vector3() };

  // ---- update everything for time t. hook = { active(0..1), pos: Vector3, quat, attach(0..1) } from the cat paw.
  function update(t, ctx) {
    // ---------------- truck
    const s = truckS(t);
    const rp = roadPose(s, -0.55);
    state.truckS = s;
    const wheelRot = s / 0.15;
    truck.wheels.forEach((w) => { w.rotation.x = wheelRot; });
    // cheerful bounce while driving, nose-dip on brake
    const speed = (truckS(t + 0.02) - truckS(t - 0.02)) / 0.04;
    const brake = sstep(5.45, 5.7, t) * (1 - sstep(5.75, 6.15, t));
    const bounce = Math.abs(Math.sin(t * 9.5)) * 0.035 * clamp(speed / 2) + Math.sin(t * 19) * 0.006 * clamp(speed);
    truck.body.position.y = bounce;
    truck.body.rotation.x = Math.sin(t * 9.5) * 0.025 * clamp(speed / 2) + brake * 0.09 - sstep(5.8, 6.0, t) * (1 - sstep(6.0, 6.25, t)) * 0.04;
    truck.body.rotation.z = Math.sin(t * 4.75) * 0.02 * clamp(speed / 2);
    const roadQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(rp.slope), rp.yaw, 0, 'YXZ'));
    const roadP = rp.p.clone();
    const at = ctx.hook ? ctx.hook.attach : 0;
    if (at > 0) {
      truck.g.position.copy(roadP).lerp(ctx.hook.pos, at);
      truck.g.quaternion.copy(roadQ).slerp(ctx.hook.quat, at);
    } else {
      truck.g.position.copy(roadP); truck.g.quaternion.copy(roadQ);
    }
    state.truckPos.copy(truck.g.position); state.truckYaw = rp.yaw;
    // panicked wheel spin once lifted
    if (at > 0.5) truck.wheels.forEach((w, i) => { w.rotation.x = wheelRot + (t - 6.3) * 25; });
    // small bottles: they wobble; bottle 0 leaves when the truck tips
    truck.smallB.forEach((b, i) => { b.rotation.z = Math.sin(t * 9 + i) * 0.03 * clamp(speed) + (at > 0 ? Math.sin(t * 13 + i * 2) * 0.12 : 0); });
    const DROP = 6.72;
    truck.smallB[2].visible = t < DROP;
    // ---------------- runaway bottle: falls off at DROP, bounces, rolls downhill along the road
    if (t < DROP) {
      runB.visible = false;
      truck.smallB[2].updateWorldMatrix(true, false);
      state.bottleDropPos.setFromMatrixPosition(truck.smallB[2].matrixWorld);
    } else {
      runB.visible = true;
      const p0 = ctx.dropPos;
      const tf = t - DROP;
      const fallT = 0.4;
      const BR = 0.172 * 0.66, BH = 0.5 * 0.66;
      const land = new THREE.Vector3(p0.x - 0.2, 0, p0.z + 0.3); land.y = Hf(land.x, land.z);
      const end = new THREE.Vector3(BOTTLE_LANE[1][0], 0, BOTTLE_LANE[1][1]);
      const dir = end.clone().sub(land); dir.y = 0; const D = Math.max(0.01, dir.length()); dir.multiplyScalar(1 / D);
      const axis = new THREE.Vector3(dir.z, 0, -dir.x);
      const qAlign = new THREE.Quaternion().setFromUnitVectors(UP, axis);
      if (tf < fallT) {
        const u = tf / fallT;
        runB.position.set(lerp(p0.x, land.x, u), lerp(p0.y, land.y + BR, u * u), lerp(p0.z, land.z, u));
        runB.quaternion.setFromEuler(E.set(u * 1.4, 0, u * 1.0)).slerp(qAlign, u * u);
      } else {
        const tr = tf - fallT;
        const u = clamp(tr / 2.1);
        const dist = D * (1 - (1 - u) * (1 - u)) + 0.0;
        const bounceY = Math.abs(Math.sin(tr * 10)) * 0.22 * Math.exp(-tr * 4.5);
        const gp = land.clone().addScaledVector(dir, dist);
        gp.y = Hf(gp.x, gp.z);
        const rq = new THREE.Quaternion().setFromAxisAngle(axis, -dist / BR);
        runB.quaternion.copy(rq).multiply(qAlign);
        runB.position.copy(gp).add(new THREE.Vector3(0, BR + 0.02 + bounceY, 0)).addScaledVector(axis, -BH / 2);
      }
    }
    // ---------------- exhaust puffs behind the truck (only on the road)
    for (let i = 0; i < 10; i++) {
      const ph = fract(t * 2.2 + i / 10);
      const tb = t - ph / 2.2;
      const sp = roadPose(truckS(tb) - 0.85, -0.55 + 0.2);
      const on = at < 0.05 && tb < 6.2 ? 1 : 0;
      M.compose(V.set(sp.p.x, sp.p.y + 0.18 + ph * 0.35, sp.p.z), Q.identity(), S.setScalar((0.4 + ph * 1.6) * (1 - ph) * on + 1e-4));
      puffs.setMatrixAt(i, M);
    }
    puffs.instanceMatrix.needsUpdate = true;

    // ---------------- vehicles: everyone freezes when the cat arrives (smooth stop at 5.3-5.8)
    vehicles.forEach((v) => {
      const tStop = 5.35 + (v.i % 3) * 0.1;
      const te = t < tStop ? t : tStop + 0.3 * (1 - Math.exp(-(t - tStop) / 0.3));
      const sv = v.s0 + v.dir * v.v * te;
      const sw = ((sv % road.L) + road.L) % road.L;
      const pr = roadPose(sw, v.dir > 0 ? -0.55 : 0.55);
      v.g.position.copy(pr.p);
      v.g.quaternion.setFromEuler(E.set(-Math.atan(pr.slope) * v.dir, pr.yaw + (v.dir < 0 ? Math.PI : 0), 0, 'YXZ'));
      v.body.position.y = Math.abs(Math.sin(t * 8 + v.i)) * 0.02 * (t < tStop ? 1 : 0);
      v.wheels.forEach((w) => { w.rotation.x = (v.v * te) / 0.12; });
    });

    // ---------------- people
    const tgt = ctx.lookTarget;     // where they look (paw / cat)
    const angryT = ctx.angryTarget; // where they shake fists (the cat face)
    let li = 0;
    P.forEach((p, i) => {
      // position
      const tm = Math.min(t, p.tLook + 0.25);
      let x, z, yawWalk, moving;
      if (p.kind === 'stand') { x = p.x; z = p.z; yawWalk = p.yaw; moving = 0; }
      else if (p.kind === 'ring') { const a = p.a0 + p.w * tm; x = PLAZA.x + Math.cos(a) * p.r; z = PLAZA.z + Math.sin(a) * p.r; yawWalk = Math.atan2(-Math.sin(a) * p.w, Math.cos(a) * p.w); moving = 1; }
      else {
        const sp = p.s0 + p.v * tm;
        const a = road.at(sp);
        x = a.p.x + a.left.x * p.side * p.lat; z = a.p.z + a.left.z * p.side * p.lat;
        yawWalk = a.yaw + (p.v < 0 ? Math.PI : 0); moving = 1;
      }
      if (t > p.tLook) moving *= 1 - sstep(p.tLook, p.tLook + 0.25, t);
      const y = Hf(x, z) + 0.035 + (p.kind !== 'walk' ? 0 : 0);
      const yy = p.kind === 'walk' ? Math.max(y, road.nearest(x, z).y + 0.04) : (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 4.4 ? PLAZA.y + 0.05 : y);
      // facing: walk dir -> look target -> angry target
      let yaw = yawWalk;
      const look = sstep(p.tLook, p.tLook + 0.45, t);
      const angry = sstep(p.tAngry, p.tAngry + 0.3, t);
      if (look > 0) {
        const L = angry > 0 ? angryT : tgt;
        const ty = Math.atan2(L.x - x, L.z - z);
        let d = ty - yawWalk; d = Math.atan2(Math.sin(d), Math.cos(d));
        yaw = yawWalk + d * look;
      }
      const phase = (p.ph + (p.kind === 'walk' ? Math.abs(p.v) * tm : p.kind === 'ring' ? Math.abs(p.w) * p.r * tm : 0) / 0.075);
      const swing = Math.sin(phase) * 0.6 * moving;
      const idle = Math.sin(t * 2 + p.ph) * 0.03;
      const hop = angry * Math.abs(Math.sin(t * p.hz * 0.5 + p.ph)) * 0.07 * p.angryAmp + moving * Math.abs(Math.cos(phase)) * 0.012;
      const lean = -0.28 * look * (1 - angry * 0.6) + idle * 0.3;
      const sc = p.sc;
      const base = V.set(x, yy + hop * sc, z);
      Q.setFromEuler(E.set(0, yaw, 0, 'YXZ'));
      // legs (pivot at hip)
      for (let k = 0; k < 2; k++) {
        const sx = k ? 0.035 : -0.035;
        Q2.setFromEuler(E.set((k ? swing : -swing), 0, 0));
        M.compose(V2.set(sx, 0.2, 0).multiplyScalar(sc).applyQuaternion(Q).add(base), Q.clone().multiply(Q2), S.setScalar(sc));
        legs.setMatrixAt(i * 2 + k, M);
      }
      // upper body leans back when looking up
      const QB = Q.clone().multiply(new THREE.Quaternion().setFromEuler(E.set(lean, 0, 0)));
      const hip = V2.set(0, 0.2, 0).multiplyScalar(sc).add(base).clone();
      M.compose(new THREE.Vector3(0, 0.12, 0).multiplyScalar(sc).applyQuaternion(QB).add(hip), QB, S.setScalar(sc)); torsos.setMatrixAt(i, M);
      const QH = QB.clone().multiply(new THREE.Quaternion().setFromEuler(E.set(-0.45 * look, 0, 0)));
      const headP = new THREE.Vector3(0, 0.3, 0).multiplyScalar(sc).applyQuaternion(QB).add(hip);
      M.compose(headP, QH, S.setScalar(sc)); heads.setMatrixAt(i, M);
      M.compose(headP.clone().add(new THREE.Vector3(0, 0.012, -0.008).multiplyScalar(sc).applyQuaternion(QH)), QH, S.setScalar(sc)); hairM.setMatrixAt(i, M);
      // arms: walk swing -> surprised (out) -> fists up & shaking
      for (let k = 0; k < 2; k++) {
        const sgn = k ? 1 : -1;
        const shake = Math.sin(t * p.hz + p.ph + k * 1.7) * 0.35 * p.angryAmp;
        const ax = lerp(lerp(swing * (k ? -1 : 1), -0.5, look), -2.75 + shake, angry);   // pitch (negative = forward/up)
        const az = sgn * lerp(lerp(0.12, 0.7, look), 0.35 + shake * 0.3, angry);
        const QA = QB.clone().multiply(new THREE.Quaternion().setFromEuler(E.set(ax, 0, az, 'XYZ')));
        M.compose(new THREE.Vector3(sgn * 0.09, 0.2, 0).multiplyScalar(sc).applyQuaternion(QB).add(hip), QA, S.setScalar(sc));
        arms.setMatrixAt(i * 2 + k, M);
      }
    });
    for (const m of [legs, arms, torsos, heads, hairM]) m.instanceMatrix.needsUpdate = true;
  }

  window.__bottle = runB;
  return { truck, truckS, HOOK_S, update, state, roadPose, people: P };
}
