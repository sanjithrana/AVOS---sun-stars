// Everything in the paper diorama, built once at load. Authoring units = screen pixels of the wide
// shot (1080 x 1920), y down. Returns handles the film animates.
import * as THREE from 'three';
import { piece, grp, brad, rect, rr, ell, smooth, smoothOpen, strip, arcPath, spiralPath, rng, hash, TAU, lerp } from './kit.js';

export const C = {
  sky: 0xf6ead2, skyLow: 0xf8e0ba, cloud: 0xfffaf0, sun: 0xf6b13a, sunRing: 0xf8cf7c,
  far: 0xe6b394, far2: 0xdca487,
  ochre: 0xd99a3c, terra: 0xc2552f, teal: 0x2a8a86, tealD: 0x1f6764, mari: 0xf2a516, rose: 0xd88672, pink: 0xe7a4a0,
  cream: 0xf5ead2, white: 0xfbf6ea, ink: 0x2a1b14, brown: 0x6b3f22, wood: 0x8c5530, woodL: 0xc08550, woodD: 0x5e3519,
  leaf: 0x5d8f3c, leafD: 0x3f6e2e, leafL: 0x8cb04e, lane: 0xe6c690, laneD: 0xd9b278, curb: 0xb8875a, stone: 0xb9a48a,
  skin: 0xb7703f, skinD: 0x99562e, blush: 0xd98a62, hair: 0x2b1d16, kurta: 0xeea12a, kurtaD: 0xc97f18, apron: 0xf3e8cf,
  red: 0xc63d2c, steel: 0xb4bab8, steelL: 0xe4e9e6, steelD: 0x7d8584, glass: 0xdcebe6,
  tea: 0x8e4c24, teaD: 0x6a3417, teaM: 0xa9683a, teaL: 0xd6a06a, foam: 0xfaf0da,
  dog: 0xe8be82, dogL: 0xfaebd0, dogD: 0x9a5c2e, cow: 0xf3ecdb, cowP: 0x8a5634, horn: 0xd6a85a, muzzle: 0xe8a596,
  bulb: 0xffe7a6,
};

// ------------------------------------------------------------------ background
function cloud(parent, x, y, s, z) {
  const g = grp(parent, x, y, z);
  piece(g, smooth([[-110, 20], [-90, -10], [-50, -30], [-10, -46], [40, -36], [80, -14], [112, 12], [70, 26], [0, 30], [-60, 28]].map(([a, b]) => [a * s, b * s]), 6), C.cloud, { wob: 1.5 });
  piece(g, smooth([[-60, 18], [-40, -6], [0, -20], [44, -8], [70, 16], [10, 22]].map(([a, b]) => [a * s, b * s + 8]), 6), 0xf0e2c8, { z: 3, wob: 1.2 });
  return g;
}

function house(parent, x0, w, top, col, k, r) {
  const g = grp(parent, 0, 0, 0);
  const trim = new THREE.Color(col).multiplyScalar(0.78).getHex();
  piece(g, rect(x0, top, w, 1320 - top), col, { wob: 1.6 });
  // parapet + cornice
  piece(g, rect(x0 - 6, top - 10, w + 12, 22), trim, { z: 4 });
  for (let i = 0; i < Math.floor(w / 26); i++) piece(g, rect(x0 + 6 + i * 26, top - 22, 14, 14), trim, { z: 4, wob: 0.6 });
  // windows: two floors
  const floors = [top + 70, top + 260];
  floors.forEach((wy, fi) => {
    const nwin = w > 230 ? 2 : 1;
    for (let i = 0; i < nwin; i++) {
      const cx = x0 + w * (i + 0.5) / nwin, ww = 64, wh = 96;
      const arch = [...ell(cx, wy + 32, ww / 2, 32, 14, Math.PI, TAU), [cx + ww / 2, wy + wh], [cx - ww / 2, wy + wh]];
      piece(g, arch.map(([a, b]) => [a + (a - cx) * 0.22, b + (b < wy + 40 ? -8 : 8)]), C.cream, { z: 3 });   // frame
      piece(g, arch, 0x3b2a22, { z: 5, wob: 0.8 });
      const sh = (k + i + fi) % 3 === 0 ? C.mari : (k % 2 ? C.teal : C.tealD);
      // open shutters
      piece(g, rect(cx - ww / 2 - 26, wy + 6, 24, wh - 6), sh, { z: 7, curl: { x: cx - ww / 2 - 26, y: wy + 6, r: 30, amt: 3 } });
      piece(g, rect(cx + ww / 2 + 2, wy + 6, 24, wh - 6), sh, { z: 7 });
      for (let s = 0; s < 4; s++) piece(g, rect(cx - ww / 2 - 22, wy + 16 + s * 20, 16, 4), new THREE.Color(sh).multiplyScalar(0.75).getHex(), { z: 8, wob: 0.3, shadow: false });
      piece(g, rect(cx - ww / 2 - 8, wy + wh, ww + 16, 10), C.cream, { z: 8 });   // sill
      if (fi === 1 && i === 0 && r() > 0.3) {     // balcony with railing
        const bx = cx - 70, by = wy + wh - 30;
        const holes = []; for (let q = 0; q < 7; q++) holes.push(rr(bx + 10 + q * 19.5, by + 10, 11, 28, 5, 3));
        piece(g, rect(bx, by, 140, 46), C.white, { z: 12, holes, curl: { x: bx + 140, y: by, r: 40, amt: 4 } });
        // potted plant on the balcony
        piece(g, rr(bx + 100, by - 30, 30, 30, 6), C.terra, { z: 13 });
        for (let l = 0; l < 5; l++) { const a = -2.4 + l * 0.42; piece(g, ell(bx + 115 + Math.cos(a) * 20, by - 36 + Math.sin(a) * 22, 13, 6, 10).map(([p, q2]) => [p, q2]), l % 2 ? C.leaf : C.leafL, { z: 12.5, wob: 0.5 }); }
      }
    }
  });
  // painted sign band (no text: stripes + circle)
  if (k % 2 === 0) {
    const sy = top + 200;
    piece(g, rect(x0 + 16, sy, w - 32, 40), k % 4 === 0 ? C.teal : C.mari, { z: 6, curl: { x: x0 + w - 16, y: sy, r: 50, amt: 5 } });
    piece(g, rect(x0 + 30, sy + 14, w - 110, 12), C.cream, { z: 8, wob: 0.5 });
    piece(g, ell(x0 + w - 48, sy + 20, 14, 14, 16), C.red, { z: 8 });
  }
  return g;
}

