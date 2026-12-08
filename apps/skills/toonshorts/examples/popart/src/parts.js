'use strict';
// Parts library: wheels, 4 car types, bus, cow, auto-rickshaw with driver (profile rig), small props.
// Every part is drawn around a ground-centre origin, facing right, y up = negative.

function wheel(x, y, r, spin = 0, hub = PAL.cream) {
  G.save(); G.translate(x, y);
  G.shape(circ(0, 0, r), INK, 5, 0.4);
  const hl = []; for (let i = 0; i <= 5; i++) { const a = -2.75 + i * 0.2; hl.push([Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8]); }
  G.brush(hl, r * 0.16, 0, PAL.white);
  G.rotate(spin);
  G.fill(circ(0, 0, r * 0.56), hub); G.stroke(circ(0, 0, r * 0.56), 3.5);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; G.fill(circ(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.085), INK); }
  G.fill(circ(0, 0, r * 0.15), INK);
  G.restore();
}
const PAXS = [[PAL.skin, 0], [PAL.skinL, 1], [PAL.skinD, 2], [PAL.skinL, 3], [PAL.skin, 4]];
function pax(x, y, r, i, scared = 0) {
  const [sk, kind] = PAXS[i % PAXS.length];
  G.fill(rr(x - r * 1.3, y + r * 0.8, r * 2.6, r * 2, r * 0.8), [PAL.red, PAL.white, PAL.yellow, PAL.pink, PAL.cyan][i % 5]);
  G.stroke(rr(x - r * 1.3, y + r * 0.8, r * 2.6, r * 2, r * 0.8), 3);
  G.fill(circ(x, y, r), sk); G.stroke(circ(x, y, r), 3);
  G.save(); G.clip(circ(x, y, r + 1));
  if (kind === 1) G.fill(rect(x - r, y - r, r * 2, r * 0.75), PAL.red);          // turban / cap
  else if (kind === 3) G.fill(rect(x - r, y - r, r * 2, r * 0.6), PAL.white);
  else G.fill(rect(x - r, y - r - 1, r * 2, r * 0.7), INK);
  G.restore();
  if (kind === 2) G.fill(circ(x - r * 0.9, y - r * 0.5, r * 0.45), INK);         // bun
  const e = scared ? r * 0.2 : r * 0.12;
  G.fill(circ(x + r * 0.15, y + r * 0.05, e), INK); G.fill(circ(x + r * 0.62, y + r * 0.05, e), INK);
  if (scared) G.fill(ell(x + r * 0.4, y + r * 0.58, r * 0.22, r * 0.28), INK);
}
function windowGlass(p, cx, cy, h, inside) {
  G.fill(p, PAL.glass); G.save(); G.clip(p);
  G.fill(poly([[cx - 22, cy + h], [cx - 6, cy + h], [cx + 22, cy - h], [cx + 6, cy - h]]), PAL.white);
  G.fill(poly([[cx + 2, cy + h], [cx + 8, cy + h], [cx + 36, cy - h], [cx + 30, cy - h]]), PAL.white);
  if (inside) inside();
  G.restore(); G.stroke(p, 4.5);
}
function luggage(x, y, seed) {     // little roof load, origin = rack line
  const cols = [PAL.red, PAL.cyan, PAL.yellow, PAL.pink, PAL.cream, PAL.orange];
  let px = x;
  for (let i = 0; i < 3; i++) {
    const w = 34 + hash(seed + i) * 26, h = 20 + hash(seed + i * 5.3) * 20, c = cols[(seed + i * 2) % cols.length];
    if (hash(seed + i * 9.1) > 0.45) { G.shape(rr(px, y - h, w, h, 5), c, 4, 0.4); G.stroke(poly([[px + w * 0.3, y - h], [px + w * 0.3, y]], false), 3); G.stroke(poly([[px + w * 0.7, y - h], [px + w * 0.7, y]], false), 3); }
    else { G.shape(smoothP([[px, y], [px + 4, y - h * 0.8], [px + w * 0.5, y - h * 1.15], [px + w - 4, y - h * 0.8], [px + w, y]]), c, 4, 0.4); G.brush([[px + w * 0.4, y - h * 1.1], [px + w * 0.5, y - h * 1.35], [px + w * 0.62, y - h * 1.1]], 5); }
    px += w + 3;
  }
  return px;
}

