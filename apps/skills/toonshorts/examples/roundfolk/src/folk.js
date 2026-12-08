// ROUNDFOLK character kit. Simple people inside a lit 3D world:
//   - a big round head that reads as a flat white sticker (unlit, thick ink outline), with a face painted on a
//     canvas and projected onto the front of the head as a decal that turns toward the camera;
//   - small solid dot eyes, short thick brows that do the acting, one small mouth shape, blush, sweat, tears;
//   - a plain costume body (lathe shirt / dress / coat), tube arms with round mitten hands, short legs, shoes;
//   - the face changes on its own: blinks every 2-4 s and small eye darts about twice a second.
//
//   person({ body, outfit, skin, hair, hat, hatCol, seed }) -> THREE.Group (origin between the feet, facing +Z)
//     body:   'child' | 'adult' | 'elder' | 'tall' | 'big'
//     outfit: { kind: 'shirt' | 'dress' | 'coat', top, bottom, stripe, belt, buttons }
//     hair:   { style: 'short' | 'long' | 'bun' | 'curly' | 'bald', col }
//     hat:    'none' | 'beanie' | 'cap' | 'sunhat'
//   act(f, { pose, arms, poseL, expr, look:[x,y], mouth, lean, turn, tilt, nod, speed, hop, blink }, t)
//     pose: one of POSES; walk / run move the legs (the film moves the person through the world)
//     arms: an arm pose laid over walk / run (e.g. { pose: 'walk', arms: 'point' }); poseL: a different left arm
//     expr: one of EXPRESSIONS; look: eye direction -1..1; mouth: 0..1 talk flap; hop: lift in metres
//   faceAll(root, camera) re-aims every face decal; call it every frame after the camera is set.
// Every motion is a pure function of t. Unknown names throw, so a typo fails loudly instead of drawing nothing.
import * as THREE from 'three';
import { INK, TAU, toon, cachedTex, rbox, mesh, lathe, rng, mixHex, rgba, grime, noise1, clamp, lerp } from './util.js';

export const BODIES = ['child', 'adult', 'elder', 'tall', 'big'];
export const POSES = ['stand', 'walk', 'run', 'point', 'wave', 'cheer', 'up', 'hold', 'brace', 'shrug', 'chin'];
export const HAIRS = ['short', 'long', 'bun', 'curly', 'bald'];
export const HATS = ['none', 'beanie', 'cap', 'sunhat'];
const must = (list, v, what) => { if (!list.includes(v)) throw new Error(`folk: unknown ${what} "${v}" (allowed: ${list.join(', ')})`); return v; };