function laundry(parent, x0, x1, y, z, r) {
  const g = grp(parent, 0, 0, z);
  const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([lerp(x0, x1, u), y + Math.sin(u * Math.PI) * 26]); }
  piece(g, strip(pts, 3), C.ink, { wob: 0.2 });
  const clothes = [];
  const cols = [C.red, C.mari, C.teal, C.white, C.rose];
  for (let i = 0; i < 4; i++) {
    const u = 0.15 + i * 0.22, cx = lerp(x0, x1, u), cy = y + Math.sin(u * Math.PI) * 26;
    const cg = grp(g, cx, cy, 2 + i * 0.5);
    const kind = i % 2;
    const shp = kind ? [[-24, 0], [24, 0], [30, 14], [20, 18], [20, 60], [-20, 60], [-20, 18], [-30, 14]] : rect(-16, 0, 32, 70 + r() * 20);
    piece(cg, shp, cols[(i + 1) % 5], { curl: { x: 20, y: 60, r: 26, amt: 4 } });
    piece(cg, rect(-3, -4, 6, 10), C.woodD, { z: 1, wob: 0.2 });
    clothes.push(cg);
  }
  return { g, clothes };
}

function tree(parent, x, y, z) {
  const g = grp(parent, x, y, z);
  piece(g, [[-22, 0], [-14, -150], [-40, -240], [-28, -246], [-4, -170], [10, -260], [24, -254], [12, -150], [22, 0]], 0x7a4e2c, { wob: 1.4 });
  const clusters = [];
  const spots = [[-80, -280, 95], [40, -300, 105], [-20, -380, 90], [110, -230, 70], [-120, -200, 60], [60, -410, 70]];
  spots.forEach(([cx, cy, rad], i) => {
    const cg = grp(g, cx, cy, 2 + i * 1.5);
    const pts = []; const n = 11;
    for (let k = 0; k < n; k++) { const a = k / n * TAU, rr2 = rad * (0.8 + 0.25 * hash(i, k)); pts.push([Math.cos(a) * rr2, Math.sin(a) * rr2 * 0.85]); }
    piece(cg, smooth(pts, 5), [C.leaf, C.leafD, C.leafL][i % 3], { wob: 1.8 });
    for (let k = 0; k < 4; k++) piece(cg, ell((hash(i, k + 9) - 0.5) * rad, (hash(i, k + 3) - 0.5) * rad * 0.7, 18, 8, 10), [C.leafL, C.leaf][k % 2], { z: 2, wob: 0.5 });
    clusters.push(cg);
  });
  return { g, clusters };
}

export function buildBackground(W) {
  const r = rng(77);
  const bg = {};
  // sky: two papers
  const sky = grp(W, 0, 0, -520);
  piece(sky, rect(-500, -600, 2100, 3200), C.sky, { wob: 0, texScale: 1 / 2400, mat: { bump: 0.5 } });
  piece(sky, smooth([[-500, 520], [100, 470], [600, 490], [1600, 460], [1600, 1400], [-500, 1400]], 4), C.skyLow, { z: 4, wob: 2 });
  bg.clouds = [cloud(sky, 230, 300, 1.15, 10), cloud(sky, 860, 210, 0.85, 12)];
  const sun = grp(sky, 800, 520, 8);
  piece(sun, ell(0, 0, 112, 112, 48), C.sunRing, { wob: 1.5 });
  piece(sun, ell(0, 0, 84, 84, 48), C.sun, { z: 3, wob: 1.2 });
  bg.sky = sky;

  // far skyline (temple spire, domes, water tank)
  const far = grp(W, 0, 0, -440);
  piece(far, [[-300, 1400], [-300, 640], [-120, 640], [-120, 600], [-40, 600], [-40, 660], [40, 660], [60, 590], [80, 520], [100, 590], [120, 660], [210, 660],
    [210, 610], [250, 570], [290, 610], [290, 640], [380, 640], [380, 590], [470, 590], [470, 640], [560, 640], [600, 600], [640, 560], [680, 600], [720, 640],
    [960, 640], [960, 560], [990, 540], [1020, 560], [1020, 640], [1180, 640], [1180, 610], [1260, 610], [1260, 650], [1500, 650], [1500, 1400]], C.far, { wob: 2 });
  piece(far, smooth([[600, 560], [612, 520], [630, 492], [646, 520], [660, 560]], 4), C.far2, { z: 3 });   // dome top
  piece(far, [[310, 640], [314, 560], [400, 560], [404, 640]], C.far2, { z: 3 });
  piece(far, rect(320, 520, 76, 40), C.far2, { z: 4 });                   // water tank
  bg.far = far;

  // street houses
  const row = grp(W, 0, 0, -330);
  [[-140, 300, 600, C.terra], [160, 250, 650, C.ochre], [410, 290, 580, C.teal], [700, 260, 640, C.rose], [960, 300, 590, C.ochre], [1260, 280, 620, C.terra]]
    .forEach(([x0, w, top, col], k) => house(row, x0, w, top, col, k, r));
  bg.laundry = [laundry(row, 20, 230, 930, 20, r), laundry(row, 880, 1080, 900, 20, r)];
  bg.row = row;

  // mid layer: bunting, tree, side props
  const mid = grp(W, 0, 0, -250);
  const flags = [];
  {
    const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([lerp(-100, 1400, u), 470 + Math.sin(u * Math.PI) * 70]); }
    piece(mid, strip(pts, 3), C.ink, { wob: 0.2 });
    const fc = [C.mari, C.teal, C.terra, C.cream, C.rose];
    for (let i = 0; i < 24; i++) {
      const u = (i + 0.5) / 24, x = lerp(-100, 1400, u), y = 470 + Math.sin(u * Math.PI) * 70;
      const fg = grp(mid, x, y + 2, 3 + (i % 2));
      piece(fg, [[-20, 0], [20, 0], [0, 40]], fc[i % 5], { wob: 0.7, curl: { x: 0, y: 40, r: 16, amt: 3 } });
      flags.push(fg);
    }
  }
  bg.flags = flags;
  bg.tree = tree(mid, 1000, 1260, 6);
  // left: stack of clay pots on a little ledge
  {
    const pg = grp(mid, 0, 0, 10);
    piece(pg, rect(-60, 1150, 230, 110), 0xa77a52, { wob: 1.4 });
    [[30, 1110, 46], [100, 1112, 40], [64, 1048, 38]].forEach(([x, y, rad], i) => {
      piece(pg, smooth([[x - rad, y], [x - rad * 0.8, y - rad * 0.8], [x - rad * 0.35, y - rad * 1.05], [x + rad * 0.35, y - rad * 1.05], [x + rad * 0.8, y - rad * 0.8], [x + rad, y], [x + rad * 0.6, y + rad * 0.55], [x - rad * 0.6, y + rad * 0.55]], 5), C.terra, { z: 3 + i * 2 });
      piece(pg, rect(x - rad * 0.3, y - rad * 1.2, rad * 0.6, 12), 0xa44324, { z: 4 + i * 2 });
      piece(pg, rect(x - rad * 0.8, y - rad * 0.3, rad * 1.6, 7), C.cream, { z: 4 + i * 2, wob: 0.6 });
    });
  }
  bg.mid = mid;

  // lane
  const lane = grp(W, 0, 0, -170);
  piece(lane, rect(-500, 1240, 2100, 1200), C.lane, { wob: 1.5 });
  piece(lane, rect(-500, 1232, 2100, 26), C.curb, { z: 3, wob: 1.2 });
  piece(lane, smooth([[-500, 1560], [200, 1530], [700, 1555], [1600, 1520], [1600, 1640], [700, 1660], [-500, 1650]], 4), C.laneD, { z: 2, wob: 2 });
  for (let i = 0; i < 46; i++) {
    const x = -40 + r() * 1160, y = 1280 + Math.pow(r(), 0.8) * 600, s = 5 + r() * 12;
    piece(lane, smooth([[x - s, y], [x - s * 0.4, y - s * 0.6], [x + s * 0.5, y - s * 0.55], [x + s, y + s * 0.1], [x + s * 0.2, y + s * 0.5]], 3), [C.stone, 0xcaa77a, 0xa88f72][i % 3], { z: 4, wob: 0.6 });
  }
  // layered ground papers with marigold petals
  [[1330, C.laneD, 2], [1480, 0xebcf9c, 4], [1700, 0xdcb47c, 6]].forEach(([y0, col, z], i) => {
    const pts = []; for (let x = -500; x <= 1600; x += 20) pts.push([x, y0 + 14 * Math.sin(x / 90 + i * 2) + 6 * Math.sin(x / 31 + i)]);
    piece(lane, [...pts, [1600, 2500], [-500, 2500]], col, { z: 6 + z, wob: 1.2 });
  });
  for (let i = 0; i < 18; i++) {
    const x = -20 + r() * 1120, y = 1470 + r() * 420;
    piece(lane, ell(x, y, 7 + r() * 5, 5 + r() * 3, 10), i % 3 ? C.mari : 0xe8742a, { z: 16, wob: 0.6 });
  }
  bg.lane = lane;

  // foreground tufts at the bottom corners
  const fore = grp(W, 0, 0, 160);
  const tufts = [];
  [[30, 1930, 1], [1050, 1930, -1], [170, 1950, 1]].forEach(([x, y, d], i) => {
    const tg = grp(fore, x, y, 0);
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.26 * d, len = 120 + hash(i, k) * 110;
      const path = smoothOpen([[0, 0], [Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5], [Math.cos(a + 0.25 * d) * len, Math.sin(a + 0.25 * d) * len]], 6);
      piece(tg, strip(path, (u) => 22 * (1 - u) + 2, false), [C.leaf, C.leafD, C.leafL][k % 3], { z: k * 1.5, wob: 0.6 });
    }
    tufts.push(tg);
  });
  bg.tufts = tufts;
  return bg;
}

