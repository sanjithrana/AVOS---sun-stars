#!/usr/bin/env node
// node score.js [out.wav]  (default: score.wav next to this file)   (10 s, 48 kHz stereo, all made in code, fixed seed)
// quiet room tone | paper rustle on the hops | "idea" chirp 2.2 | grab tick 3.67 | rubbing strokes synced to the
// six bars (4.2-6.8) | eraser toss + bounces 7.07-8.2 | wing shake 7.14 | take-off flutter 7.8+ | rising happy chirps
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SR = 48000, DUR = 10, N = SR * DUR, L = new Float32Array(N), R = new Float32Array(N), PI = Math.PI;
let seed = 60606; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan * 0.6); R[i] += v * (1 + pan * 0.6); } };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// room tone: very soft low-passed noise + a faint hum
{ let a = 0, b = 0; for (let i = 0; i < N; i++) { const t = i / SR; a += 0.012 * (rnd() - a); b += 0.012 * (rnd() - b); const hum = 0.004 * Math.sin(2 * PI * 100 * t) + 0.002 * Math.sin(2 * PI * 200 * t + 1); L[i] += a * 0.22 + hum; R[i] += b * 0.22 + hum; } }
// band-passed noise burst (paper / rubber / wing). f = centre Hz, q = narrowness, env(tt in 0..1)
function burst(t0, len, f, q, amp, pan, env, fEnd) {
  let lo = 0, bp = 0; const n = Math.floor(len * SR);
  for (let j = 0; j < n; j++) {
    const u = j / n, ff = fEnd ? f + (fEnd - f) * u : f, k = 2 * Math.sin(PI * ff / SR);
    const hi = rnd() - lo - q * bp; bp += k * hi; lo += k * bp;
    add(Math.floor(t0 * SR) + j, bp * amp * env(u), pan);
  }
}
const hump = (u) => Math.sin(PI * u) ** 1.5, tick = (u) => Math.exp(-u * 7) * Math.min(1, u * 40);
// chirp: sine with pitch glide, light 2nd harmonic and fast vibrato
function chirp(t0, len, f0, f1, amp, pan = 0, vib = 0) {
  let ph = 0; const n = Math.floor(len * SR);
  for (let j = 0; j < n; j++) { const u = j / n, f = f0 + (f1 - f0) * (u * u * (3 - 2 * u)) + vib * Math.sin(2 * PI * 34 * j / SR); ph += 2 * PI * f / SR; const env = Math.sin(PI * Math.min(1, u * 1.02)) ** 0.8 * Math.min(1, u * 14); add(Math.floor(t0 * SR) + j, (Math.sin(ph) + 0.28 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph)) * amp * env, pan); }
}
function thud(t0, f, amp, pan) { for (let j = 0; j < SR * 0.16; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, (Math.sin(2 * PI * (f - 120 * tt) * tt) * Math.exp(-tt * 34) + rnd() * 0.25 * Math.exp(-tt * 120)) * amp, pan); } }

