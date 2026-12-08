// The brick dinosaur: a list of bricks (each with a part and a position in the correct "A" build),
// plus the part layouts of the correct build (A) and the funny wrong rebuild (B).
// Build coordinates: x forward (studs), z across (studs, near side +z), y in PLATES from the ground.
import * as THREE from 'three';
import { PLATE } from './kit.js';

const bricks = [];
function add(b) { bricks.push({ kind: 'box', hp: 3, rot: [0, 0, 0], tag: '', ...b }); }

// split a run of length L into pieces: first piece `first`, then `n`s, then the remainder
function split(L, first, n) {
  const out = []; let x = 0, f = Math.min(first, L);
  if (f > 0) { out.push(f); x = f; }
  while (x < L) { const p = Math.min(n, L - x); out.push(p); x += p; }
  return out;
}
// pack a box region [x0,x1) x [z0,z1) at plate height y with height hp into staggered bricks;
// colorAt(x) picks the colour per stud column (runs of one colour are packed separately)
function region(part, x0, x1, z0, z1, y, hp, colorAt, layer, kind = 'box') {
  const runs = []; let s = x0;
  for (let x = x0 + 1; x <= x1; x++) if (x === x1 || colorAt(x) !== colorAt(s)) { runs.push([s, x, colorAt(s)]); s = x; }
  const W = z1 - z0;
  for (const [a, b, color] of runs) {
    const L = b - a;
    if (W === 4 && layer % 2 === 0) {
      let x = a; for (const p of split(L, L % 2 ? 1 : 2, 2)) { add({ part, kind, lx: p, lz: 4, hp, color, x: x + p / 2, z: (z0 + z1) / 2, y }); x += p; }
    } else if (W === 4) {
      for (const [za, first] of [[z0, 3], [z0 + 2, 1]]) {
        let x = a; for (const p of split(L, first, 4)) { add({ part, kind, lx: p, lz: 2, hp, color, x: x + p / 2, z: za + 1, y }); x += p; }
      }
    } else {
      let x = a; for (const p of split(L, layer % 2 ? 1 : 2, 4)) { add({ part, kind, lx: p, lz: W, hp, color, x: x + p / 2, z: (z0 + z1) / 2, y }); x += p; }
    }
  }
}
const C = (c) => () => c;

// ---- legs (hip pivot at y 9 plates); legL is the near (+z) one
for (const [part, zs] of [['legL', 1], ['legR', -3]]) {
  region(part, -1, 2, zs, zs + 2, 6, 3, C('green'), 1);
  region(part, -1, 1, zs, zs + 2, 3, 3, C('green'), 0);
  region(part, -1, 3, zs, zs + 2, 0, 3, C('green'), 1);
  for (const dz of [0.5, 1.5]) add({ part, kind: 'round', lx: 1, lz: 1, hp: 1, color: 'white', x: 2.5, z: zs + dz, y: 3, tag: 'claw' });
}
// ---- torso (pivot at the hip, y 9)
const belly = (y) => (x) => ((y === 9 && x >= 0) || (y === 12 && x >= 2) || (y === 15 && x >= 3)) ? 'yellow' : 'green';
region('torso', -3, 4, -2, 2, 9, 3, belly(9), 0);
region('torso', -4, 5, -2, 2, 12, 3, belly(12), 1);
region('torso', -4, 5, -2, 2, 15, 3, belly(15), 0);
region('torso', -4, 2, -2, 2, 18, 3, C('green'), 1);
add({ part: 'torso', kind: 'slope', lx: 2, lz: 2, hp: 3, color: 'orange', x: -2.5, z: 0, y: 21, rot: [0, Math.PI, 0] });
add({ part: 'torso', kind: 'slope', lx: 2, lz: 2, hp: 3, color: 'orange', x: -0.5, z: 0, y: 21, rot: [0, Math.PI, 0] });
// ---- tail (pivot at the torso back, y 12)
region('tail', -7, -4, -2, 2, 12, 3, C('green'), 0);
region('tail', -8, -4, -2, 2, 15, 3, C('green'), 1);
region('tail', -11, -7, -1, 1, 15, 3, C('green'), 0);
region('tail', -13, -11, -1, 1, 15, 3, C('green'), 1, 'box');
add({ part: 'tail', kind: 'slope', lx: 2, lz: 2, hp: 3, color: 'green', x: -14, z: 0, y: 15, rot: [0, Math.PI, 0] });
add({ part: 'tail', kind: 'slope', lx: 2, lz: 2, hp: 3, color: 'orange', x: -6, z: 0, y: 18, rot: [0, Math.PI, 0] });
add({ part: 'tail', kind: 'slope', lx: 2, lz: 2, hp: 3, color: 'orange', x: -10, z: 0, y: 18, rot: [0, Math.PI, 0] });
// ---- head (pivot at the neck base, x 3, y 21)
region('head', 2, 5, -2, 2, 21, 3, C('green'), 0);
region('head', 2, 9, -2, 2, 24, 3, (x) => x >= 5 ? 'yellow' : 'green', 1);
region('head', 2, 5, -2, 2, 27, 1, C('green'), 0, 'box');
region('head', 5, 9, -2, 2, 27, 1, C('mouth'), 0, 'box');
region('head', 2, 10, -2, 2, 28, 3, C('green'), 0);
region('head', 2, 8, -2, 2, 31, 3, C('green'), 1);
add({ part: 'head', kind: 'box', lx: 4, lz: 2, hp: 1, color: 'green', x: 5, z: 0, y: 34 });
// white teeth peeking under the upper jaw
for (const z of [-1.5, -0.5, 0.5, 1.5]) add({ part: 'head', kind: 'tile', lx: 1, lz: 1, hp: 1, color: 'white', x: 9.5, z, y: 27, tag: 'tooth' });
// nostrils on the snout top
for (const z of [-1, 1]) add({ part: 'head', kind: 'roundtile', lx: 1, lz: 1, hp: 0.5, color: 'black', x: 9.2, z, y: 31, tag: 'nostril' });
// eyes: white round 2x2 tiles mounted on the head sides, black round 1x1 pupils on them
const EYE_C = { x: 5.4, y: 32.6 };
for (const s of [1, -1]) {
  add({ part: 'head', kind: 'roundtile', lx: 2, lz: 2, hp: 1, color: 'white', x: EYE_C.x, z: s * 1.98, y: EYE_C.y, rot: [s * Math.PI / 2, 0, 0], tag: 'eye', side: s, center: true });
  add({ part: 'head', kind: 'roundtile', lx: 1, lz: 1, hp: 0.6, color: 'black', x: EYE_C.x, z: s * 2.36, y: EYE_C.y, rot: [s * Math.PI / 2, 0, 0], tag: 'pupil', side: s, center: true });
  // proud brow
  add({ part: 'head', kind: 'box', lx: 2, lz: 1, hp: 1, color: 'dgreen', x: 5.6, z: s * 1.5, y: 34.6, rot: [0, 0, -0.22], tag: 'brow' });
}
// ---- arms (pivot at the shoulder)
for (const [part, s] of [['armL', 1], ['armR', -1]]) {
  add({ part, kind: 'box', lx: 2, lz: 1, hp: 3, color: 'green', x: 5.5, z: s * 2.5, y: 13 });
  add({ part, kind: 'round', lx: 1, lz: 1, hp: 1, color: 'white', x: 6.0, z: s * 2.5, y: 16, tag: 'claw' });
}