// ---------------------------------------------------------------- the face (one painter, named parts)
// face space: centre (0,0), unit = half the canvas, y up. brow = [inner, outer] lift.
const FACE = {
  neutral:     { eye: 'dot', mouth: 'line', brow: [0, 0] },
  calm:        { eye: 'dot', mouth: 'smile', brow: [0.02, 0.02] },
  happy:       { eye: 'closedHappy', mouth: 'grinTeeth', brow: [0.05, 0.03], blush: 1 },
  laugh:       { eye: 'squeeze', mouth: 'laughTeethBig', brow: [0.07, 0.04], tearsLaugh: 1, blush: 1 },
  smug:        { eye: 'halfLid', mouth: 'smirk', brow: [-0.01, 0.05], tilt: 0.05 },
  shock:       { eye: 'wide', mouth: 'o', brow: [0.14, 0.12] },
  scared:      { eye: 'wide', mouth: 'wavy', brow: [0.13, 0.0], sweat: 1 },
  worried:     { eye: 'dot', mouth: 'wavy', brow: [0.1, -0.04], sweat: 1 },
  angry:       { eye: 'dot', mouth: 'frown', brow: [-0.1, 0.05] },
  sad:         { eye: 'dot', mouth: 'frown', brow: [0.09, -0.07], look: [0, -0.4] },
  cry:         { eye: 'closedHappy', flip: 1, mouth: 'wail', brow: [0.1, -0.07], tearsCry: 1 },
  think:       { eye: 'dot', mouth: 'side', brow: [0.01, 0.04], tilt: 0.08, look: [0.6, 0.6] },
  confused:    { eye: 'dot', mouth: 'wavy', brow: [0.08, -0.02], tilt: -0.1, look: [-0.3, 0.3] },
  determined:  { eye: 'dot', mouth: 'set', brow: [-0.08, 0.03] },
  embarrassed: { eye: 'closedHappy', mouth: 'wavy', brow: [0.07, -0.02], blush: 2, sweat: 1 },
  shout:       { eye: 'dot', mouth: 'shoutTeeth', brow: [-0.09, 0.06] },
};
export const EXPRESSIONS = Object.keys(FACE);
const FS = 256, faceCache = new Map();
// The state is rounded BEFORE painting and the cache key is built from the rounded state, so a cached face never
// depends on which frame happened to paint it first (frames stay a pure function of t, even on a fresh page).
const qn = (v, n, lo = -1) => Math.round(clamp(v, lo, 1) * n) / n;
function drawFace(s0) {
  const s = { expr: s0.expr, k: s0.k, blink: qn(s0.blink, 4, 0), lx: qn(s0.lx, 8), ly: qn(s0.ly, 8), mouth: qn(s0.mouth, 3, 0), skin: s0.skin };
  const key = [s.expr, s.k, s.blink, s.lx, s.ly, s.mouth, s.skin].join('|');
  if (faceCache.has(key)) return faceCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const ctx = c.getContext('2d'); ctx.scale(512 / FS, 512 / FS); paintFace(ctx, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
  faceCache.set(key, t);
  return t;
}
function paintFace(ctx, s) {
  const r = FACE[s.expr], ink = INK;
  ctx.save(); ctx.translate(FS / 2, FS / 2); ctx.scale(FS / 2, -FS / 2);
  ctx.scale(1.42 * s.k, 1.42 * s.k);                       // k > 1 when the head is small on screen: features grow
  const lx = clamp(s.lx * 0.6 + (r.look ? r.look[0] : 0), -1, 1), ly = clamp(s.ly * 0.6 + (r.look ? r.look[1] : 0), -1, 1);
  ctx.translate(lx * 0.03, -0.06 + ly * 0.02);             // the whole face drifts a little toward the look
  const blink = clamp(s.blink), ex = 0.165;
  ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (r.blush) for (const sx of [-1, 1]) {
    ctx.save(); ctx.translate(sx * 0.29, -0.13); ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.11);
    g.addColorStop(0, `rgba(244,120,120,${r.blush === 2 ? 0.75 : 0.45})`); g.addColorStop(1, 'rgba(244,120,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 0.11, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = ink;
  // eyes: tiny solid dots (no whites), or a closed/curved stroke for happy, squeeze, blink
  for (const sx of [-1, 1]) {
    ctx.save(); ctx.translate(sx * ex, 0);
    let kind = r.eye;
    const px = lx * 0.035, py = ly * 0.03;
    if (blink > 0.55 && (kind === 'dot' || kind === 'wide' || kind === 'halfLid')) kind = 'shut';
    ctx.lineWidth = 0.032;
    switch (kind) {
      case 'dot': case 'wide': {
        const big = kind === 'wide' ? 1.25 : 1;
        ctx.beginPath(); ctx.ellipse(px, py, 0.036 * big, 0.05 * big * (1 - blink * 0.8), 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fffcf4'; ctx.beginPath(); ctx.arc(px + 0.012, py + 0.018, 0.011, 0, TAU); ctx.fill(); ctx.fillStyle = ink;
        break;
      }
      case 'halfLid': { ctx.beginPath(); ctx.ellipse(px, py - 0.012, 0.038, 0.026, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(-0.06, 0.012); ctx.lineTo(0.06, 0.012); ctx.stroke(); break; }
      case 'closedHappy': { ctx.beginPath(); if (r.flip) { ctx.moveTo(-0.055, 0.02); ctx.quadraticCurveTo(0, -0.04, 0.055, 0.02); } else { ctx.moveTo(-0.055, -0.015); ctx.quadraticCurveTo(0, 0.06, 0.055, -0.015); } ctx.stroke(); break; }
      case 'squeeze': { ctx.beginPath(); ctx.moveTo(-sx * 0.05, 0.04); ctx.lineTo(sx * 0.04, 0); ctx.lineTo(-sx * 0.05, -0.04); ctx.stroke(); break; }
      case 'shut': { ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(-0.055, 0); ctx.quadraticCurveTo(0, -0.025, 0.055, 0); ctx.stroke(); break; }
    }
    ctx.restore();
  }
  // brows: short, thick, rounded strokes; they carry most of the emotion
  for (const sx of [-1, 1]) {
    const [bi, bo] = r.brow, tilt = (r.tilt || 0) * (sx === 1 ? 1 : 0);
    const y0 = 0.13 + ly * 0.015, ix = sx * 0.09, ox = sx * 0.24;
    ctx.lineWidth = 0.044;
    ctx.beginPath(); ctx.moveTo(ix, y0 + bi + tilt); ctx.quadraticCurveTo((ix + ox) / 2, y0 + (bi + bo) / 2 + tilt + 0.02, ox, y0 + bo + tilt); ctx.stroke();
  }
  // mouth: small, simple; a talk flap replaces closed mouths while s.mouth > 0.4
  ctx.save(); ctx.translate(lx * 0.025, -0.27); ctx.lineWidth = 0.03;
  const open = ['o', 'grinTeeth', 'laughTeethBig', 'shoutTeeth', 'wail'];
  const kind = s.mouth > 0.4 && !open.includes(r.mouth) ? 'talk' : r.mouth;
  const teeth = (x0, x1, y0, y1) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(x0, y1, x1 - x0, y0 - y1); ctx.fillStyle = ink; };
  const tongue = (y, rx, ry) => { ctx.fillStyle = '#ef6f74'; ctx.beginPath(); ctx.ellipse(0, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.fillStyle = ink; };
  const bigMouth = (w, top, depth) => { ctx.beginPath(); ctx.moveTo(-w, top); ctx.quadraticCurveTo(0, top + 0.015, w, top); ctx.quadraticCurveTo(w * 0.7, -depth, 0, -depth - 0.005); ctx.quadraticCurveTo(-w * 0.7, -depth, -w, top); ctx.closePath(); ctx.fill(); };
  switch (kind) {
    case 'line': ctx.beginPath(); ctx.moveTo(-0.055, 0.004); ctx.quadraticCurveTo(0, -0.014, 0.055, 0.004); ctx.stroke(); break;
    case 'set': ctx.beginPath(); ctx.moveTo(-0.06, -0.004); ctx.lineTo(0.06, 0.004); ctx.stroke(); break;
    case 'smile': ctx.beginPath(); ctx.moveTo(-0.07, 0.02); ctx.quadraticCurveTo(0, -0.06, 0.07, 0.02); ctx.stroke(); break;
    case 'frown': ctx.beginPath(); ctx.moveTo(-0.06, -0.022); ctx.quadraticCurveTo(0, 0.04, 0.06, -0.022); ctx.stroke(); break;
    case 'smirk': ctx.beginPath(); ctx.moveTo(-0.06, -0.004); ctx.quadraticCurveTo(0.02, -0.026, 0.07, 0.035); ctx.stroke(); break;
    case 'side': ctx.beginPath(); ctx.moveTo(-0.02, -0.004); ctx.lineTo(0.08, 0.01); ctx.stroke(); break;
    case 'wavy': ctx.beginPath(); ctx.moveTo(-0.075, 0); for (let i = 1; i <= 6; i++) ctx.lineTo(-0.075 + 0.025 * i, i % 2 ? 0.016 : -0.012); ctx.stroke(); break;
    case 'o': ctx.beginPath(); ctx.ellipse(0, -0.015, 0.034, 0.048, 0, 0, TAU); ctx.fill(); break;
    case 'talk': ctx.beginPath(); ctx.ellipse(0, -0.015, 0.045, 0.016 + s.mouth * 0.03, 0, 0, TAU); ctx.fill(); break;
    case 'grinTeeth': bigMouth(0.12, 0.03, 0.12); ctx.save(); ctx.clip(); teeth(-0.12, 0.12, 0.045, -0.012); tongue(-0.1, 0.05, 0.03); ctx.restore(); break;
    case 'laughTeethBig': bigMouth(0.14, 0.04, 0.2); ctx.save(); ctx.clip(); teeth(-0.14, 0.14, 0.06, 0.005); tongue(-0.19, 0.07, 0.05); ctx.restore(); break;
    case 'shoutTeeth': bigMouth(0.1, 0.03, 0.15); ctx.save(); ctx.clip(); teeth(-0.1, 0.1, 0.045, -0.005); tongue(-0.14, 0.05, 0.035); ctx.restore(); break;
    case 'wail': ctx.beginPath(); ctx.moveTo(-0.08, -0.03); ctx.quadraticCurveTo(0, 0.05, 0.08, -0.03); ctx.quadraticCurveTo(0, -0.13, -0.08, -0.03); ctx.fill(); break;
  }
  ctx.restore();
  // extras
  ctx.strokeStyle = ink;
  if (r.sweat) { ctx.fillStyle = '#8fd0f0'; ctx.lineWidth = 0.016; ctx.beginPath(); ctx.moveTo(0.4, 0.27); ctx.quadraticCurveTo(0.47, 0.13, 0.43, 0.11); ctx.quadraticCurveTo(0.37, 0.12, 0.4, 0.27); ctx.fill(); ctx.stroke(); }
  if (r.tearsCry) { ctx.fillStyle = '#8fd0f0'; ctx.lineWidth = 0.012; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 0.13, -0.03); ctx.quadraticCurveTo(sx * 0.16, -0.2, sx * 0.14, -0.4); ctx.lineTo(sx * 0.19, -0.4); ctx.quadraticCurveTo(sx * 0.2, -0.2, sx * 0.19, -0.03); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
  if (r.tearsLaugh) { ctx.fillStyle = '#8fd0f0'; ctx.lineWidth = 0.012; for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(sx * (0.27 + k * 0.07), 0.04 - k * 0.05, 0.022, 0.032, sx * 0.6, 0, TAU); ctx.fill(); ctx.stroke(); } }
  ctx.restore();
}

// The sticker head: an unlit flat colour with a very soft roll-off toward the rim (so it still reads as round),
// and the face canvas projected along uFaceDir. It ignores the scene light on purpose: the world is lit, the
// faces stay clean and readable in every shot.
function stickerHead(col) {
  const u = { uFaceMap: { value: null }, uFaceDir: { value: new THREE.Vector3(0, 0, 1) }, uFaceUp: { value: new THREE.Vector3(0, 1, 0) }, uFaceRight: { value: new THREE.Vector3(1, 0, 0) } };
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col) });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFaceN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFaceN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFaceN;\nuniform sampler2D uFaceMap;\nuniform vec3 uFaceDir, uFaceUp, uFaceRight;')
      .replace('#include <map_fragment>', /* glsl */`
        #include <map_fragment>
        {
          vec3 n = normalize(vFaceN);
          float f = dot(n, uFaceDir);
          diffuseColor.rgb *= mix(0.86, 1.0, smoothstep(-0.3, 0.75, f));
          vec4 fc = texture2D(uFaceMap, vec2(dot(n, uFaceRight), dot(n, uFaceUp)) * 0.4 + 0.5);
          fc.a *= smoothstep(0.05, 0.3, f);
          diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb, fc.a);
        }`);
  };
  m.customProgramCacheKey = () => 'roundfolk-face';
  return { mat: m, u };
}

