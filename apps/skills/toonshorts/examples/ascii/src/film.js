'use strict';
// ASCII / terminal art, 4 s: the whole picture is a grid of monospace glyphs on a dark terminal.
// A sunset sea with a sailing ship; a paper plane made of characters flies over it.
const W = 1080, H = 1920, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const h2 = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const n1 = (x, sd) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h2(i, sd), h2(i + 1, sd), u); };
const n2 = (x, y, sd = 0) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h2(i + sd * 13.1, j), h2(i + 1 + sd * 13.1, j), u), lerp(h2(i + sd * 13.1, j + 1), h2(i + 1 + sd * 13.1, j + 1), u), v);
};
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function grad(stops, t) {
  t = clamp(t);
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix3(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops[stops.length - 1][1];
}

// ---- grid
const CW = 24, CH = 36, COLS = 45, ROWS = 54;          // 45 x 54 cells, 24x36 px
const FONT = 'bold 34px Menlo, Monaco, "Courier New", monospace';
const RAMP = ' .:-=+*#%@';
const SCENE_TOP = 2, SCENE_BOT = 48;                    // scene rows [2, 48); prompt area below
const HZ = 15 * CH;                                     // horizon y (540)... set below
const N = COLS * ROWS;
const GC = new Array(N), GR = new Float32Array(N), GG = new Float32Array(N), GB = new Float32Array(N);
function put(c, r, ch, rgb) {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
  const i = r * COLS + c; GC[i] = ch; GR[i] = rgb[0]; GG[i] = rgb[1]; GB[i] = rgb[2];
}
const rampCh = (b) => RAMP[clamp(Math.floor(b * RAMP.length), 0, RAMP.length - 1)];

// ---- the plane path (pixels), exact at both ends
function planeAt(t) {
  const x = -140 + 340 * t + (120 / PI) * Math.sin(PI * t / 2);
  const s = Math.sin(PI * t / 4);
  const y = 1000 - 120 * s * s - 16 * s * s * Math.sin(TAU * t * 0.75);
  return [x, y];
}
function planeRot(t) { const a = planeAt(t - 0.01), b = planeAt(t + 0.01); return Math.atan2(b[1] - a[1], b[0] - a[0]); }

// ---- scene layout (pixels)
const HOR = 774;                    // horizon line (row 21.5)
const SEA_BOT = SCENE_BOT * CH;     // 1728
const SUN = { x: 760, y: 590, r: 205 };
const SHIP = { x: 330, y: 1428 };   // waterline centre
const SSX = 1.32, SSY = 1.14;       // ship scale (local polygons are drawn small)
const PAL = {
  skyTop: [34, 30, 92], skyMid: [150, 54, 150], skyLow: [235, 70, 90], skyHor: [255, 120, 70],
  seaFar: [70, 90, 190], seaMid: [30, 110, 220], seaNear: [20, 70, 170], cyan: [80, 225, 255], foam: [215, 250, 255],
  sunHi: [255, 244, 140], sunLo: [255, 150, 50], white: [250, 250, 240], yellow: [255, 226, 70],
  hull: [210, 120, 60], hullD: [150, 80, 45], sail: [250, 238, 205], sailS: [190, 170, 150], mast: [220, 180, 120], flag: [255, 60, 80],
  cloud: [255, 160, 190], cloudLit: [255, 205, 150], gull: [235, 240, 255], prompt: [90, 255, 140], dim: [110, 120, 135],
};

// ---- polygon helpers for the ship (local coords, rotated by roll)
function inPoly(P, x, y) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
  }
  return c;
}
const HULL = [[-250, -70], [-215, -72], [-200, -52], [215, -52], [262, -96], [276, -92], [220, 10], [190, 34], [-180, 34], [-226, -10]];
const SAIL_A = []; const SAIL_B = []; const JIB = [];
(function buildSails() {
  // main sail on mast A (u=-70), bellied to the left by the wind
  for (let i = 0; i <= 12; i++) { const k = i / 12; SAIL_A.push([-74 - 150 * Math.sin(PI * k) * 0.55 - 70 * k, -322 + 252 * k]); }
  SAIL_A.push([-74, -70]);
  for (let i = 0; i <= 12; i++) { const k = i / 12; SAIL_B.push([84 - 120 * Math.sin(PI * k) * 0.5 - 50 * k, -270 + 200 * k]); }
  SAIL_B.push([84, -70]);
  JIB.push([96, -262], [250, -96], [104, -80]);
})();

