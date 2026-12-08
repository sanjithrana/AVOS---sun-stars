#!/usr/bin/env node
// node score.js  ->  score.wav next to this file   (10 s, 48 kHz stereo, all made in code, fixed seed)
// 0-2 street idle (engines, far honks) | 2.95-3.75 breath in | 4-4.85 tension | 5.0 huge horn + boom + whoosh
// | 6.5-7.3 "ting" for each vehicle gone | 8.5 sunglasses ting | 8.8-10 happy putter + tiny riff
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SR = 48000, DUR = 10, N = SR * DUR, L = new Float32Array(N), R = new Float32Array(N);
let seed = 9001; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan) ; R[i] += v * (1 + pan); } };
const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5));

// engines idling: a few low pulse trains + rumble noise, fading out when the jam is gone
{
  let lp = 0;
  const eng = [[23, 0.09, -0.5], [31, 0.07, 0.5], [17.5, 0.09, 0.1], [27, 0.06, -0.2]];
  for (let i = 0; i < N; i++) {
    const t = i / SR, k = (1 - sm(4.95, 5.05, t)) * (1 - 0.45 * sm(1.95, 2.1, t));
    if (k <= 0) continue;
    lp += 0.02 * (rnd() - lp);
    let l = lp * 1.6, r = lp * 1.6;
    for (const [f, a, pan] of eng) { const ph = (t * f) % 1, v = Math.exp(-ph * 7) * Math.sin(2 * Math.PI * (70 + f) * t) * a; l += v * (1 - pan); r += v * (1 + pan); }
    L[i] += l * k; R[i] += r * k;
  }
}
// small far honks from other cars
function honk(t0, f, len, amp, pan) {
  for (let j = 0; j < SR * len; j++) { const tt = j / SR, env = Math.min(1, tt / 0.01, (len - tt) / 0.03); add(Math.floor(t0 * SR) + j, (saw(f * tt) * 0.5 + saw(f * 1.26 * tt) * 0.4) * env * amp, pan); }
}
honk(0.35, 520, 0.16, 0.07, -0.6); honk(0.58, 520, 0.22, 0.07, -0.6); honk(1.15, 410, 0.3, 0.06, 0.6); honk(1.72, 640, 0.12, 0.055, 0.2); honk(2.3, 410, 0.2, 0.014, 0.6); honk(3.2, 520, 0.14, 0.012, -0.6);
// lazy moo at 0.9
for (let j = 0; j < SR * 0.7; j++) { const tt = j / SR, f = 150 - 30 * tt + 12 * Math.sin(tt * 30), env = Math.sin(Math.min(1, tt / 0.7) * Math.PI); add(Math.floor(0.85 * SR) + j, Math.tanh(saw(f * tt) * 1.5) * env * 0.06 * (0.6 + 0.4 * Math.sin(tt * 9)), 0.5); }
// panel slams
function thud(t0, amp) { for (let j = 0; j < SR * 0.25; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, (Math.sin(2 * Math.PI * (120 - 200 * tt) * tt) * Math.exp(-tt * 22) + rnd() * 0.3 * Math.exp(-tt * 60)) * amp); } }
thud(2.0, 0.3); thud(2.55, 0.14); thud(4.0, 0.3);
// breath in: band-passed noise sweeping up
{
  let b1 = 0, b2 = 0;
  for (let j = 0; j < SR * 0.95; j++) {
    const tt = j / SR, u = tt / 0.95, fc = 500 + 2600 * u * u, w = 2 * Math.PI * fc / SR, q = 0.25;
    const x = rnd(); b1 += w * (x - b1 - q * b2 * 4); b2 += w * b1;   // crude state-variable band-pass
    const env = Math.pow(Math.sin(Math.min(1, u) * Math.PI * 0.5), 1.5) * (u > 0.9 ? (1 - u) / 0.1 : 1);
    add(Math.floor(2.92 * SR) + j, Math.max(-1, Math.min(1, b1)) * env * 0.9, Math.sin(tt * 30) * 0.2);
  }
}
// tension: rising creak while the thumb lifts, then a click
for (let j = 0; j < SR * 0.8; j++) { const tt = j / SR, u = tt / 0.8, f = 180 + 520 * u * u; add(Math.floor(4.05 * SR) + j, Math.sin(2 * Math.PI * (180 * tt + 520 * tt * tt * tt / (3 * 0.64))) * 0.16 * u * (0.6 + 0.4 * Math.sin(tt * 70)), 0); }
// THE HORN: fat two-reed blast with a wobble, boom, whoosh
{
  const t0 = 5.0, len = 1.55;
  let p1 = 0, p2 = 0, p3 = 0;
  for (let j = 0; j < SR * len; j++) {
    const tt = j / SR, bend = 1 + 0.05 * Math.exp(-tt * 9) - 0.03 * sm(1.1, 1.55, tt), vib = 1 + 0.012 * Math.sin(tt * 44);
    p1 += 392 * bend * vib / SR; p2 += 494 * bend * vib / SR; p3 += 196 * bend / SR;
    const env = Math.min(1, tt / 0.012) * (1 - sm(1.2, 1.55, tt));
    const v = Math.tanh((saw(p1) + saw(p2) * 0.9 + saw(p1 * 1.006) * 0.5 + saw(p3) * 0.6) * 1.6) * env * 0.42;
    add(Math.floor(t0 * SR) + j, v, Math.sin(tt * 9) * 0.25);
  }
  for (let j = 0; j < SR * 1.2; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, Math.sin(2 * Math.PI * (38 * tt + 30 * (1 - Math.exp(-tt * 8)) / 8)) * Math.exp(-tt * 3.2) * 0.75); }
  let b1 = 0, b2 = 0;
  for (let j = 0; j < SR * 2.2; j++) {
    const tt = j / SR, u = tt / 2.2, fc = 300 + 3200 * u, w = 2 * Math.PI * fc / SR;
    const x = rnd(); b1 += w * (x - b1 - b2); b2 += w * b1;
    add(Math.floor(t0 * SR) + j, Math.max(-1, Math.min(1, b1)) * Math.min(1, tt / 0.02) * Math.pow(1 - u, 1.6) * 0.33, Math.sin(tt * 3) * 0.5);
  }
}
// every vehicle whistles up and goes "ting"
function bell(t0, f0, amp, decay = 3, pan = 0) {
  for (let j = 0; j < SR * 1.4; j++) { const tt = j / SR; let v = 0; for (const [m, a] of [[1, 1], [2.01, 0.4], [2.76, 0.25], [5.4, 0.1]]) v += Math.sin(2 * Math.PI * f0 * m * tt) * a * Math.exp(-tt * decay * m * 0.7); add(Math.floor(t0 * SR) + j, v * amp * Math.min(1, tt / 0.003), pan); }
}
const fl = [[0.10, 1.7, -0.7], [0.06, 2.0, -0.3], [0.03, 1.6, 0.2], [0.12, 1.7, 0.7], [0.05, 1.8, -0.6], [0.0, 2.3, 0.5], [0.1, 1.5, 0.8], [0.08, 1.9, -0.1], [0.07, 1.7, 0.1]];
fl.forEach(([d, dur, pan], k) => {
  let ph = 0;
  for (let j = 0; j < SR * dur; j++) { const u = j / (SR * dur), f = 500 + 1900 * u * u + k * 40; ph += f / SR; add(Math.floor((5 + d) * SR) + j, Math.sin(2 * Math.PI * ph) * 0.05 * Math.sin(u * Math.PI) * (1 - u * 0.5), pan); }
  bell(5 + d + dur, 1760 + k * 157, 0.11, 4, pan);
});
// things dropping back: hubcap clang, slipper slap
bell(7.35, 620, 0.06, 7, 0.4); bell(7.36, 933, 0.04, 8, 0.4); thud(7.5, 0.1);
// quiet street air + two bird chirps
{ let lp = 0; for (let i = Math.floor(6.4 * SR); i < N; i++) { const t = i / SR; lp += 0.05 * (rnd() - lp); const v = lp * 0.05 * sm(6.4, 7.2, t); L[i] += v; R[i] += v; } }
for (const [t0, f] of [[7.75, 3200], [7.9, 3600], [8.12, 3300]]) for (let j = 0; j < SR * 0.09; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, Math.sin(2 * Math.PI * (f + 900 * Math.sin(tt * 60)) * tt) * Math.sin(tt / 0.09 * Math.PI) * 0.03, -0.4); }
// sunglasses: swish + glint
{ let lp = 0; for (let j = 0; j < SR * 0.2; j++) { const tt = j / SR; lp += 0.3 * (rnd() - lp); add(Math.floor(8.32 * SR) + j, lp * Math.sin(tt / 0.2 * Math.PI) * 0.12, 0.1); } }
bell(8.53, 2093, 0.22, 3); bell(8.58, 3136, 0.14, 3.5); bell(8.63, 4186, 0.08, 4);
// happy putter: two-stroke pops speeding up
{
  let ph = 0, lp = 0;
  for (let i = Math.floor(8.0 * SR); i < N; i++) {
    const t = i / SR, rate = t < 8.8 ? 11 : 11 + 13 * sm(8.8, 9.7, t);
    ph += rate / SR; const p = ph % 1; lp += 0.25 * (rnd() - lp);
    const amp = (t < 8.8 ? 0.2 : 0.4) * sm(8.0, 8.15, t);
    const v = (Math.sin(2 * Math.PI * (95 + rate * 2) * p / rate * 6) * Math.exp(-p * 6) * 0.9 + lp * Math.exp(-p * 9) * 0.8) * amp;
    L[i] += v * 0.9; R[i] += v * 1.1;
  }
}
// tiny bouncy riff (original): plucks on a major pentatonic
function pluck(t0, f, amp) { for (let j = 0; j < SR * 0.4; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, (Math.sin(2 * Math.PI * f * tt) + 0.4 * Math.sin(4 * Math.PI * f * tt) * Math.exp(-tt * 14)) * Math.exp(-tt * 9) * amp * Math.min(1, tt / 0.003), 0); } }
[[8.84, 523.25], [8.98, 659.25], [9.12, 783.99], [9.33, 659.25], [9.47, 880], [9.68, 1046.5]].forEach(([t0, f]) => { pluck(t0, f, 0.24); pluck(t0, f / 2, 0.13); });

let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.9 / Math.max(peak, 1e-6), buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, i / (SR * 0.05), (N - i) / (SR * 0.25));
  buf.writeInt16LE(Math.round(Math.tanh(L[i] * g * 1.2) * fade * 30000), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.tanh(R[i] * g * 1.2) * fade * 30000), 46 + i * 4);
}
const out = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'score.wav');
fs.writeFileSync(out, buf); console.log('wrote', out, 'peak before gain', peak.toFixed(3));