// 0-2: a small sad sigh (airy falling tone) and a paper creak
burst(0.4, 0.5, 900, 0.9, 0.035, -0.1, hump, 500);
chirp(0.62, 0.34, 1500, 1050, 0.022, -0.1);
burst(1.35, 0.18, 2600, 0.7, 0.03, 0.3, hump);
// 2.2: idea chirps (two quick rising notes)
chirp(2.2, 0.09, 2300, 3300, 0.11, -0.1); chirp(2.31, 0.13, 2900, 4300, 0.12, -0.1, 60);
// 2.5-3.05: hop down - wing rustle, feet landing
for (const [t0, a] of [[2.64, 0.08], [2.76, 0.07], [2.88, 0.06]]) burst(t0, 0.09, 1500, 0.8, a, 0, hump, 700);
thud(3.0, 210, 0.16, 0.15); burst(3.0, 0.07, 3200, 0.8, 0.05, 0.15, tick);
// 3.3-3.67: stretch (little rising creak) and the grab (rubber tick)
chirp(3.36, 0.24, 500, 900, 0.03, 0.3);
thud(3.67, 300, 0.14, 0.45); burst(3.67, 0.05, 1800, 0.6, 0.07, 0.45, tick);
chirp(3.95, 0.1, 2600, 3400, 0.07, 0.2);
// 4.2-6.8: rubbing. Each bar = 5 half strokes (2.5 back-and-forth), alternating pitch like a real eraser
{
  const BT = [4.2, 4.69, 5.16, 5.61, 6.04, 6.43, 6.8];
  for (let k = 0; k < 6; k++) {
    const d = BT[k + 1] - BT[k], s0 = BT[k] + 0.16 * d, sd = d * 0.84 / 5, pan = 0.4 - k * 0.14;
    thud(BT[k] + 0.14 * d, 240, 0.05, pan);                                     // little hop to the next bar
    for (let j = 0; j < 5; j++) burst(s0 + j * sd, sd * 0.95, j % 2 ? 1500 : 1150, 0.55, 0.2 + 0.015 * k, pan, hump, j % 2 ? 1150 : 1500);
    for (let j = 0; j < 4; j++) burst(s0 + (j + rnd() * 0.3 + 0.5) * sd * 1.1, 0.012, 5200, 0.9, 0.035, pan + rnd() * 0.2, tick);  // crumbs
    chirp(BT[k + 1] - 0.08, 0.07, 2500 + k * 200, 3200 + k * 260, 0.055 + 0.01 * k, pan - 0.2);                                  // more excited each bar
  }
}
// 7.07: toss whoosh, then the eraser's rubbery bounces
burst(7.05, 0.2, 700, 0.8, 0.09, 0.2, hump, 1700);
thud(7.57, 190, 0.3, 0.45); thud(7.87, 210, 0.17, 0.55); thud(8.05, 230, 0.09, 0.6);
for (let i = 0; i < 4; i++) thud(8.19 + i * 0.285, 250, 0.03 * Math.exp(-i * 0.7), 0.6);
// 7.14-7.5: wing shake
for (let i = 0; i < 6; i++) burst(7.14 + i * 0.066, 0.06, 1400, 0.8, 0.08 * Math.sin(PI * (i + 0.5) / 6), -0.1 + (i % 2 ? 0.15 : -0.15), hump, 900);
chirp(7.34, 0.08, 2800, 3500, 0.06, -0.1);
// 7.5-7.78: crouch (falling creak), 7.8 launch whoosh
chirp(7.5, 0.26, 800, 520, 0.03, -0.1);
burst(7.79, 0.3, 500, 0.8, 0.14, 0, hump, 2200);
// 7.8-9.5: wing flaps (one down-beat every 4 drawings = 0.267 s), drifting right and away
for (let i = 0; i < 7; i++) { const t0 = 7.8 + i * 0.2667, far = sm(9.0, 9.6, t0); burst(t0, 0.13, 1000, 0.75, 0.13 * (1 - 0.7 * far), -0.1 + i * 0.12, hump, 500); burst(t0 + 0.135, 0.09, 1500, 0.8, 0.05 * (1 - 0.7 * far), -0.1 + i * 0.12, hump); }
// happy rising chirps through the loop, a last far one as it leaves
chirp(8.22, 0.1, 2500, 3300, 0.13, 0.1); chirp(8.35, 0.1, 2900, 3800, 0.13, 0.15); chirp(8.48, 0.16, 3300, 4700, 0.14, 0.2, 70);
chirp(9.0, 0.09, 3000, 3900, 0.09, 0.4); chirp(9.12, 0.2, 3500, 5200, 0.08, 0.5, 70);
// tiny soft shimmer so the held last beat is not empty
for (const [t0, f] of [[9.3, 1568], [9.5, 1976], [9.7, 2349]]) for (let j = 0; j < SR * 0.7; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, Math.sin(2 * PI * f * tt) * Math.exp(-tt * 6) * 0.022 * Math.min(1, tt * 200), 0.2); }

// fades, soft limit, write wav
let peak = 0; for (let i = 0; i < N; i++) { const t = i / SR, f = Math.min(1, t / 0.05) * Math.min(1, (DUR - t) / 0.25); L[i] = Math.tanh(L[i] * 1.6) * f; R[i] = Math.tanh(R[i] * 1.6) * f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const gain = 0.8 / peak, buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] * gain * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * gain * 32767), 46 + i * 4); }
const out = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'score.wav');
fs.writeFileSync(out, buf); console.log('wrote ' + out + ' peak ' + peak.toFixed(3));