function shipField(t) {
  const bob = 9 * Math.sin(TAU * t * 0.55) + 4 * Math.sin(TAU * t * 1.3 + 1);
  const roll = 0.035 * Math.sin(TAU * t * 0.45 + 0.6);
  return { x: SHIP.x, y: SHIP.y + bob, c: Math.cos(roll), s: Math.sin(roll) };
}
// flag angle: points left in the wind, whips round to follow the plane, flutters
function flagDir(t) {
  const swing = smooth(0.95, 1.45, t);
  const over = Math.sin(clamp((t - 1.45) / 0.6) * PI) * 0.35 * (t > 1.45 ? 1 : 0);
  return lerp(PI, 0, swing) - over * (t > 1.45 ? 1 : 0) + 0.12 * Math.sin(t * 13);
}
// returns {ch, rgb} for a ship sample at pixel (x,y) or null
function shipSample(S, x, y, t) {
  const dx = x - S.x, dy = y - S.y, u = (dx * S.c + dy * S.s) / SSX, v = (-dx * S.s + dy * S.c) / SSY;
  if (v < -420 || v > 40 || u < -290 || u > 290) return null;
  // flag on mast A top
  const fa = flagDir(t), fu = u + 70, fv = v + 352;
  {
    const ca = Math.cos(fa), sa = Math.sin(fa);
    const along = fu * ca + fv * sa, across = -fu * sa + fv * ca;
    const len = 96, wav = 8 * Math.sin(along * 0.08 - t * 16);
    if (along > 0 && along < len && Math.abs(across - wav * (along / len)) < 26 * (1 - along / len) + 4) return { ch: Math.cos(fa) > 0 ? '>' : '<', rgb: PAL.flag, k: 1 };
  }
  if (inPoly(HULL, u, v)) {
    if (v > -42 && v < -18 && u > -170 && u < 170) { const hole = Math.abs(((u + 1000) % 64) - 32) < 10; return hole ? { ch: 'o', rgb: PAL.yellow, k: 1 } : { ch: '=', rgb: PAL.hull, k: 1 }; }
    if (v < -46) return { ch: '_', rgb: PAL.mast, k: 1 };
    return { ch: v > 10 ? '%' : '#', rgb: v > 10 ? PAL.hullD : PAL.hull, k: 1 };
  }
  // masts
  if (Math.abs(u + 70) < 7 && v > -350 && v < -60) return { ch: '|', rgb: PAL.mast, k: 1 };
  if (Math.abs(u - 90) < 7 && v > -280 && v < -60) return { ch: '|', rgb: PAL.mast, k: 1 };
  const flut = Math.sin(t * 9 + v * 0.04) * 0.08;
  if (inPoly(SAIL_A, u, v)) { const sh = clamp((-74 - u) / 160 + flut); return { ch: RAMP[clamp(Math.round(6 + sh * 3), 0, 9)], rgb: mix3(PAL.sail, PAL.sailS, sh * 0.6), k: 1 }; }
  if (inPoly(SAIL_B, u, v)) { const sh = clamp((84 - u) / 120 + flut); return { ch: RAMP[clamp(Math.round(6 + sh * 3), 0, 9)], rgb: mix3(PAL.sail, PAL.sailS, sh * 0.6), k: 1 }; }
  if (inPoly(JIB, u, v)) return { ch: '/', rgb: PAL.sailS, k: 1 };
  return null;
}