// ---------------------------------------------------------------- painted cloth
function clothTex(base, o = {}) {
  return cachedTex(['cloth', base, o.stripe || '', o.buttons || '', o.knit ? 1 : 0].join('|'), 256, 256, (ctx, W, H, R) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    if (o.stripe) { ctx.fillStyle = o.stripe; for (let y = 0; y < H; y += 32) ctx.fillRect(0, y, W, 13); }
    if (o.knit) for (let y = 0; y < H; y += 6) { ctx.fillStyle = rgba(INK, 0.09); ctx.fillRect(0, y, W, 2); }
    for (let i = 0; i < 16; i++) {      // soft vertical folds
      const x = R() * W, w = 4 + R() * 10, g = ctx.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, rgba(INK, 0)); g.addColorStop(0.5, rgba(R() > 0.5 ? INK : '#ffffff', 0.07 + R() * 0.05)); g.addColorStop(1, rgba(INK, 0));
      ctx.fillStyle = g; ctx.fillRect(x - w, H * 0.3 + R() * H * 0.2, w * 2, H);
    }
    grime(ctx, W, H, R, 90, [INK, '#ffffff'], 1, 3, 0.05);
    if (o.buttons) for (const x0 of [0, W]) for (let y = 30; y < H * 0.75; y += 26) {   // front placket wraps at u = 0 / 1
      ctx.fillStyle = o.buttons; ctx.beginPath(); ctx.arc(x0 + (x0 ? -9 : 9), y, 5, 0, TAU); ctx.fill();
    }
  });
}