// ------------------------------------------------------------------ the chai seller (jointed puppet)
export const L1 = 168, L2 = 160;
export function buildSeller(parent) {
  const S = grp(parent, 470, 1200, -52);
  const rig = { S };
  const torso = grp(S, 0, 0, 0); rig.torso = torso;
  piece(torso, smooth([[-96, -250], [-40, -262], [40, -262], [96, -250], [116, -200], [116, -60], [122, 40], [-122, 40], [-116, -60], [-116, -200]], 5), C.kurta);
  piece(torso, rect(-6, -248, 12, 110), C.kurtaD, { z: 1.5, wob: 0.4 });
  for (let i = 0; i < 3; i++) piece(torso, ell(0, -230 + i * 34, 5, 5, 10), C.cream, { z: 2.5, wob: 0.2 });
  // apron
  piece(torso, [[-62, -176], [62, -176], [64, -96], [98, -70], [104, 40], [-104, 40], [-98, -70], [-64, -96]], C.apron, { z: 4, curl: { x: 104, y: 40, r: 40, amt: 3 } });
  piece(torso, strip([[-58, -172], [-50, -224], [-26, -262]], 9), C.apron, { z: 3.5, wob: 0.4 });
  piece(torso, strip([[58, -172], [50, -224], [26, -262]], 9), C.apron, { z: 3.5, wob: 0.4 });
  piece(torso, rect(-104, -74, 208, 10), C.terra, { z: 5, wob: 0.6 });               // waist tie
  piece(torso, rr(-40, -150, 80, 50, 6), C.cream, { z: 5.5, curl: { x: 40, y: -150, r: 30, amt: 3 } });   // pocket
  piece(torso, rect(-40, -150, 80, 7), C.terra, { z: 6.5, wob: 0.4 });
  piece(torso, smooth([[18, -40], [34, -48], [46, -36], [40, -20], [24, -22]], 4), 0xc99a6a, { z: 5, wob: 0.8 });   // tea stain
  // red check gamchha over the shoulder (screen left)
  piece(torso, smooth([[-104, -256], [-70, -268], [-50, -250], [-52, -150], [-62, -110], [-90, -116], [-100, -160]], 4), C.red, { z: 8, curl: { x: -62, y: -110, r: 34, amt: 4 } });
  for (let i = 0; i < 3; i++) piece(torso, rect(-98 + i * 15, -250, 6, 130 - i * 6), C.cream, { z: 9, wob: 0.4, shadow: false });
  for (let i = 0; i < 4; i++) piece(torso, rect(-88 + i * 8, -114 + i * 1.5, 4, 14), C.red, { z: 7.5, wob: 0.3 });
  // neck
  piece(S, rect(-24, -290, 48, 46), C.skinD, { z: -2 });

  // head
  const head = grp(S, 0, -270, 3); rig.head = head;
  piece(head, ell(-74, -96, 15, 22, 16), C.skinD, { z: -1 });
  piece(head, ell(74, -96, 15, 22, 16), C.skinD, { z: -1 });
  piece(head, smooth([[-70, -120], [-60, -160], [0, -176], [60, -160], [70, -120], [70, -70], [48, -18], [0, -2], [-48, -18], [-70, -70]], 5), C.skin);
  piece(head, rr(-74, -150, 16, 62, 6), C.hair, { z: 0.8 });
  piece(head, rr(58, -150, 16, 62, 6), C.hair, { z: 0.8 });
  // cap (boat cap) with a fold/score line
  piece(head, [[-74, -142], [74, -142], [66, -186], [20, -200], [-20, -200], [-66, -186]], C.white, { z: 4, curl: { x: 74, y: -142, r: 30, amt: 4 } });
  piece(head, strip([[-66, -168], [0, -172], [66, -168]], 3), 0xd9cdb2, { z: 5, wob: 0.3, shadow: false });
  piece(head, rect(-74, -150, 148, 9), 0xe7dcc4, { z: 4.6, wob: 0.4 });
  piece(head, ell(-46, -70, 14, 10, 14), C.blush, { z: 1.5, wob: 0.3 });
  piece(head, ell(46, -70, 14, 10, 14), C.blush, { z: 1.5, wob: 0.3 });
  // eyes: open (white + pupil), closed (^ arcs)
  const eyeOpen = [], eyeClosed = [], pupils = [];
  for (const sx of [-1, 1]) {
    const eo = grp(head, sx * 30, -102, 2);
    piece(eo, ell(0, 0, 17, 12, 20), C.white, { wob: 0.4 });
    const pu = grp(eo, 0, 0, 1);
    piece(pu, ell(0, 0, 8, 8, 14), C.ink, { wob: 0.2 });
    piece(pu, ell(-2.5, -2.5, 2.5, 2.5, 8), C.white, { z: 0.8, wob: 0, shadow: false });
    eyeOpen.push(eo); pupils.push(pu);
    const ec = grp(head, sx * 30, -98, 2);
    piece(ec, strip(arcPath(0, 6, 16, 12, Math.PI * 1.12, Math.PI * 1.88, 10), 5), C.ink, { wob: 0.2 });
    eyeClosed.push(ec);
  }
  rig.eyeOpen = eyeOpen; rig.eyeClosed = eyeClosed; rig.pupils = pupils;
  const brows = [];
  for (const sx of [-1, 1]) {
    const bg = grp(head, sx * 30, -126, 3);
    piece(bg, strip([[-20 * sx, 4], [-2 * sx, -3], [20 * sx, 0]].map(([a, b]) => [a, b]), (u) => 9 - Math.abs(u - 0.4) * 6), C.hair, { wob: 0.4 });
    brows.push(bg);
  }
  rig.brows = brows;
  // nose
  piece(head, smooth([[-6, -112], [6, -112], [12, -84], [20, -72], [8, -62], [-8, -62], [-20, -72], [-12, -84]], 4), C.skinD, { z: 6 });
  // mouth (smile) under the moustache
  const mouth = grp(head, 0, -38, 3);
  piece(mouth, [...ell(0, -6, 22, 16, 12, 0, Math.PI)], 0x7a2b22, { wob: 0.4 });
  piece(mouth, rect(-12, -6, 24, 5), C.white, { z: 0.6, wob: 0.2, shadow: false });
  rig.mouth = mouth;
  // handlebar moustache
  const mus = grp(head, 0, -56, 8); rig.mus = mus;
  for (const sx of [-1, 1]) {
    const path = smoothOpen([[0, -4], [sx * 26, -2], [sx * 50, 2], [sx * 66, -8], [sx * 70, -22], [sx * 62, -30], [sx * 55, -24]], 6);
    piece(mus, strip(path, (u) => 6 + 18 * Math.pow(1 - u, 1.2) * (u < 0.1 ? 0.8 + u * 2 : 1)), C.hair, { wob: 0.5 });
  }
  // arms
  function arm(side) {
    const up = grp(S, side * 92, -236, 40);
    piece(up, smooth([[-10, -28], [L1 * 0.5, -26], [L1 + 6, -22], [L1 + 14, 0], [L1 + 6, 22], [L1 * 0.5, 26], [-10, 28], [-26, 0]], 4), C.kurta);
    piece(up, rect(L1 - 22, -24, 18, 48), C.kurtaD, { z: 1, wob: 0.5 });
    const fo = grp(up, L1, 0, 2.5);
    piece(fo, smooth([[-12, -19], [L2 * 0.6, -17], [L2 + 4, -14], [L2 + 6, 14], [L2 * 0.6, 17], [-12, 19], [-20, 0]], 4), C.skin);
    piece(fo, strip([[30, -6], [70, -9], [110, -5]], 2), C.skinD, { z: 0.6, wob: 0.2, shadow: false });
    const ha = grp(fo, L2, 0, 2.5);
    brad(up, 0, 0, 2.5, 6);
    brad(fo, 0, 0, 2.5, 5);
    return { up, fo, ha };
  }
  rig.armR = arm(1); rig.armL = arm(-1);
  // left hand: fist on the hip
  piece(rig.armL.ha, smooth([[-6, -20], [18, -24], [32, -10], [32, 12], [14, 24], [-6, 20]], 4), C.skin, { z: 0.5 });
  piece(rig.armL.ha, strip([[8, -14], [22, -16], [28, -4]], 6), C.skinD, { z: 1.2, wob: 0.2 });
  // right hand grips the kettle handle
  const kettle = grp(rig.armR.ha, 0, 0, -3); rig.kettle = kettle;
  piece(rig.armR.ha, smooth([[-18, -18], [16, -22], [28, -4], [22, 18], [-14, 22], [-26, 4]], 4), C.skin, { z: 3 });
  for (let i = 0; i < 3; i++) piece(rig.armR.ha, strip([[-12 + i * 11, 18], [-10 + i * 11, 4]], 5), C.skinD, { z: 3.8, wob: 0.2, shadow: false });
  // kettle (origin = top of handle), scaled up a touch
  const K = grp(kettle, 0, 0, 0); K.scale.setScalar(1.18);
  piece(K, strip(arcPath(0, 26, 46, 30, Math.PI * 1.02, Math.PI * 1.98, 14), 10), 0x3a3330, { z: 1 });
  piece(K, strip([[-50, 118], [-70, 86], [-96, 50], [-108, 38]], (u) => 22 - u * 12, false), C.steelD, { z: -1 });
  piece(K, smooth([[-34, 30], [34, 30], [58, 70], [64, 112], [52, 140], [-52, 140], [-64, 112], [-58, 70]], 5), C.steel, { z: 0, curl: { x: 64, y: 140, r: 40, amt: 3 } });
  piece(K, smooth([[-30, 40], [-14, 40], [-26, 96], [-36, 128], [-48, 124], [-46, 92]], 4), C.steelL, { z: 1.5, wob: 0.5, shadow: false });
  piece(K, rect(-50, 124, 102, 16), 0x4a4644, { z: 1.2, wob: 0.8 });       // soot
  piece(K, ell(0, 32, 36, 9, 18), C.steelD, { z: 1.4 });
  piece(K, ell(0, 22, 9, 8, 12), 0x3a3330, { z: 2 });
  piece(K, strip([[16, 70], [40, 76], [52, 92]], 4), 0x8f9796, { z: 1.6, wob: 0.3, shadow: false });  // dent line
  const tip = new THREE.Object3D(); tip.position.set(-110, -36, 0); K.add(tip); rig.spout = tip;
  return rig;
}