// ---- background field for one cell (sky, sun, clouds, sea)
function skyCell(x, y, t, c, r) {
  const v = clamp((y - SCENE_TOP * CH) / (HOR - SCENE_TOP * CH));
  let rgb = grad([[0, PAL.skyTop], [0.55, PAL.skyMid], [0.85, PAL.skyLow], [1, PAL.skyHor]], v);
  // horizontal sunset streaks
  const streak = n2(x / 210 + t * 0.08, y / 46, 3);
  let b = 0.1 + 0.36 * Math.pow(v, 1.6) + 0.16 * smooth(0.55, 0.9, streak) * smooth(0.25, 0.6, v);
  // sun disc + halo
  const ds = Math.hypot(x - SUN.x, (y - SUN.y) * 1.0);
  if (ds < SUN.r + 6) {
    const k = (y - (SUN.y - SUN.r)) / (2 * SUN.r);
    // two thin retro gaps low in the disc
    if (k > 0.72 && (r + Math.floor(t * 2.5)) % 3 === 0) return { ch: '-', rgb: PAL.sunLo, b: 0.45 };
    rgb = mix3(PAL.sunHi, PAL.sunLo, Math.pow(clamp(k), 1.3));
    if (ds > SUN.r - 26) {
      // round the edge with shaped glyphs
      const ax = (x - SUN.x) / ds, ay = (y - SUN.y) / ds;
      const ch = ay < -0.75 ? (ds > SUN.r - 8 ? '.' : '_') : ay > 0.75 ? '\'' : ax < 0 ? (ay < -0.3 ? '/' : ay > 0.3 ? '\\' : '(') : (ay < -0.3 ? '\\' : ay > 0.3 ? '/' : ')');
      return { ch, rgb, b: 1 };
    }
    return { ch: h2(c, r) > 0.45 ? '@' : '%', rgb, b: 1 };
  }
  const halo = Math.exp(-Math.pow((ds - SUN.r) / 110, 2));
  b = b * (1 - 0.55 * halo);
  // clouds (soft blobs), drifting
  const cl = cloudDensity(x, y, t);
  if (cl > 0.05) {
    b = Math.max(b, 0.25 + 0.5 * cl);
    rgb = mix3(PAL.cloud, PAL.cloudLit, clamp((y - 440) / 300));
  }
  // stars in the upper sky
  if (v < 0.45 && cl < 0.05 && h2(c * 3.1, r * 7.7) > 0.93) {
    const tw = 0.5 + 0.5 * Math.sin(t * 5 + c * 1.7 + r);
    return { ch: tw > 0.6 ? '+' : '.', rgb: mix3([170, 170, 230], PAL.white, tw), b: 0.5 };
  }
  return { ch: rampCh(b), rgb, b };
}
const CLOUDS = [
  { x: 210, y: 540, s: 1.15, v: 14 }, { x: 560, y: 470, s: 0.8, v: -9 }, { x: 980, y: 520, s: 1.0, v: 11 }, { x: 420, y: 680, s: 0.7, v: 8 },
];
function cloudDensity(x, y, t) {
  let d = 0;
  for (let i = 0; i < CLOUDS.length; i++) {
    const C = CLOUDS[i], cx = C.x + C.v * t, s = C.s;
    const blobs = [[0, 0, 110], [-110, 18, 70], [105, 14, 80], [-40, -40, 70], [55, -30, 62]];
    for (const bl of blobs) {
      const dx = (x - cx - bl[0] * s) / (bl[2] * s * 1.3), dy = (y - C.y - bl[1] * s) / (bl[2] * s * 0.62);
      d += Math.exp(-(dx * dx + dy * dy) * 2.2);
    }
  }
  return clamp((d - 0.35) * 1.2);
}
function seaCell(x, y, t, c, r, P) {
  const L = SEA_BOT - HOR, d = clamp((y - HOR) / L);
  const sp = 46 + 170 * d;                                    // crest spacing grows toward the viewer
  const ph0 = (L / 170) * Math.log((46 + 170 * d) / 46);       // integral of 1/spacing
  const sx = x / (70 + 260 * d);
  const ph = ph0 + 0.22 * Math.sin(sx + t * 1.1) + 0.12 * Math.sin(sx * 2.3 - t * 1.7 + 2) - t * 0.55;
  const f = ph - Math.floor(ph);                               // 0..1 inside one wave
  const brk = n2(sx * 1.4 + Math.floor(ph) * 3.7, t * 0.4, 5); // crests break into pieces
  const crest = Math.pow(clamp(1 - Math.abs(f - 0.8) / 0.17), 1.4) * (0.35 + 0.65 * smooth(0.2, 0.45, brk));
  const face = smooth(0.35, 0.8, f) * (1 - smooth(0.82, 0.95, f));
  const chop = Math.sin(x / 37 + y / 23 + t * 2.1) * 0.5 + Math.sin(x / 23 - y / 41 - t * 1.6) * 0.5;
  let b = 0.24 + 0.24 * face + 0.6 * crest + 0.07 * chop + 0.08 * (1 - d);
  let rgb = grad([[0, PAL.seaFar], [0.35, PAL.seaMid], [1, PAL.seaNear]], d);
  rgb = mix3(rgb, PAL.cyan, clamp(crest * 1.1 + face * 0.25));
  if (crest > 0.75 && d > 0.15) rgb = mix3(rgb, PAL.foam, (crest - 0.75) * 3);
  // warm sky tint near the horizon
  rgb = mix3(rgb, PAL.skyLow, 0.35 * Math.pow(1 - d, 6));
  // sun reflection column
  const halfW = 34 + 230 * d;
  const rx = Math.abs(x - SUN.x) / halfW;
  if (rx < 1) {
    const tq = Math.floor(t * 10);
    const spk = h2(c * 1.3 + tq * 0.71, r * 2.1) * (1 - rx * rx) * (0.55 + 0.45 * crest + 0.3 * (0.5 + 0.5 * chop));
    if (spk > 0.38) { const k = clamp((spk - 0.38) * 2.2); return { ch: k > 0.6 ? '=' : (k > 0.3 ? '-' : '~'), rgb: mix3(PAL.sunLo, PAL.sunHi, k), b: 0.6 + 0.4 * k }; }
  }
  // plane wake: rings spreading on the water from where the plane passed
  let wake = 0;
  for (let k = 0; k < P.rings.length; k++) {
    const R = P.rings[k];
    const dd = Math.hypot((x - R.x) / 1.0, (y - R.y) / 0.32), rr = R.age * 260;
    wake += Math.exp(-Math.pow((dd - rr) / 26, 2)) * Math.exp(-R.age * 1.6) * (0.7 + 0.3 * chop);
  }
  // glow band straight under the plane
  const under = Math.exp(-Math.pow((x - P.x + 40) / 170, 2)) * Math.exp(-Math.pow((y - P.y - 130) / 60, 2));
  wake += under * 0.9;
  if (wake > 0.04) {
    b = clamp(b + wake * 0.6);
    rgb = mix3(rgb, PAL.foam, clamp(wake * 0.9));
    if (wake > 0.3) return { ch: h2(c, r + Math.floor(t * 15)) > 0.5 ? '~' : '=', rgb: mix3(PAL.cyan, PAL.foam, clamp(wake)), b };
    return { ch: wake > 0.15 ? '-' : rampCh(b), rgb, b };
  }
  return { ch: rampCh(b), rgb, b };
}

