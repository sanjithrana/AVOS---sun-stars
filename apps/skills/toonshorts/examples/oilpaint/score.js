#!/usr/bin/env node
// node score.js [out.wav]  (default: score.wav next to this file)   (10 s, 48 kHz stereo, all made in code, fixed seed)
// dry wind 0-5 | two shuffling steps 0.5, 1.05 | sigh 1.6 | tin can clinks 2.4, 2.9 + slosh | four water drops
// 3.34-4.14 | warm pad swelling D -> G -> D from 4.1 | brush swishes while the world repaints | rising stem tone |
// petal plucks 6.9 | birdsong 6.8+ | soft hat pat 8.0 | gentle chime 8.5
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SR = 48000, DUR = 10, N = SR * DUR, L = new Float32Array(N), R = new Float32Array(N), PI = Math.PI;
let seed = 31337; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan * 0.6); R[i] += v * (1 + pan * 0.6); } };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hump = (u) => Math.sin(PI * u) ** 1.5, tick = (u) => Math.exp(-u * 7) * Math.min(1, u * 40);

// band-passed noise burst. f = centre Hz (glides to fEnd), q = narrowness, env(u in 0..1)
function burst(t0, len, f, q, amp, pan, env, fEnd) {
  let lo = 0, bp = 0; const n = Math.floor(len * SR);
  for (let j = 0; j < n; j++) {
    const u = j / n, ff = fEnd ? f + (fEnd - f) * u : f, k = 2 * Math.sin(PI * ff / SR);
    const hi = rnd() - lo - q * bp; bp += k * hi; lo += k * bp;
    add(Math.floor(t0 * SR) + j, bp * amp * env(u), pan);
  }
}
function chirp(t0, len, f0, f1, amp, pan = 0, vib = 0) {
  let ph = 0; const n = Math.floor(len * SR);
  for (let j = 0; j < n; j++) { const u = j / n, f = f0 + (f1 - f0) * (u * u * (3 - 2 * u)) + vib * Math.sin(2 * PI * 34 * j / SR); ph += 2 * PI * f / SR; const env = Math.sin(PI * Math.min(1, u * 1.02)) ** 0.8 * Math.min(1, u * 14); add(Math.floor(t0 * SR) + j, (Math.sin(ph) + 0.25 * Math.sin(2 * ph)) * amp * env, pan); }
}
function thud(t0, f, amp, pan) { for (let j = 0; j < SR * 0.18; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, (Math.sin(2 * PI * (f - 110 * tt) * tt) * Math.exp(-tt * 30) + rnd() * 0.25 * Math.exp(-tt * 110)) * amp, pan); } }
// struck metal / bell: partials [ratio, amp, decay]
function ring(t0, f, parts, amp, pan, len = 1.2) { for (let j = 0; j < SR * len; j++) { const tt = j / SR; let s = 0; for (const [r, a, d] of parts) s += Math.sin(2 * PI * f * r * tt) * a * Math.exp(-tt * d); add(Math.floor(t0 * SR) + j, s * amp * Math.min(1, tt * 900), pan); } }
const TIN = [[1, 1, 16], [2.31, 0.7, 22], [3.87, 0.5, 30], [5.43, 0.35, 40], [7.9, 0.2, 55]];
const BELL = [[1, 1, 2.2], [2.0, 0.45, 3], [2.76, 0.35, 4], [5.4, 0.16, 7], [8.9, 0.07, 10]];