// ------------------------------------------------------------------ the stall
export function buildStall(W) {
  const stall = grp(W, 560, 1440, 0);
  const I = grp(stall, -560, -1440, 0);       // inner: absolute screen coords
  const st = { stall, I };
  // back board with shelves
  piece(I, rr(255, 640, 610, 560, 6), C.wood, { z: -110 });
  for (let i = 0; i < 6; i++) piece(I, rect(258 + i * 101, 646, 3, 548), C.woodD, { z: -109, wob: 0.4, shadow: false });
  [[800, 0], [985, 1]].forEach(([y, k]) => {
    piece(I, rect(262, y, 596, 14), C.woodD, { z: -100 });
    piece(I, rect(262, y + 14, 596, 6), 0x4a2a14, { z: -101, wob: 0.4 });
  });
  // jars on shelf 1
  [[300, C.mari], [356, C.terra], [770, 0xe9c46a], [826, C.rose]].forEach(([x, col], i) => {
    piece(I, rr(x - 24, 734, 48, 66, 10), C.glass, { z: -98 });
    for (let k = 0; k < 4; k++) piece(I, ell(x - 10 + (k % 2) * 18, 790 - Math.floor(k / 2) * 18, 9, 9, 12), col, { z: -97, wob: 0.3 });
    piece(I, rect(x - 20, 726, 40, 12), C.red, { z: -96.5, wob: 0.4 });
  });
  // hanging snack pouch strings
  const pouches = [];
  [292, 838].forEach((x, j) => {
    const sg = grp(I, x, 660, -92);
    piece(sg, rect(-1.5, 0, 3, 120), C.ink, { wob: 0 });
    for (let k = 0; k < 4; k++) {
      piece(sg, rr(-17, 8 + k * 30, 34, 26, 3), [C.red, C.mari, C.teal, C.rose][(k + j) % 4], { z: 1 + k * 0.3, curl: { x: 17, y: 34 + k * 30, r: 14, amt: 2 } });
      piece(sg, rect(-10, 16 + k * 30, 20, 6), C.cream, { z: 1.8 + k * 0.3, wob: 0.3, shadow: false });
    }
    pouches.push(sg);
  });
  st.pouches = pouches;
  // shelf 2: cups + brass pot + tin
  [[300, 0], [345, 1], [775, 0], [825, 1]].forEach(([x, k]) => {
    if (k) piece(I, smooth([[x - 22, 985], [x - 26, 960], [x - 12, 944], [x + 12, 944], [x + 26, 960], [x + 22, 985]], 4), 0xd6a43a, { z: -97 });
    else piece(I, rr(x - 20, 940, 40, 45, 4), C.teal, { z: -97 });
  });
  // bamboo poles
  for (const x of [248, 872]) {
    piece(I, rect(x - 9, 600, 18, 840), 0xc9a060, { z: -70, wob: 0.8 });
    for (let k = 0; k < 5; k++) piece(I, rect(x - 11, 700 + k * 160, 22, 7), 0x9a7440, { z: -69, wob: 0.4 });
  }
  // seller
  st.seller = buildSeller(I);
  // counter
  piece(I, rr(232, 1176, 656, 266, 4), C.wood, { z: 0, wob: 1.4 });
  piece(I, rr(262, 1214, 596, 190, 6), C.teal, { z: 3, curl: { x: 858, y: 1214, r: 40, amt: 4 } });
  piece(I, rr(276, 1228, 568, 162, 6), C.tealD, { z: 4.5, wob: 0.8 });
  // rosettes
  [330, 560, 790].forEach((x, i) => {
    const rg = grp(I, x, 1309, 14);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; piece(rg, ell(Math.cos(a) * 34, Math.sin(a) * 34, 22, 12, 12).map(([p, q]) => { const ca = Math.cos(a), sa = Math.sin(a); const dx = p - Math.cos(a) * 34, dy = q - Math.sin(a) * 34; return [Math.cos(a) * 34 + dx * ca - dy * sa, Math.sin(a) * 34 + dx * sa + dy * ca]; }), i === 1 ? C.mari : C.cream, { z: 0, wob: 0.5 }); }
    piece(rg, ell(0, 0, 22, 22, 20), C.terra, { z: 2 });
    piece(rg, ell(0, 0, 9, 9, 12), C.mari, { z: 3.5, wob: 0.3 });
  });
  for (let i = 0; i < 26; i++) { const x = 290 + i * 21.5; piece(I, [[x, 1236], [x + 7, 1243], [x, 1250], [x - 7, 1243]], i % 2 ? C.mari : C.cream, { z: 6, wob: 0.2 }); piece(I, [[x, 1368], [x + 7, 1375], [x, 1382], [x - 7, 1375]], i % 2 ? C.cream : C.mari, { z: 6, wob: 0.2 }); }
  piece(I, rr(220, 1162, 680, 26, 5), C.woodL, { z: 6, curl: { x: 900, y: 1162, r: 50, amt: 5 } });   // counter top board
  piece(I, rect(232, 1420, 656, 22), C.woodD, { z: 5 });
  // counter-top things (stand behind the top board)
  // stove + milk pan
  piece(I, rr(400, 1110, 110, 58, 6), 0x4d6f78, { z: -20 });
  piece(I, rect(392, 1100, 126, 12), 0x33474d, { z: -19 });
  const flames = [];
  for (let k = 0; k < 5; k++) { const fg = grp(I, 418 + k * 18, 1100, -21); piece(fg, smooth([[-7, 0], [0, -22], [7, 0]], 4), k % 2 ? C.mari : 0xe8542a, { wob: 0.3, mat: { emissive: k % 2 ? 0xf2a516 : 0xe8542a, ei: 0.5 } }); flames.push(fg); }
  st.flames = flames;
  piece(I, rr(406, 1040, 98, 56, 8), C.steel, { z: -18 });
  piece(I, rect(500, 1050, 46, 10), 0x3a3330, { z: -18.5, wob: 0.4 });
  piece(I, ell(455, 1043, 46, 7, 16), C.cream, { z: -17.4, wob: 0.4 });
  const steam = [];
  for (let k = 0; k < 3; k++) { const sg = grp(I, 790 + k * 22, 1078, -16 + k * 0.3); piece(sg, strip(smoothOpen([[0, 0], [-8, -20], [6, -40], [-4, -62]], 5), (u) => 12 - u * 7), 0xfbf3e3, { wob: 0.4, shadow: false }); steam.push(sg); }
  st.steam = steam;
  // tray with two spare glasses + rusk jar
  piece(I, rect(760, 1156, 104, 10), C.steelD, { z: -14 });
  for (let k = 0; k < 2; k++) {
    const x = 782 + k * 52;
    piece(I, [[x - 20, 1090], [x + 20, 1090], [x + 16, 1156], [x - 16, 1156]], C.glass, { z: -16 });
    for (let q = 0; q < 3; q++) piece(I, rect(x - 12 + q * 10, 1096, 3, 56), C.white, { z: -15, wob: 0.2, shadow: false });
  }
  piece(I, rr(570, 1070, 62, 94, 12), C.glass, { z: -22 });
  for (let k = 0; k < 6; k++) piece(I, rr(578 + (k % 2) * 24, 1088 + Math.floor(k / 2) * 24, 22, 16, 4), 0xe2ae62, { z: -21, wob: 0.3 });
  piece(I, rect(574, 1060, 54, 14), C.teal, { z: -20.5, wob: 0.4 });
  // wooden crate beside the stall (the dog's bed)
  const crate = grp(I, 0, 0, 12); st.crate = crate;
  piece(crate, rect(92, 1330, 160, 112), C.woodL, { wob: 1.2 });
  for (let k = 0; k < 3; k++) piece(crate, rect(96, 1340 + k * 34, 152, 20), C.wood, { z: 1.5, wob: 0.8 });
  piece(crate, rect(92, 1324, 160, 12), C.woodD, { z: 2.5, wob: 0.6 });

  // the pour glass (cutting-chai glass): back, tea (scaled), front ribs, foam
  const GX = 690, GB = 1162, GH = 100;
  st.glassPos = [GX, GB - GH];
  piece(I, [[GX - 38, GB - GH], [GX + 38, GB - GH], [GX + 29, GB], [GX - 29, GB]], C.glass, { z: -24 });
  const teaG = grp(I, GX, GB, -23);
  piece(teaG, [[-34, -GH + 4], [34, -GH + 4], [27, -3], [-27, -3]], C.teaM, { wob: 0.4 });
  st.teaG = teaG;
  const foamG = grp(I, GX, GB - GH + 6, -22); st.foamG = foamG;
  piece(foamG, smooth([[-36, 4], [-30, -8], [-10, -14], [10, -13], [31, -8], [37, 4], [0, 8]], 4), C.foam, { wob: 0.6 });
  for (const q of [-1, 1]) piece(I, [[GX + q * 30, GB - GH + 10], [GX + q * 24, GB - GH + 10], [GX + q * 19, GB - 8], [GX + q * 24, GB - 8]], 0xf4fbf8, { z: -20.5, wob: 0.2, shadow: false });
  piece(I, strip([[GX - 39, GB - GH + 1], [GX + 39, GB - GH + 1]], 6), C.white, { z: -20, wob: 0.3 });
  // overflow pieces
  const spill = [];
  for (const sx of [-1, 1]) {
    const sg = grp(I, GX + sx * 36, GB - GH + 4, -19);
    piece(sg, strip(smoothOpen([[0, 0], [sx * 8, 24], [sx * 2, 54], [sx * 6, 86], [sx * 12, 100]], 5), (u) => 16 - u * 5), C.tea, { wob: 0.4 });
    spill.push(sg);
  }
  st.spill = spill;
  // big overflow foam head
  const bigFoam = grp(I, GX, GB - GH, -18.5); st.bigFoam = bigFoam;
  piece(bigFoam, smooth([[-44, 6], [-40, -14], [-20, -30], [6, -34], [30, -24], [46, -6], [42, 10], [0, 14]], 5), C.foam, { wob: 0.8 });
  piece(bigFoam, strip(spiralPath(-12, -12, 3, 13, 0, 1.2, 20), 4), 0xe9d7b0, { z: 1, wob: 0.2 });
  piece(bigFoam, strip(spiralPath(16, -8, 3, 11, 2, 1.1, 20), 4), 0xe9d7b0, { z: 1, wob: 0.2 });
  // puddle on the counter top (sits on the board)
  const puddle = grp(I, GX, 1166, 20); st.puddle = puddle;
  {
    const pts = []; for (let x = -470; x <= 220; x += 10) pts.push([x, -6 - 5 * Math.sin(x / 23) - 3 * Math.sin(x / 9.7)]);
    pts.push([220, 14], [-470, 14]);
    piece(puddle, pts, C.tea, { wob: 0.6 });
    for (let k = 0; k < 9; k++) piece(puddle, strip(spiralPath(-440 + k * 75, -8, 2, 8, k, 1, 14), 3.5), C.foam, { z: 1, wob: 0.1 });
  }
  // tea sheets spilling over the counter edge (paint-drip edges), grown downward
  const curtains = [];
  [[C.tea, 22, 0, 1], [C.teaM, 25, 3, 0.7], [C.teaD, 28, 7, 0.45]].forEach(([col, z, seed, sc]) => {
    const cg = grp(I, 0, 1166, z);
    const bot = [];
    const drips = []; for (let k = 0; k < 9; k++) drips.push([240 + k * 78 + (hash(k, seed + 4) - 0.5) * 50, (90 + hash(k, seed + 7) * 170) * sc, 12 + hash(k, seed + 9) * 10]);
    for (let x = 222; x <= 898; x += 5) {
      let y = (34 + 10 * Math.sin(x / 23 + seed) + 6 * Math.sin(x / 9 + seed)) * (0.6 + sc * 0.4);
      for (const [xk, dk, wk] of drips) { const u = (x - xk) / wk; if (Math.abs(u) < 1) y = Math.max(y, dk * Math.sqrt(1 - u * u) + (dk - 12) * (1 - Math.sqrt(1 - u * u)) * 0); y = Math.max(y, Math.abs(u) < 1.6 && Math.abs(u) >= 1 ? 0 : y); }
      bot.push([x, y]);
    }
    // round the drip ends: replace with smooth outline
    const pts = [[218, -4], [902, -4], ...bot.reverse()];
    piece(cg, pts, col, { wob: 0.8 });
    curtains.push(cg);
  });
  for (let k = 0; k < 4; k++) {
    const x = 300 + k * 170 + hash(k, 21) * 40, len = 200 + hash(k, 22) * 70;
    const cg = grp(I, x, 1166, 31);
    const path = smoothOpen([[0, 0], [4, len * 0.4], [-6, len * 0.75], [2, len]], 8);
    piece(cg, strip(path, (u) => 20 - u * 6, false), C.tea, { wob: 0.5 });
    piece(cg, strip(spiralPath(12, len, 4, 15, Math.PI, 1.15, 24), 8), C.teaM, { z: 1, wob: 0.2 });
    curtains.push(cg);
  }
  st.curtains = curtains;
  // ground pool at the foot of the counter
  const pool = grp(I, 560, 1446, 14); st.pool = pool;
  {
    const pts = []; for (let x = -520; x <= 520; x += 10) pts.push([x, -10 - 6 * Math.sin(x / 31) - 3 * Math.sin(x / 11)]);
    pts.push([520, 40], [-520, 40]);
    piece(pool, pts, C.teaD, { wob: 0.8 });
  }
  // awning
  const awn = grp(I, 0, 0, 34); st.awning = awn;
  piece(awn, rect(205, 548, 710, 20), 0x7a4a2a, { z: 3 });
  const n = 12, x0 = 212, x1 = 908, wS = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * wS, xb = xa + wS;
    const pts = [[xa, 566], [xb, 566], [xb, 640], ...ell((xa + xb) / 2, 640, wS / 2, 22, 10, 0, Math.PI).slice(1, -1), [xa, 640]];
    piece(awn, pts, i % 2 ? C.cream : C.red, { z: (i % 2) * 1.6, curl: i === n - 1 ? { x: xb, y: 660, r: 40, amt: 6 } : (i === 0 ? { x: xa, y: 660, r: 40, amt: 6 } : undefined) });
  }
  piece(awn, rect(212, 600, 696, 9), C.teal, { z: 3.5, wob: 0.6 });
  for (let i = 0; i < 23; i++) piece(awn, ell(222 + i * 30, 604.5, 4, 4, 8), C.mari, { z: 4.5, wob: 0.1, shadow: false });
  // hanging bulb
  const bulb = grp(I, 336, 662, 26); st.bulb = bulb;
  piece(bulb, rect(-1.5, 0, 3, 48), C.ink, { wob: 0 });
  piece(bulb, rr(-9, 44, 18, 18, 3), 0x3a3330, { z: 1 });
  piece(bulb, smooth([[-9, 60], [9, 60], [24, 80], [20, 102], [0, 112], [-20, 102], [-24, 80]], 4), C.bulb, { z: 2, wob: 0.4, mat: { emissive: 0xffc35a, ei: 1.6 } });
  return st;
}