// ---- hatchback
function carHatch(o) {
  const c = o.col || PAL.red, sh = o.shade || PAL.navy;
  const body = roundPoly([[-182, -30, 10], [-180, -98, 18], [-140, -112, 8], [-100, -178, 26], [44, -178, 30], [106, -112, 12], [172, -100, 22], [186, -30, 10]]);
  G.shape(body, c, 7);
  G.save(); G.clip(body);
  G.tone(rect(-200, -74, 400, 50), sh, 7, 0.4);
  G.fill(rr(-160, -106, 300, 8, 4), PAL.white);
  G.fill(circ(-112, -34, 46), INK); G.fill(circ(108, -34, 46), INK);
  G.restore();
  windowGlass(roundPoly([[-124, -114, 4], [-94, -166, 10], [-16, -166, 4], [-16, -114, 4]]), -66, -140, 30, () => pax(-62, -128, 15, o.seed || 0, o.scared));
  windowGlass(roundPoly([[0, -114, 4], [0, -166, 4], [38, -166, 12], [88, -114, 4]]), 34, -140, 30, () => pax(30, -128, 16, (o.seed || 0) + 2, o.scared));
  G.stroke(poly([[-8, -112], [-8, -42]], false), 3.5); G.fill(rr(-40, -98, 22, 7, 3), INK);
  G.shape(ell(172, -84, 9, 14), PAL.yellow, 4, 0); G.shape(rr(-184, -96, 12, 22, 4), PAL.orange, 4, 0);
  G.shape(rr(150, -54, 42, 18, 7), PAL.cream, 4.5, 0.4); G.shape(rr(-190, -54, 40, 18, 7), PAL.cream, 4.5, 0.4);
  if (o.rack) { G.stroke(poly([[-90, -184], [40, -184]], false), 5); luggage(-86, -187, o.rack); }
  wheel(-112, -34, 36, o.spin); wheel(108, -34, 36, o.spin);
}
// ---- black-and-yellow taxi (three-box, round)
function carTaxi(o) {
  const body = roundPoly([[-192, -32, 12], [-192, -106, 24], [-124, -118, 10], [-94, -176, 32], [60, -176, 36], [98, -118, 10], [180, -110, 26], [194, -32, 12]]);
  G.shape(body, INK, 7);
  G.save(); G.clip(body);
  G.fill(rect(-200, -200, 400, 84), PAL.yellow);
  G.tone(rect(-200, -140, 400, 24), PAL.orange, 6, 0.42);
  G.fill(rr(-186, -100, 372, 6, 3), PAL.cream);
  G.fill(circ(-116, -34, 46), INK); G.fill(circ(112, -34, 46), INK);
  G.restore();
  G.stroke(body, 7);
  windowGlass(roundPoly([[-116, -120, 4], [-90, -164, 12], [-18, -164, 4], [-18, -120, 4]]), -62, -142, 26, () => pax(-58, -132, 14, 1, o.scared));
  windowGlass(roundPoly([[-2, -120, 4], [-2, -164, 4], [52, -164, 14], [84, -120, 4]]), 34, -142, 26, () => pax(32, -132, 15, 3, o.scared));
  G.stroke(poly([[-10, -100], [-10, -46]], false), 3, PAL.cream);
  G.shape(circ(176, -86, 12), PAL.cream, 4, 0); G.fill(circ(176, -86, 5), PAL.yellow);
  G.shape(rr(-196, -92, 12, 20, 4), PAL.red, 4, 0);
  G.shape(rr(156, -56, 46, 16, 7), PAL.cream, 4.5, 0.4); G.shape(rr(-200, -56, 44, 16, 7), PAL.cream, 4.5, 0.4);
  G.shape(rr(-38, -196, 44, 20, 6), PAL.yellow, 4, 0.4); G.fill(rr(-28, -190, 24, 8, 2), INK);
  G.stroke(poly([[-80, -180], [-46, -180]], false), 5); G.stroke(poly([[14, -180], [50, -180]], false), 5);
  wheel(-116, -34, 36, o.spin); wheel(112, -34, 36, o.spin);
}
// ---- boxy jeep
function carJeep(o) {
  const c = o.col || PAL.orange;
  wheel(-196, -92, 30, 0.6);
  const body = roundPoly([[-178, -34, 8], [-178, -112, 8], [-170, -196, 12], [60, -196, 12], [84, -116, 6], [176, -108, 12], [184, -34, 8]]);
  G.shape(body, c, 7);
  G.save(); G.clip(body);
  G.tone(rect(-200, -80, 400, 50), o.shade || PAL.red, 7, 0.42);
  G.fill(rr(-170, -110, 250, 8, 4), PAL.white);
  G.fill(circ(-108, -36, 50), INK); G.fill(circ(112, -36, 50), INK);
  G.restore();
  windowGlass(roundPoly([[-160, -122, 4], [-156, -184, 6], [-70, -184, 4], [-70, -122, 4]]), -116, -152, 34, () => pax(-112, -138, 16, 4, o.scared));
  windowGlass(roundPoly([[-56, -122, 4], [-56, -184, 4], [50, -184, 8], [70, -122, 4]]), 6, -152, 34, () => pax(20, -138, 17, 0, o.scared));
  G.shape(rr(160, -100, 22, 26, 6), PAL.yellow, 4, 0); G.shape(rr(150, -58, 44, 20, 5), INK, 4, 0);
  for (let i = 0; i < 4; i++) G.stroke(poly([[100 + i * 14, -104], [100 + i * 14, -74]], false), 3.5);
  G.stroke(poly([[-160, -204], [50, -204]], false), 5); luggage(-150, -207, 5);
  wheel(-108, -36, 40, o.spin); wheel(112, -36, 40, o.spin);
}
// ---- small goods truck with a painted bed and a tall load
function truck(o) {
  const c = o.col || PAL.cyan, c2 = o.col2 || PAL.red;
  // load
  const sacks = [[-176, -128, 84, 44, PAL.cream], [-90, -128, 92, 48, PAL.pink], [-140, -170, 96, 44, PAL.yellow], [-176, -206, 70, 36, PAL.white], [-100, -212, 80, 42, PAL.cream]];
  sacks.forEach(([x, y, w, h, col], i) => {
    const p = smoothP([[x, y], [x + 4, y - h * 0.75], [x + w * 0.5, y - h], [x + w - 4, y - h * 0.75], [x + w, y], [x + w * 0.5, y + 4]]);
    G.shape(p, col, 4.5, 0.4); G.save(); G.clip(p); G.tone(rect(x, y - h * 0.35, w, h), PAL.orange, 6, 0.36); G.restore();
    G.brush([[x + w * 0.3, y - h * 0.8], [x + w * 0.36, y - h * 0.4], [x + w * 0.3, y - 4]], 4);
  });
  G.brush([[-186, -120], [-150, -230], [-60, -250], [8, -160], [14, -120]], 4, 3);
  const bed = rr(-200, -122, 236, 86, 8); G.shape(bed, c2, 7);
  G.save(); G.clip(bed);
  G.fill(rect(-200, -122, 236, 16), PAL.yellow); G.fill(rect(-200, -52, 236, 16), PAL.yellow);
  for (let i = 0; i < 5; i++) { const x = -176 + i * 47; G.fill(poly([[x, -79], [x + 16, -96], [x + 32, -79], [x + 16, -62]]), i % 2 ? PAL.cyan : PAL.cream); G.stroke(poly([[x, -79], [x + 16, -96], [x + 32, -79], [x + 16, -62]]), 3); }
  G.restore(); G.stroke(bed, 7);
  const cab = roundPoly([[42, -34, 8], [42, -192, 14], [122, -192, 28], [170, -122, 12], [198, -112, 14], [202, -34, 10]]);
  G.shape(cab, c, 7);
  G.save(); G.clip(cab); G.tone(rect(30, -80, 200, 50), o.shade || PAL.navy, 7, 0.4); G.fill(circ(132, -36, 48), INK); G.restore();
  windowGlass(roundPoly([[60, -122, 4], [60, -176, 6], [116, -176, 16], [152, -122, 4]]), 100, -148, 30, () => pax(100, -134, 16, 2, o.scared));
  G.shape(ell(192, -88, 9, 13), PAL.yellow, 4, 0); G.shape(rr(170, -56, 40, 18, 6), PAL.cream, 4.5, 0.4);
  G.fill(rr(54, -206, 60, 14, 5), PAL.red); G.stroke(rr(54, -206, 60, 14, 5), 4);
  G.fill(rr(-206, -40, 250, 12, 4), INK);
  wheel(-124, -36, 38, o.spin); wheel(132, -36, 38, o.spin);
}
// ---- bus with roof luggage and passengers
function bus(o) {
  const c = o.col || PAL.red;
  G.stroke(poly([[-290, -262], [250, -262]], false), 6);
  for (let i = 0; i < 6; i++) G.stroke(poly([[-280 + i * 104, -262], [-280 + i * 104, -246]], false), 4);
  let x = luggage(-276, -266, 3); x = luggage(x + 10, -266, 8); luggage(x + 14, -266, 12);
  const body = roundPoly([[-320, -30, 12], [-320, -226, 26], [-296, -250, 20], [270, -250, 34], [318, -150, 16], [322, -30, 12]]);
  G.shape(body, c, 8);
  G.save(); G.clip(body);
  G.fill(rect(-330, -130, 660, 34), PAL.cream);
  for (let i = 0; i < 22; i++) G.fill(poly([[-326 + i * 30, -96], [-311 + i * 30, -116], [-296 + i * 30, -96]]), PAL.yellow);
  G.tone(rect(-330, -80, 660, 56), PAL.navy, 8, 0.42);
  G.fill(circ(-200, -38, 56), INK); G.fill(circ(196, -38, 56), INK);
  G.restore();
  K.lineWidth = 3.5 * G.lw; K.stroke(poly([[-320, -130], [322, -130]], false)); K.stroke(poly([[-320, -96], [322, -96]], false));
  for (let i = 0; i < 6; i++) {
    const wx = -298 + i * 86;
    windowGlass(rr(wx, -224, 72, 76, 10), wx + 36, -186, 40, () => { if (i !== 3) pax(wx + 36 + (i % 2 ? 6 : -4), -176, 17, i + (o.seed || 0), o.scared); });
  }
  windowGlass(roundPoly([[224, -144, 6], [224, -226, 8], [262, -226, 20], [300, -144, 8]]), 258, -186, 44, () => pax(254, -172, 17, 1, o.scared));
  G.shape(rr(292, -112, 20, 26, 6), PAL.yellow, 4, 0); G.shape(rr(280, -58, 50, 22, 7), PAL.cream, 5, 0.4); G.shape(rr(-328, -58, 30, 22, 7), PAL.cream, 5, 0.4);
  G.shape(rr(-326, -120, 12, 26, 4), PAL.orange, 4, 0);
  wheel(-200, -40, 46, o.spin); wheel(196, -40, 46, o.spin);
}

