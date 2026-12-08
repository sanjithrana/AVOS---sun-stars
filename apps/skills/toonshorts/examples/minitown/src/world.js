// The toy hill town: terrain with patchwork fields, winding road, instanced houses / trees / flowers,
// a market plaza with stalls and bunting, a windmill, clouds, sky dome. All placement is seeded.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, sstep, rng, std, srgb, fract } from './util.js';

// ---------------------------------------------------------------- noise
function h2(x, z) { return fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453); }
export function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(h2(xi, zi), h2(xi + 1, zi), u), lerp(h2(xi, zi + 1), h2(xi + 1, zi + 1), u), v);
}

// ---------------------------------------------------------------- base heights
export function H0(x, z) {
  let h = 6.5 * sstep(24, -26, z);                                   // town climbs toward the back
  h += 5.5 * Math.exp(-Math.pow((z + 35) / 6.5, 2)) * (0.85 + 0.15 * Math.cos(x * 0.13));  // back ridge
  h += 5.0 * sstep(15, 34, Math.abs(x + 1));                         // side hills
  h += 0.8 * Math.sin(x * 0.21 + 1.3) * Math.sin(z * 0.17 + 0.4) + 0.35 * Math.sin(x * 0.5 + z * 0.3);
  h -= 13 * sstep(-38, -52, z);                                      // valley behind the ridge (the cat sits there)
  return h;
}