// ------------------------------------------------------------------ the street dog
export function buildDog(I) {
  const D = grp(I, 430, 1440, 34); D.scale.setScalar(1.45);
  const body = grp(D, 0, 0, 0);
  const dog = { D, body };
  piece(body, smooth([[-70, 0], [-78, -40], [-40, -70], [30, -72], [78, -48], [86, -10], [70, 2]], 5), C.dog);
  piece(body, smooth([[-50, -4], [-30, -30], [20, -32], [50, -10], [40, 0]], 4), C.dogL, { z: 2 });
  piece(body, ell(20, -54, 16, 12, 12), C.dogD, { z: 2.5, wob: 0.6 });   // patch
  // tail
  const tail = grp(D, 80, -20, -1); dog.tail = tail;
  piece(tail, strip(smoothOpen([[0, 0], [24, -6], [40, -24], [36, -46]], 6), (u) => 14 - u * 8), C.dog, { wob: 0.4 });
  // paws (front)
  const paws = grp(D, -70, -6, 4); dog.paws = paws;
  piece(paws, rr(-46, -12, 56, 16, 8), C.dogL);
  piece(paws, rr(-40, -2, 54, 15, 8), C.dog, { z: 1.2 });
  // head
  const head = grp(D, -64, -34, 6); dog.head = head;
  piece(head, smooth([[-40, 10], [-62, 6], [-66, -10], [-48, -22], [-14, -36], [20, -30], [30, -8], [16, 16], [-14, 18]], 5), C.dog);
  piece(head, smooth([[-64, -6], [-48, -16], [-36, 2], [-52, 10]], 4), C.dogL, { z: 1.5 });
  piece(head, ell(-64, -8, 7, 6, 10), C.ink, { z: 3, wob: 0.2 });
  const earDown = grp(head, 6, -26, 2.5); piece(earDown, smooth([[0, 0], [20, -6], [30, 16], [18, 30], [6, 16]], 4), C.dogD);
  const earUp = grp(head, 4, -28, 2.5); piece(earUp, smooth([[-8, 2], [-2, -36], [8, -42], [16, -4]], 4), C.dogD);
  dog.earDown = earDown; dog.earUp = earUp;
  const eyeC = grp(head, -24, -14, 3); piece(eyeC, strip(arcPath(0, -4, 9, 6, 0.15, Math.PI - 0.15, 8), 3.5), C.ink, { wob: 0.1 });
  const eyeO = grp(head, -24, -14, 3); piece(eyeO, ell(0, 0, 7, 8, 12), C.white, { wob: 0.2 }); piece(eyeO, ell(-2, 0, 4.5, 5, 10), C.ink, { z: 0.8, wob: 0.1 });
  dog.eyeC = eyeC; dog.eyeO = eyeO;
  return dog;
}

