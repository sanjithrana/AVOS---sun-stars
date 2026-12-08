'use strict';
// Oil paint core. Every mark in the film is one brush stroke: an instanced quad whose fragment shader makes the
// bristle streaks, ragged dry-brush tail, colour variation and a paint HEIGHT. Strokes go into two targets
// (colour + height) with plain "over" blending, so later strokes really cover earlier ones. A last pass lights the
// height map from the top-left (impasto relief + gloss) and multiplies a canvas weave.
const W = 1080, H = 1920, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eIn = (t) => { t = clamp(t); return t * t * t; };
const eBack = (t, c1 = 1.9) => { t = clamp(t); const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const h2 = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
function vnoise(x, y, sd = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h2(xi + sd * 17.3, yi), b = h2(xi + 1 + sd * 17.3, yi), c = h2(xi + sd * 17.3, yi + 1), d = h2(xi + 1 + sd * 17.3, yi + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
const fbm = (x, y, sd = 0) => 0.6 * vnoise(x, y, sd) + 0.3 * vnoise(x * 2.1, y * 2.1, sd + 5) + 0.1 * vnoise(x * 4.3, y * 4.3, sd + 9);
// keyframes: [[t, v, ease], ...]; ease belongs to the segment that ends at that key
function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) {
    const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = K[i][2];
    const f = e === 'lin' ? u : e === 'out' ? eOut(u) : e === 'in' ? eIn(u) : e === 'back' ? eBack(u) : u * u * (3 - 2 * u);
    return lerp(K[i - 1][1], K[i][1], f);
  }
  return K[K.length - 1][1];
}
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// ---------------------------------------------------------------- stroke list
// 20 floats per stroke: x y ang len | r g b wid | seed birth dur shape | bend thick boil mode | streak - - -
const FPS_ = 20;
class Strokes {
  constructor(cap = 4096) { this.a = new Float32Array(cap * FPS_); this.n = 0; this.sd = 1; this.streak = 1; }
  reset(sd = 1) { this.n = 0; this.sd = sd; }
  // o: {seed, birth, dur, shape(0 stroke..1 dab), bend, thick, boil, mode(0 reveal, 1 pop, 2 shimmer)}
  add(x, y, ang, len, wid, c, o) {
    if ((this.n + 1) * FPS_ > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const a = this.a, i = this.n * FPS_; o = o || {};
    a[i] = x; a[i + 1] = y; a[i + 2] = ang; a[i + 3] = len;
    a[i + 4] = c[0]; a[i + 5] = c[1]; a[i + 6] = c[2]; a[i + 7] = wid;
    a[i + 8] = o.seed !== undefined ? o.seed : (this.sd = (this.sd * 1.618034 + 0.137) % 977);
    a[i + 9] = o.birth !== undefined ? o.birth : -100; a[i + 10] = o.dur || 0.25; a[i + 11] = o.shape || 0;
    a[i + 12] = o.bend || 0; a[i + 13] = o.thick !== undefined ? o.thick : 1; a[i + 14] = o.boil !== undefined ? o.boil : 1; a[i + 15] = o.mode || 0; a[i + 16] = o.streak !== undefined ? o.streak : this.streak;
    this.n++;
  }
  seg(x1, y1, x2, y2, wid, c, o) { const dx = x2 - x1, dy = y2 - y1; this.add((x1 + x2) / 2, (y1 + y2) / 2, Math.atan2(dy, dx), Math.hypot(dx, dy), wid, c, o); }
  dab(x, y, rx, ry, rot, c, o) { this.add(x, y, rot, rx * 2, ry * 2, c, Object.assign({ shape: 1 }, o)); }
}

// ---------------------------------------------------------------- GL
const canvas = document.getElementById('c');
const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
if (!gl) throw new Error('WebGL2 not available');

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQ;
layout(location=1) in vec4 aPos;
layout(location=2) in vec4 aCol;
layout(location=3) in vec4 aPar;
layout(location=4) in vec4 aPar2;
layout(location=5) in vec4 aPar3;
uniform vec3 uCam; uniform float uT, uStep, uShimmer;
out vec2 vUV; out vec3 vCol; out vec4 vP; out vec4 vQ; out float vS;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  vS=aPar3.x;
  float seed=aPar.x, birth=aPar.y, dur=aPar.z, shape=aPar.w;
  float bend=aPar2.x, thick=aPar2.y, boil=aPar2.z, mode=aPar2.w;
  float age=uT-birth;
  if(age<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float prog=clamp(age/dur,0.,1.);
  float var=floor((uStep+floor(fract(seed*0.618)*3.))/3.);
  float h1=hash(vec2(seed,var)), h2=hash(vec2(seed+3.1,var)), h3=hash(vec2(seed+7.7,var));
  float s1=hash(vec2(seed,1.7)), s2=hash(vec2(seed,5.3)), s3=hash(vec2(seed,9.1));
  vec2 c=aPos.xy; float ang=aPos.z, len=aPos.w, wid=aCol.w;
  c+=(vec2(h1,h2)-.5)*boil*min(wid,40.)*0.22;
  ang+=(h3-.5)*0.12*boil;
  len*=1.+(h1-.5)*0.10*boil;
  if(mode>1.5){ float k=exp(-pow((c.y-960.)/230.,2.)); c.x+=uShimmer*k*5.*sin(c.y*0.07+uT*6.3+c.x*0.011); c.y+=uShimmer*k*1.5*sin(c.x*0.02+uT*4.1); }
  if(mode>0.5&&mode<1.5){ float t=prog-1.; float s=1.+2.9*t*t*t+1.9*t*t; len*=s; wid*=s; prog=1.; }
  float halfW=wid*.5, E=halfW+abs(bend)*len*.125;
  vec2 d=vec2(cos(ang),sin(ang)), n=vec2(-d.y,d.x);
  vec2 p=c+d*((aQ.x-.5)*len)+n*(aQ.y*E);
  vec2 sc=(p-uCam.xy)*uCam.z+vec2(540.,960.);
  gl_Position=vec4(sc.x/540.-1., 1.-sc.y/960., 0., 1.);
  vUV=vec2(aQ.x, aQ.y*E);
  vCol=aCol.rgb*(0.94+0.12*s1)+(vec3(s2,s3,s1)-.5)*0.045+(h2-.5)*0.03*boil;
  vP=vec4(seed+var*13.7, prog, shape, thick);
  vQ=vec4(len, halfW, bend, age);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vCol; in vec4 vP; in vec4 vQ; in float vS;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oH;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  float u=vUV.x, len=vQ.x, halfW=vQ.y, bend=vQ.z, age=vQ.w;
  float seed=vP.x, prog=vP.y, shape=vP.z, thick=vP.w;
  float cu=bend*len*(0.125-(u-.5)*(u-.5));
  float v=(vUV.y-cu)/halfW;
  if(abs(v)>1.) discard;
  float bc=clamp(halfW*0.55,3.,16.);
  float along=u*len/max(halfW,1.);
  float b1=vn(vec2(v*bc+seed*17.3, along*0.16+seed));
  float b2=vn(vec2(v*bc*2.6+seed*31.7, along*0.5+seed*3.));
  float b=b1*0.62+b2*0.38;
  // brush-stroke shape: firm sides, loaded start, ragged dry tail
  float side=1.-smoothstep(0.80,0.97,abs(v)+(b-.5)*0.30);
  float st=smoothstep(0.0,0.045,u-(1.-b2)*0.03);
  float tail=1.-smoothstep(-0.015,0.015,u-(1.-0.20*b1-0.04));
  float dry=smoothstep(0.02,0.14,b+(0.80-u)*1.6);
  float aS=side*st*tail*dry;
  // dab shape: soft-cornered ellipse
  float r=length(vec2((u-.5)*2.,v));
  float aD=1.-smoothstep(0.86,0.98,r+(b-.5)*0.16);
  float a=mix(aS,aD,shape);
  a*=1.-smoothstep(prog*1.06-0.035,prog*1.06,u);
  if(a<0.02) discard;
  vec3 col=vCol*(1.+(0.28*b-0.14)*vS);
  col=mix(col,col*1.22+0.05,smoothstep(0.60,0.85,b2)*0.55*vS);
  col=mix(col,col*vec3(0.74,0.72,0.78),smoothstep(0.36,0.14,b1)*0.6*vS);
  float av=abs(v); float rr=mix(av,r,shape);
  float ridge=0.55+0.45*smoothstep(0.30,0.86,rr)-0.5*smoothstep(0.9,1.0,rr);
  float h=thick*(0.30+0.70*b)*ridge+thick*0.25*exp(-u*9.)*(1.-shape);
  float wet=1.-smoothstep(0.0,1.1,age);
  col=mix(col,col*1.18+vec3(0.07,0.07,0.05),wet*0.55);
  oC=vec4(col,a);
  oH=vec4(clamp(h,0.,1.),wet,0.,a);
}`;
const VQ = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; out vec2 vUV;
void main(){ vUV=aQ*.5+.5; gl_Position=vec4(aQ,0.,1.); }`;
const FC = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o;
uniform sampler2D uC, uHt; uniform float uGrade;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float weave(vec2 p){ // plain weave, threads ~5.4 px, slightly irregular
  p+=vec2(vn(p*0.013)*6., vn(p*0.011+9.)*6.);
  vec2 q=p/5.4; vec2 c=floor(q), f=fract(q)-.5;
  float over=mod(c.x+c.y,2.);
  float a=cos(f.x*3.14159), bb=cos(f.y*3.14159);
  float t=mix(a*(0.55+0.45*bb), bb*(0.55+0.45*a), over);
  return t*(0.8+0.4*hash(c));
}
float ht(vec2 uv, vec2 px){ vec4 hh=texture(uHt,uv); return hh.r*1.0+weave(px)*0.085*(1.-0.55*hh.r); }
void main(){
  vec2 px=vec2(vUV.x*1080.,(1.-vUV.y)*1920.);
  vec2 e=vec2(1./1080.,1./1920.);
  vec4 C=texture(uC,vUV); vec4 Hh=texture(uHt,vUV);
  float hx=ht(vUV+vec2(e.x*1.2,0.),px+vec2(1.2,0.))-ht(vUV-vec2(e.x*1.2,0.),px-vec2(1.2,0.));
  float hy=ht(vUV-vec2(0.,e.y*1.2),px+vec2(0.,1.2))-ht(vUV+vec2(0.,e.y*1.2),px-vec2(0.,1.2));
  // wider second tap for the big form of each ridge
  float hx2=texture(uHt,vUV+vec2(e.x*3.,0.)).r-texture(uHt,vUV-vec2(e.x*3.,0.)).r;
  float hy2=texture(uHt,vUV-vec2(0.,e.y*3.)).r-texture(uHt,vUV+vec2(0.,e.y*3.)).r;
  float s=(hx+hy)*1.25+(hx2+hy2)*0.55;
  vec3 col=C.rgb;
  float w=weave(px);
  col*=0.90+0.13*w*(1.-0.5*Hh.r);
  col*=1.+clamp(s,-0.42,0.48);
  float spec=pow(clamp(s*1.6,0.,1.),2.2);
  col+=spec*(0.10+0.20*Hh.g)*vec3(1.,0.97,0.9);
  // gentle grade + vignette (varnish)
  float l=dot(col,vec3(0.3,0.59,0.11));
  col=mix(vec3(l),col,1.0+0.12*uGrade);
  vec2 vv=vUV-.5; col*=1.-dot(vv,vv)*0.38;
  col=pow(clamp(col,0.,1.),vec3(0.96));
  o=vec4(col,1.);
}`;

function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function program(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
const pS = program(VS, FS), pC = program(VQ, FC);
const uS = { cam: gl.getUniformLocation(pS, 'uCam'), t: gl.getUniformLocation(pS, 'uT'), step: gl.getUniformLocation(pS, 'uStep'), shim: gl.getUniformLocation(pS, 'uShimmer') };
const uCm = { c: gl.getUniformLocation(pC, 'uC'), h: gl.getUniformLocation(pC, 'uHt'), g: gl.getUniformLocation(pC, 'uGrade') };

const quadS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadS); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
const quadF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadF); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const vaoF = gl.createVertexArray(); gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, quadF); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

class Layer {
  constructor(dynamic) {
    this.dyn = dynamic; this.n = 0; this.vao = gl.createVertexArray(); this.buf = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadS); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    for (let k = 0; k < 5; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 80, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
  }
  set(st) { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, st.a.subarray(0, st.n * FPS_), this.dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); this.n = st.n; }
  draw(first = 0, count = this.n - first) { if (count <= 0) return; gl.bindVertexArray(this.vao);
    if (first) { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); for (let k = 0; k < 5; k++) gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 80, first * 80 + k * 16); }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    if (first) { for (let k = 0; k < 5; k++) gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 80, k * 16); } }
}

function tex() { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
const tC = tex(), tH = tex(), fbo = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tC, 0);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tH, 0);
gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

// begin(): clear to the toned canvas ground. Then layer.draw() calls. end(): light + weave to the screen.
function beginPaint(cam, t, step, shimmer) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W, H);
  gl.clearBufferfv(gl.COLOR, 0, [0.46, 0.36, 0.25, 1]); gl.clearBufferfv(gl.COLOR, 1, [0.04, 0, 0, 1]);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(pS); gl.uniform3f(uS.cam, cam[0], cam[1], cam[2]); gl.uniform1f(uS.t, t); gl.uniform1f(uS.step, step); gl.uniform1f(uS.shim, shimmer);
}
function endPaint(grade) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
  gl.useProgram(pC); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tC); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tH);
  gl.uniform1i(uCm.c, 0); gl.uniform1i(uCm.h, 1); gl.uniform1f(uCm.g, grade);
  gl.bindVertexArray(vaoF); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
