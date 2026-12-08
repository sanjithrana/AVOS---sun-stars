// The brick tabletop: studded green baseplate on a wooden table, a tan tile path, brick trees, brick
// flowers, rocks, a small brick volcano with glowing lava and puffing smoke, and a warm paper sweep.
import * as THREE from 'three';
import { brickGeo, plastic, COL, PLATE, rng, clamp, sstep, hash, lerp } from './kit.js';
import { STEP_PLANTS, quant } from './timeline.js';

export const PATH_Z = [-5, 5];
export function groundY(x, z) { return (z > PATH_Z[0] && z < PATH_Z[1]) ? 0.4 : 0.18; }

function mesh(kind, lx, lz, hp, color, o = {}) {
  const m = new THREE.Mesh(brickGeo(kind, lx, lz, hp), o.mat || plastic(COL[color] ?? color));
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  return m;
}
function put(parent, kind, lx, lz, hp, color, x, yPl, z, ry = 0, o) {
  const m = mesh(kind, lx, lz, hp, color, o);
  m.position.set(x, yPl * PLATE, z); m.rotation.y = ry;
  parent.add(m); return m;
}

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const x = c.getContext('2d'); const R = rng(9);
  x.fillStyle = '#b07a4a'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const y = R() * 1024, w = 1 + R() * 5;
    x.strokeStyle = `rgba(${90 + R() * 60 | 0},${50 + R() * 30 | 0},${25 + R() * 15 | 0},${0.15 + R() * 0.3})`; x.lineWidth = w;
    x.beginPath(); x.moveTo(0, y);
    for (let s = 0; s <= 1024; s += 64) x.lineTo(s, y + Math.sin(s * 0.01 + i) * 6 * R());
    x.stroke();
  }
  for (let p = 0; p < 6; p++) { x.fillStyle = 'rgba(40,20,10,0.25)'; x.fillRect(0, p * 170 + 168, 1024, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3); t.anisotropy = 8; return t;
}