// ------------------------------------------------------------------ the cow (floats past, garland on)
export function buildCow(W) {
  const G = grp(W, 1300, 1430, 85);
  const cow = { G };
  const b = grp(G, 0, 0, 0);
  piece(b, smooth([[-110, 40], [-120, -30], [-90, -80], [-40, -96], [0, -130], [30, -100], [100, -92], [130, -50], [130, 40]], 5), C.cow);
  piece(b, smooth([[20, -80], [70, -88], [96, -60], [70, -40], [30, -48]], 4), C.cowP, { z: 2 });
  piece(b, smooth([[-60, -50], [-30, -62], [-12, -34], [-40, -20]], 4), C.cowP, { z: 2 });
  piece(b, ell(80, -10, 18, 14, 12), C.cowP, { z: 2 });
  // tail tuft
  const tail = grp(b, 126, -60, -1); cow.tail = tail;
  piece(tail, strip(smoothOpen([[0, 0], [24, -20], [30, -54]], 5), 6), C.cow, { wob: 0.3 });
  piece(tail, ell(30, -60, 10, 13, 10), C.ink, { z: 0.5, wob: 0.4 });
  // head (faces left)
  const h = grp(G, -112, -96, 4); cow.head = h;
  piece(h, strip(smoothOpen([[-20, -50], [-38, -78], [-30, -100]], 5), (u) => 13 - u * 8), C.horn, { z: -1 });
  piece(h, strip(smoothOpen([[16, -50], [32, -80], [26, -100]], 5), (u) => 13 - u * 8), C.horn, { z: -1.2 });
  piece(h, smooth([[-60, -34], [-50, 36], [-30, 76], [30, 76], [48, 36], [58, -34], [30, -60], [-30, -60]], 5), C.cow);
  piece(h, ell(-74, -30, 26, 11, 14), C.cow, { z: -0.5 });
  piece(h, ell(74, -30, 26, 11, 14), C.cow, { z: -0.5 });
  piece(h, ell(-74, -30, 14, 5, 10), C.muzzle, { z: 0.6, wob: 0.2 });
  piece(h, ell(74, -30, 14, 5, 10), C.muzzle, { z: 0.6, wob: 0.2 });
  piece(h, smooth([[-14, -58], [14, -58], [20, -30], [0, -16], [-20, -30]], 4), C.cowP, { z: 1 });   // forehead patch
  const mz = grp(h, 0, 56, 2); cow.muzzle = mz;
  piece(mz, rr(-40, -22, 80, 44, 20), C.muzzle);
  piece(mz, ell(-15, -4, 6, 8, 10), 0x7a3a34, { z: 1, wob: 0.2 });
  piece(mz, ell(15, -4, 6, 8, 10), 0x7a3a34, { z: 1, wob: 0.2 });
  for (const sx of [-1, 1]) {
    piece(h, ell(sx * 26, -8, 11, 12, 14), C.white, { z: 1.5, wob: 0.2 });
    piece(h, ell(sx * 26 + 1, -6, 7, 8, 12), C.ink, { z: 2.2, wob: 0.1 });
    piece(h, strip(arcPath(sx * 26, -8, 13, 13, Math.PI * 1.1, Math.PI * 1.9, 8), 4), C.ink, { z: 2.6, wob: 0.1 });   // sleepy lids
  }
  // marigold garland
  for (let k = 0; k < 11; k++) {
    const a = Math.PI * (0.1 + 0.8 * k / 10);
    piece(G, ell(-112 + Math.cos(a) * 66, -6 + Math.sin(a) * 26, 11, 11, 12), k % 2 ? C.mari : 0xe8742a, { z: 7 + (k % 2) * 0.6, wob: 0.6 });
  }
  return cow;
}