// ---------------------------------------------------------------- the rig
const HEAD_R = 0.33, HEAD_Y = 1.52, SH_Y = 1.07, SH_X = 0.185, HIP_Y = 0.56;
//              f (forward), tw (twist), a (raise sideways), e (elbow bend)
const POSE_LIB = {
  stand: [0.08, 0.0, 0.12, 0.22], point: [1.45, -0.25, 0.08, 0.05], wave: [0.25, 0.0, 2.45, 0.6],
  up: [0.1, 0.0, 2.5, 0.05], brace: [0.5, 0.0, 1.05, 0.55],
  shrug: [0.15, 0.95, 0.55, 1.55], hold: [0.9, -0.35, 0.05, 1.25], cheer: [0.2, 0.0, 2.4, 0.06], chin: [0.9, -0.85, 0.1, 2.5],
};
const SPH = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
let _contact = null;
function contactTex() {   // soft dark blob under the feet: keeps people on the ground even where the sun shadow is thin
  return _contact || (_contact = cachedTex('contact', 128, 128, (ctx, W, H) => {
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    g.addColorStop(0, 'rgba(30,32,48,0.55)'); g.addColorStop(0.6, 'rgba(30,32,48,0.22)'); g.addColorStop(1, 'rgba(30,32,48,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }, { clamp: true }));
}

export function person(o = {}) {
  const body = must(BODIES, o.body || 'adult', 'body');
  const hairS = must(HAIRS, o.hair?.style || 'short', 'hair');
  const hat = must(HATS, o.hat || 'none', 'hat');
  const of = { kind: 'shirt', top: '#e8e0d0', bottom: '#4a5a7a', ...o.outfit };
  must(['shirt', 'dress', 'coat'], of.kind, 'outfit kind');
  const R = rng(o.seed ?? 1);
  const skin = o.skin || '#f3dcc4';
  const headCol = o.headCol || '#ffffff';
  const hairCol = o.hair?.col || (body === 'elder' ? '#d8d4cc' : '#3a2a20');
  const scale = { child: 0.62, adult: 1.0, elder: 0.96, tall: 1.1, big: 1.02 }[body] * (o.height || 1);

  const g = new THREE.Group(); g.name = 'folk-' + body;
  const root = new THREE.Group(); root.scale.setScalar(scale); g.add(root);
  const bodyG = new THREE.Group(); bodyG.position.y = HIP_Y; root.add(bodyG);           // bob / lean pivot at the hips
  const torso = new THREE.Group(); torso.position.y = -HIP_Y; bodyG.add(torso);
  const skinMat = toon(skin), shoeMat = toon(o.shoes || '#3a2a24');
  const contact = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactTex(), transparent: true, depthWrite: false }), { parent: g, rot: [-Math.PI / 2, 0, 0], pos: [0, 0.006, 0], shadow: false, noOutline: true });
  contact.scale.setScalar(0.85 * scale); contact.renderOrder = 1;

  // legs
  const legMat = toon(of.kind === 'coat' ? mixHex(of.top, INK, 0.45) : of.kind === 'dress' ? skin : (of.legs || mixHex(of.bottom, INK, 0.25)));
  const legs = [];
  for (const s of [1, -1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.09, HIP_Y, 0); root.add(hip);
    mesh(new THREE.CapsuleGeometry(0.068, 0.36, 4, 10), legMat, { pos: [0, -0.26, 0], parent: hip });
    mesh(rbox(0.15, 0.1, 0.25, 0.045), shoeMat, { pos: [0, -0.51, 0.05], parent: hip });
    legs.push(hip);
  }
  // costume (lathe profiles: [radius, y] bottom to top, squashed front-to-back)
  const segs = 20;
  if (of.kind === 'coat') {
    mesh(lathe([[0.32, 0.28], [0.3, 0.36], [0.24, 0.52], [0.19, 0.68], [0.2, 0.74], [0.23, 0.9], [0.235, 1.0], [0.2, 1.08], [0.13, 1.14], [0.085, 1.17]], segs), toon('#ffffff', { map: clothTex(of.top, { buttons: of.buttons }) }), { parent: torso }).scale.z = 0.84;
  } else if (of.kind === 'dress') {
    mesh(lathe([[0.34, 0.12], [0.31, 0.26], [0.24, 0.56], [0.195, 0.7], [0.21, 0.86], [0.21, 1.0], [0.16, 1.1], [0.085, 1.17]], segs), toon('#ffffff', { map: clothTex(of.top, { stripe: of.stripe }) }), { parent: torso }).scale.z = 0.86;
    mesh(new THREE.TorusGeometry(0.335, 0.025, 6, segs), toon(of.bottom), { parent: torso, pos: [0, 0.13, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.86, 1] });
  } else {
    mesh(lathe([[0.2, 0.6], [0.21, 0.75], [0.22, 0.9], [0.21, 1.0], [0.16, 1.1], [0.085, 1.17]], segs), toon('#ffffff', { map: clothTex(of.top, { stripe: of.stripe }) }), { parent: torso }).scale.z = 0.86;
    mesh(lathe([[0.001, 0.36], [0.19, 0.36], [0.215, 0.42], [0.222, 0.55], [0.212, 0.64]], segs), toon('#ffffff', { map: clothTex(of.bottom) }), { parent: torso }).scale.z = 0.84;
  }
  if (of.belt) mesh(new THREE.TorusGeometry(0.205, 0.028, 6, segs), toon(of.belt), { parent: torso, pos: [0, 0.66, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.86, 1] });
  if (body === 'big') torso.scale.set(1.15, 1, 1.1);

  // arms: shoulder ball, upper tube, elbow, forearm tube, round mitten hand
  const sleeveMat = toon('#ffffff', { map: clothTex(of.top, { stripe: of.kind === 'shirt' ? of.stripe : null }) });
  const arms = [];
  for (const s of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(s * SH_X * (body === 'big' ? 1.2 : 1), SH_Y - HIP_Y, 0); sh.rotation.order = 'ZYX'; bodyG.add(sh);
    mesh(SPH(0.08, 12, 9), sleeveMat, { parent: sh });
    mesh(new THREE.CapsuleGeometry(0.066, 0.22, 4, 10), sleeveMat, { pos: [0, -0.15, 0], parent: sh });
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    mesh(new THREE.CapsuleGeometry(0.06, 0.19, 4, 10), of.bare ? skinMat : sleeveMat, { pos: [0, -0.13, 0], parent: el });
    const hand = mesh(SPH(0.072, 12, 10), skinMat, { pos: [0, -0.31, 0], parent: el, scale: [0.95, 1.1, 0.85] });
    arms.push({ s, sh, el, hand });
  }

  // head: neck, sticker head, hair, hat
  const headG = new THREE.Group(); headG.position.y = HEAD_Y - HIP_Y; bodyG.add(headG);
  if (body === 'child') { headG.scale.setScalar(1.34); headG.position.y += 0.08; }
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10), skinMat, { pos: [0, -HEAD_R + 0.02, 0], parent: headG });
  const sticker = stickerHead(headCol);
  const head = mesh(SPH(HEAD_R, 40, 28), sticker.mat, { parent: headG, outlineW: 0.1, shadow: true, receive: false });
  const hairG = new THREE.Group(); headG.add(hairG);               // turns with the face so it never slides over it
  const hairMat = toon(hairCol);
  if (hairS !== 'bald') {
    mesh(SPH(HEAD_R * 1.04, 24, 16), hairMat, { pos: [0, 0.08, -0.07], parent: hairG, outlineW: 0.04 });
    if (hairS === 'long') mesh(SPH(HEAD_R * 0.9, 18, 12), hairMat, { pos: [0, -0.2, -0.13], parent: hairG, scale: [1.05, 0.95, 0.7], outlineW: 0.04 });
    if (hairS === 'bun') mesh(SPH(0.13, 12, 10), hairMat, { pos: [0, 0.36, -0.12], parent: hairG, outlineW: 0.04 });
    if (hairS === 'curly') for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; mesh(SPH(0.09, 8, 6), hairMat, { pos: [Math.cos(a) * 0.3, 0.1 + Math.sin(a) * 0.12, -0.12 + Math.sin(a) * 0.05], parent: hairG, outlineW: 0.03 }); }
  } else mesh(SPH(HEAD_R * 0.6, 12, 8), hairMat, { pos: [0, -0.06, -0.24], parent: hairG, scale: [1.3, 0.6, 0.7], outlineW: 0.03 });   // a fringe of hair round the back
  const hatG = new THREE.Group(); hairG.add(hatG); hatG.scale.setScalar(HEAD_R / 0.3);
  const hc = o.hatCol || '#d04a3a';
  if (hat === 'beanie') {
    const m = toon('#ffffff', { map: clothTex(hc, { knit: true }) });
    mesh(lathe([[0.31, 0], [0.32, 0.08], [0.28, 0.2], [0.16, 0.3], [0.001, 0.33]], 20), m, { parent: hatG, pos: [0, 0.08, -0.02], rot: [-0.15, 0, 0] });
    mesh(new THREE.TorusGeometry(0.31, 0.05, 8, 22), toon(mixHex(hc, '#ffffff', 0.25)), { parent: hatG, pos: [0, 0.1, -0.02], rot: [Math.PI / 2 - 0.15, 0, 0] });
    mesh(SPH(0.08, 10, 8), toon(mixHex(hc, '#ffffff', 0.5)), { parent: hatG, pos: [0, 0.42, -0.07] });
  } else if (hat === 'cap') {
    mesh(lathe([[0.3, 0], [0.31, 0.1], [0.27, 0.2], [0.001, 0.25]], 20), toon(hc), { parent: hatG, pos: [0, 0.12, -0.02], rot: [-0.12, 0, 0] });
    mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.025, 20, 1, false, -0.9, 1.8), toon(mixHex(hc, INK, 0.2)), { parent: hatG, pos: [0, 0.13, 0.1], rot: [0.2, 0, 0] });
  } else if (hat === 'sunhat') {
    const brim = mesh(lathe([[0.001, 0], [0.62, -0.06], [0.66, -0.08], [0.62, -0.05], [0.001, 0.03]], 28), toon(hc), { parent: hatG, pos: [0, 0.2, -0.02], rot: [-0.12, 0, 0] });
    mesh(lathe([[0.27, 0], [0.27, 0.12], [0.22, 0.2], [0.001, 0.22]], 20), toon(hc), { parent: brim });
    mesh(new THREE.TorusGeometry(0.272, 0.03, 6, 20), toon(o.hatBand || '#e0503a'), { parent: brim, pos: [0, 0.04, 0], rot: [Math.PI / 2, 0, 0] });
  }

  // ---------------------------------------------------------------- animation (pure function of t)
  const ph = R() * 50;
  const a2 = { pose: 'stand', arms: null, poseL: null, expr: 'neutral', look: [0, 0], mouth: 0, blink: null, lean: 0, turn: 0, tilt: 0, nod: 0, speed: 1, hop: 0, poseK: 1 };
  const setArm = (arm, P) => { arm.sh.rotation.set(-P[0], P[1] * arm.s, arm.s * P[2]); arm.el.rotation.x = -P[3]; };
  const mixP = (A, B, k) => A.map((v, i) => lerp(v, B[i], k));
  let faceK = 1, faceState = null;
  const update = (t) => {
    must(POSES, a2.pose, 'pose'); must(EXPRESSIONS, a2.expr, 'expression');
    const moving = a2.pose === 'walk' || a2.pose === 'run', run = a2.pose === 'run';
    let bob, lean = a2.lean + (body === 'elder' ? 0.1 : 0), swayZ = noise1(t * 0.7, ph) * 0.03;
    let armL, armR, legA = 0;
    if (moving) {
      const p = (t * (run ? 2.6 : 1.7) * a2.speed + ph) * TAU, amp = run ? 0.85 : 0.45;
      legA = Math.sin(p) * amp;
      bob = Math.abs(Math.cos(p)) * (run ? 0.09 : 0.04);
      lean += run ? 0.22 : 0.05; swayZ += Math.sin(p) * (run ? 0.06 : 0.03);
      const sw = Math.sin(p) * (run ? 0.9 : 0.45);
      armL = [-sw, 0, 0.15, run ? 1.5 : 0.3]; armR = [sw, 0, 0.15, run ? 1.5 : 0.3];
    } else {
      bob = Math.sin(t * 2.2 + ph) * 0.008;
      const w = noise1(t * 0.9, ph + 3) * 0.05;
      armL = [0.08 + w, 0, 0.12, 0.22 + w]; armR = [0.08 - w, 0, 0.12, 0.22 - w];
    }
    const armPose = a2.arms ? must(POSES, a2.arms, 'pose') : moving ? null : a2.pose;
    if (armPose && POSE_LIB[armPose]) {
      const P = POSE_LIB[armPose], PL = a2.poseL ? POSE_LIB[must(POSES, a2.poseL, 'pose')] || POSE_LIB.stand : P;
      armR = mixP(armR, P, a2.poseK); armL = mixP(armL, PL, a2.poseK);
      if (armPose === 'wave') { const w = Math.sin(t * 9 + ph); armR = [armR[0], armR[1], armR[2] + w * 0.25, armR[3] + w * 0.35]; }
      if (armPose === 'up' || armPose === 'cheer') { const j = Math.sin(t * 7 + ph) * 0.12; armR[2] += j; armL[2] -= j; if (armPose === 'cheer') bob += Math.abs(Math.sin(t * 5 + ph)) * 0.06; }
    }
    setArm(arms[0], armL); setArm(arms[1], armR);
    legs[0].rotation.x = legA; legs[1].rotation.x = -legA;
    bodyG.position.y = HIP_Y + bob;
    bodyG.rotation.set(lean, 0, swayZ);
    root.position.y = a2.hop;
    contact.scale.setScalar(0.85 * scale * (1 - clamp(a2.hop / 0.6) * 0.45));
    contact.material.opacity = 1 - clamp(a2.hop / 0.6) * 0.5;
    headG.rotation.set(-lean * 0.5 + a2.nod + noise1(t * 1.1, ph + 7) * 0.04, a2.turn, a2.tilt + noise1(t * 0.8, ph + 9) * 0.05);
    // blink (~0.12 s every 2.2-4 s) and eye darts (about twice a second), unless the film sets them
    let blink = a2.blink;
    if (blink == null) { const period = 2.2 + (ph % 1.8), ft = (t + ph) % period; blink = ft < 0.06 ? ft / 0.06 : ft < 0.12 ? 1 - (ft - 0.06) / 0.06 : 0; }
    const st = Math.floor(t * 2.2 + ph * 3), hh = Math.sin(st * 91.7 + ph * 13.1) * 43758.5;
    const dx = ((hh - Math.floor(hh)) - 0.5) * 0.34, dy = Math.sin(st * 37.3 + ph) * 0.08;
    faceState = { expr: a2.expr, blink, lx: a2.look[0] + dx, ly: a2.look[1] + dy, mouth: a2.mouth, skin: headCol };
    sticker.u.uFaceMap.value = drawFace({ ...faceState, k: faceK });
  };
  // aim the decal between the head's forward and the camera, and grow the features when the head is small
  const _hp = new THREE.Vector3(), _cp = new THREE.Vector3(), _f = new THREE.Vector3(), _u = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  const faceTo = (camera) => {
    head.updateWorldMatrix(true, false);
    head.matrixWorld.decompose(_hp, _q, _s);
    camera.getWorldPosition(_cp);
    const dist = Math.max(0.05, _hp.distanceTo(_cp));
    const toCam = _cp.sub(_hp).normalize();
    _f.set(0, 0, 1).applyQuaternion(_q); _u.set(0, 1, 0).applyQuaternion(_q);
    _d.copy(_f).addScaledVector(toCam, Math.max(0, _f.dot(toCam)) * 1.6 + 0.8).normalize();   // a profile still shows a 3/4 face
    _r.crossVectors(_u, _d).normalize(); _u.crossVectors(_d, _r).normalize();
    sticker.u.uFaceDir.value.copy(_d); sticker.u.uFaceUp.value.copy(_u); sticker.u.uFaceRight.value.copy(_r);
    const dl = _d.clone().applyQuaternion(_q.clone().invert());
    hairG.rotation.y = Math.atan2(dl.x, dl.z);
    const h = (HEAD_R * _s.x) / (dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));   // head radius / half frame
    const k = Math.round(clamp(Math.sqrt(0.12 / Math.max(h, 1e-3)), 1, 1.8) * 5) / 5;
    if (k !== faceK) { faceK = k; if (faceState) sticker.u.uFaceMap.value = drawFace({ ...faceState, k }); }
  };
  g.userData = { isFolk: true, act: a2, update, faceTo, rig: { root, body: bodyG, torso, legs, arms, headG, head }, scale };
  update(0);
  return g;
}

// pose + face in one call; every field not given goes back to its default
export function act(f, o, t) {
  Object.assign(f.userData.act, { pose: 'stand', arms: null, poseL: null, expr: 'neutral', look: [0, 0], mouth: 0, blink: null, lean: 0, turn: 0, tilt: 0, nod: 0, speed: 1, hop: 0, poseK: 1 }, o);
  f.userData.update(t);
  return f;
}
export function faceAll(root, camera) { root.traverse((o) => { if (o.userData.isFolk && o.visible) o.userData.faceTo(camera); }); }
// world position of a hand (0 = left, 1 = right) or the head, after act()
export function handPos(f, i, out = new THREE.Vector3()) { f.userData.rig.arms[i].hand.getWorldPosition(out); return out; }
export function headPos(f, out = new THREE.Vector3()) { f.userData.rig.head.getWorldPosition(out); return out; }
