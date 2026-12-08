// The whole clay set as one ray-marched fragment shader: the morphing clay character (a smooth blend of
// ellipsoid blobs sent as uniforms), the giant thumb, the spare clay lumps, the wooden tool, crumbs, the
// cutting mat, the wooden table and the wall. Output: linear HDR colour in rgb, view depth in alpha
// (the post chain turns that into depth of field).
export const NS = 19;

export const FRAG = /* glsl */`
precision highp float;
#define NS ${NS}
#define TAU 6.2831853
varying vec2 vUv;
uniform vec3 uCamPos, uCamR, uCamU, uCamF; uniform float uTan, uAspect;
uniform float uSeed, uEffort, uTrailX, uFlick;
uniform vec3 uC[NS]; uniform vec3 uR[NS]; uniform mat3 uM[NS]; uniform float uK[NS]; uniform vec3 uCol[NS]; uniform float uGl[NS];
uniform vec4 uBound;
uniform vec3 uTexC; uniform mat3 uTexM;
uniform vec3 uDentC, uDentR; uniform mat3 uDentM; uniform float uDentOn, uPrintR;
uniform vec3 uTP; uniform mat3 uTM;
uniform vec3 uRingC[2]; uniform vec2 uRingR[2]; uniform mat3 uRingM;
uniform vec3 uGrooveR;   // x: wing grooves on, y: tail grooves on

const vec3 KEYDIR = vec3(-0.4497, 0.8094, 0.3777);
const vec3 RIMDIR = vec3(0.5209, 0.4735, -0.7103);
const vec3 KEYCOL = vec3(1.0, 0.92, 0.80) * 2.5;
const float ZBACK = -11.5, ZWALL = -13.0, ZMAT = -8.6;

// ---------------------------------------------------------------- hashes / noise (no sin, stable)
float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float vn2(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
}
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float sdEll(vec3 q, vec3 r){ float k0 = length(q / r); float k1 = length(q / (r * r)); return k0 * (k0 - 1.0) / max(k1, 1e-5); }
float sdCaps(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * h) - r; }

// ---------------------------------------------------------------- thumb (local: tip at origin, +y along the thumb, +z = nail side)
const vec3 NAILC = vec3(0.0, 1.02, 0.50), NAILR = vec3(0.50, 0.74, 0.36);
float thumbCore(vec3 q){
  float y = clamp(q.y, 0.76, 14.0);
  float r = 0.76 + 0.13 * smoothstep(0.8, 2.6, y) - 0.06 * smoothstep(2.7, 4.2, y);
  float d = length(q - vec3(0.0, y, 0.0)) - r;
  d = smin(d, sdEll(q - vec3(0.0, 1.15, -0.22), vec3(0.64, 0.95, 0.62)), 0.22);
  return d;
}
bool gTA, gCA, gPA;      // set when the last call returned only a bounding estimate
float dThumb(vec3 p){
  vec3 q = uTM * (p - uTP);
  float b = length(vec3(q.x, q.y - clamp(q.y, 0.8, 14.0), q.z)) - 1.25;
  gTA = b > 0.5;
  if (gTA) return b;
  q.z *= 1.2;
  float d = thumbCore(q);
  d = smin(d, sdEll(q - NAILC, NAILR), 0.02);
  return d * 0.8;
}

// ---------------------------------------------------------------- the clay character
float lumpD(vec3 q){
  float s = uSeed;
  float a = sin(q.x * 2.3 + 1.0) * sin(q.y * 2.9 + 2.0) * sin(q.z * 2.6 + 0.5);
  float b = sin(q.x * 5.1 + 3.0 + sin(s * 1.7) * 0.9) * sin(q.y * 4.3 + 1.3 + cos(s * 2.3) * 0.9) * sin(q.z * 4.7 + sin(s * 3.1) * 0.9);
  float d = a * 0.055 + b * 0.024 + sin(q.x * 7.3 + 1.7 + s) * sin(q.y * 6.1 + 0.3) * sin(q.z * 6.7 + 2.2 - s) * 0.009;
  // thumb dents pressed into the lump (fixed in the clay's own frame)
  vec3 e;
  e = q - vec3(-0.62, 0.42, 0.58); d += 1.4 * 0.055 * exp(-dot(e, e) / 0.045);
  e = q - vec3(0.74, -0.34, 0.48); d += 1.4 * 0.045 * exp(-dot(e, e) / 0.05);
  e = q - vec3(-0.15, 0.86, 0.34); d += 1.4 * 0.05 * exp(-dot(e, e) / 0.04);
  e = q - vec3(0.25, -0.62, -0.66); d += 1.4 * 0.05 * exp(-dot(e, e) / 0.05);
  e = q - vec3(-0.84, 0.05, -0.42); d += 1.4 * 0.05 * exp(-dot(e, e) / 0.05);
  e = q - vec3(0.55, 0.62, -0.52); d += 1.4 * 0.05 * exp(-dot(e, e) / 0.05);
  return d;
}
float dChar(vec3 p){
  float bd = length(p - uBound.xyz) - uBound.w;
  gCA = bd > 0.45;
  if (gCA) return bd - 0.2;
  float d = 1e4;
  for (int i = 0; i < NS; i++) {
    if (uR[i].x < 0.035) continue;
    vec3 q = uM[i] * (p - uC[i]);
    float di = sdEll(q, uR[i]);
    float k = uK[i];
    float h = clamp(0.5 + 0.5 * (d - di) / k, 0.0, 1.0);
    d = mix(d, di, h) - k * h * (1.0 - h);
  }
  d += lumpD(uTexM * (p - uTexC));
  float dd = (length((uDentM * (p - uDentC)) / uDentR) - 1.0) * min(uDentR.x, min(uDentR.y, uDentR.z));   // robust at the centre
  d = smax(d, -dd, 0.07);
  float dt = dThumb(p);
  d = smax(d, -(dt - 0.035), 0.09);
  return d * 0.85;
}

// ---------------------------------------------------------------- props
float propLump(vec3 q){ return sin(q.x * 3.1 + 0.4) * sin(q.y * 3.7 + 1.1) * sin(q.z * 3.3 + 2.0) * 0.035; }
// returns (distance, id): 3 pink lump, 4 blue roll, 5 orange lump, 6 wood tool, 7 far tubs
vec2 dProps(vec3 p){
  gPA = p.y > 1.9;
  if (gPA) return vec2(p.y - 1.7, 3.0);
  vec2 res = vec2(1e4, 3.0);
  { // pink lump, back left
    vec3 A = vec3(-2.25, 0.0, -2.9);
    float d = sdEll(p - A - vec3(0.0, 0.40, 0.0), vec3(0.66, 0.44, 0.58));
    d = smin(d, sdEll(p - A - vec3(0.5, 0.27, 0.28), vec3(0.42, 0.3, 0.38)), 0.12);
    d = smax(d, -(length(p - A - vec3(-0.12, 1.02, 0.15)) - 0.36), 0.08);
    d += propLump(p - A);
    res = vec2(d * 0.85, 3.0);
  }
  { // blue roll + ball, front right
    vec3 B = vec3(2.45, 0.0, 2.75);
    float d = sdCaps(p, B + vec3(-0.62, 0.2, 0.25), B + vec3(0.5, 0.2, -0.3), 0.2);
    d = smin(d, length(p - B - vec3(0.25, 0.26, 0.55)) - 0.27, 0.05);
    d += propLump((p - B) * 1.6) * 0.5;
    if (d * 0.85 < res.x) res = vec2(d * 0.85, 4.0);
  }
  { // orange lump with a pinch, back right
    vec3 C = vec3(2.35, 0.0, -2.2);
    float d = sdEll(p - C - vec3(0.0, 0.3, 0.0), vec3(0.44, 0.32, 0.4));
    d = smin(d, sdEll(p - C - vec3(0.2, 0.55, 0.0), vec3(0.16, 0.22, 0.15)), 0.12);
    d += propLump((p - C) * 1.3) * 0.7;
    if (d * 0.85 < res.x) res = vec2(d * 0.85, 5.0);
  }
  { // wooden modelling tool, front left, tip resting on a crumb of clay
    vec3 a = vec3(-3.1, 0.10, 2.25), b = vec3(-0.95, 0.12, 3.45);
    vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    float r = 0.095 - 0.035 * smoothstep(0.55, 1.0, h) + 0.02 * sin(h * 3.14159);
    float d = length(pa - ba * h) - r;
    vec3 tip = b + normalize(ba) * 0.22;
    vec3 tq = p - tip; float c = 0.8733, s = 0.4871;       // spade tip, aligned with the handle
    tq = vec3(c * tq.x + s * tq.z, tq.y, -s * tq.x + c * tq.z);
    d = smin(d, sdEll(tq - vec3(0.0, -0.03, 0.0), vec3(0.3, 0.035, 0.11)), 0.06);
    if (d < res.x) res = vec2(d, 6.0);
  }
  if (p.z < -5.0) { // blurred clay tubs at the far end of the mat (left and right, centre stays clear)
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec3 c = vec3(i < 2 ? -4.6 + fi * 1.7 : 1.9 + fi * 0.75, 0.0, -7.6 + 0.6 * sin(fi * 2.1));
      float hh = 0.34 + 0.14 * fract(fi * 0.37 + 0.2), rr = 0.66 + 0.1 * fract(fi * 0.61);
      vec3 q = p - c - vec3(0.0, hh, 0.0);
      vec2 w = vec2(length(q.xz) - rr, abs(q.y) - hh);
      float d = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.06;
      if (d < res.x) res = vec2(d, 7.0 + fi * 0.1);
    }
  }
  return res;
}
float dRings(vec3 p){
  float d = 1e4;
  for (int i = 0; i < 2; i++) {
    if (uRingR[i].y < 0.004) continue;
    vec3 q = uRingM * (p - uRingC[i]);
    vec2 w = vec2(length(q.xz) - uRingR[i].x, q.y);
    d = min(d, length(w) - uRingR[i].y + 0.012 * sin(atan(q.z, q.x + 1e-5) * 5.0 + float(i) * 2.0));
  }
  return d;
}
// crumbs on the table: one possible crumb per grid cell
vec4 crumbCell(vec2 id){
  float pr = h21(id + 3.7);
  vec2 jc = (id + 0.2 + 0.6 * vec2(h21(id + 11.1), h21(id + 27.3))) * 0.62;
  float rr = 0.014 + 0.042 * h21(id + 5.5) * h21(id + 9.1);
  float dens = 0.10 + 0.30 * exp(-dot(jc, jc) / 9.0);
  return vec4(jc, rr, step(1.0 - dens, pr));
}
float dCrumbs(vec3 p){
  if (p.y > 0.25) return p.y - 0.12;
  vec2 g = p.xz / 0.62; vec2 id = floor(g); vec2 f = g - id;
  float border = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 0.62 + 0.05;
  vec4 c = crumbCell(id);
  float d = border;
  if (c.w > 0.5) d = min(d, length(vec3(p.x - c.x, (p.y - c.z * 0.7) * 1.25, p.z - c.y)) - c.z);
  return d;
}
float gE;                    // nearest exactly-evaluated surface from the last mapS call (bounds excluded)
float mapS(vec3 p){          // everything that casts shadows / occludes (no crumbs: their cell bound is not a surface)
  float a = dChar(p), b = dThumb(p), c = dProps(p).x, r = dRings(p);
  gE = min(min(gCA ? 1e4 : a, gTA ? 1e4 : b), min(gPA ? 1e4 : c, r));
  return min(min(a, b), min(c, r));
}
float mapO(vec3 p){ return min(mapS(p), dCrumbs(p)); }
float mapA(vec3 p){ return min(mapS(p), p.y); }
vec3 nrm(vec3 p, float e){
  const vec2 k = vec2(1.0, -1.0);
  vec3 n = k.xyy * mapO(p + k.xyy * e) + k.yyx * mapO(p + k.yyx * e) + k.yxy * mapO(p + k.yxy * e) + k.xxx * mapO(p + k.xxx * e);
  float l = length(n); return l > 1e-8 ? n / l : vec3(0.0, 1.0, 0.0);
}
float softShadow(vec3 ro, vec3 rd){
  float res = 1.0, t = 0.03;
  for (int i = 0; i < 30; i++) {
    vec3 q = ro + rd * t;
    float h = mapS(q);
    res = min(res, 5.5 * gE / t);
    t += clamp(h, 0.03, 2.5);
    if (res < 0.002 || t > 16.0 || q.y > 26.0) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}
float calcAO(vec3 p, vec3 n){
  float occ = 0.0, sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.03 + 0.11 * float(i);
    vec3 q = p + n * h; mapS(q);
    occ += max(h - min(gE, q.y), 0.0) * sca; sca *= 0.8;
  }
  return clamp(1.0 - 1.6 * occ, 0.0, 1.0);
}

// ---------------------------------------------------------------- clay surface detail (height field for the bump)
float fprint(vec3 q, float cs, float sd, float per){
  vec3 g = q / cs; vec3 id = floor(g); vec3 f = g - id - 0.5;
  float pres = step(0.66, h31(id + sd));
  vec3 c = (h33(id + sd * 1.7) - 0.5) * 0.45;
  vec3 u = (f - c) * vec3(1.0, 1.4, 1.15);
  float gg = length(u) * cs + (vn(q * 3.0 + sd) - 0.5) * 0.07;
  float mask = smoothstep(0.5, 0.32, max(abs(f.x), max(abs(f.y), abs(f.z)))) * smoothstep(0.5, 0.2, length(u));
  return sin(gg * TAU / per) * mask * pres;
}
float clayH(vec3 q, float seed){
  float h = (vn(q * 42.0 + seed * 3.3) - 0.5) * 0.0030;
  h += (vn(q * 9.0 + 3.1) - 0.5) * 0.017 + (vn(q * 6.0 + 17.0 + seed * 1.9) - 0.5) * 0.011 + (vn(q * 19.0 + 5.0) - 0.5) * 0.006;
  h += fprint(q, 0.8, 11.0, 0.034) * 0.0024 + fprint(q.zxy + 4.7, 1.0, 23.0 + floor(seed * 0.34), 0.04) * 0.0024;
  return h;
}
float printRidge(vec3 p, out float mask){
  vec3 u = uDentM * (p - uDentC);
  vec2 w = u.xy;
  mask = uDentOn * smoothstep(uPrintR, uPrintR * 0.72, length(w)) * step(-uDentR.z - 0.3, u.z);
  w += (vec2(vn(vec3(u.xy * 2.6, 1.0)), vn(vec3(u.xy * 2.6, 7.0))) - 0.5) * 0.2 + vec2(0.03, -0.05);
  const float PER = 0.088;
  float g = length(w * vec2(1.0, 0.7)) + atan(w.y, w.x) * (PER / TAU);
  return sin(g * TAU / PER);
}
float groove(vec3 q, vec3 r){   // scored lines made with the tool, in a blob's own frame
  float inside = smoothstep(1.05, 0.8, length(q / r));
  float l = abs(fract((q.y + q.x * 0.35) / (r.y * 0.62) + 0.5) - 0.5) * r.y * 0.62;
  return -smoothstep(0.03, 0.0, l) * inside;
}
float hChar(vec3 p){
  float h = clayH(uTexM * (p - uTexC), uSeed);
  float m; float rd = printRidge(p, m);
  h += rd * m * 0.012;
  if (uGrooveR.x > 0.01) {
    h += uGrooveR.x * 0.014 * groove(uM[5] * (p - uC[5]), uR[5] * vec3(1.0, 1.0, 2.2));
    h += uGrooveR.x * 0.014 * groove(uM[6] * (p - uC[6]), uR[6] * vec3(1.0, 1.0, 2.2));
  }
  if (uGrooveR.y > 0.01) h += uGrooveR.y * 0.012 * groove((uM[7] * (p - uC[7])).yxz, uR[7].yxz * 1.25);
  return h;
}
vec3 bump(vec3 p, vec3 n, int kind){
  const float e = 0.0035; const vec2 k = vec2(1.0, -1.0);
  float a, b, c, d;
  if (kind == 0) { a = hChar(p + k.xyy * e); b = hChar(p + k.yyx * e); c = hChar(p + k.yxy * e); d = hChar(p + k.xxx * e); }
  else { vec3 q = p * 1.0 + 9.0; a = clayH(q + k.xyy * e, 0.0); b = clayH(q + k.yyx * e, 0.0); c = clayH(q + k.yxy * e, 0.0); d = clayH(q + k.xxx * e, 0.0); }
  vec3 g = (k.xyy * a + k.yyx * b + k.yxy * c + k.xxx * d) / (4.0 * e);
  g -= n * dot(g, n);
  g = clamp(g, vec3(-2.5), vec3(2.5));
  return normalize(n - g);
}

// ---------------------------------------------------------------- shading
vec3 shadeClay(vec3 n, vec3 v, vec3 alb, float gloss, float sss, vec3 sssCol, float ao, float sh, vec3 bounce){
  float ndl = dot(n, KEYDIR);
  float wrap = 0.38;
  float dif = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
  vec3 c = alb * KEYCOL * dif * dif * mix(sh, 1.0, 0.1 * sss);
  c += alb * vec3(0.95, 0.86, 0.76) * 0.62 * (0.55 + 0.45 * n.y) * ao;
  c += alb * bounce * 0.42 * clamp(0.5 - 0.5 * n.y, 0.0, 1.0) * ao;
  c += alb * vec3(1.0, 0.84, 0.66) * 0.95 * pow(clamp(dot(n, RIMDIR), 0.0, 1.0), 1.4) * (0.4 + 0.6 * ao);
  c += sssCol * alb * (sss * 0.34) * (0.45 + 0.55 * clamp(0.5 - 0.5 * ndl, 0.0, 1.0));
  c += sssCol * alb * 0.16 * clamp(1.0 - abs(ndl) * 2.5, 0.0, 1.0) * sh;
  vec3 hv = normalize(KEYDIR + v);
  float sp = pow(max(dot(n, hv), 0.0), mix(9.0, 110.0, gloss));
  c += KEYCOL * sp * mix(0.045, 1.1, gloss) * sh;
  float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  c += vec3(1.0, 0.95, 0.9) * fr * mix(0.07, 0.35, gloss) * ao * (0.5 + 0.5 * n.y);
  return c;
}

vec3 tableColor(vec3 p, float t, out float gloss, out float isMat){
  vec2 x = p.xz;
  float edge = ZMAT - x.y;                                    // > 0 beyond the far mat edge
  isMat = 1.0 - smoothstep(-0.01, 0.01, edge);
  // cutting mat
  vec3 mat = vec3(0.020, 0.135, 0.105);
  mat *= 0.86 + 0.28 * vn2(x * 1.3) * vn2(x * 0.37 + 4.0) + 0.1 * vn2(x * 22.0);
  float w = 0.006 + 0.0013 * t;
  vec2 gA = abs(fract(x / 0.5 + 0.5) - 0.5) * 0.5;
  vec2 gB = abs(fract(x / 2.5 + 0.5) - 0.5) * 2.5;
  float fine = 1.0 - smoothstep(w * 0.4, w, min(gA.x, gA.y));
  float bold = 1.0 - smoothstep(w * 1.2, w * 2.2, min(gB.x, gB.y));
  mat = mix(mat, vec3(0.30, 0.50, 0.34), 0.22 * fine + 0.42 * bold);
  // knife cuts
  for (int i = 0; i < 2; i++) {
    float an = 0.5 + float(i) * 1.9; vec2 dr = vec2(cos(an), sin(an));
    float u = dot(x, dr) * 0.9 + float(i) * 3.3, vv = dot(x, vec2(-dr.y, dr.x));
    float id = floor(u); float hh = h21(vec2(id, float(i) * 7.0));
    float seg = smoothstep(0.55, 0.75, vn2(vec2(vv * 0.35 + hh * 40.0, id)));
    float ln = 1.0 - smoothstep(0.004, 0.012 + 0.001 * t, abs(fract(u) - 0.2 - 0.6 * hh) / 0.9);
    mat = mix(mat, vec3(0.22, 0.40, 0.30), 0.5 * ln * seg);
  }
  // faint yellow clay residue where the ball rolled, and little smears
  float trail = smoothstep(0.34, 0.05, abs(x.y - 0.04 * sin(x.x * 3.0))) * smoothstep(uTrailX + 0.3, uTrailX - 0.5, x.x) * smoothstep(-4.2, -3.0, x.x);
  mat = mix(mat, vec3(0.75, 0.5, 0.06), 0.13 * trail * (0.4 + 0.6 * vn2(x * 9.0)));
  float smear = smoothstep(0.72, 0.9, vn2(x * 0.9 + 13.0)) * vn2(x * vec2(14.0, 3.0));
  mat = mix(mat, vec3(0.55, 0.42, 0.3), 0.10 * smear);
  // wooden table beyond the mat
  float gr = vn2(vec2(x.x * 0.7, x.y * 16.0)) * 0.6 + vn2(vec2(x.x * 2.5, x.y * 60.0)) * 0.4;
  vec3 wood = mix(vec3(0.33, 0.17, 0.075), vec3(0.50, 0.29, 0.13), gr);
  wood *= 1.0 - 0.55 * smoothstep(0.22, 0.0, edge) ;         // shadow line under the mat's edge
  gloss = mix(0.25, 0.16, isMat);
  return mix(wood, mat, isMat);
}
vec3 wallColor(vec3 rd, vec3 p){
  float y = p.y;
  vec3 c = mix(vec3(0.60, 0.36, 0.20), vec3(0.93, 0.70, 0.46), smoothstep(-1.0, 9.0, y));
  c *= 0.82 + 0.3 * exp(-((p.x + 5.0) * (p.x + 5.0)) / 90.0);
  c *= 1.0 - 0.35 * smoothstep(1.4, 0.0, y);                   // soft contact shade where wall meets table
  return c * 1.55;
}

void main(){
  vec2 s = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uCamF + s.x * uAspect * uTan * uCamR + s.y * uTan * uCamU);
  vec3 ro = uCamPos;
  float tP = rd.y < -1e-4 ? -ro.y / rd.y : 1e5;
  vec3 pp = ro + rd * tP;
  bool tableHit = tP < 1e4 && pp.z > ZBACK;
  float tW = rd.z < -1e-4 ? (ZWALL - ro.z) / rd.z : 200.0;
  float tmax = tableHit ? tP : min(tW, 200.0);
  float t = 5.0; bool hit = false;
  for (int i = 0; i < 130; i++) {
    float d = mapO(ro + rd * t);
    if (d < 0.0011 * t) { hit = true; break; }
    t += d * 0.92;
    if (t > tmax) break;
  }
  vec3 col; float depth;
  vec3 v = -rd;
  vec3 matBounce = vec3(0.30, 0.42, 0.26);
  if (hit && t <= tmax) {
    vec3 p = ro + rd * t;
    vec3 n = nrm(p, 0.0028);
    float dC = dChar(p), dT = dThumb(p), dR = dRings(p), dK = dCrumbs(p); vec2 pr = dProps(p);
    float m = min(min(dC, dT), min(min(dR, dK), pr.x));
    float ao = calcAO(p, n);
    float sh = softShadow(p + n * 0.012, KEYDIR);
    if (m == dC) {
      // colour by blob membership
      float d = 1e4; vec3 alb = uCol[0]; float gl = uGl[0]; float seam = 0.0;
      for (int i = 0; i < NS; i++) {
        if (uR[i].x < 0.035) continue;
        vec3 q = uM[i] * (p - uC[i]);
        float di = sdEll(q, uR[i]); float k = uK[i];
        float h = clamp(0.5 + 0.5 * (d - di) / k, 0.0, 1.0);
        d = mix(d, di, h) - k * h * (1.0 - h);
        float hc = smoothstep(0.38, 0.62, h);
        alb = mix(alb, uCol[i], hc); gl = mix(gl, uGl[i], hc);
        seam = mix(seam, 0.0, hc) + (k < 0.11 ? 4.0 * h * (1.0 - h) : 0.0);
      }
      alb *= 1.0 - 0.22 * clamp(seam, 0.0, 1.0);
      vec3 qt = uTexM * (p - uTexC);
      alb *= 0.90 + 0.14 * vn(qt * 5.0 + 2.0) + 0.12 * vn(qt * 9.0 + 3.1);                 // uneven kneading
      alb = mix(alb, alb * vec3(1.0, 0.62, 0.45), uEffort * (1.0 - gl));
      float pm; float rg = printRidge(p, pm);
      alb *= 1.0 - 0.44 * pm * smoothstep(0.25, -0.7, rg);
      alb = mix(alb, alb * vec3(1.0, 0.86, 0.7), 0.25 * pm);
      vec3 nb = bump(p, n, 0);
      float th = dChar(p - n * 0.32);
      float sss = clamp(1.0 + th / 0.30, 0.0, 1.0);
      col = shadeClay(nb, v, alb, gl, sss, vec3(1.0, 0.55, 0.18), ao, sh, matBounce);
    } else if (m == dT) {
      vec3 q = uTM * (p - uTP); q.z *= 1.2;
      float dn = sdEll(q - NAILC, NAILR);
      float nd = dn - thumbCore(q) + 0.012;
      float isNail = (1.0 - smoothstep(0.0, 0.02, nd)) * step(0.0, q.z);
      float nailEdge = (1.0 - smoothstep(0.0, 0.07, abs(nd - 0.02))) * step(0.0, q.z) * smoothstep(NAILC.y - 0.5, NAILC.y - 0.2, q.y);
      vec3 skin = vec3(0.80, 0.47, 0.33);
      skin *= 0.95 + 0.1 * vn(q * 6.0);
      skin = mix(skin, vec3(0.86, 0.36, 0.28), 0.35 * smoothstep(1.6, 0.2, q.y) * (1.0 - isNail));   // pressed fingertip goes pink
      skin *= 1.0 - 0.45 * nailEdge;
      vec3 nail = vec3(0.95, 0.55, 0.50);
      nail = mix(nail, vec3(0.97, 0.86, 0.80), smoothstep(0.42, 0.34, length((q.xy - vec2(0.0, NAILC.y + 0.72)) * vec2(1.0, 1.5))));
      nail = mix(nail, vec3(0.98, 0.93, 0.85), smoothstep(NAILC.y - 0.52, NAILC.y - 0.62, q.y));
      vec3 alb = mix(skin, nail, isNail);
      float gl = mix(0.22, 0.62, isNail);
      // knuckle creases + fine skin lines (front side only)
      vec3 nb = n;
      if (isNail < 0.5) {
        float cr = 0.0;
        for (int i = 0; i < 3; i++) { float yc = 2.75 + float(i) * 0.2; cr += exp(-pow((q.y - yc - 0.07 * cos(q.x * 2.4)) / 0.035, 2.0)) * (float(i) == 1.0 ? 1.0 : 0.6); }
        alb *= 1.0 - 0.3 * clamp(cr, 0.0, 1.0) * smoothstep(-0.2, 0.3, q.z);
        float e = 0.004;
        float h0 = vn(vec3(q.x * 9.0, q.y * 34.0, q.z * 9.0)) , h1 = vn(vec3(q.x * 9.0, (q.y + e) * 34.0, q.z * 9.0));
        nb = normalize(n - (uCamU - n * dot(uCamU, n)) * (h1 - h0) / e * 0.0035);
      }
      float th = dThumb(p - n * 0.4);
      float sss = clamp(1.0 + th / 0.4, 0.0, 1.0) * 0.8 + 0.25;
      col = shadeClay(nb, v, alb, gl, sss, vec3(1.0, 0.22, 0.12), ao, sh, matBounce);
    } else if (m == dR) {
      col = shadeClay(bump(p, n, 1), v, vec3(0.93, 0.88, 0.78), 0.05, 0.5, vec3(1.0, 0.7, 0.5), ao, sh, matBounce);
    } else if (m == dK) {
      vec2 id = floor(p.xz / 0.62); float hc = h21(id + 41.0);
      vec3 alb = hc < 0.8 ? vec3(1.0, 0.56, 0.02) : (hc < 0.88 ? vec3(0.85, 0.16, 0.24) : (hc < 0.94 ? vec3(0.10, 0.28, 0.72) : vec3(0.9, 0.3, 0.03)));
      col = shadeClay(n, v, alb, 0.05, 0.6, vec3(1.0, 0.55, 0.2), ao, sh, matBounce);
    } else {
      float id = pr.y;
      if (id < 5.5) {
        vec3 alb = id < 3.5 ? vec3(0.86, 0.12, 0.22) : (id < 4.5 ? vec3(0.08, 0.26, 0.74) : vec3(0.92, 0.26, 0.02));
        alb *= 0.92 + 0.16 * vn(p * 5.0);
        float th = dProps(p - n * 0.25).x;
        col = shadeClay(bump(p, n, 1), v, alb, 0.05, clamp(1.0 + th / 0.25, 0.0, 1.0), vec3(1.0, 0.45, 0.25), ao, sh, matBounce);
      } else if (id < 6.5) {
        vec3 a = vec3(-3.1, 0.10, 2.25), b = vec3(-0.95, 0.12, 3.45); vec3 ax = normalize(b - a);
        float along = dot(p - a, ax); vec3 perp = p - a - ax * along;
        float gr = vn(vec3(along * 1.4, perp.y * 46.0, perp.z * 46.0 + perp.x * 46.0));
        vec3 alb = mix(vec3(0.50, 0.27, 0.10), vec3(0.74, 0.47, 0.22), gr);
        alb = mix(alb, vec3(1.0, 0.6, 0.05), 0.5 * smoothstep(1.75, 2.3, along) * vn(p * 9.0));    // clay stuck on the working end
        col = shadeClay(n, v, alb, 0.35, 0.0, vec3(0.0), ao, sh, matBounce);
      } else {
        float k = fract(id * 10.0 + 0.05) * 10.0;
        vec3 alb = k < 0.5 ? vec3(0.75, 0.10, 0.12) : (k < 1.5 ? vec3(0.95, 0.80, 0.55) : (k < 2.5 ? vec3(0.10, 0.34, 0.62) : vec3(0.92, 0.48, 0.05)));
        col = shadeClay(n, v, alb, 0.45, 0.0, vec3(0.0), ao, sh, matBounce);
      }
    }
    depth = t * dot(rd, uCamF);
  } else if (tableHit) {
    vec3 p = pp; float gloss, isMat;
    vec3 alb = tableColor(p, tP, gloss, isMat);
    vec3 n = vec3(0.0, 1.0, 0.0);
    float aoT = 0.0, sca = 1.0;
    for (int i = 0; i < 5; i++) { float h = 0.04 + 0.13 * float(i); mapS(p + n * h); aoT += max(h - gE, 0.0) * sca; sca *= 0.82; }
    float ao = clamp(1.0 - 1.5 * aoT, 0.0, 1.0);
    float sh = softShadow(p + n * 0.012, KEYDIR);
    { vec4 cc = crumbCell(floor(p.xz / 0.62));
      if (cc.w > 0.5) { float dd = length(p.xz - cc.xy - vec2(0.5, -0.42) * cc.z); sh *= 1.0 - 0.6 * smoothstep(cc.z * 1.9, cc.z * 0.7, dd); ao *= 1.0 - 0.5 * smoothstep(cc.z * 1.6, cc.z * 0.8, length(p.xz - cc.xy)); } }
    float pool = 0.62 + 0.38 * exp(-(dot(p.xz - vec2(-0.6, 0.6), p.xz - vec2(-0.6, 0.6))) / 55.0);
    col = alb * (KEYCOL * KEYDIR.y * sh * pool + vec3(0.95, 0.86, 0.76) * 0.62 * ao);
    vec3 hv = normalize(KEYDIR + v);
    float sp = pow(max(hv.y, 0.0), 26.0) * (0.6 + 0.8 * vn2(p.xz * 30.0));
    col += KEYCOL * sp * gloss * 0.5 * sh;
    // soft reflection of the rear light strip at grazing angles
    float fr = pow(1.0 - max(v.y, 0.0), 4.0);
    col += vec3(1.0, 0.86, 0.68) * fr * 0.55 * ao * (0.7 + 0.3 * isMat);
    // warm yellow bounce from the clay onto the mat right next to it
    float near = exp(-max(dChar(p + vec3(0.0, 0.25, 0.0)), 0.0) * 3.2);
    col += alb * uCol[0] * 0.55 * near * ao;
    depth = tP * dot(rd, uCamF);
  } else {
    vec3 p = ro + rd * tW;
    col = wallColor(rd, p);
    depth = min(tW, 200.0) * dot(rd, uCamF);
  }
  col *= uFlick;
  col = max(col, vec3(0.0));
  if (!(col.r >= 0.0 && col.r < 1e4)) col = vec3(0.5, 0.4, 0.3);
  gl_FragColor = vec4(col, max(depth, 0.1));
}`;