// ------------------------------------------------------------------ the cyclist (floats past, rings)
export function buildCyclist(W) {
  const G = grp(W, -260, 1420, 82); G.scale.setScalar(1.2);
  const c = { G };
  function wheel(x, y) {
    const wg = grp(G, x, y, 0);
    piece(wg, ell(0, 0, 58, 58, 40), 0x2e2a28, { holes: [ell(0, 0, 49, 49, 40)] });
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI; piece(wg, strip([[Math.cos(a) * -48, Math.sin(a) * -48], [Math.cos(a) * 48, Math.sin(a) * 48]], 2), C.steel, { z: -0.5, wob: 0, shadow: false }); }
    piece(wg, ell(0, 0, 8, 8, 12), C.steelD, { z: 0.6 });
    return wg;
  }
  c.w1 = wheel(-80, 20); c.w2 = wheel(90, 20);
  piece(G, strip([[-80, 20], [-20, -50], [70, -50], [90, 20]], 8, false), C.red, { z: 1 });
  piece(G, strip([[-20, -50], [0, 20], [70, -50]], 7, false), C.red, { z: 1.2 });
  piece(G, strip([[70, -50], [64, -90], [86, -96]], 6, false), C.steelD, { z: 2 });
  piece(G, rr(-40, -64, 46, 12, 5), 0x3a3330, { z: 2 });
  const bell = grp(G, 84, -98, 3); c.bell = bell;
  piece(bell, ell(0, 0, 9, 7, 12), C.steelL, { wob: 0.2, mat: { rough: 0.4 } });
  // rider
  const R = grp(G, -18, -66, 4); c.rider = R;
  piece(R, smooth([[-30, 0], [-34, -60], [-20, -110], [24, -112], [36, -60], [30, 0]], 4), C.teal);
  const arm = grp(R, 14, -96, 2); c.arm = arm;
  piece(arm, strip([[0, 0], [40, 18], [92, -6]], 16), C.tealD, { wob: 0.5 });
  piece(arm, ell(94, -8, 11, 10, 12), C.skin, { z: 1 });
  const head = grp(R, 2, -118, 3); c.head = head;
  piece(head, smooth([[-26, 0], [-30, -40], [-6, -62], [26, -56], [34, -30], [42, -18], [30, -10], [22, 6]], 5), C.skin);
  piece(head, smooth([[-32, -36], [-24, -66], [10, -76], [34, -60], [30, -46], [-6, -50]], 5), C.white, { z: 2 });   // white cap
  piece(head, ell(14, -32, 6, 7, 10), C.white, { z: 1.2, wob: 0.1 });
  piece(head, ell(16, -31, 3.5, 4.5, 8), C.ink, { z: 1.8, wob: 0.1 });
  piece(head, ell(28, -4, 6, 8, 10), 0x7a2b22, { z: 1.2, wob: 0.2 });   // "o" mouth
  piece(head, strip([[18, -12], [36, -16]], 4), C.hair, { z: 1.6, wob: 0.2 });
  return c;
}