// ---- dry wind (two slow-wandering band-passed noise layers), gone once the garden arrives
{
  let lo1 = 0, bp1 = 0, lo2 = 0, bp2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, g = (1 - sm(4.1, 5.6, t)) * (0.75 + 0.25 * Math.sin(t * 1.3) + 0.2 * Math.sin(t * 0.47 + 1));
    if (g <= 0.0005) continue;
    const f1 = 420 + 160 * Math.sin(t * 0.9) + 90 * Math.sin(t * 2.3), f2 = 950 + 300 * Math.sin(t * 0.6 + 2);
    let k = 2 * Math.sin(PI * f1 / SR), hi = rnd() - lo1 - 0.35 * bp1; bp1 += k * hi; lo1 += k * bp1;
    k = 2 * Math.sin(PI * f2 / SR); hi = rnd() - lo2 - 0.5 * bp2; bp2 += k * hi; lo2 += k * bp2;
    L[i] += (bp1 * 0.15 + bp2 * 0.045) * g; R[i] += (bp1 * 0.11 + bp2 * 0.075) * g;
  }
}
// ---- shuffling steps: gritty scrape then a soft boot thud
for (const [t0, pan] of [[0.2, -0.3], [0.74, -0.2]]) { burst(t0, 0.3, 900, 0.9, 0.2, pan, hump, 1500); for (let k = 0; k < 6; k++) burst(t0 + 0.04 + k * 0.04, 0.02, 3000, 0.9, 0.06, pan, tick); thud(t0 + 0.33, 120, 0.34, pan); }
// ---- sigh: breath in, long airy breath out, falling
burst(1.32, 0.28, 1500, 0.9, 0.03, -0.2, hump, 2100);
burst(1.62, 0.6, 1300, 0.8, 0.13, -0.2, (u) => Math.sin(PI * Math.pow(u, 0.6)), 600);
// ---- tin can: handle creak + clink on the lift, bigger clink on the tip, water slosh inside
chirp(2.05, 0.3, 620, 760, 0.015, -0.05, 12);
ring(2.36, 1450, TIN, 0.09, -0.05, 0.5);
ring(2.86, 1180, TIN, 0.14, 0.05, 0.6); ring(2.9, 1900, TIN, 0.065, 0.1, 0.4);
burst(2.5, 0.5, 500, 0.7, 0.07, 0, hump, 900); burst(2.72, 0.3, 700, 0.6, 0.05, 0.05, hump, 1200);
// ---- four drops: a little whistle down, then a plump "bloop" with a splash
[3.34, 3.60, 3.86, 4.14].forEach((t0, i) => {
  const f = 520 + i * 70;
  for (let j = 0; j < SR * 0.22; j++) { const tt = j / SR, ph = 2 * PI * (f * tt + 1500 * tt * tt); add(Math.floor(t0 * SR) + j, Math.sin(ph) * Math.exp(-tt * 20) * 0.26 * Math.min(1, tt * 500), 0.15); }
  burst(t0, 0.12, 2600, 0.8, 0.07, 0.15, tick, 4200);
  chirp(t0 + 0.09, 0.06, 1500 + i * 120, 2100 + i * 150, 0.04, 0.2);
});
// ---- warm pad: D (4.1) -> G/D (5.9) -> D with the high third (7.3). slow attack, soft detuned voices
function pad(t0, t1, freqs, amp, att = 0.9, rel = 1.0) {
  const i0 = Math.floor(t0 * SR), i1 = Math.min(N, Math.floor((t1 + rel) * SR));
  freqs.forEach((f, k) => {
    const det = 1 + 0.0025 * (k % 2 ? 1 : -1), pan = (k / (freqs.length - 1) - 0.5) * 0.8, a = amp / Math.sqrt(freqs.length) * (f > 500 ? 0.6 : 1);
    for (let i = i0; i < i1; i++) {
      const t = i / SR, tt = t - t0, e = sm(0, att, tt) * (1 - sm(t1, t1 + rel, t)), trem = 1 + 0.06 * Math.sin(2 * PI * 0.7 * t + k);
      const p1 = 2 * PI * f * tt, p2 = 2 * PI * f * det * tt;
      const s = Math.sin(p1) + 0.32 * Math.sin(2 * p1 + 0.5) + 0.12 * Math.sin(3 * p1) + 0.05 * Math.sin(4 * p2);
      const s2 = Math.sin(p2 + 1) + 0.30 * Math.sin(2 * p2) + 0.10 * Math.sin(3 * p2 + 0.4);
      L[i] += s * a * e * trem * (1 - pan * 0.5); R[i] += s2 * a * e * trem * (1 + pan * 0.5);
    }
  });
}
const D3 = 146.83, A3 = 220, D4 = 293.66, Fs4 = 369.99, A4 = 440, E5 = 659.25, G3 = 196, B3 = 246.94, G4 = 392, B4 = 493.88, D5 = 587.33, Fs5 = 739.99, A5 = 880, D2 = 73.42, G2 = 98;
pad(4.1, 5.9, [D3, A3, D4, Fs4, A4], 0.10, 1.3, 0.9);
pad(5.8, 7.3, [G2 * 2, D4, G4, B4, D5], 0.15, 0.8, 0.9);
pad(7.2, 9.6, [D3, A3, D4, Fs4, A4, D5, Fs5], 0.19, 0.7, 0.5);
pad(4.3, 9.6, [D2, D2 * 2.003], 0.07, 2.0, 0.5);
// ---- brush swishes: short ones for the ground ring, long sweeping ones for the sky
{
  let t0 = 4.08, k = 0;
  while (t0 < 6.4) { burst(t0, 0.22 + 0.06 * (k % 3), 1400 + 300 * (k % 4), 0.9, 0.055 + 0.02 * sm(4.1, 5, t0), (k % 2 ? 0.5 : -0.5) * sm(4.1, 5.5, t0), hump, 3000 + 400 * (k % 3)); t0 += 0.19 + 0.05 * ((k * 7) % 3); k++; }
  for (const [ts, pan] of [[5.78, 0.1], [6.12, -0.5], [6.42, 0.5], [6.72, -0.3], [7.0, 0.4], [7.28, -0.5], [7.52, 0.2]]) burst(ts, 0.42, 700, 0.8, 0.10, pan, hump, 2600);
}
// ---- the stem shoots up: soft rising tone with a flutter, then petal plucks as the head opens
{ let ph = 0; for (let j = 0; j < SR * 1.75; j++) { const tt = j / SR, u = tt / 1.75, f = 196 * Math.pow(3.0, u * u) * (1 + 0.012 * Math.sin(2 * PI * 7 * tt)); ph += 2 * PI * f / SR; add(Math.floor(5.05 * SR) + j, (Math.sin(ph) + 0.3 * Math.sin(2 * ph)) * 0.06 * Math.sin(PI * Math.pow(u, 0.8)) , 0.15); } }
[[6.82, D5], [6.94, Fs5], [7.06, A5], [7.2, D5 * 2], [7.36, Fs5 * 2]].forEach(([t0, f], i) => ring(t0, f, [[1, 1, 7], [2, 0.3, 10], [3, 0.12, 14]], 0.07, 0.1 + i * 0.05, 0.8));
// ---- birdsong: two birds answering each other
function bird(t0, base, pan, n) { for (let i = 0; i < n; i++) chirp(t0 + i * 0.085, 0.06, base + (i % 2 ? 500 : 0), base + 900 - (i % 3) * 200, 0.05, pan, 50); }
bird(6.75, 3100, -0.6, 3); bird(7.45, 3900, 0.6, 4); bird(8.05, 3000, -0.5, 2); chirp(8.3, 0.2, 3600, 2500, 0.05, -0.5, 80);
bird(8.75, 4100, 0.6, 3); bird(9.2, 3200, -0.4, 4); chirp(9.62, 0.16, 4200, 3300, 0.035, 0.5, 60);
// ---- hat pushed back: soft straw rustle + pat
burst(7.82, 0.22, 2600, 0.8, 0.05, -0.25, hump, 1600); thud(8.0, 170, 0.1, -0.25);
// ---- gentle final chime
ring(8.5, D5 * 2, BELL, 0.085, 0.1, 1.4); ring(8.5, A5, BELL, 0.05, -0.1, 1.4); ring(9.05, Fs5 * 2, BELL, 0.035, 0.2, 0.9);

// fades, soft limit, write wav
let peak = 0; for (let i = 0; i < N; i++) { const t = i / SR, f = Math.min(1, t / 0.05) * Math.min(1, (DUR - t) / 0.3); L[i] = Math.tanh(L[i] * 1.6) * f; R[i] = Math.tanh(R[i] * 1.6) * f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const gain = 0.8 / peak, buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] * gain * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * gain * 32767), 46 + i * 4); }
const out = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'score.wav');
fs.writeFileSync(out, buf); console.log('wrote ' + out + ' peak ' + peak.toFixed(3));
