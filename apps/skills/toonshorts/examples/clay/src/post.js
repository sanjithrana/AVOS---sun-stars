// Post chain for the clay film: the set shader writes linear colour + view depth (alpha) into a
// supersampled target; this turns the depth into a circle of confusion, gathers a bokeh blur at half
// output size, adds a small bloom and grades (exposure, ACES, saturation, contrast, vignette, grain).
// Adapted from bricks/src/post.js (depth comes from the alpha channel instead of a depth texture).
import * as THREE from 'three';

const FSQ_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function makePost(renderer, W, H, SS) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false; scene.add(quad);
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const sceneRT = new THREE.WebGLRenderTarget(Math.round(W * SS), Math.round(H * SS), opt);
  const W2 = W / 2, H2 = H / 2;
  const cocRT = new THREE.WebGLRenderTarget(W2, H2, opt);
  const blurRT = new THREE.WebGLRenderTarget(W2, H2, opt);
  const W4 = W / 4, H4 = H / 4;
  const bloomA = new THREE.WebGLRenderTarget(W4, H4, opt);
  const bloomB = new THREE.WebGLRenderTarget(W4, H4, opt);

  const common = { uFocus: { value: 15 }, uRange: { value: 1.0 }, uK: { value: 30 }, uMax: { value: 17 } };
  const cocFn = `
    uniform float uFocus, uRange, uK, uMax;
    float cocOf(float d){
      float dd = d - uFocus;
      float m = max(abs(dd) - uRange, 0.0);
      return clamp(uK * m / max(d, 1e-3), 0.0, uMax) * (dd < 0.0 ? -1.0 : 1.0);
    }`;
  const mk = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: FSQ_VS, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });

  const cocMat = mk({ tColor: { value: sceneRT.texture }, uTexel: { value: new THREE.Vector2(1 / (W * SS), 1 / (H * SS)) }, ...common },
    `uniform sampler2D tColor; uniform vec2 uTexel; varying vec2 vUv; ${cocFn}
     void main(){
       vec4 a = texture2D(tColor, vUv + uTexel * vec2(-1.0, -1.0)), b = texture2D(tColor, vUv + uTexel * vec2(1.0, -1.0));
       vec4 c = texture2D(tColor, vUv + uTexel * vec2(-1.0, 1.0)), d = texture2D(tColor, vUv + uTexel * vec2(1.0, 1.0));
       vec3 col = min((a.rgb + b.rgb + c.rgb + d.rgb) * 0.25, vec3(30.0));
       float dep = min(min(a.a, b.a), min(c.a, d.a));
       gl_FragColor = vec4(col, cocOf(dep));
     }`);
  const dofMat = mk({ tSrc: { value: cocRT.texture }, uTexel: { value: new THREE.Vector2(1 / W2, 1 / H2) }, uMax: common.uMax, uStep: { value: 0.55 } },
    `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uMax, uStep; varying vec2 vUv;
     void main(){
       vec4 c0 = texture2D(tSrc, vUv);
       float cs = abs(c0.a);
       vec3 acc = c0.rgb; float tot = 1.0;
       float rad = uStep; float ang = 0.0;
       for (int i = 0; i < 600; i++) {
         if (rad >= uMax) break;
         vec2 tc = vUv + vec2(cos(ang), sin(ang)) * uTexel * rad;
         vec4 s = texture2D(tSrc, tc);
         float ss = abs(s.a);
         if (s.a > c0.a) ss = clamp(ss, 0.0, cs * 2.0);
         float m = smoothstep(rad - 0.5, rad + 0.5, ss);
         float lum = dot(s.rgb, vec3(0.3, 0.6, 0.1));
         float wgt = 1.0 + smoothstep(1.2, 4.0, lum) * 2.0;
         acc += mix(acc / tot, s.rgb, m) * mix(1.0, wgt, m);
         tot += mix(1.0, wgt, m);
         ang += 2.39996323; rad += uStep / rad;
       }
       gl_FragColor = vec4(acc / tot, c0.a);
     }`);
  const brightMat = mk({ tSrc: { value: blurRT.texture } },
    `uniform sampler2D tSrc; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = dot(c, vec3(0.3,0.6,0.1)); gl_FragColor = vec4(c * smoothstep(1.0, 2.6, l), 1.0); }`);
  const blurMat = mk({ tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
    `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv; void main(){
       vec3 c = vec3(0.0); float w[5]; w[0]=0.227; w[1]=0.1945; w[2]=0.1216; w[3]=0.054; w[4]=0.0162;
       c += texture2D(tSrc, vUv).rgb * w[0];
       for (int i = 1; i < 5; i++) { c += texture2D(tSrc, vUv + uDir * float(i) * 1.6).rgb * w[i]; c += texture2D(tSrc, vUv - uDir * float(i) * 1.6).rgb * w[i]; }
       gl_FragColor = vec4(c, 1.0); }`);
  const finalMat = mk({
    tSharp: { value: sceneRT.texture }, tBlur: { value: blurRT.texture }, tBloom: { value: bloomA.texture },
    uTexel: { value: new THREE.Vector2(1 / (W * SS), 1 / (H * SS)) }, uSS: { value: SS },
    uExposure: { value: 1.0 }, uSat: { value: 1.12 }, uContrast: { value: 1.1 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) },
    uBloom: { value: 0.2 }, ...common,
  },
    `uniform sampler2D tSharp, tBlur, tBloom; uniform float uExposure, uSat, uContrast, uTime, uBloom, uSS; uniform vec2 uRes, uTexel;
     varying vec2 vUv; ${cocFn}
     vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
     float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
     vec3 toSRGB(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
     void main(){
       // box-filter the supersampled picture down (4 bilinear taps cover up to a 2x2..4x4 footprint)
       float o = 0.25 * uSS;
       vec4 s0 = texture2D(tSharp, vUv + uTexel * vec2(-o, -o)), s1 = texture2D(tSharp, vUv + uTexel * vec2(o, -o));
       vec4 s2 = texture2D(tSharp, vUv + uTexel * vec2(-o, o)), s3 = texture2D(tSharp, vUv + uTexel * vec2(o, o));
       vec3 sharp = (min(s0.rgb, vec3(30.0)) + min(s1.rgb, vec3(30.0)) + min(s2.rgb, vec3(30.0)) + min(s3.rgb, vec3(30.0))) * 0.25;
       float k = abs(cocOf(min(min(s0.a, s1.a), min(s2.a, s3.a))));
       vec4 bl = texture2D(tBlur, vUv);
       float kb = abs(bl.a);
       float m = smoothstep(0.6, 2.2, max(k, kb * 0.9));
       vec3 c = mix(sharp, bl.rgb, m);
       c += texture2D(tBloom, vUv).rgb * uBloom;
       c *= uExposure;
       c = aces(c);
       float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
       c = clamp(mix(vec3(l), c, uSat), 0.0, 1.0);
       vec3 s = toSRGB(c);
       s = mix(s, s * s * (3.0 - 2.0 * s), uContrast - 1.0);
       s *= vec3(1.02, 1.0, 0.965);
       vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
       s *= 1.0 - 0.30 * smoothstep(0.32, 0.95, length(q * vec2(1.0, 0.85)));
       s += (h(vUv * uRes + fract(uTime * 7.31) * 113.0) - 0.5) * 0.028;
       gl_FragColor = vec4(s, 1.0);
     }`);

  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); }
  function render(setMat, t) {
    pass(setMat, sceneRT);
    pass(cocMat, cocRT);
    pass(dofMat, blurRT);
    pass(brightMat, bloomA);
    blurMat.uniforms.tSrc.value = bloomA.texture; blurMat.uniforms.uDir.value.set(1 / W4, 0); pass(blurMat, bloomB);
    blurMat.uniforms.tSrc.value = bloomB.texture; blurMat.uniforms.uDir.value.set(0, 1 / H4); pass(blurMat, bloomA);
    finalMat.uniforms.uTime.value = t;
    pass(finalMat, null);
  }
  return { render, common, finalMat };
}