// ---------------------------------------------------------------- road
const ROAD_PTS = [[17, 40], [14, 30], [9, 22], [2, 16], [-4.5, 10.5], [-7, 3], [-4, -4], [4, -9], [9, -16], [5, -23], [-4, -27], [-14, -30], [-24, -31]];
export const road = (() => {
  const curve = new THREE.CatmullRomCurve3(ROAD_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const L = curve.getLength();
  const N = 700;
  const pts = [], tans = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    pts.push(curve.getPointAt(u)); tans.push(curve.getTangentAt(u));
  }
  // road height: base height along the path, smoothed hard so the grade is gentle
  let ys = pts.map((p) => H0(p.x, p.z));
  for (let pass = 0; pass < 6; pass++) {
    const k = 18;
    ys = ys.map((_, i) => { let s = 0, c = 0; for (let j = -k; j <= k; j++) { const q = ys[clamp(i + j, 0, N)]; s += q; c++; } return s / c; });
  }
  pts.forEach((p, i) => { p.y = ys[i]; });
  function at(s) {
    const f = clamp(s / L) * N, i = Math.min(N - 1, Math.floor(f)), r = f - i;
    const p = pts[i].clone().lerp(pts[i + 1], r);
    const t = tans[i].clone().lerp(tans[i + 1], r); t.y = 0; t.normalize();
    const left = new THREE.Vector3(t.z, 0, -t.x);      // left of travel direction
    // slope
    const i2 = Math.min(N, i + 2), i1 = Math.max(0, i - 1);
    const slope = (pts[i2].y - pts[i1].y) / Math.max(1e-3, pts[i2].distanceTo(pts[i1]));
    return { p, t, left, slope, yaw: Math.atan2(t.x, t.z) };
  }
  // nearest point on the polyline: { d, y, s }
  function nearest(x, z) {
    let best = 1e9, bi = 0;
    for (let i = 0; i <= N; i += 4) { const dx = pts[i].x - x, dz = pts[i].z - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    for (let i = Math.max(0, bi - 5); i <= Math.min(N, bi + 5); i++) { const dx = pts[i].x - x, dz = pts[i].z - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    return { d: Math.sqrt(best), y: pts[bi].y, s: (bi / N) * L };
  }
  return { curve, L, at, nearest, pts };
})();

export const PLAZA = new THREE.Vector3(-7.5, 0, 19.5);
// the runaway bottle rolls from the hook point down to the plaza: keep this lane free of houses/trees
export const BOTTLE_LANE = [[-4.9, 9.7], [-5.6, 22.2]];
PLAZA.y = road.nearest(PLAZA.x, PLAZA.z).y + 0.02;
const PLAZA_R = 4.4;

export function Hf(x, z) {
  let h = H0(x, z);
  const n = road.nearest(x, z);
  h = lerp(h, n.y - 0.02, 1 - sstep(2.2, 5.0, n.d));
  const pd = Math.hypot(x - PLAZA.x, z - PLAZA.z);
  h = lerp(h, PLAZA.y - 0.02, 1 - sstep(PLAZA_R + 0.3, PLAZA_R + 3.0, pd));
  return h;
}

// ---------------------------------------------------------------- canvas textures
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function buildWorld(scene) {
  const R = rng(4242);
  const updaters = [];

  // ---------------- sky dome
  {
    const g = new THREE.SphereGeometry(400, 32, 16);
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vD; void main(){
        float y = clamp(vD.y / 400.0, -1.0, 1.0);
        vec3 hor = vec3(1.0, 0.86, 0.68), zen = vec3(0.18, 0.42, 0.85);
        vec3 c = mix(hor, zen, smoothstep(-0.02, 0.45, y));
        gl_FragColor = vec4(c * 1.35, 1.0); }`,
    });
    const sky = new THREE.Mesh(g, m); sky.renderOrder = -1; sky.frustumCulled = false;
    scene.add(sky);
  }

  // ---------------- terrain
  {
    const X0 = -60, X1 = 60, Z0 = -75, Z1 = 60, NX = 200, NZ = 230;
    const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, NX, NZ);
    g.rotateX(-Math.PI / 2);
    g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    const grassA = srgb(0.27, 0.56, 0.2), grassB = srgb(0.4, 0.66, 0.22), grassC = srgb(0.16, 0.42, 0.2);
    const fields = [srgb(0.98, 0.84, 0.2), srgb(0.62, 0.82, 0.18), srgb(0.75, 0.5, 0.28), srgb(0.3, 0.6, 0.14), srgb(0.9, 0.62, 0.22), srgb(0.55, 0.42, 0.75)];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = Hf(x, z);
      pos.setY(i, y);
      const n = vnoise(x * 0.35, z * 0.35) * 0.6 + vnoise(x * 1.3, z * 1.3) * 0.4;
      c.copy(grassA).lerp(grassB, n);
      c.lerp(grassC, sstep(0.55, 0.9, vnoise(x * 0.12 + 7, z * 0.12)) * 0.6);
      // patchwork fields on the outer slopes
      const far = Math.max(sstep(13, 19, Math.abs(x + 1)), sstep(-22, -28, z) * (1 - sstep(-37, -40, z)));
      if (far > 0) {
        const a = 0.5, ux = x * Math.cos(a) - z * Math.sin(a), uz = x * Math.sin(a) + z * Math.cos(a);
        const cx = Math.floor(ux / 6.5), cz = Math.floor(uz / 5.0);
        const r = h2(cx, cz);
        const fc = fields[Math.floor(r * fields.length)];
        const stripe = 0.5 + 0.5 * Math.sin((r > 0.5 ? ux : uz) * 6.0);
        const edge = Math.min(fract(ux / 6.5), 1 - fract(ux / 6.5), fract(uz / 5), 1 - fract(uz / 5));
        const fcol = fc.clone().multiplyScalar(0.82 + 0.25 * stripe);
        const hedge = 1 - sstep(0.02, 0.06, edge);
        fcol.lerp(srgb(0.16, 0.38, 0.12), hedge);
        c.lerp(fcol, far);
      }
      // dirt shoulder around the road, paving around the plaza
      const nd = road.nearest(x, z).d;
      c.lerp(srgb(0.78, 0.68, 0.5), (1 - sstep(1.8, 2.6, nd)) * 0.9);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = std(0xffffff, { vertexColors: true, roughness: 0.9 });
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // ---------------- road + sidewalks
  {
    const tex = canvasTex(64, 256, (x, w, h) => {
      x.fillStyle = '#4d5566'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${R() < 0.5 ? 255 : 0},${R() < 0.5 ? 255 : 0},255,0.05)`; x.fillRect(R() * w, R() * h, 2, 2); }
      x.fillStyle = '#f4ead2'; x.fillRect(29, 0, 6, 110);                // dashed centre line
      x.fillStyle = '#f2d36a'; x.fillRect(3, 0, 3, h); x.fillRect(w - 6, 0, 3, h);   // edge lines
    });
    const walkTex = canvasTex(64, 64, (x, w, h) => {
      x.fillStyle = '#e8dcc4'; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(120,100,80,0.35)'; x.lineWidth = 2;
      for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 16); x.lineTo(w, i * 16); x.stroke(); }
      for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, h); x.stroke(); }
    });
    const ribbon = (half, dy, vScale) => {
      const N = road.pts.length - 1, pos = [], uv = [], idx = [];
      let s = 0;
      for (let i = 0; i <= N; i++) {
        const p = road.pts[i];
        if (i > 0) s += p.distanceTo(road.pts[i - 1]);
        const a = road.at((i / N) * road.L);
        const l = a.left;
        pos.push(p.x + l.x * half, p.y + dy, p.z + l.z * half, p.x - l.x * half, p.y + dy, p.z - l.z * half);
        uv.push(0, s / vScale, 1, s / vScale);
        if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const roadM = std(0xffffff, { map: tex, roughness: 0.8 });
    const walkM = std(0xffffff, { map: walkTex, roughness: 0.85 });
    walkTex.repeat.set(3, 1);
    const rm = new THREE.Mesh(ribbon(1.15, 0.06, 4.0), roadM); rm.receiveShadow = true; scene.add(rm);
    const wm = new THREE.Mesh(ribbon(1.95, 0.035, 1.2), walkM); wm.receiveShadow = true; scene.add(wm);
    // curbs: thin rounded strips at the road edges
    const curbG = (side) => {
      const N = road.pts.length - 1, pts = [];
      for (let i = 0; i <= N; i += 2) { const a = road.at((i / N) * road.L); pts.push(a.p.clone().addScaledVector(a.left, side * 1.17).setY(a.p.y + 0.06)); }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 500, 0.045, 5, false);
    };
    const curbM = std(srgb(0.95, 0.93, 0.88));
    for (const s of [1, -1]) { const m = new THREE.Mesh(curbG(s), curbM); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  }

  // ---------------- plaza with fountain
  const plazaTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#b97a5a'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const v = 200 + Math.floor(R() * 40);
      x.fillStyle = `rgb(${v + 10},${v - 70},${v - 105})`;
      x.beginPath(); x.roundRect(i * 16 + 1, j * 16 + 1, 14, 14, 4); x.fill();
    }
  });
  plazaTex.repeat.set(3, 3);
  {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA_R, PLAZA_R + 0.1, 0.3, 64), std(0xffffff, { map: plazaTex, roughness: 0.85 }));
    disc.position.set(PLAZA.x, PLAZA.y - 0.1, PLAZA.z); disc.receiveShadow = true; scene.add(disc);
    const stone = std(srgb(0.93, 0.9, 0.84));
    const basin = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.12, 12, 40), stone);
    basin.rotation.x = Math.PI / 2; basin.position.set(PLAZA.x, PLAZA.y + 0.15, PLAZA.z); basin.castShadow = true; scene.add(basin);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 40), std(srgb(0.3, 0.7, 0.95), { roughness: 0.1, metalness: 0.1 }));
    water.position.set(PLAZA.x, PLAZA.y + 0.12, PLAZA.z); scene.add(water);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.7, 16), stone);
    col.position.set(PLAZA.x, PLAZA.y + 0.4, PLAZA.z); col.castShadow = true; scene.add(col);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stone);
    bowl.position.set(PLAZA.x, PLAZA.y + 0.85, PLAZA.z); bowl.castShadow = true; scene.add(bowl);
    // water drops: little spheres arcing out of the top bowl
    const dropM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), std(srgb(0.7, 0.9, 1.0), { roughness: 0.05 }), 48);
    scene.add(dropM);
    const dm = new THREE.Matrix4();
    updaters.push((t) => {
      for (let i = 0; i < 48; i++) {
        const a = (i / 12) * Math.PI * 2 + (i % 4) * 0.3, ph = fract(t * 1.1 + (i % 4) * 0.25);
        const r = 0.25 + ph * 0.4, y = 0.85 + ph * 0.25 - ph * ph * 0.7;
        dm.makeTranslation(PLAZA.x + Math.cos(a) * r, PLAZA.y + y, PLAZA.z + Math.sin(a) * r);
        dropM.setMatrixAt(i, dm);
      }
      dropM.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------------- houses (instanced)
  const houses = [];
  const occupied = [];   // [x, z, r]
  const free = (x, z, r) => occupied.every(([ox, oz, or]) => Math.hypot(ox - x, oz - z) > or + r);
  const wallCols = [[0.98, 0.95, 0.86], [1.0, 0.88, 0.62], [0.99, 0.78, 0.66], [0.78, 0.92, 0.84], [0.98, 0.98, 0.98], [0.86, 0.88, 1.0], [1.0, 0.82, 0.86]];
  const roofCols = [[0.86, 0.2, 0.14], [0.95, 0.45, 0.12], [0.12, 0.55, 0.62], [0.2, 0.36, 0.78], [0.78, 0.3, 0.2], [0.92, 0.32, 0.44], [0.3, 0.62, 0.3], [0.96, 0.66, 0.1]];
  function addHouse(x, z, yaw, w, d, hgt) {
    houses.push({ x, z, yaw, w, d, h: hgt, wall: wallCols[Math.floor(R() * wallCols.length)], roof: roofCols[Math.floor(R() * roofCols.length)], hip: R() < 0.25, chimney: R() < 0.5 });
    occupied.push([x, z, Math.max(w, d) * 0.62]);
  }
  occupied.push([PLAZA.x, PLAZA.z, PLAZA_R + 0.9]);
  for (let i = 0; i <= 10; i++) { const u = i / 10; occupied.push([lerp(BOTTLE_LANE[0][0], BOTTLE_LANE[1][0], u), lerp(BOTTLE_LANE[0][1], BOTTLE_LANE[1][1], u), 1.0]); }
  // along the road
  for (let s = 4; s < road.L - 4; s += 1.75) {
    for (const side of [1, -1]) {
      if (R() > 0.78) continue;
      if (side === -1 && s > 27 && s < 43) continue;      // open meadow where the shot-2 camera tracks
      const a = road.at(s + (R() - 0.5) * 0.4);
      const off = 3.15 + R() * 0.5;
      const x = a.p.x + a.left.x * off * side, z = a.p.z + a.left.z * off * side;
      if (road.nearest(x, z).d < 2.9) continue;
      const w = 1.05 + R() * 0.45, d = 1.0 + R() * 0.35, hgt = R() < 0.45 ? 1.45 + R() * 0.25 : 0.95 + R() * 0.2;
      if (!free(x, z, Math.max(w, d) * 0.55)) continue;
      const yaw = Math.atan2(-a.left.x * side, -a.left.z * side);
      addHouse(x, z, yaw, w, d, hgt);
    }
  }
  // keep the meadow on the camera side of the shot-2 stretch clear of houses
  const meadow = [];
  for (let s = 30; s <= 41; s += 1.2) { const a = road.at(s); for (const off of [3.4]) meadow.push([a.p.x - a.left.x * off, a.p.z - a.left.z * off, 1.1]); }
  const freeH = (x, z, r) => free(x, z, r) && meadow.every(([ox, oz, or]) => Math.hypot(ox - x, oz - z) > or + r);
  // hillside clusters
  for (let k = 0; k < 900 && houses.length < 190; k++) {
    const x = -30 + R() * 58, z = -33 + R() * 58;
    if (road.nearest(x, z).d < 3.4) continue;
    if (Math.abs(x + 1) > 24) continue;
    const w = 1.0 + R() * 0.5, d = 0.95 + R() * 0.4, hgt = R() < 0.35 ? 1.4 + R() * 0.3 : 0.95 + R() * 0.25;
    if (!freeH(x, z, Math.max(w, d) * 0.62 + 0.15)) continue;
    // face downhill-ish toward the viewer
    addHouse(x, z, (R() - 0.5) * 0.9 + (x > 0 ? -0.3 : 0.3), w, d, hgt);
  }
  {
    const bodyG = new RoundedBoxGeometry(1, 1, 1, 2, 0.06);
    const roofShape = new THREE.Shape(); roofShape.moveTo(-0.5, 0); roofShape.lineTo(0.5, 0); roofShape.lineTo(0, 1); roofShape.closePath();
    const gableG = new THREE.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    gableG.translate(0, 0, -0.5);
    const hipG = new THREE.ConeGeometry(0.72, 1, 4, 1); hipG.rotateY(Math.PI / 4); hipG.translate(0, 0.5, 0);
    const winFrameG = new RoundedBoxGeometry(0.26, 0.3, 0.05, 1, 0.015);
    const paneG = new THREE.BoxGeometry(0.18, 0.22, 0.07);
    const doorG = new RoundedBoxGeometry(0.26, 0.44, 0.06, 1, 0.02);
    const chimG = new RoundedBoxGeometry(0.18, 0.5, 0.18, 1, 0.03);
    const nG = houses.length;
    const body = new THREE.InstancedMesh(bodyG, std(0xffffff, { roughness: 0.75 }), nG);
    const gable = new THREE.InstancedMesh(gableG, std(0xffffff, { roughness: 0.55 }), nG);
    const hip = new THREE.InstancedMesh(hipG, std(0xffffff, { roughness: 0.55 }), nG);
    const frames = new THREE.InstancedMesh(winFrameG, std(srgb(1, 0.98, 0.94)), nG * 8);
    const panes = new THREE.InstancedMesh(paneG, std(srgb(0.2, 0.32, 0.55), { roughness: 0.15, metalness: 0.2 }), nG * 8);
    const doors = new THREE.InstancedMesh(doorG, std(0xffffff, { roughness: 0.6 }), nG);
    const chims = new THREE.InstancedMesh(chimG, std(srgb(0.78, 0.4, 0.3)), nG);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color();
    let gi = 0, hi = 0, wi = 0, ci = 0;
    const doorCols = [[0.45, 0.25, 0.12], [0.15, 0.4, 0.6], [0.7, 0.15, 0.15], [0.2, 0.5, 0.3]];
    houses.forEach((hs, i) => {
      const cy = Math.cos(hs.yaw), sy = Math.sin(hs.yaw);
      const loc = (lx, ly, lz) => P.set(hs.x + lx * cy + lz * sy, ly, hs.z - lx * sy + lz * cy);
      let base = 1e9;
      for (const [ax, az] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0, 0]]) {
        const p = loc(ax * hs.w, 0, az * hs.d); base = Math.min(base, Hf(p.x, p.z));
      }
      hs.base = base;
      Q.setFromAxisAngle(up, hs.yaw);
      const sink = 0.6;
      M.compose(loc(0, base + (hs.h - sink) / 2, 0), Q, S.set(hs.w, hs.h + sink, hs.d)); body.setMatrixAt(i, M);
      body.setColorAt(i, c.setRGB(...hs.wall, THREE.SRGBColorSpace));
      const roofH = 0.45 + hs.w * 0.18;
      if (hs.hip) {
        M.compose(loc(0, base + hs.h - 0.02, 0), Q, S.set(hs.w * 1.12, roofH * 0.9, hs.d * 1.12)); hip.setMatrixAt(hi, M);
        hip.setColorAt(hi++, c.setRGB(...hs.roof, THREE.SRGBColorSpace));
      } else {
        M.compose(loc(0, base + hs.h - 0.03, 0), Q, S.set(hs.w * 1.16, roofH, hs.d * 1.14)); gable.setMatrixAt(gi, M);
        gable.setColorAt(gi++, c.setRGB(...hs.roof, THREE.SRGBColorSpace));
      }
      if (hs.chimney) {
        M.compose(loc(hs.w * 0.25, base + hs.h + roofH * 0.45, -hs.d * 0.15), Q, S.set(1, 1, 1)); chims.setMatrixAt(ci++, M);
      }
      // front: door + windows; floors
      const floors = hs.h > 1.3 ? 2 : 1;
      const fz = hs.d / 2 + 0.01;
      const win = (lx, ly, lz, rotY) => {
        const q2 = new THREE.Quaternion().setFromAxisAngle(up, hs.yaw + rotY);
        M.compose(loc(lx, base + ly, lz), q2, S.set(1, 1, 1)); frames.setMatrixAt(wi, M); panes.setMatrixAt(wi, M); wi++;
      };
      M.compose(loc(floors === 1 ? -hs.w * 0.22 : 0, base + 0.22, fz), Q, S.set(1, 1, 1)); doors.setMatrixAt(i, M);
      doors.setColorAt(i, c.setRGB(...doorCols[i % doorCols.length], THREE.SRGBColorSpace));
      if (floors === 1) win(hs.w * 0.2, 0.5, fz, 0);
      else { win(-hs.w * 0.27, 0.5, fz, 0); win(hs.w * 0.27, 0.5, fz, 0); win(-hs.w * 0.22, 1.05, fz, 0); win(hs.w * 0.22, 1.05, fz, 0); }
      for (const sd of [1, -1]) for (let f = 0; f < floors; f++) win(sd * (hs.w / 2 + 0.01), 0.5 + f * 0.55, 0, sd * Math.PI / 2);
    });
    gable.count = gi; hip.count = hi; frames.count = wi; panes.count = wi; chims.count = ci;
    for (const m of [body, gable, hip, frames, panes, doors, chims]) { m.castShadow = true; m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); }
  }

  // ---------------- landmarks: church with spire, windmill
  {
    const cx = 9.5, cz = -21.5;
    occupied.push([cx, cz, 2.4]);
    const by = Hf(cx, cz);
    const white = std(srgb(0.99, 0.97, 0.93)), red = std(srgb(0.85, 0.2, 0.15)), blue = std(srgb(0.25, 0.4, 0.8));
    const nave = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.5, 2.6, 2, 0.06), white); nave.position.set(cx, by + 0.6, cz);
    const tower = new THREE.Mesh(new RoundedBoxGeometry(0.9, 2.8, 0.9, 2, 0.06), white); tower.position.set(cx, by + 1.3, cz + 1.6);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.6, 4), blue); spire.rotation.y = Math.PI / 4; spire.position.set(cx, by + 3.5, cz + 1.6);
    const roofS = new THREE.Shape(); roofS.moveTo(-0.9, 0); roofS.lineTo(0.9, 0); roofS.lineTo(0, 0.8);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofS, { depth: 2.7, bevelEnabled: false }), red); roof.position.set(cx, by + 1.35, cz - 1.35);
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 24), std(srgb(1, 0.85, 0.3))); clock.rotation.x = Math.PI / 2; clock.position.set(cx, by + 2.3, cz + 2.06);
    for (const m of [nave, tower, spire, roof, clock]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
  }
  {
    const wx = 21, wz = -6;
    occupied.push([wx, wz, 1.5]);
    const by = Hf(wx, wz);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 2.6, 20), std(srgb(0.98, 0.95, 0.88)));
    tower.position.set(wx, by + 1.2, wz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.8, 20), std(srgb(0.8, 0.22, 0.16)));
    cap.position.set(wx, by + 2.85, wz);
    const hub = new THREE.Group(); hub.position.set(wx, by + 2.5, wz + 0.75);
    hub.rotation.y = -0.25;
    const blades = new THREE.Group(); hub.add(blades);
    const bladeM = std(srgb(0.95, 0.92, 0.85));
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new RoundedBoxGeometry(0.32, 1.7, 0.04, 1, 0.015), bladeM);
      b.position.y = 0.95; const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; arm.add(b); blades.add(arm);
      b.castShadow = true;
    }
    for (const m of [tower, cap]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
    scene.add(hub);
    updaters.push((t) => { blades.rotation.z = -t * 1.1; });
  }

  // ---------------- market stalls around the plaza
  const stalls = [];
  {
    const stripeCols = [['#e63b2e', '#fff6ea'], ['#2f7fd8', '#fff6ea'], ['#22a35a', '#fff6ea'], ['#f2a516', '#fff6ea'], ['#d6407f', '#fff6ea'], ['#7a4fd0', '#fff6ea']];
    const produceCols = [[0.95, 0.5, 0.05], [0.85, 0.1, 0.1], [0.55, 0.8, 0.1], [0.98, 0.85, 0.1], [0.5, 0.15, 0.55], [0.95, 0.35, 0.4]];
    const woodM = std(srgb(0.62, 0.4, 0.22));
    const produce = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 10, 8), std(0xffffff, { roughness: 0.35 }), 600);
    let pi = 0;
    const M = new THREE.Matrix4(), c = new THREE.Color();
    const angs = [-2.5, -1.75, -0.95, -0.15, 0.6, 2.85];
    angs.forEach((ang, k) => {
      const r = PLAZA_R - 0.85;
      const x = PLAZA.x + Math.cos(ang) * r, z = PLAZA.z + Math.sin(ang) * r;
      const g = new THREE.Group(); g.position.set(x, PLAZA.y, z);
      g.rotation.y = Math.atan2(PLAZA.x - x, PLAZA.z - z);    // face plaza centre
      const table = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.1, 0.5, 1, 0.02), woodM); table.position.y = 0.32; g.add(table);
      for (const [lx, lz] of [[-0.5, -0.2], [0.5, -0.2], [-0.5, 0.2], [0.5, 0.2]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6), woodM); leg.position.set(lx, 0.16, lz); g.add(leg);
      }
      for (const lx of [-0.52, 0.52]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 6), woodM); pole.position.set(lx, 0.5, -0.24); g.add(pole);
      }
      const [ca, cb] = stripeCols[k % stripeCols.length];
      const tex = canvasTex(64, 16, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? cb : ca; x.fillRect(i * 8, 0, 8, h); } x.fillStyle = ca; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(i * 8 + 4, h - 2, 4, 0, Math.PI); x.fill(); } }, false);
      const awn = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.035, 0.8, 1, 0.012), std(0xffffff, { map: tex, roughness: 0.7 }));
      awn.position.set(0, 0.92, 0.08); awn.rotation.x = 0.32; g.add(awn);
      // crates of produce
      for (const lx of [-0.3, 0.05, 0.38]) {
        const crate = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.1, 0.32, 1, 0.015), std(srgb(0.85, 0.66, 0.4))); crate.position.set(lx, 0.41, 0.02); g.add(crate);
        const pc = produceCols[Math.floor(R() * produceCols.length)];
        for (let j = 0; j < 12; j++) {
          const v = new THREE.Vector3(lx + (j % 4 - 1.5) * 0.065, 0.48 + (j > 7 ? 0.04 : 0), 0.02 + (Math.floor(j / 4) - 1) * 0.08);
          g.updateMatrixWorld(true); v.applyMatrix4(g.matrixWorld);
          M.makeTranslation(v.x, v.y, v.z); produce.setMatrixAt(pi, M); produce.setColorAt(pi++, c.setRGB(...pc, THREE.SRGBColorSpace));
        }
      }
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(g);
      stalls.push({ x, z, ang, g });
    });
    produce.count = pi; produce.castShadow = true; produce.instanceColor.needsUpdate = true; scene.add(produce);
    // parasols
    const paraCols = [[0.95, 0.3, 0.3], [0.2, 0.6, 0.95], [1.0, 0.8, 0.15]];
    [[-2.6, -1.6], [2.4, -1.9]].forEach(([dx, dz], k) => {
      const x = PLAZA.x + dx, z = PLAZA.z + dz;
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.25, 16), std(srgb(...paraCols[k])));
      top.position.set(x, PLAZA.y + 0.85, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6), std(srgb(0.95, 0.95, 0.95)));
      pole.position.set(x, PLAZA.y + 0.42, z);
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), std(srgb(1, 1, 1))); tbl.position.set(x, PLAZA.y + 0.26, z);
      for (const m of [top, pole, tbl]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
    });
  }

  // ---------------- bunting across the plaza (flutters)
  {
    const triG = new THREE.BufferGeometry();
    triG.setAttribute('position', new THREE.Float32BufferAttribute([-0.07, 0, 0, 0.07, 0, 0, 0, -0.16, 0], 3));
    triG.computeVertexNormals();
    const flags = [];
    const lines = [[-2.5, -0.15], [-0.95, 2.85], [-1.75, 0.6]];
    const cols = [[0.95, 0.2, 0.2], [1, 0.8, 0.1], [0.2, 0.55, 0.95], [0.2, 0.75, 0.35], [0.95, 0.4, 0.7]];
    lines.forEach(([a0, a1]) => {
      const r = PLAZA_R - 0.6;
      const A = new THREE.Vector3(PLAZA.x + Math.cos(a0) * r, PLAZA.y + 1.25, PLAZA.z + Math.sin(a0) * r);
      const B = new THREE.Vector3(PLAZA.x + Math.cos(a1) * r, PLAZA.y + 1.25, PLAZA.z + Math.sin(a1) * r);
      const n = Math.floor(A.distanceTo(B) / 0.2);
      for (let i = 1; i < n; i++) { const u = i / n; const p = A.clone().lerp(B, u); p.y -= Math.sin(u * Math.PI) * 0.35; flags.push({ p, yaw: Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2, c: cols[i % cols.length], ph: i * 0.7 }); }
      // the string
      const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; const p = A.clone().lerp(B, u); p.y -= Math.sin(u * Math.PI) * 0.35; pts.push(p); }
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.008, 4), std(srgb(0.95, 0.95, 0.95))));
      for (const P of [A, B]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.3, 6), std(srgb(0.55, 0.36, 0.2))); pole.position.set(P.x, PLAZA.y + 0.62, P.z); pole.castShadow = true; scene.add(pole); }
    });
    const fm = new THREE.InstancedMesh(triG, std(0xffffff, { side: THREE.DoubleSide, roughness: 0.7 }), flags.length);
    const c = new THREE.Color(), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
    flags.forEach((f, i) => fm.setColorAt(i, c.setRGB(...f.c, THREE.SRGBColorSpace)));
    fm.castShadow = true; scene.add(fm);
    updaters.push((t) => {
      flags.forEach((f, i) => { E.set(0.35 * Math.sin(t * 6 + f.ph) + 0.15, f.yaw, 0); Q.setFromEuler(E); M.compose(f.p, Q, S); fm.setMatrixAt(i, M); });
      fm.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------------- trees + bushes + flowers
  {
    const trees = [];
    for (let k = 0; k < 6000 && trees.length < 520; k++) {
      const x = -48 + R() * 96, z = -45 + R() * 92;
      const nd = road.nearest(x, z).d;
      if (nd < 2.5) continue;
      const forest = vnoise(x * 0.09 + 3, z * 0.09);
      const want = 0.12 + sstep(0.5, 0.75, forest) * 0.8 + sstep(18, 28, Math.abs(x)) * 0.3 + (z > 22 ? 0.4 : 0);
      if (R() > want) continue;
      const sc = 0.55 + R() * 0.55;
      if (!free(x, z, 0.35 * sc)) continue;
      occupied.push([x, z, 0.3 * sc]);
      trees.push({ x, z, y: Hf(x, z), sc, pine: R() < 0.3, ph: R() * 6.28, c: R() });
    }
    const trunkG = new THREE.CylinderGeometry(0.06, 0.09, 0.45, 7); trunkG.translate(0, 0.22, 0);
    const blobG = new THREE.IcosahedronGeometry(0.5, 3);
    { const p = blobG.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.06 * Math.sin(v.x * 9) * Math.sin(v.y * 8 + 1) * Math.sin(v.z * 7); v.multiplyScalar(n); v.y *= 1.08; p.setXYZ(i, v.x, v.y, v.z); } blobG.computeVertexNormals(); }
    blobG.translate(0, 0.78, 0);
    const pineG = mergeGeometries([0, 1, 2].map((i) => { const g = new THREE.ConeGeometry(0.42 - i * 0.1, 0.55, 12); g.translate(0, 0.55 + i * 0.3, 0); return g; }));
    const nRound = trees.filter((t) => !t.pine).length, nPine = trees.length - nRound;
    const trunks = new THREE.InstancedMesh(trunkG, std(srgb(0.5, 0.3, 0.16)), trees.length);
    const blobs = new THREE.InstancedMesh(blobG, std(0xffffff, { roughness: 0.7 }), nRound);
    const pines = new THREE.InstancedMesh(pineG, std(0xffffff, { roughness: 0.7 }), nPine);
    const pal = [[0.24, 0.62, 0.16], [0.4, 0.74, 0.18], [0.16, 0.5, 0.2], [0.58, 0.78, 0.16], [0.3, 0.68, 0.3], [0.98, 0.62, 0.72], [0.98, 0.56, 0.14]];
    const c = new THREE.Color();
    trees.forEach((t, i) => {
      const k = t.c < 0.06 ? 5 : t.c < 0.11 ? 6 : Math.floor((t.c - 0.11) / 0.89 * 5);
      t.col = pal[k];
    });
    for (const m of [trunks, blobs, pines]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
    let ri = 0, pi = 0;
    trees.forEach((t, i) => {
      const tgt = t.pine ? pines : blobs, j = t.pine ? pi++ : ri++;
      tgt.setColorAt(j, c.setRGB(...t.col, THREE.SRGBColorSpace).multiplyScalar(0.9 + 0.2 * Math.sin(i)));
      t.j = j;
    });
    blobs.instanceColor.needsUpdate = true; pines.instanceColor.needsUpdate = true;
    updaters.push((time) => {
      trees.forEach((t, i) => {
        const sw = 0.035 * Math.sin(time * 1.6 + t.ph) + 0.02 * Math.sin(time * 2.7 + t.ph * 2);
        E.set(sw * 0.6, 0, sw); Q.setFromEuler(E);
        M.compose(P.set(t.x, t.y - 0.05, t.z), Q, S.setScalar(t.sc)); trunks.setMatrixAt(i, M);
        (t.pine ? pines : blobs).setMatrixAt(t.j, M);
      });
      trunks.instanceMatrix.needsUpdate = blobs.instanceMatrix.needsUpdate = pines.instanceMatrix.needsUpdate = true;
    });
    // bushes + flowers
    const bushG = new THREE.IcosahedronGeometry(0.2, 2); bushG.scale(1, 0.7, 1);
    const bushes = new THREE.InstancedMesh(bushG, std(0xffffff, { roughness: 0.75 }), 700);
    const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 1), std(0xffffff, { roughness: 0.5 }), 4000);
    let bi = 0, fi = 0;
    const fcols = [[1, 0.25, 0.3], [1, 0.85, 0.15], [1, 1, 1], [0.95, 0.45, 0.8], [0.6, 0.4, 0.95], [1, 0.55, 0.1]];
    for (const hs of houses) {
      for (let k = 0; k < 3; k++) {
        if (bi >= 700) break;
        const lx = (R() - 0.5) * hs.w * 1.2, lz = hs.d / 2 + 0.22;
        const cy = Math.cos(hs.yaw), sy = Math.sin(hs.yaw);
        const x = hs.x + lx * cy + lz * sy, z = hs.z - lx * sy + lz * cy;
        if (road.nearest(x, z).d < 2.1) continue;
        const y = Hf(x, z);
        M.compose(P.set(x, y + 0.08, z), Q.identity(), S.setScalar(0.8 + R() * 0.6)); bushes.setMatrixAt(bi, M);
        bushes.setColorAt(bi++, c.setRGB(0.2 + R() * 0.2, 0.55 + R() * 0.2, 0.15, THREE.SRGBColorSpace));
        for (let f = 0; f < 4; f++) { M.makeTranslation(x + (R() - 0.5) * 0.3, y + 0.17 + R() * 0.05, z + (R() - 0.5) * 0.3); flowers.setMatrixAt(fi, M); flowers.setColorAt(fi++, c.setRGB(...fcols[Math.floor(R() * fcols.length)], THREE.SRGBColorSpace)); }
      }
    }
    // meadow flower patches
    for (let k = 0; k < 40000 && fi < 4000; k++) {
      const x = -30 + R() * 60, z = -30 + R() * 70;
      if (vnoise(x * 0.25 + 9, z * 0.25) < 0.62) continue;
      if (road.nearest(x, z).d < 2.2 || !free(x, z, 0.05)) continue;
      M.makeTranslation(x, Hf(x, z) + 0.03, z); flowers.setMatrixAt(fi, M);
      flowers.setColorAt(fi++, c.setRGB(...fcols[Math.floor(R() * fcols.length)], THREE.SRGBColorSpace));
    }
    bushes.count = bi; flowers.count = fi;
    for (const m of [bushes, flowers]) { m.castShadow = true; m.receiveShadow = true; m.instanceColor.needsUpdate = true; scene.add(m); }
  }

  // ---------------- clouds (puffy, slow)
  {
    const cg = new THREE.IcosahedronGeometry(1, 3);
    const cm = std(srgb(1, 1, 1), { roughness: 0.95, emissive: srgb(0.35, 0.38, 0.45) });
    const clouds = [];
    const RC = rng(77);
    for (let k = 0; k < 9; k++) {
      const g = new THREE.Group();
      const n = 5 + Math.floor(RC() * 4);
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(cg, cm); const s = 1.2 + RC() * 1.6;
        m.scale.set(s * 1.2, s, s); m.position.set((i - n / 2) * 1.5 + RC(), RC() * 0.9 + (i > 0 && i < n - 1 ? 0.6 : 0), RC() * 1.2);
        g.add(m);
      }
      g.position.set(-50 + k * 13 + RC() * 6, 24 + RC() * 10, -60 + RC() * 40);
      scene.add(g); clouds.push({ g, x0: g.position.x });
    }
    updaters.push((t) => clouds.forEach((c, i) => { c.g.position.x = c.x0 + t * (0.25 + 0.05 * i); }));
  }

  return { update: (t) => updaters.forEach((f) => f(t)), houses, occupied, stalls };
}