// ---- plane sprite (12 x 4 cells), centre = col 6, row 2
const PLANE = [
  '   ._        ',
  '   |`-._     ',
  '   >=====##> ',
  '   |.-\'‾     ',
];
const PLANE_RAW = [
  '__          ',
  '\\`--.__     ',
  ' >===##===-->',
  '/.__.--\'    ',
  '‾‾          ',
];
function planeSpriteColor(ch, k) {
  if (ch === '>' && k > 8) return PAL.yellow;
  if (ch === '=' || ch === '-') return [255, 255, 255];
  if (ch === '#') return [255, 245, 170];
  return PAL.white;
}

// ---- gulls
const GULLS = [[300, 640, 0], [392, 690, 1.3], [230, 720, 2.1], [130, 470, 0.7], [960, 880, 1.9]];

// ---- canvases
const V = document.getElementById('c').getContext('2d');
const txt = document.createElement('canvas'); txt.width = W; txt.height = H;
const T = txt.getContext('2d');
const PROMPT = 'guest@sea:~$ ', CMD = './fly --paper-plane';

function frame(t) {
  const [px, py] = planeAt(t);
  // wake rings from where the plane was
  const rings = [];
  for (let k = 0; k < 6; k++) {
    const tp = Math.floor(t / 0.22 - k) * 0.22; if (tp < 0) continue;
    const age = t - tp; if (age > 1.4) continue;
    const q = planeAt(tp); rings.push({ x: q[0], y: q[1] + 150, age });
  }
  const P = { x: px, y: py, rings };
  const S = shipField(t);
  // 1. field
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = (c + 0.5) * CW, y = (r + 0.5) * CH;
    let cell;
    if (r < SCENE_TOP || r >= SCENE_BOT) { put(c, r, ' ', PAL.dim); continue; }
    if (y < HOR) cell = skyCell(x, y, t, c, r); else cell = seaCell(x, y, t, c, r, P);
    const s = shipSample(S, x, y, t);
    if (s) { put(c, r, s.ch, s.rgb); continue; }
    const k = 0.42 + 0.58 * clamp(cell.b);
    put(c, r, cell.ch, [cell.rgb[0] * k, cell.rgb[1] * k, cell.rgb[2] * k]);
  }
  // 2. ship reflection/wash: foam chars along the waterline
  for (let c = 0; c < 30; c++) {
    const x = (c + 0.5) * CW, r = Math.floor((S.y + 56) / CH);
    if (Math.abs(x - S.x) < 300 && h2(c, Math.floor(t * 8)) > 0.35) put(c, r, h2(c + 3, Math.floor(t * 8)) > 0.5 ? '~' : '-', PAL.foam);
  }
  // 3. gulls: flap, then scatter when the plane comes close
  for (let i = 0; i < GULLS.length; i++) {
    const g = GULLS[i];
    const tNear = clamp((g[0] + 140) / 400 - 0.25, 0, 4);
    const fly = smooth(tNear - 0.2, tNear + 0.4, t) * (t - tNear + 0.2);
    const gx = g[0] + 12 * Math.sin(t * 1.3 + g[2]) + Math.max(0, fly) * 130, gy = g[1] + 6 * Math.sin(t * 2 + g[2]) - Math.max(0, fly) * 170;
    const flap = Math.floor(t * (6 + 6 * clamp(fly)) + g[2] * 3) % 2;
    const c = Math.round(gx / CW), r = Math.round(gy / CH);
    if (r < SCENE_TOP + 1) continue;
    put(c - 1, r, flap ? '\\' : '-', PAL.gull); put(c, r, 'v', PAL.gull); put(c + 1, r, flap ? '/' : '-', PAL.gull);
  }
  // 4. trail of characters behind the plane
  for (let k = 1; k <= 22; k++) {
    const tt = t - k * 0.035; if (tt < -0.6) break;
    const q = planeAt(tt), c = Math.round((q[0] - 6 * CW) / CW) - 1, r = Math.round(q[1] / CH - 0.5) + ((k % 3) - 1) * 0;
    const age = k / 22, ch = age < 0.3 ? '~' : age < 0.65 ? '-' : '.';
    const a = 1 - age;
    put(c, r, ch, [255 * a + 60 * (1 - a), 240 * a + 90 * (1 - a), 200 * a + 140 * (1 - a)]);
  }
  // 5. the plane: halo of darkened cells, then the bright sprite snapped to cells
  const pc = Math.round(px / CW - 0.5) - 6, pr = Math.round(py / CH - 0.5) - 2;  // sprite centre = col 6, row 2
  for (let r = -1; r <= PLANE_RAW.length; r++) for (let c = -1; c <= 13; c++) {
    const i = (pr + r) * COLS + (pc + c); if (pc + c < 0 || pc + c >= COLS || pr + r < 0 || pr + r >= ROWS) continue;
    GR[i] *= 0.3; GG[i] *= 0.3; GB[i] *= 0.3;
  }
  for (let r = 0; r < PLANE_RAW.length; r++) for (let k = 0; k < 13; k++) {
    const ch = PLANE_RAW[r][k]; if (!ch || ch === ' ') continue;
    put(pc + k, pr + r, ch, planeSpriteColor(ch, k));
  }
  // 6. prompt line
  const typed = CMD.slice(0, clamp(Math.floor((t - 0.2) * 15), 0, CMD.length));
  const line = PROMPT + typed;
  const pRow = SCENE_BOT + 2;
  for (let k = 0; k < line.length; k++) put(1 + k, pRow, line[k], k < PROMPT.length ? PAL.prompt : PAL.white);
  const blink = (typed.length < CMD.length) || (Math.floor(t * 2.4) % 2 === 0);
  if (blink) put(1 + line.length, pRow, '█', PAL.prompt);
  // previous output line (dim)
  const prev = '[ok] ship.ascii  sea.ascii  sun.ascii';
  for (let k = 0; k < prev.length; k++) put(1 + k, pRow - 1, prev[k], PAL.dim);

  // ---- draw glyphs
  T.setTransform(1, 0, 0, 1, 0, 0);
  T.clearRect(0, 0, W, H);
  T.font = FONT; T.textAlign = 'center'; T.textBaseline = 'middle';
  let last = '';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c, ch = GC[i]; if (!ch || ch === ' ') continue;
    const st = `rgb(${GR[i] | 0},${GG[i] | 0},${GB[i] | 0})`;
    if (st !== last) { T.fillStyle = st; last = st; }
    T.fillText(ch, (c + 0.5) * CW, (r + 0.5) * CH + 1);
  }
  // ---- compose: bg, glow, sharp glyphs, frame, scanlines
  V.setTransform(1, 0, 0, 1, 0, 0);
  V.globalCompositeOperation = 'source-over'; V.globalAlpha = 1; V.filter = 'none';
  const bg = V.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#07060f'); bg.addColorStop(0.45, '#0b0814'); bg.addColorStop(1, '#03070d');
  V.fillStyle = bg; V.fillRect(0, 0, W, H);
  V.globalCompositeOperation = 'lighter';
  V.filter = 'blur(14px)'; V.globalAlpha = 0.75; V.drawImage(txt, 0, 0);
  V.filter = 'blur(4px)'; V.globalAlpha = 0.6; V.drawImage(txt, 0, 0);
  V.filter = 'none'; V.globalAlpha = 1; V.globalCompositeOperation = 'source-over';
  V.drawImage(txt, 0, 0);
  chrome(t);
  // scanlines + vignette
  V.globalAlpha = 0.16; V.fillStyle = '#000';
  for (let y = 0; y < H; y += 4) V.fillRect(0, y, W, 1.5);
  V.globalAlpha = 1;
  const vg = V.createRadialGradient(540, 960, 500, 540, 960, 1250);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  V.fillStyle = vg; V.fillRect(0, 0, W, H);
}

