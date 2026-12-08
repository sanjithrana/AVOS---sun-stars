// Shared helpers for the roundfolk look: maths, seeded random, keyframes, the soft toon material,
// painted canvas textures, small geometry helpers and ink outlines (inverted hull, constant pixel width).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const INK = '#1e2030';
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t) => { t = clamp(t); return t * t * t; };
export const backOut = (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const mixHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
export const rgba = (hex, a) => { const c = new THREE.Color(hex); return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`; };

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// smooth 1D value noise in -1..1, a pure function (sways, jitters, idle life)
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const h = (n) => { const s = Math.sin((n + seed * 57.13) * 127.1) * 43758.5453; return s - Math.floor(s); };
  const u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u) * 2 - 1;
}
// keys: [[t, v], ...], v a number or an array; eased between keys (3rd element = easing of the segment ending there)
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b, ef] = keys[i];
      const u = (ef || ease)((t - t0) / Math.max(1e-6, t1 - t0));
      return Array.isArray(a) ? a.map((x, k) => lerp(x, b[k], u)) : lerp(a, b, u);
    }
  }
  return keys[keys.length - 1][1];
}

// ---------------------------------------------------------------- soft toon material
// A 4-band ramp with soft band edges (core shadow, cool half tone, lit, a thin bright cap). It takes the
// sun's colour and cast shadows; the hemisphere light fills the dark side, so shadows are never black.
let _ramp = null;
function softRamp() {
  if (_ramp) return _ramp;
  const N = 256, data = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    let v = 0.06;
    v = lerp(v, 0.42, sstep(0.44, 0.5, u));
    v = lerp(v, 0.86, sstep(0.56, 0.64, u));
    v = lerp(v, 1.0, sstep(0.7, 1.0, u));
    const b = Math.round(v * 255);
    data.set([b, b, b, 255], i * 4);
  }
  _ramp = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat);
  _ramp.minFilter = _ramp.magFilter = THREE.LinearFilter;
  _ramp.generateMipmaps = false;
  _ramp.needsUpdate = true;
  return _ramp;
}
export function toon(color = '#ffffff', o = {}) {
  const m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: softRamp() });
  if (o.map) m.map = o.map;
  if (o.emissive !== undefined) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emissiveIntensity ?? 1; }
  if (o.side !== undefined) m.side = o.side;
  if (o.transparent) { m.transparent = true; m.depthWrite = false; }
  if (o.opacity !== undefined) m.opacity = o.opacity;
  if (o.vertexColors) m.vertexColors = true;
  return m;
}

// ---------------------------------------------------------------- painted canvas textures
export function paint(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
const _tcache = new Map();
export function cachedTex(key, w, h, draw, o) {
  if (!_tcache.has(key)) _tcache.set(key, paint(w, h, (ctx, W, H) => draw(ctx, W, H, rng(key.length * 977 + key.charCodeAt(0))), o));
  return _tcache.get(key);
}
// specks of dirt and light on a painted texture
export function grime(ctx, W, H, R, n, cols, r0, r1, a) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = rgba(cols[Math.floor(R() * cols.length)], a * (0.4 + R() * 0.6));
    ctx.beginPath(); ctx.ellipse(R() * W, R() * H, r0 + R() * (r1 - r0), r0 + R() * (r1 - r0), R() * 3, 0, TAU); ctx.fill();
  }
}

// ---------------------------------------------------------------- geometry helpers
export function rbox(w, h, d, r = 0.05, segs = 2) {
  const rr = Math.max(0.0005, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  return new RoundedBoxGeometry(w, h, d, segs, rr);
}
// mesh(geo, mat, { pos, rot, scale, parent, shadow:false, noOutline, outlineW, name })
export function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (o.pos) m.position.set(...o.pos);
  if (o.rot) m.rotation.set(...o.rot);
  if (o.scale !== undefined) { if (Array.isArray(o.scale)) m.scale.set(...o.scale); else m.scale.setScalar(o.scale); }
  const sh = o.shadow !== false;
  m.castShadow = sh; m.receiveShadow = o.receive ?? sh;
  if (o.name) m.name = o.name;
  if (o.noOutline) m.userData.noOutline = true;
  if (o.outlineW) m.userData.outlineW = o.outlineW;
  if (o.parent) o.parent.add(m);
  return m;
}
function weldNormals(geo) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count, map = new Map(), keys = new Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
    keys[i] = k;
    let a = map.get(k); if (!a) { a = [0, 0, 0]; map.set(k, a); }
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  for (let i = 0; i < n; i++) { const a = map.get(keys[i]); const l = Math.hypot(a[0], a[1], a[2]) || 1; nor.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  return geo;
}
// lathe from [radius, y] pairs listed bottom to top
export function lathe(pts, segs = 18) {
  return weldNormals(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), segs));
}
// straight cylinder between two points
export function strut(a, b, r, mat, parent, rad = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const m = mesh(new THREE.CylinderGeometry(r * 0.8, r, A.distanceTo(B), rad, 1), mat, { parent });
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}
// a lumpy ball (foliage, bushes): icosphere pushed in and out by seeded noise
export function lumpy(r, R, amt = 0.12, detail = 3) {
  const ico = new THREE.IcosahedronGeometry(r, detail); ico.deleteAttribute('normal'); ico.deleteAttribute('uv');
  const g = mergeVertices(ico), p = g.attributes.position, v = new THREE.Vector3();
  const a = R() * 10, b = R() * 10;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k = 1 + amt * (Math.sin(v.x * 4.1 + a) * Math.sin(v.y * 3.7 + b) * Math.sin(v.z * 4.4 + a + b));
    p.setXYZ(i, v.x * r * k, v.y * r * k, v.z * r * k);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- ink outlines (inverted hull)
// Every mesh gets a back-face copy pushed out along welded normals by a width in screen pixels, so the line
// stays the same thickness near and far. Transparent, double-sided and flat (plane) meshes are skipped.
const PX_PER_WIDTH = 2.6 / 0.025;
const _hull = new Map();
function hullMaterial(width, sizeK) {
  const px = width * PX_PER_WIDTH * sizeK, key = px.toFixed(3);
  if (_hull.has(key)) return _hull.get(key);
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { inkColor: { value: new THREE.Color(INK) }, px: { value: px } }]),
    vertexShader: /* glsl */`
      #include <common>
      #include <fog_pars_vertex>
      attribute vec3 hullNormal;
      uniform float px;
      void main() {
        vec3 transformed = position; vec3 objectNormal = hullNormal;
        #ifdef USE_INSTANCING
          transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          objectNormal = mat3(instanceMatrix) * objectNormal;
        #endif
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        vec3 vn = normalMatrix * objectNormal; float ln = length(vn); vn = ln > 1e-6 ? vn / ln : vec3(0.0);
        float halfW = max(-mvPosition.z, 0.0) / projectionMatrix[0][0];
        mvPosition.xyz += vn * px * 2.0 * halfW / 1080.0;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <fog_pars_fragment>
      uniform vec3 inkColor;
      void main() {
        gl_FragColor = vec4(inkColor, 1.0);
        #include <fog_fragment>
      }`,
    side: THREE.BackSide, fog: true,
  });
  _hull.set(key, mat);
  return mat;
}
function ensureHullNormals(geo) {
  if (geo.attributes.hullNormal) return;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count, map = new Map(), keys = new Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
    keys[i] = k;
    let a = map.get(k); if (!a) { a = [0, 0, 0]; map.set(k, a); }
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = map.get(keys[i]); const l = Math.hypot(a[0], a[1], a[2]) || 1; out.set([a[0] / l, a[1] / l, a[2] / l], i * 3); }
  geo.setAttribute('hullNormal', new THREE.BufferAttribute(out, 3));
}
const FLAT = new Set(['PlaneGeometry', 'ShapeGeometry', 'CircleGeometry', 'RingGeometry']);
export function outline(root, width = 0.025) {
  const list = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isHull || o.userData.outlined) return;
    for (let p = o; p; p = p.parent) if (p.userData.noOutline) return;
    const m = o.material;
    if (!m || m.transparent || m.isShaderMaterial || m.side === THREE.DoubleSide || FLAT.has(o.geometry.type)) return;
    list.push(o);
  });
  root.updateMatrixWorld(true);
  const s = new THREE.Vector3();
  for (const m of list) {
    ensureHullNormals(m.geometry);
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    m.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), s);
    const r = m.geometry.boundingSphere.radius * Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
    const sizeK = r < 0.06 ? 0.8 : r < 0.6 ? 1.0 : r < 2.0 ? 1.12 : 1.3;
    const mat = hullMaterial(m.userData.outlineW ?? width, sizeK);
    let hull;
    if (m.isInstancedMesh) { hull = new THREE.InstancedMesh(m.geometry, mat, m.count); hull.instanceMatrix = m.instanceMatrix; hull.frustumCulled = false; }
    else hull = new THREE.Mesh(m.geometry, mat);
    hull.userData.isHull = true; hull.castShadow = false; hull.receiveShadow = false;
    m.userData.outlined = true;
    m.add(hull);
  }
  return root;
}
