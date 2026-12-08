// Post: real depth of field from the depth buffer (scatter-as-gather bokeh at half res), small bloom, then a
// grade (exposure, ACES, saturation + contrast lift, warm tint, vignette, grain). Same file as the minitown
// example; here the screen-space tilt-shift band is switched off (uTilt = 0) so it is a normal camera lens.
import * as THREE from 'three';

const FSQ_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function makePost(renderer, W, H) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false; scene.add(quad);

  const depthTex = new THREE.DepthTexture(W, H); depthTex.type = THREE.UnsignedIntType;
  const sceneRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: depthTex, depthBuffer: true });
  const W2 = W / 2, H2 = H / 2;
  const cocRT = new THREE.WebGLRenderTarget(W2, H2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const blurRT = new THREE.WebGLRenderTarget(W2, H2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const W4 = W / 4, H4 = H / 4;
  const bloomA = new THREE.WebGLRenderTarget(W4, H4, { type: THREE.HalfFloatType, depthBuffer: false });
  const bloomB = new THREE.WebGLRenderTarget(W4, H4, { type: THREE.HalfFloatType, depthBuffer: false });

  const common = {
    uNear: { value: 0.5 }, uFar: { value: 600 },
    uFocus: { value: 20 }, uRange: { value: 1.0 }, uK: { value: 30 },        // focus distance, half band (world), blur scale (half-res px)
    uTilt: { value: 0 }, uBandY: { value: 0.5 }, uBandH: { value: 0.12 },   // screen-space tilt-shift extra
    uMax: { value: 17 },
  };
  const depthFn = `
    uniform sampler2D tDepth; uniform float uNear, uFar, uFocus, uRange, uK, uTilt, uBandY, uBandH, uMax;
    float linDepth(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / max(uFar + uNear - z * (uFar - uNear), 1e-4); }
    float cocAt(vec2 uv){
      float d = linDepth(uv);
      float dd = d - uFocus;
      float m = max(abs(dd) - uRange, 0.0);
      float c = uK * m / max(d, 1e-3);
      float sy = smoothstep(uBandH, uBandH + 0.3, abs(uv.y - uBandY)) * uTilt;
      c = max(c, sy);
      return clamp(c, 0.0, uMax) * (dd < 0.0 ? -1.0 : 1.0);
    }`;

  // pass 1: half-res colour + signed CoC
  const cocMat = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: sceneRT.texture }, tDepth: { value: depthTex }, uTexel: { value: new THREE.Vector2(1 / W, 1 / H) }, ...common },
    vertexShader: FSQ_VS,
    fragmentShader: `uniform sampler2D tColor; uniform vec2 uTexel; varying vec2 vUv; ${depthFn}
      void main(){
        vec3 c = texture2D(tColor, vUv).rgb;
        c = min(c, vec3(30.0));
        float k = cocAt(vUv);
        gl_FragColor = vec4(c, k);
      }`,
    depthTest: false, depthWrite: false,
  });
  // pass 2: bokeh gather (golden-angle spiral, scatter-as-gather weights)
  const dofMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: cocRT.texture }, uTexel: { value: new THREE.Vector2(1 / W2, 1 / H2) }, uMax: common.uMax, uStep: { value: 0.55 } },
    vertexShader: FSQ_VS,
    fragmentShader: `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uMax, uStep; varying vec2 vUv;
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
          // brighter samples weigh more -> round bokeh highlights
          float lum = dot(s.rgb, vec3(0.3, 0.6, 0.1));
          float wgt = 1.0 + smoothstep(1.2, 4.0, lum) * 2.0;
          acc += mix(acc / tot, s.rgb, m) * mix(1.0, wgt, m);
          tot += mix(1.0, wgt, m);
          ang += 2.39996323; rad += uStep / rad;
        }
        gl_FragColor = vec4(acc / tot, c0.a);
      }`,
    depthTest: false, depthWrite: false,
  });
  // bloom: threshold + blur at quarter res (two separable 9-tap passes)
  const brightMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: blurRT.texture } }, vertexShader: FSQ_VS,
    fragmentShader: `uniform sampler2D tSrc; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = dot(c, vec3(0.3,0.6,0.1)); gl_FragColor = vec4(c * smoothstep(1.1, 2.6, l), 1.0); }`,
    depthTest: false, depthWrite: false,
  });
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: FSQ_VS,
    fragmentShader: `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv; void main(){
      vec3 c = vec3(0.0); float w[5]; w[0]=0.227; w[1]=0.1945; w[2]=0.1216; w[3]=0.054; w[4]=0.0162;
      c += texture2D(tSrc, vUv).rgb * w[0];
      for (int i = 1; i < 5; i++) { c += texture2D(tSrc, vUv + uDir * float(i) * 1.6).rgb * w[i]; c += texture2D(tSrc, vUv - uDir * float(i) * 1.6).rgb * w[i]; }
      gl_FragColor = vec4(c, 1.0); }`,
    depthTest: false, depthWrite: false,
  });
  // final composite + grade
  const finalMat = new THREE.ShaderMaterial({
    uniforms: {
      tSharp: { value: sceneRT.texture }, tBlur: { value: blurRT.texture }, tBloom: { value: bloomA.texture }, tDepth: { value: depthTex },
      uExposure: { value: 1.0 }, uSat: { value: 1.2 }, uContrast: { value: 1.12 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) },
      uBloom: { value: 0.22 }, uFade: { value: 1 }, ...common,
    },
    vertexShader: FSQ_VS,
    fragmentShader: `uniform sampler2D tSharp, tBlur, tBloom; uniform float uExposure, uSat, uContrast, uTime, uBloom, uFade; uniform vec2 uRes;
      varying vec2 vUv; ${depthFn}
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      vec3 toSRGB(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
      void main(){
        vec3 sharp = min(texture2D(tSharp, vUv).rgb, vec3(30.0));
        vec4 bl = texture2D(tBlur, vUv);
        float k = abs(cocAt(vUv));
        float kb = abs(bl.a);
        float m = smoothstep(0.6, 2.2, max(k, kb * 0.9));
        vec3 c = mix(sharp, bl.rgb, m);
        c += texture2D(tBloom, vUv).rgb * uBloom;
        c *= uExposure;
        c = aces(c);
        // saturation + contrast in display-ish space
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, uSat);
        c = clamp(c, 0.0, 1.0);
        vec3 s = toSRGB(c);
        s = mix(s, s * s * (3.0 - 2.0 * s), uContrast - 1.0);
        s *= vec3(1.02, 1.0, 0.97);
        vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
        s *= 1.0 - 0.28 * smoothstep(0.35, 0.95, length(q * vec2(1.0, 0.85)));
        s += (h(vUv * uRes + uTime * 61.0) - 0.5) * 0.025;
        gl_FragColor = vec4(s * uFade, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });

  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); }

  function render(mainScene, camera, t) {
    common.uNear.value = camera.near; common.uFar.value = camera.far;
    renderer.setRenderTarget(sceneRT); renderer.render(mainScene, camera);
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
