// The set: a sunny village meadow. Sky dome, rolling ground with a dirt path, the apple tree, a fence,
// a cottage, back trees, bushes, grass tufts, flowers, far hills, clouds, and falling leaves.
// Built once from fixed seeds; update(t, o) only moves things as a pure function of t.
// Units: 1 = 1 metre, Y up, the camera looks toward -Z. The path runs along X at z ~ 0.3.
import * as THREE from 'three';
import { INK, TAU, toon, cachedTex, rbox, mesh, lathe, strut, lumpy, rng, mixHex, rgba, grime, noise1, clamp, sstep } from './util.js';

export const TREE = new THREE.Vector3(0, 0, -0.7);            // trunk base
export const APPLE_HANG = new THREE.Vector3(-0.42, 2.05, -0.02); // the hero apple, hanging under the crown

const pathZ = (x) => 0.3 + Math.sin(x * 0.18) * 0.35;
export function groundY(x, z) {
  const r = Math.hypot(x, z + 4);
  return sstep(12, 45, r) * (2.2 + 2.4 * Math.sin(x * 0.045 + 1.3) + 1.6 * Math.sin(z * 0.06 + x * 0.02));
}

function skyDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color('#3f86d6') }, mid: { value: new THREE.Color('#8cc0ea') }, low: { value: new THREE.Color('#fbe3bc') }, sunDir: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, mid, low, sunDir; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float h = d.y;
        vec3 c = mix(low, mid, smoothstep(-0.02, 0.18, h)); c = mix(c, top, smoothstep(0.15, 0.8, h));
        float s = max(dot(d, normalize(sunDir)), 0.0); c += vec3(1.0, 0.85, 0.6) * (pow(s, 8.0) * 0.25 + pow(s, 300.0) * 1.5);
        gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), mat);
  m.userData.noOutline = true; m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