// ---- cow (zebu) with a marigold garland. o.leg 0 standing .. 1 splayed, o.eye 0 sleepy .. 1 wide
function cow(o) {
  const lg = o.leg || 0, ey = o.eye || 0, tw = o.tail || 0, ch = o.chew || 0;
  const leg = (x, far, rot) => G.at(x, -100, rot, 1, 1, () => {
    const p = roundPoly([[-13, -6, 6], [13, -6, 6], [9, 84, 4], [-9, 84, 4]]);
    G.shape(p, far ? PAL.grey : PAL.white, 5, 0.4);
    G.shape(rr(-11, 82, 22, 18, 5), INK, 4, 0);
  });
  leg(-70, 1, -0.05 - lg * 0.9); leg(74, 1, 0.05 + lg * 0.7);
  G.brush([[-118, -150], [-142 - tw * 22 - lg * 30, -120 - lg * 60], [-140 + tw * 26 - lg * 40, -72 - lg * 110]], 9, 3);
  G.shape(ell(-140 + tw * 26 - lg * 40, -66 - lg * 110, 9, 14, tw * 0.5), INK, 3, 0);
  const body = smoothP([[-122, -138], [-102, -170], [-40, -174], [8, -168], [38, -198], [70, -176], [100, -150], [104, -112], [70, -82], [0, -74], [-70, -78], [-116, -98]]);
  G.shape(ell(-50, -80, 20, 14), PAL.pink, 4, 0.3);
  G.shape(body, PAL.white, 6.5);
  G.save(); G.clip(body);
  G.fill(smoothP([[-90, -180], [-40, -182], [-20, -140], [-60, -118], [-100, -140]]), PAL.orange);
  G.fill(smoothP([[30, -120], [70, -130], [80, -90], [40, -70], [16, -90]]), PAL.orange);
  G.tone(rect(-130, -104, 240, 40), PAL.cyan, 7, 0.4);
  G.restore(); G.stroke(body, 6.5);
  leg(-92, 0, 0.04 - lg * 0.55); leg(54, 0, -0.04 + lg * 1.0);
  // head
  G.at(118, -168, -lg * 0.35, 1, 1, () => {
    G.shape(smoothP([[-14, -44], [-2, -66], [16, -70], [10, -48], [0, -34]]), PAL.cream, 4, 0.3);                 // horn
    G.at(-18, -24, Math.sin(tw * 2) * 0.15 - lg * 0.6, 1, 1, () => G.shape(smoothP([[0, 0], [-34, -14], [-46, 4], [-26, 14]]), PAL.pink, 4, 0.3));
    const head = smoothP([[-20, -30], [14, -38], [44, -16], [60, 14], [50, 34 + ch * 4], [20, 30 + ch * 3], [-6, 18], [-22, -4]]);
    G.shape(head, PAL.white, 6);
    G.shape(ell(48, 20 + ch * 3, 15, 14, 0.3), PAL.pink, 4, 0.2);
    G.fill(circ(52, 16 + ch * 3, 2.6), INK); G.fill(circ(44, 24 + ch * 3, 2.6), INK);
    G.brush([[26, 30 + ch * 5], [38, 36 + ch * 6], [50, 33 + ch * 5]], 3.5);
    const er = 8 + ey * 4;
    G.fill(ell(22, -12, er, er + 1), PAL.white); G.stroke(ell(22, -12, er, er + 1), 3);
    G.fill(circ(24, -11, ey > 0.5 ? 2.6 : 4), INK);
    if (ey < 0.5) { G.save(); G.clip(ell(22, -12, er, er + 1)); G.fill(rect(10, -24, 26, 11), PAL.white); G.restore(); G.brush([[13, -13], [22, -14], [31, -12]], 3.5); }
  });
  // garland
  for (let i = 0; i < 7; i++) { const u = i / 6, x = 84 + Math.sin(u * PI) * 18 + u * 12, y = -168 + u * 62; G.shape(circ(x, y, 7.5), i % 2 ? PAL.yellow : PAL.orange, 3, 0.3); }
}