export function buildWorld(scene) {
  const W = { flowers: [], hoppers: [], smoke: [], lava: null };
  const root = new THREE.Group(); scene.add(root);

  // table + paper sweep
  const table = new THREE.Mesh(new THREE.PlaneGeometry(260, 140), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55 }));
  table.rotation.x = -Math.PI / 2; table.position.set(0, -0.14, 10); table.receiveShadow = true; root.add(table);
  {
    const g = new THREE.BufferGeometry(); const pos = [], col = [], idx = [];
    const NU = 40, NV = 40;
    const c0 = new THREE.Color(0xf1d2ad), c1 = new THREE.Color(0xe6b98d);
    for (let j = 0; j <= NV; j++) {
      const v = j / NV; const a = v * Math.PI / 2;
      const y = v < 1 ? (1 - Math.cos(a)) * 40 : 40, z = -48 - Math.sin(a) * 40;
      for (let i = 0; i <= NU; i++) {
        const x = (i / NU - 0.5) * 300;
        pos.push(x, y + (v === 1 ? 0 : 0) - 0.13, z);
        const c = c0.clone().lerp(c1, v); col.push(c.r, c.g, c.b);
      }
    }
    // extend straight up
    for (let i = 0; i <= NU; i++) { pos.push((i / NU - 0.5) * 300, 160, -88); col.push(c1.r, c1.g, c1.b); }
    const rows = NV + 2;
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i, b = a + NU + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
    m.receiveShadow = true; root.add(m);
    // paper floor between table back edge and sweep
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(300, 30), new THREE.MeshStandardMaterial({ color: 0xf1d2ad, roughness: 0.95 }));
    pf.rotation.x = -Math.PI / 2; pf.position.set(0, -0.135, -48 + 0.1); root.add(pf);
  }

  // baseplate
  const BX = [-44, 44], BZ = [-34, 22];
  const bp = new THREE.Mesh(brickGeo('tile', BX[1] - BX[0], BZ[1] - BZ[0], 0.33), plastic(COL.base, { clearcoat: 0.25 }));
  bp.position.set((BX[0] + BX[1]) / 2, -0.13, (BZ[0] + BZ[1]) / 2); bp.receiveShadow = true; root.add(bp);
  {
    const sg = new THREE.LatheGeometry([new THREE.Vector2(0, -0.01), new THREE.Vector2(0.3, -0.01), new THREE.Vector2(0.3, 0.15),
      new THREE.Vector2(0.285, 0.175), new THREE.Vector2(0.26, 0.18), new THREE.Vector2(0, 0.18)], 14);
    const list = [];
    for (let x = BX[0]; x < BX[1]; x++) for (let z = BZ[0]; z < BZ[1]; z++) {
      const cx = x + 0.5, cz = z + 0.5;
      if (cz > PATH_Z[0] && cz < PATH_Z[1]) continue;
      list.push([cx, cz]);
    }
    const im = new THREE.InstancedMesh(sg, plastic(COL.base, { clearcoat: 0.25 }), list.length);
    const m4 = new THREE.Matrix4();
    list.forEach(([x, z], i) => { m4.makeTranslation(x, 0, z); im.setMatrixAt(i, m4); });
    im.receiveShadow = true; im.castShadow = false; root.add(im);
  }
  // tan tile path (staggered 2x4 tiles, a few darker ones)
  {
    const R = rng(31);
    for (let row = 0; row < 5; row++) {
      const z = PATH_Z[0] + 1 + row * 2;
      let x = BX[0] - (row % 2 ? 2 : 0);
      while (x < BX[1]) {
        const L = 4;
        const col = R() < 0.18 ? 0xcdb17d : (R() < 0.1 ? 0xb9a37a : COL.tan);
        const m = put(root, 'tile', L, 2, 1, col, x + L / 2, 0, z);
        m.castShadow = false;
        x += L;
      }
    }
  }

  // brick trees
  const coneTree = (x, z, s = 1, col = 'dgreen') => {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    put(g, 'round', 2, 2, 3, 'rbrown', 0, 0, 0); put(g, 'round', 2, 2, 3, 'rbrown', 0, 3, 0);
    const sizes = s > 1 ? [8, 6, 6, 4, 4, 2] : [6, 6, 4, 4, 2];
    sizes.forEach((d, i) => put(g, 'round', d, d, 3, i % 2 ? 'green' : col, 0, 6 + i * 3, 0, i * 0.4));
    put(g, 'round', 1, 1, 3, 'green', 0, 6 + sizes.length * 3, 0);
    return g;
  };
  const ballTree = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    for (let i = 0; i < 3; i++) put(g, 'box', 2, 2, 3, 'rbrown', 0, i * 3, 0);
    put(g, 'box', 6, 4, 3, 'green', 0, 9, 0); put(g, 'box', 4, 6, 3, 'green', 0, 9, 0);
    put(g, 'box', 6, 6, 3, 'green', 0, 12, 0); put(g, 'box', 6, 4, 3, 'green', 0, 15, 0);
    put(g, 'box', 4, 6, 3, 'green', 0, 15, 0); put(g, 'box', 4, 4, 3, 'green', 0, 18, 0);
    for (const [dx, dz, c] of [[1.5, 2.5, 'red'], [-2.5, 0.5, 'red'], [0.5, -1.5, 'red']]) put(g, 'round', 1, 1, 1, c, dx, 21 - (dx < 0 ? 3 : 0), dz);
    return g;
  };
  coneTree(-20, -12, 1.2); coneTree(17, -16, 1); ballTree(26, -4); ballTree(-29, -2);
  coneTree(-10, -26, 1.2, 'green'); coneTree(31, -22, 1.2);
  coneTree(-26, 16, 1.2);   // foreground, soft

  // flowers (groups so they can bounce)
  const flower = (x, z, head, hgt = 2) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    const inner = new THREE.Group(); g.add(inner);
    put(inner, 'box', 2, 1, 1, 'green', 0, 0, 0, 0.6);
    for (let i = 0; i < hgt; i++) put(inner, 'round', 1, 1, 3, 'green', 0, 1 + i * 3, 0);
    const top = 1 + hgt * 3;
    put(inner, 'round', 2, 2, 1, head, 0, top, 0);
    put(inner, 'roundtile', 1, 1, 0.6, 'yellow', 0, top + 1, 0);
    W.flowers.push({ g: inner, x, z, ph: hash(x, z) * 6 });
    return g;
  };
  [[4.5, 7.5, 'pink', 2], [-6.5, 7.0, 'red', 1], [12, 8, 'lilac', 2], [-14, -7.5, 'yellow', 2], [9, -7.5, 'red', 1],
    [-2, -8.5, 'pink', 2], [20, 7, 'yellow', 1], [-17, 9, 'lilac', 2], [16, -9, 'pink', 2], [3, -11, 'yellow', 1], [-9, -13, 'red', 2],
    [-7.5, 12.5, 'yellow', 2], [10.5, 13.5, 'pink', 1], [-2.5, 14.5, 'red', 1], [15, 11, 'lilac', 2]]
    .forEach(([x, z, c, h]) => flower(x, z, c, h));
  // grass tufts (1x1 slopes and 1x2 plates) and grey rocks
  {
    const R = rng(55);
    for (let i = 0; i < 26; i++) {
      const x = Math.floor((R() - 0.5) * 70) + 0.5, z = Math.floor(-30 + R() * 50) + 0.5;
      if (z > PATH_Z[0] - 1 && z < PATH_Z[1] + 1) continue;
      if (Math.hypot(x + 6, z + 22) < 9) continue;
      put(root, 'slope', 1, 1, 3, R() < 0.5 ? 'green' : 'dgreen', x, 0, z, Math.floor(R() * 4) * Math.PI / 2);
    }
    for (const [x, z, s] of [[-12, 8, 2], [22, -9, 2], [7, 9.5, 1]]) {
      put(root, 'slope', 2, 2, 3, 'lgrey', x, 0, z, 0.3); if (s > 1) put(root, 'slope', 2, 2, 3, 'dgrey', x - 1.5, 0, z + 0.4, Math.PI + 0.2);
    }
  }
  // loose bricks lying on the path's edge that hop at each stomp
  // foreground clutter: a few loose pieces lying on the studs near the lens
  for (const [x, z, k, lx, lz, c, ry] of [[-5, 11.5, 'box', 2, 2, 'blue', 0.4], [6.5, 12.5, 'slope', 2, 2, 'red', -0.8], [13, 13, 'box', 1, 4, 'white', 0.2],
    [-10, 14, 'round', 2, 2, 'yellow', 0], [3.2, 11, 'box', 1, 2, 'orange', 1.1]]) {
    const m = put(root, k, lx, lz, k === 'round' ? 1 : 3, c, x, 0.45, z, ry);
  }
  for (const [x, z, lx, c, ry] of [[7.5, 4.0, 2, 'red', 0.3], [-4, -4.2, 1, 'blue', 0.9], [13, -3.8, 2, 'yellow', -0.4]]) {
    const m = put(root, 'box', lx, 1, 3, c, x, 1, z, ry);
    W.hoppers.push({ m, y0: 0.4, x, z, ph: hash(x) });
  }

  // volcano (stepped rings), lava and smoke
  {
    const g = new THREE.Group(); g.position.set(-8, 0, -31); g.scale.setScalar(1.25); root.add(g);
    const lava = new THREE.MeshPhysicalMaterial({ color: 0xff8a1e, emissive: 0xff5a00, emissiveIntensity: 2.6, roughness: 0.3, clearcoat: 0.6 });
    W.lava = lava;
    const layers = [14, 12, 10, 8, 6];
    layers.forEach((d, i) => {
      const y = i * 3, h = d / 2;
      const ring = [];
      for (let x = -h; x < h; x += 2) { ring.push([x + 1, -h + 1, 2, 2]); ring.push([x + 1, h - 1, 2, 2]); }
      for (let z = -h + 2; z < h - 2; z += 2) { ring.push([-h + 1, z + 1, 2, 2]); ring.push([h - 1, z + 1, 2, 2]); }
      ring.forEach(([x, z], k) => put(g, 'box', 2, 2, 3, (k + i) % 5 === 0 ? 'rbrown' : (k % 3 ? 'dgrey' : 0x4c4f53), x, y, z));
      if (i < layers.length - 1) put(g, 'tile', d - 4, d - 4, 3, 'dgrey', 0, y, 0);
    });
    put(g, 'tile', 2, 2, 2, 0, 0, 12, 0, 0, { mat: lava });
    put(g, 'tile', 4, 2, 2, 0, 0, 12, 0, 0, { mat: lava });
    // lava drips down the front steps
    [[1, 12, 3, 2], [1, 9, 4, 2], [1, 6, 5, 2], [-1, 9, 4, 1], [3, 3, 6, 1]].forEach(([x, y, z, l]) => put(g, 'tile', l, 1, 1, 0, x, y + 3, z, 0, { mat: lava }));
    for (let i = 0; i < 11; i++) {
      const m = mesh('round', i % 3 === 2 ? 1 : 2, 1, 3, i % 2 ? 'white' : 0xe4e2dc);
      m.castShadow = false; g.add(m); W.smoke.push({ m, i });
    }
  }

  W.update = (t) => {
    const tq = quant(t);
    // stomps make things on the table jump a little
    let k = 0;
    for (const p of STEP_PLANTS) { const d = tq - p; if (d >= 0 && d < 0.4) k = Math.max(k, Math.exp(-d * 9) * Math.sin(d * 30) * 0); }
    let shake = 0;
    for (const p of STEP_PLANTS) { const d = tq - p; if (d >= 0 && d < 0.35) shake = Math.max(shake, (1 - d / 0.35)); }
    W.flowers.forEach((f, i) => {
      const near = clamp(1 - Math.abs(f.x - W.dinoX) / 14) * (Math.abs(f.z) < 10 ? 1 : 0.4);
      const b = shake * near;
      f.g.scale.set(1 + b * 0.06, 1 - b * 0.12, 1 + b * 0.06);
      f.g.rotation.z = Math.sin(tq * 2.1 + f.ph) * 0.03 + b * 0.12 * Math.sin(f.ph * 9);
      f.g.rotation.x = Math.cos(tq * 1.7 + f.ph) * 0.025;
      f.g.position.y = b > 0.5 ? 0.15 * b : 0;
    });
    W.hoppers.forEach((h) => {
      const near = clamp(1 - Math.abs(h.x - W.dinoX) / 12);
      const b = shake * near;
      h.m.position.y = h.y0 + (b > 0.55 ? 0.35 * near : 0);
      h.m.rotation.z = b > 0.55 ? 0.15 * (h.ph - 0.5) : 0;
    });
    // smoke: round bricks climbing on 2s
    W.smoke.forEach((s) => {
      const u = ((tq * 0.32 + s.i / W.smoke.length) % 1);
      s.m.position.set(Math.sin(u * 5 + s.i) * 0.8 + u * 2, 14 * PLATE + u * 5, Math.cos(s.i * 2) * 0.6);
      const sc = Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1.3 + 1.1 * u);
      s.m.scale.setScalar(Math.max(0.001, sc));
      s.m.rotation.y = s.i + u * 2;
    });
    W.lava.emissiveIntensity = 2.4 + 0.4 * Math.sin(tq * 7) * Math.sin(tq * 3.1);
  };
  W.dinoX = 0;
  return W;
}
