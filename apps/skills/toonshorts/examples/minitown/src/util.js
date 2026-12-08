// Small shared helpers: easing, seeded random, keyframe tracks, and the "giant shadow" material patch.
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t) => { t = clamp(t); return t * t * t; };
export const backOut = (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const fract = (x) => x - Math.floor(x);
export const hash1 = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);

export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// keys: [[t, v], ...] where v is a number or array; eased between keys. Each key may carry an
// easing fn as 3rd element (applied on the segment that ENDS at that key).
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b, ef] = keys[i];
      const u = (ef || ease)((t - t0) / Math.max(1e-6, t1 - t0));
      if (Array.isArray(a)) return a.map((x, k) => lerp(x, b[k], u));
      return lerp(a, b, u);
    }
  }
  return keys[keys.length - 1][1];
}

// ---- Giant soft shadow (the paw + leg over the town): a soft capsule in xz darkens every patched material.
export const SH = {
  uShA: { value: new THREE.Vector4(0, 0, 0, 0) },   // segment a.xz, b.xz
  uShB: { value: new THREE.Vector4(1, 1, 0, 0) },   // radius, softness, strength
};

export function patch(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uShA = SH.uShA; s.uniforms.uShB = SH.uShB;
    s.vertexShader = 'varying vec3 vWPz;\n' + s.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      { vec4 qq = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        qq = instanceMatrix * qq;
        #endif
        vWPz = (modelMatrix * qq).xyz; }`);
    s.fragmentShader = 'varying vec3 vWPz;\nuniform vec4 uShA; uniform vec4 uShB;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      { vec2 a = uShA.xy, b = uShA.zw, p = vWPz.xz; vec2 ab = b - a;
        float hh = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
        float d = length(p - a - ab * hh);
        float sh = (1.0 - smoothstep(uShB.x - uShB.y, uShB.x + uShB.y, d)) * uShB.z;
        outgoingLight *= 1.0 - sh; }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'shpatch';
  return mat;
}

export function std(color, o = {}) {
  return patch(new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...o }));
}

export const srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