export function buildWorld(scene, sunDir) {
  const R = rng(4242);
  const W = new THREE.Group(); W.name = 'world'; scene.add(W);
  const sky = skyDome(); sky.material.uniforms.sunDir.value.copy(sunDir); scene.add(sky);

  // ---- ground: vertex-coloured grass with a painted texture, dirt path, flat where people act
  const G = new THREE.PlaneGeometry(220, 220, 220, 220); G.rotateX(-Math.PI / 2);
  const p = G.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const grassA = new THREE.Color('#7fb24a'), grassB = new THREE.Color('#5f9a3c'), dirt = new THREE.Color('#d9b07a'), dirtEdge = new THREE.Color('#b99a5a');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, groundY(x, z));
    c.copy(grassA).lerp(grassB, 0.5 + 0.5 * noise1(x * 0.35 + noise1(z * 0.3, 2) * 2, 5));
    const d = Math.abs(z - pathZ(x)) - (0.85 + noise1(x * 1.3, 8) * 0.12);
    if (d < 0.25 && Math.abs(x) < 30) c.lerp(dirtEdge, sstep(0.25, 0.0, d)).lerp(dirt, sstep(0.05, -0.2, d));
    col.set([c.r, c.g, c.b], i * 3);
  }
  G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.computeVertexNormals();
  const grassTex = cachedTex('grass', 256, 256, (ctx, Wd, H, Rr) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, Wd, H);
    for (let i = 0; i < 700; i++) { ctx.strokeStyle = rgba(Rr() > 0.5 ? '#c8d8b0' : '#ffffff', 0.5 + Rr() * 0.5); ctx.lineWidth = 1.5; const x = Rr() * Wd, y = Rr() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Rr() - 0.5) * 4, y - 4 - Rr() * 6); ctx.stroke(); }
  });
  grassTex.repeat.set(70, 70);
  mesh(G, toon('#ffffff', { map: grassTex, vertexColors: true }), { parent: W, noOutline: true, shadow: false, receive: true });
  // pebbles along the path
  const pebG = new THREE.IcosahedronGeometry(1, 1), pebM = toon('#c8b8a0');
  const peb = new THREE.InstancedMesh(pebG, pebM, 60), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < 60; i++) { const x = (R() - 0.5) * 24, z = pathZ(x) + (R() - 0.5) * 1.6, r = 0.03 + R() * 0.05; mtx.compose(v.set(x, r * 0.3, z), q.setFromEuler(new THREE.Euler(R(), R() * 3, 0)), s.set(r * 1.3, r * 0.6, r)); peb.setMatrixAt(i, mtx); }
  peb.receiveShadow = true; peb.userData.noOutline = true; W.add(peb);

  // ---- the apple tree
  const barkTex = cachedTex('bark', 128, 256, (ctx, Wd, H, Rr) => {
    ctx.fillStyle = '#8a5a36'; ctx.fillRect(0, 0, Wd, H);
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = rgba(Rr() > 0.4 ? '#5a3820' : '#a8784a', 0.5); ctx.lineWidth = 2 + Rr() * 3; const x = Rr() * Wd; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 8, H * 0.3, x - 8, H * 0.7, x + 4, H); ctx.stroke(); }
  });
  const bark = toon('#ffffff', { map: barkTex });
  const tree = new THREE.Group(); tree.position.copy(TREE); W.add(tree);
  mesh(lathe([[0.3, 0], [0.22, 0.25], [0.18, 0.9], [0.16, 1.7], [0.13, 2.4]], 14), bark, { parent: tree });
  strut([0, 1.7, 0], [-0.7, 2.6, 0.1], 0.08, bark, tree);
  strut([0, 1.9, 0], [0.6, 2.6, 0.3], 0.07, bark, tree);
  const crown = new THREE.Group(); crown.position.set(0, 2.2, 0); tree.add(crown);     // pivot low on the trunk top: shakes as one
  const leafCols = ['#4f9a3e', '#5eaa45', '#468c38', '#62ae4a'];
  const blobs = [[0, 1.0, 0, 1.15], [-0.85, 0.7, 0.15, 0.8], [0.85, 0.8, -0.1, 0.8], [0.1, 1.6, -0.2, 0.85], [-0.45, 0.65, 0.42, 0.55], [0.45, 0.85, 0.55, 0.6], [-0.1, 0.4, -0.5, 0.6]];
  blobs.forEach(([x, y, z, r], i) => mesh(lumpy(r, R, 0.1), toon(leafCols[i % 4]), { parent: crown, pos: [x, y, z], outlineW: 0.035 }));
  const appleMat = toon('#e2332c', { emissive: '#ff4a3a', emissiveIntensity: 0.12 });
  for (let i = 0; i < 12; i++) {       // apples dotted over the crown
    const b = blobs[i % blobs.length], a = R() * TAU, e = (R() - 0.3) * 1.2;
    const n = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    if (n.z < -0.2) n.z = -n.z;
    mesh(new THREE.SphereGeometry(0.075, 12, 10), appleMat, { parent: crown, pos: [b[0] + n.x * b[3] * 0.96, b[1] + n.y * b[3] * 0.96, b[2] + n.z * b[3] * 0.96], outlineW: 0.02 });
  }
  // the hero apple (its own group so the film can drop it); stem + leaf on top
  const apple = new THREE.Group(); W.add(apple);
  mesh(new THREE.SphereGeometry(0.1, 20, 16), appleMat, { parent: apple, scale: [1.05, 0.95, 1.05], outlineW: 0.03 });
  mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.07, 6), toon('#5a3a20'), { parent: apple, pos: [0, 0.11, 0] });
  mesh(new THREE.SphereGeometry(0.045, 10, 6), toon('#5eaa45'), { parent: apple, pos: [0.04, 0.13, 0], scale: [1.4, 0.25, 0.7], rot: [0, 0, 0.5], outlineW: 0.015 });
  const twig = mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 5), toon('#5a3a20'), { parent: W, noOutline: true });

  // ---- fence behind the path
  const wood = toon('#b88a5a'), woodD = toon('#9a6c42');
  for (let x = -11; x <= 11; x += 1.5) {
    if (Math.abs(x) < 1.2) continue;
    mesh(rbox(0.12, 1.0, 0.12, 0.03), wood, { parent: W, pos: [x, 0.5, -2.8], rot: [0, 0, (R() - 0.5) * 0.06] });
  }
  for (const y of [0.4, 0.78]) for (const sx of [-1, 1]) mesh(rbox(9.9, 0.08, 0.06, 0.02), woodD, { parent: W, pos: [sx * 6.15, y, -2.76] });

  // ---- cottage
  const house = new THREE.Group(); house.position.set(-5.6, 0, -8.5); house.rotation.y = 0.35; W.add(house);
  const plaster = toon('#ffffff', { map: cachedTex('plaster', 256, 256, (ctx, Wd, H, Rr) => { ctx.fillStyle = '#f2e6cc'; ctx.fillRect(0, 0, Wd, H); grime(ctx, Wd, H, Rr, 160, ['#d8c8a8', '#ffffff'], 2, 8, 0.25); }) });
  mesh(rbox(3.2, 2.2, 2.6, 0.06), plaster, { parent: house, pos: [0, 1.1, 0] });
  // a 3-sided cylinder lying along X is a gable roof (thetaStart = 90 deg puts one edge on top)
  mesh(new THREE.CylinderGeometry(1.75, 1.75, 3.6, 3, 1, false, Math.PI / 2), toon('#c25a3c'), { parent: house, pos: [0, 2.81, 0], rot: [0, 0, Math.PI / 2], scale: [0.7, 1, 1] });
  mesh(rbox(0.36, 1.0, 0.36, 0.03), toon('#b8a088'), { parent: house, pos: [0.9, 3.6, -0.3] });
  mesh(rbox(0.7, 1.3, 0.08, 0.04), toon('#7a4a2e'), { parent: house, pos: [0.4, 0.65, 1.31] });
  for (const x of [-0.9, 1.2]) { mesh(rbox(0.6, 0.6, 0.08, 0.03), toon('#ffe2a0', { emissive: '#ffcf70', emissiveIntensity: 0.35 }), { parent: house, pos: [x, 1.35, 1.31] }); mesh(rbox(0.72, 0.1, 0.12, 0.03), wood, { parent: house, pos: [x, 1.02, 1.33] }); }

  // ---- back trees, bushes, far hills, clouds
  const roundTree = (x, z, k) => {
    const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); g.scale.setScalar(k); W.add(g);
    mesh(lathe([[0.22, 0], [0.16, 0.6], [0.12, 1.5]], 10), bark, { parent: g });
    mesh(lumpy(1.1, R, 0.12), toon(leafCols[Math.floor(R() * 4)]), { parent: g, pos: [0, 2.2, 0] });
    mesh(lumpy(0.8, R, 0.12), toon(leafCols[Math.floor(R() * 4)]), { parent: g, pos: [0.6, 1.8, 0.3] });
  };
  [[4.5, -6.5, 1.1], [8, -9, 1.3], [-10, -7, 1.2], [2, -13, 1.4], [-2.5, -15, 1.3], [12, -14, 1.5], [-14, -16, 1.6]].forEach((a) => roundTree(...a));
  for (const [x, z, r] of [[-2.4, -2.3, 0.55], [2.6, -2.2, 0.6], [-7.5, -2.3, 0.7], [7.2, -2.4, 0.65], [3.5, -2.6, 0.45]]) {
    mesh(lumpy(r, R, 0.15), toon('#4a8a3a'), { parent: W, pos: [x, r * 0.55, z], scale: [1.3, 0.9, 1] });
    mesh(lumpy(r * 0.7, R, 0.15), toon('#5a9c40'), { parent: W, pos: [x + r * 0.7, r * 0.45, z + 0.2], scale: [1.2, 0.9, 1] });
  }
  for (const [x, z, r, cl] of [[-40, -70, 26, '#6aa04a'], [30, -80, 32, '#5f9446'], [0, -110, 40, '#7aa85a']]) mesh(lumpy(r, R, 0.06, 2), toon(cl), { parent: W, pos: [x, -r * 0.55, z], scale: [1.6, 0.6, 1], noOutline: true, shadow: false });
  const cloudM = toon('#ffffff', { emissive: '#fff6e8', emissiveIntensity: 0.45 });
  for (const [x, y, z, k] of [[-30, 34, -120, 1.2], [25, 40, -140, 1.5], [60, 30, -110, 1.0], [-70, 44, -150, 1.4]]) {
    const cg = new THREE.Group(); cg.position.set(x, y, z); cg.scale.setScalar(k); W.add(cg);
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(4 + R() * 3, 14, 10), cloudM, { parent: cg, pos: [(i - 2.5) * 4.5, R() * 2.5 - Math.abs(i - 2.5) * 0.8, R() * 2], scale: [1.2, 0.8, 1], shadow: false, outlineW: 0.02 });
  }

  // ---- grass tufts and flowers (instanced; no outline so they read as texture, not objects)
  const tuftG = new THREE.ConeGeometry(0.035, 0.22, 4); tuftG.translate(0, 0.11, 0);
  const tufts = new THREE.InstancedMesh(tuftG, toon('#6aa844'), 1400); tufts.userData.noOutline = true; tufts.castShadow = false; tufts.receiveShadow = true;
  const flowerG = new THREE.SphereGeometry(0.04, 8, 6);
  const flowers = new THREE.InstancedMesh(flowerG, toon('#ffffff'), 260); flowers.userData.noOutline = true; flowers.castShadow = false;
  const fcols = ['#ffffff', '#ffd23a', '#ff7aa8', '#b88aff'].map((h) => new THREE.Color(h));
  for (let i = 0, n = 0, f = 0; n < 1400 + 260 && i < 9000; i++) {
    const x = (R() - 0.5) * 30, z = -2.6 + R() * 9;
    if (Math.abs(z - pathZ(x)) < 1.0) continue;
    if (Math.hypot(x - TREE.x, z - TREE.z) < 0.45) continue;
    if (n < 1400) { mtx.compose(v.set(x, 0, z), q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4)), s.setScalar(0.6 + R() * 0.8)); tufts.setMatrixAt(n, mtx); }
    else { mtx.compose(v.set(x, 0.14, z), q.identity(), s.setScalar(0.8 + R() * 0.6)); flowers.setMatrixAt(f, mtx); flowers.setColorAt(f, fcols[f % 4]); f++; }
    n++;
  }
  W.add(tufts, flowers);

  // ---- leaves that fall when the tree is shaken (pure function of the age since the shake)
  const leafM = toon('#5eaa45', { side: THREE.DoubleSide });
  const leafG = new THREE.SphereGeometry(0.06, 8, 4); leafG.scale(1.5, 0.15, 0.8);
  const leaves = [];
  for (let i = 0; i < 18; i++) {
    const m = mesh(leafG, leafM, { parent: W, noOutline: true });
    leaves.push({ m, x: (R() - 0.5) * 2.6, z: TREE.z - 0.7 + R() * 0.9, y: 2.3 + R() * 0.9, fall: 0.55 + R() * 0.4, ph: R() * TAU, d: R() * 0.35 });
  }

  const update = (t, o = {}) => {
    const ts = o.shakeAt ?? 1e9, a = t - ts;
    // idle sway + a decaying shake after the tap
    const shake = a > 0 ? Math.exp(-a * 3.2) * Math.sin(a * 26) * 0.07 : 0;
    crown.rotation.set(noise1(t * 0.6, 3) * 0.012, 0, noise1(t * 0.5, 1) * 0.015 + shake);
    crown.position.x = shake * 0.8;
    for (const L of leaves) {
      const age = a - L.d, u = age / 2.6;
      L.m.visible = age > 0 && u < 1;
      if (!L.m.visible) continue;
      const y = Math.max(0.02, L.y - L.fall * age - 0.25 * age * age);
      L.m.position.set(L.x + Math.sin(age * 3 + L.ph) * 0.25, y, L.z + Math.cos(age * 2.3 + L.ph) * 0.12);
      L.m.rotation.set(Math.sin(age * 5 + L.ph) * 0.9, age * 2 + L.ph, Math.cos(age * 4 + L.ph) * 0.6);
    }
  };
  return { W, sky, tree, crown, apple, twig, update };
}