// thin terminal window frame + title bar with three dots
function chrome(t) {
  V.save();
  V.fillStyle = 'rgba(16,18,26,0.92)';
  V.beginPath(); V.roundRect(12, 12, W - 24, 58, [18, 18, 0, 0]); V.fill();
  V.strokeStyle = 'rgba(120,140,170,0.55)'; V.lineWidth = 2;
  V.beginPath(); V.roundRect(12, 12, W - 24, H - 24, 18); V.stroke();
  V.beginPath(); V.moveTo(12, 70); V.lineTo(W - 12, 70); V.stroke();
  const dots = ['#ff5f57', '#febc2e', '#28c840'];
  for (let i = 0; i < 3; i++) { V.fillStyle = dots[i]; V.beginPath(); V.arc(50 + i * 36, 41, 11, 0, TAU); V.fill(); }
  V.fillStyle = 'rgba(170,180,200,0.75)'; V.font = '24px Menlo, Monaco, monospace'; V.textAlign = 'center'; V.textBaseline = 'middle';
  V.fillText('~/sea — fly — 45×54', W / 2, 42);
  // separator above the prompt
  V.strokeStyle = 'rgba(120,140,170,0.35)'; V.beginPath(); V.moveTo(30, SCENE_BOT * CH + 8); V.lineTo(W - 30, SCENE_BOT * CH + 8); V.stroke();
  V.restore();
}

window.DUR = 4;
window.planeAt = planeAt; window.planeRot = planeRot;
window.seek = (t) => { frame(clamp(+t, 0, 3.9999)); return new Promise((res) => requestAnimationFrame(() => res())); };
frame(0);