// ---- driver, profile rig. Head space: centre 0,0, radius about 34.
function sunglasses(a = 1) {
  const lens = roundPoly([[2, -19, 5], [39, -21, 6], [40, -2, 10], [24, 8, 9], [4, 2, 7]]);
  G.fill(lens, INK); G.stroke(lens, 3);
  G.brush([[10, -2], [20, -15]], 5, 0, PAL.white); G.brush([[22, -1], [29, -12]], 3, 0, PAL.cyan);
  G.stroke(poly([[6, -12], [-12, -8]], false), 4);
}
function headProfile(d) {
  const skull = smoothP([[-30, -6], [-24, -28], [-2, -37], [20, -31], [30, -14], [32, -2], [43, 8], [34, 14], [33, 22], [28, 33 + (d.puff || 0) * 2], [10 + (d.puff || 0) * 6, 38], [-12, 32], [-27, 14]]);
  G.shape(skull, PAL.skin, 4.5);
  G.save(); G.clip(skull);
  G.tone(rect(-40, 14, 60, 30), PAL.skinD, 5, 0.42);
  if (d.puff) G.fill(circ(16, 22, 15 * d.puff), '#e0685a');
  G.restore();
  if (d.puff > 0.2) G.brush([[4, 12], [0, 24], [8, 34]], 3);
  G.shape(ell(-8, 4, 7, 10), PAL.skin, 3.5, 0); G.brush([[-9, -1], [-6, 5], [-9, 9]], 2.5);
  G.fill(smoothP([[-33, 0], [-32, -26], [-14, -42], [14, -43], [31, -26], [25, -22], [8, -27], [-4, -20], [-9, -5], [-17, 4], [-26, 14]]), INK);
  G.brush([[-22, -24], [-10, -34], [6, -36]], 4, 0, PAL.cyan);
  G.fill(smoothP([[20, 13], [38, 12], [47, 21], [38, 26], [22, 24]]), INK);
  if (!d.glasses) {
    const eye = ell(19, -7, 7, 8); G.fill(eye, PAL.white);
    G.fill(circ(21 + (d.look || 0) * 3, -6 + (d.lookY || 0) * 3, 3.4), INK);
    G.save(); G.clip(eye); G.fill(rect(8, -17, 24, (d.lid || 0) * 17), PAL.skin); G.restore(); G.stroke(eye, 2.6);
    if (d.lid > 0.3) G.brush([[11, -15 + d.lid * 16], [19, -17 + d.lid * 17], [27, -14 + d.lid * 15]], 3);
  }
  const b = d.brow || 0;
  G.brush([[8, -18 + b], [18, -22 + b * 0.4], [29, -17 - b]], 5.5);
  const s = d.smile || 0;
  G.brush([[24, 29 - s], [31, 31 + s * 2], [38, 27 - s * 3]], 3.2);
  if (d.glasses) sunglasses();
}
// driver seated in the rickshaw (rickshaw space). d: tilt, headY, hand[x,y], held (glasses in hand 0..1), + head params
function driverSeated(d) {
  const sx = 38, sy = -224 + (d.chest || 0);
  G.shape(roundPoly([[26, -156, 8], [96, -150, 10], [100, -90, 6], [76, -90, 6], [70, -128, 6], [26, -128, 8]]), PAL.navy, 4.5, 0.3);     // leg
  const torso = smoothP([[12, -146], [10, -200 + (d.chest || 0)], [24, -232 + (d.chest || 0)], [52, -230 + (d.chest || 0)], [64, -200], [66, -146]]);
  G.shape(torso, PAL.khaki, 5);
  G.save(); G.clip(torso); G.tone(rect(0, -240, 30, 100), PAL.khakiD, 6, 0.42); G.restore();
  G.brush([[46, -228], [50, -190], [48, -150]], 3);
  G.shape(rr(34, -246 + (d.chest || 0), 18, 24, 6), PAL.skin, 4, 0);          // neck
  G.at(46 + (d.headX || 0), -262 + (d.headY || 0) + (d.chest || 0), d.tilt || 0, 1.25, 1.25, () => headProfile(d));
  const h = d.hand || [116, -200], a = ik(sx, sy, h[0], h[1], 50, 52, 1);
  const up = poly([[sx, sy], [a.ex, a.ey]], false), fo = poly([[a.ex, a.ey], [a.hx, a.hy]], false);
  G.stroke(up, 30); G.stroke(fo, 24);
  G.stroke(up, 21, PAL.khaki); G.stroke(fo, 15, PAL.skin);
  G.stroke(poly([[lerp(sx, a.ex, 0.82), lerp(sy, a.ey, 0.82)], [a.ex, a.ey]], false), 21, PAL.khakiD);
  G.shape(circ(a.hx, a.hy, 11), PAL.skin, 4, 0.2);
  if (d.held) G.at(a.hx - 8, a.hy - 30, d.heldRot || 0, 1.25, 1.25, () => G.at(-20, 6, 0, 1, 1, () => sunglasses()));
}
// ---- auto-rickshaw. o: spin, squash, driver{}, hornPress 0..1
function rickshaw(o) {
  const d = o.driver || {};
  // black mudguard + wheels first
  G.fill(circ(152, -36, 46), INK);
  wheel(152, -33, 33, o.spin, PAL.yellow); wheel(-112, -36, 36, o.spin, PAL.yellow);
  const cab = roundPoly([[-196, -56, 10], [-200, -176, 10], [-188, -306, 34], [-144, -340, 26], [98, -340, 30], [172, -182, 10], [198, -130, 24], [198, -62, 16]]);
  G.fill(cab, PAL.navy);
  G.save(); G.clip(cab); G.tone(rect(-200, -340, 400, 300), PAL.cyan, 7, 0.3); G.restore();
  // seats
  G.shape(rr(-82, -214, 30, 80, 10), PAL.red, 4.5, 0.3); G.shape(rr(-80, -142, 96, 26, 9), PAL.red, 4.5, 0.3);
  G.shape(rr(4, -216, 16, 70, 7), INK, 3, 0);
  // handlebar + bulb horn
  G.stroke(poly([[150, -150], [124, -196], [110, -202]], false), 8);
  const hp = o.hornPress || 0;
  G.shape(poly([[136, -214], [164, -228 - hp * 3], [166, -204 + hp * 3], [138, -206]]), PAL.yellow, 3.5, 0.3);
  G.shape(ell(128, -212, 11 + hp * 2, 10 - hp * 4), INK, 3, 0);
  driverSeated(d);
  // green body
  const body = roundPoly([[-198, -50, 10], [-200, -172, 8], [-42, -172, 10], [-26, -92, 16], [84, -92, 16], [120, -182, 10], [170, -182, 14], [200, -128, 26], [200, -58, 16]]);
  G.shape(body, PAL.green, 7);
  G.save(); G.clip(body);
  G.fill(rect(-210, -148, 420, 16), PAL.yellow);
  for (let i = 0; i < 4; i++) { const x = -180 + i * 34; G.fill(poly([[x, -108], [x + 11, -120], [x + 22, -108], [x + 11, -96]]), PAL.yellow); }
  G.tone(rect(-210, -86, 420, 40), PAL.greenD, 7, 0.46);
  G.fill(circ(-112, -38, 46), INK);
  G.restore();
  K.lineWidth = 3 * G.lw; K.stroke(poly([[-200, -148], [-37, -148]], false)); K.stroke(poly([[-200, -132], [-34, -132]], false));
  G.stroke(body, 7);
  // canopy
  const can = roundPoly([[-202, -170, 6], [-190, -306, 34], [-144, -342, 26], [98, -342, 12], [88, -314, 6], [-70, -314, 16], [-84, -262, 10], [-88, -170, 4]]);
  G.shape(can, PAL.yellow, 7);
  G.save(); G.clip(can); G.tone(rect(-210, -230, 130, 64), PAL.orange, 7, 0.42); G.tone(rect(-150, -324, 260, 12), PAL.orange, 7, 0.36); G.restore();
  G.brush([[-170, -330], [-176, -250], [-178, -176]], 3.5, 3); G.brush([[-112, -338], [-100, -316]], 3.5, 3);
  windowGlass(rr(-172, -282, 62, 54, 20), -140, -255, 30);
  for (let i = 0; i < 6; i++) { const x = -196 + i * 19; G.shape(circ(x + 9, -168, 9), i % 2 ? PAL.red : PAL.cream, 3.5, 0.2); }
  // windshield
  const ws = poly([[90, -338], [102, -340], [176, -186], [152, -184]]);
  G.shape(ws, PAL.glass, 5.5, 0.4); G.brush([[104, -318], [146, -232]], 4, 0, PAL.white);
  // meter, mirror, tassel
  G.shape(rr(92, -232, 22, 28, 5), PAL.cream, 3.5, 0.3); G.fill(rr(96, -227, 14, 8, 2), PAL.red);
  G.stroke(poly([[140, -248], [172, -266]], false), 5); G.shape(ell(178, -272, 9, 14, 0.3), PAL.glass, 4, 0.3);
  const sw = Math.sin((o.t || 0) * 9) * 3 + (o.swing || 0);
  G.stroke(poly([[-44, -314], [-44 + sw, -292]], false), 3); G.shape(ell(-44 + sw * 1.4, -284, 6, 9), PAL.red, 3, 0.2);
  // headlight, bumper, plate, exhaust
  G.shape(circ(198, -112, 15), PAL.cream, 5, 0.4); G.fill(circ(199, -112, 7), PAL.yellow);
  G.shape(rr(-222, -70, 30, 11, 5), PAL.grey, 4, 0.3);
  G.shape(rr(-190, -100, 46, 24, 4), PAL.cream, 3.5, 0); for (let i = 0; i < 4; i++) G.fill(rect(-183 + i * 9, -93, 5, 10), INK);
}