// part pivots in the A build (x, y plates, z) and parents
export const PIVOT = {
  torso: [0, 9, 0], legL: [0.5, 9, 2], legR: [0.5, 9, -2], tail: [-4, 13.5, 0], head: [3, 21, 0],
  armL: [5, 14.5, 2.5], armR: [5, 14.5, -2.5],
};
export const PARENT_A = { torso: null, legL: 'torso', legR: 'torso', tail: 'torso', head: 'torso', armL: 'torso', armR: 'torso' };
export const pv = (p) => new THREE.Vector3(PIVOT[p][0], PIVOT[p][1] * PLATE, PIVOT[p][2]);

// B (wrong) build: transforms of each part relative to its B parent; torso sits on the ground
const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YZX')), new THREE.Vector3(1, 1, 1));
export const PARENT_B = { torso: null, legL: 'torso', legR: 'torso', tail: 'torso', head: 'tail', armL: 'head', armR: 'torso' };
export const HOME_B = {
  torso: M(0, 1.2, 0, 0, 0, 0.05),                     // body stands where it stood, on two orange spike feet
  tail: M(-4, 1.8, 0, 0, 0, -0.75),                    // tail raised high at the back...
  head: M(-10.2 - 3.95, 1.8 + 4.24, 0, Math.PI, 0, 0.75), // ...with the head stuck on its end, upside down
  legR: M(-1.9, 4.8 + 0.05, -0.2, Math.PI, Math.PI, -0.2),    // both legs straight up like antlers, toes to the sky
  legL: M(3.2, 3.6 + 0.05, 0.2, Math.PI, 0, -0.2),
  armL: M(7.4, 2.4, 0, 0, 0, 0.0),                     // an arm sticking out of the snout tip
  armR: M(5, 14.5 * PLATE - 9 * PLATE, -2.5),          // the other arm is (accidentally) right
};

// each brick: local matrix inside its part (A frame, relative to the part pivot)
export function buildDino() {
  for (const b of bricks) {
    const p = pv(b.part);
    const pos = new THREE.Vector3(b.x, b.y * PLATE, b.z).sub(p);
    if (b.center) {
      // eyes/pupils: geometry origin at its base; rotate about the base point (already on the head side)
    }
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rot[0], b.rot[1], b.rot[2], 'XYZ'));
    if (b.dy) pos.y += b.dy * PLATE;  // upside-down pieces hang from the top
    b.local = new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1));
    // toe claws move to the soles in the wrong build, so the upturned feet read as feet
    if (b.tag === 'claw' && b.part.startsWith('leg')) b.localB = new THREE.Matrix4().compose(new THREE.Vector3(pos.x, -3.6 + 0.02, pos.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new THREE.Vector3(1, 1, 1));
    // the two orange tail spikes become stubby feet under the body in the wrong build
    if (b.part === 'torso' && b.kind === 'slope' && b.x === -2.5) {
      b.tag = 'foot'; b.localB = new THREE.Matrix4().compose(new THREE.Vector3(0.1, -1.2, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    }
    if (b.part === 'tail' && b.color === 'orange') {
      b.partB = 'torso'; b.tag = 'foot';
      b.localB = new THREE.Matrix4().compose(new THREE.Vector3(b.x === -6 ? -2.6 : 2.6, -1.2, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    }
  }
  return bricks;
}
export const EYE_CENTER = () => new THREE.Vector3(EYE_C.x, EYE_C.y * PLATE, 0).sub(pv('head'));