// ------------------------------------------------------------------ water: layered wave strips
export function buildWave(W, o) {
  const g = grp(W, 0, 0, o.z);
  const lam = o.lam, A = o.A, x0 = -lam * 3 - 300, x1 = 1080 + lam * 3 + 300;
  const crest = (x) => A * (0.8 * Math.sin(TAU * x / lam + o.ph) + 0.25 * Math.sin(2 * TAU * x / lam + o.ph * 2));
  const pts = []; for (let x = x0; x <= x1; x += 8) pts.push([x, crest(x)]);
  piece(g, [...pts, [x1, 900], [x0, 900]], o.col, { wob: 1.2, texScale: 1 / 900 });
  // a lighter ribbon a little below the crest
  const rib = []; for (let x = x0; x <= x1; x += 10) rib.push([x, crest(x) + 22 + 4 * Math.sin(x / 37)]);
  piece(g, strip(rib, 9, false), o.rib, { z: 2.4, wob: 0.6 });
  [[70, 6, o.rib, 0.5], [140, 8, o.col2 ?? o.rib, 0.35], [230, 5, o.rib, 0.25], [340, 10, o.col2 ?? o.rib, 0.2], [470, 6, o.rib, 0.15]].forEach(([dy, w, col, k], i) => {
    const r2 = []; for (let x = x0; x <= x1; x += 12) r2.push([x, crest(x - lam * (0.2 + i * 0.13)) * k + dy + 7 * Math.sin(x / (41 + i * 9) + i)]);
    piece(g, strip(r2, w, false), col, { z: 1.6 + i * 0.2, wob: 0.5 });
  });
  // foam curls on the crests
  const curls = [];
  for (let x = x0; x <= x1; x += 4) {
    const a = TAU * x / lam + o.ph;
    if (Math.abs(fractA(a / TAU) - 0.25) < 4 / lam / 2 + 1e-9) {
      const cx = x, cy = crest(x) - 2;
      const cg = grp(g, cx, cy, 4);
      const sc = 1.5 + hash(x, o.z) * 0.6;
      piece(cg, strip(spiralPath(0, -14 * sc, 4 * sc, 18 * sc, Math.PI * 0.2, 1.3, 34), 8 * sc), C.foam, { wob: 0.2 });
      piece(cg, smooth([[-60, 8], [-44, -10], [-20, -6], [0, -14], [24, -8], [50, -4], [64, 8], [0, 14]].map(([a, b]) => [a * sc * 0.8, b * sc * 0.8]), 4), C.foam, { z: -0.6, wob: 0.6 });
      for (let q = 0; q < 3; q++) piece(cg, ell(-70 - q * 26 + hash(q, x) * 10, 4 + q * 4, 6 - q, 5 - q, 10), C.foam, { z: -0.4, wob: 0.2 });
      curls.push(cg);
    }
  }
  g.userData = { curls, lam };
  return g;
}
const fractA = (x) => x - Math.floor(x);