// ---- props
function puff(x, y, r, col = PAL.white, seed = 0) {
  G.cloud([[x, y, r], [x - r * 0.9, y + r * 0.25, r * 0.7], [x + r * 0.9, y + r * 0.2, r * 0.75], [x + r * 0.2, y - r * 0.6, r * 0.7], [x - r * 0.4 + hash(seed) * 4, y + r * 0.6, r * 0.6]], col, 4.5);
}
function drop(x, y, s, rot = 0) {
  G.at(x, y, rot, s, s, () => { G.shape(smoothP([[0, -20], [9, -2], [8, 10], [0, 15], [-8, 10], [-9, -2]]), PAL.glass, 3.5, 0.4); G.brush([[-3, 2], [-3, 9]], 3, 0, PAL.white); });
}
function twinkle(x, y, r, rot = 0, col = PAL.white) {
  const pts = []; for (let i = 0; i < 8; i++) { const a = rot + i / 8 * TAU, rr_ = i % 2 ? r * 0.22 : r; pts.push([x + Math.cos(a) * rr_, y + Math.sin(a) * rr_]); }
  G.shape(poly(pts), col, 4, 0.4);
}
function parachute(sway, col = PAL.red) {     // origin = load hook, canopy above
  G.save(); G.rotate(sway);
  for (const x of [-92, -46, 0, 46, 92]) G.stroke(poly([[x, -170], [0, 0]], false), 2.5);
  const can = new Path2D(); can.moveTo(-100, -170); can.bezierCurveTo(-100, -300, 100, -300, 100, -170);
  for (let i = 3; i >= 0; i--) can.quadraticCurveTo(-100 + i * 50 + 25, -150, -100 + i * 50, -170);
  can.closePath();
  G.shape(can, col, 5.5);
  G.save(); G.clip(can);
  G.fill(poly([[-50, -170], [-30, -300], [30, -300], [0, -170]]), PAL.cream); G.fill(poly([[50, -170], [60, -300], [130, -300], [100, -170]]), PAL.cream);
  G.tone(rect(-110, -215, 220, 60), PAL.navy, 7, 0.36);
  G.restore(); G.stroke(can, 5.5);
  G.restore();
}
function hubcap(x, y, r, rot) { G.at(x, y, rot, 1, 1, () => { G.shape(circ(0, 0, r), PAL.cream, 4, 0.4); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; G.fill(circ(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.13), INK); } G.fill(circ(0, 0, r * 0.2), INK); }); }
function slipper(x, y, rot, s = 1) { G.at(x, y, rot, s, s, () => { G.shape(rr(-26, -9, 52, 18, 9), PAL.cyan, 4, 0.4); G.brush([[-6, -9], [8, -22], [20, -9]], 5, 3); G.brush([[8, -22], [8, -9]], 4, 3); }); }
const VEH = { hatch: carHatch, taxi: carTaxi, jeep: carJeep, truck, bus, cow };
