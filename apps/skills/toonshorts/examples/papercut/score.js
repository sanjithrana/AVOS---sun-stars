#!/usr/bin/env node
// node score.js [score.wav]   (default: score.wav next to this file)
// Code-made sound for Chai Flood (10 s, 48 kHz stereo, seeded): soft street ambience (far traffic hum,
// birds), a calm santoor-ish tune with a light tabla pattern that never hurries, stove hiss, a whoosh on
// the kettle flourish, a long pour that rises in pitch as the glass fills, a glass ting, the overflow
// blub, a water rush that builds as the lane floods, paper rustles on every wave strip, a dog yip, a
// wooden creak as the stall lifts, a bicycle bell, a moo, and a little shrug boing. Timing from timeline.js.
import fs from 'node:fs';
import * as TL from './src/timeline.js';

const out = process.argv[2] || decodeURIComponent(new URL('./score.wav', import.meta.url).pathname);
const SR = 48000, DUR = 10, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 4242;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const nz = () => rnd() * 2 - 1;
const TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function put(i, v, pan = 0) { if (i < 0 || i >= N) return; L[i] += v * (1 - pan) * 0.5; R[i] += v * (1 + pan) * 0.5; }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// band-passed noise with time-varying centre/amp: fc(u), amp(u)
function bandNoise(t0, d, fc, amp, pan = 0, Q = 0.3) {
  let lo = 0, bp = 0; const i0 = Math.floor(t0 * SR), n = Math.floor(d * SR);
  for (let j = 0; j < n; j++) {
    const u = j / n, f = fc(u);
    const F = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR);
    const hp = nz() - lo - Q * bp; bp += F * hp; lo += F * bp;
    put(i0 + j, bp * amp(u, j / SR), typeof pan === 'function' ? pan(u) : pan);
  }
}
function pluck(t0, midi, amp, pan = 0) {        // santoor-like: bright hammered string with a shimmer
  const f = mtof(midi), i0 = Math.floor(t0 * SR);
  for (let j = 0; j < SR * 1.2; j++) {
    const tt = j / SR;
    const v = (Math.sin(TAU * f * tt) * Math.exp(-tt * 3.2) + 0.45 * Math.sin(TAU * f * 2.003 * tt) * Math.exp(-tt * 6)
      + 0.25 * Math.sin(TAU * f * 3.01 * tt) * Math.exp(-tt * 11) + 0.4 * Math.sin(TAU * f * 1.004 * tt) * Math.exp(-tt * 3.5)) * Math.min(1, tt / 0.002);
    put(i0 + j, v * amp, pan);
  }
}
function drum(t0, f0, f1, dec, amp, pan = 0, noise = 0) {
  const i0 = Math.floor(t0 * SR); let ph = 0;
  for (let j = 0; j < SR * 0.5; j++) {
    const tt = j / SR, f = f1 + (f0 - f1) * Math.exp(-tt * 25);
    ph += TAU * f / SR;
    put(i0 + j, (Math.sin(ph) + noise * nz() * Math.exp(-tt * 60)) * Math.exp(-tt * dec) * amp, pan);
  }
}
function tone(t0, d, f0, f1, amp, { pan = 0, vib = 0, vibF = 6, harm = [1, 0.4, 0.2], att = 0.01, rel = 0.06, form = null } = {}) {
  const i0 = Math.floor(t0 * SR), n = Math.floor(d * SR); let ph = 0;
  for (let j = 0; j < n; j++) {
    const tt = j / SR, u = j / n;
    const f = f0 * Math.pow(f1 / f0, u) * (1 + vib * Math.sin(TAU * vibF * tt));
    ph += TAU * f / SR;
    let v = 0; harm.forEach((h, k) => { v += Math.sin(ph * (k + 1)) * h; });
    const env = Math.min(1, tt / att) * Math.min(1, (d - tt) / rel);
    put(i0 + j, v * env * amp, pan);
  }
}
function ting(t0, f, amp, pan = 0, dec = 5) {
  const i0 = Math.floor(t0 * SR);
  for (let j = 0; j < SR * 1.2; j++) {
    const tt = j / SR;
    const v = Math.sin(TAU * f * tt) * Math.exp(-tt * dec) + 0.5 * Math.sin(TAU * f * 2.76 * tt) * Math.exp(-tt * dec * 1.8) + 0.25 * Math.sin(TAU * f * 5.4 * tt) * Math.exp(-tt * dec * 3);
    put(i0 + j, v * amp * Math.min(1, tt / 0.001), pan);
  }
}
function rustle(t0, d, amp, pan) {       // paper: crinkly micro-clicks inside a soft noise swell
  bandNoise(t0, d, (u) => 2500 + 1500 * Math.sin(u * 9), (u) => amp * 0.5 * Math.sin(Math.PI * u), pan, 0.5);
  const n = Math.floor(d * 70);
  for (let k = 0; k < n; k++) {
    const tc = t0 + rnd() * d, i0 = Math.floor(tc * SR), f = 1800 + rnd() * 4000, a = amp * (0.3 + rnd() * 0.7) * Math.sin(Math.PI * (tc - t0) / d);
    for (let j = 0; j < SR * 0.012; j++) { const tt = j / SR; put(i0 + j, Math.sin(TAU * f * tt) * Math.exp(-tt * 500) * a + nz() * Math.exp(-tt * 900) * a * 0.6, pan + nz() * 0.2); }
  }
}

// ---- 1. street ambience: far traffic hum + birds
{
  let a = 0, b = 0;
  for (let i = 0; i < N; i++) { a += 0.004 * (nz() - a); b += 0.03 * (nz() - b); const t = i / SR; const v = a * 0.5 + b * 0.04; L[i] += v * 0.9 * (1 - sm(6, 8, t) * 0.4); R[i] += v * 0.8 * (1 - sm(6, 8, t) * 0.4); }
  [0.4, 1.9, 2.15, 3.7, 6.0, 8.9, 9.1].forEach((t, k) => tone(t, 0.09, 3200 + (k % 3) * 400, 4200 + (k % 2) * 600, 0.018, { pan: k % 2 ? 0.7 : -0.6, harm: [1, 0.2], att: 0.005, rel: 0.03 }));
}
// ---- 2. calm tune (santoor + tabla), 100 bpm, keeps going through everything
{
  const beat = 0.6, eighth = 0.3;
  const scale = [62, 64, 66, 69, 71, 74, 76, 78];                 // D major pentatonic-ish
  const mel = [0, 2, 3, 4, 3, 2, 1, 2, 4, 5, 4, 3, 2, 3, 1, 0, 2, 3, 5, 6, 5, 4, 3, 2, 3, 4, 3, 2, 1, 0, 1, 0, 2, 3, 4];
  for (let k = 0; k * eighth < 9.9; k++) {
    const t = 0.05 + k * eighth;
    const rest = (k % 8 === 7) || (k > 10 && k < 14 && k % 2);
    if (!rest) pluck(t, scale[mel[k % mel.length]] + 12, 0.055, (k % 2 ? 0.3 : -0.3));
    if (k % 2 === 0) pluck(t, [50, 57, 55, 57][(k / 2 | 0) % 4], 0.04, 0);           // drone-ish low string
  }
  // tabla: dha (bayan boom + tick) on 1, na ticks on the off-beats
  for (let k = 0; k * beat < 9.9; k++) {
    const t = 0.05 + k * beat;
    drum(t, 180, 75, 9, 0.11, -0.1);
    drum(t + 0.3, 520, 480, 30, 0.04, 0.2, 0.4);
    if (k % 2) drum(t + 0.45, 600, 560, 40, 0.03, 0.25, 0.5);
  }
  // little resolve at the end
  [74, 78, 81].forEach((m, i) => pluck(9.3 + i * 0.12, m + 12, 0.05, i * 0.2 - 0.2));
}
// ---- 3. stove hiss (quiet, constant until the flood takes over)
bandNoise(0, 6, () => 5200, (u, tt) => 0.025 * (1 - sm(4.5, 6, tt)), -0.25, 0.6);
// ---- 4. flourish whoosh + sparkle ting
bandNoise(TL.RAISE[0] - 0.05, TL.RAISE[1] - TL.RAISE[0] + 0.2, (u) => 600 + 2400 * u, (u) => 0.22 * Math.sin(Math.PI * u), (u) => -0.2 + u * 0.6, 0.35);
ting(TL.RAISE[1] + 0.02, 2600, 0.05, 0.4, 7);
// ---- 5. the pour: thin liquid stream, pitch rising as the glass fills, then it just keeps going
{
  const t0 = TL.POUR, d = DUR - t0;
  let lo = 0, bp = 0, ph = 0;
  for (let j = 0; j < Math.floor(d * SR); j++) {
    const t = t0 + j / SR;
    const fill = sm(TL.POUR_HIT, TL.FILL_END, t);
    const fc = 700 + 1900 * fill - 500 * sm(TL.OVERFLOW, TL.OVERFLOW + 0.4, t);
    const F = 2 * Math.sin(Math.PI * fc / SR);
    const hp = nz() - lo - 0.18 * bp; bp += F * hp; lo += F * bp;
    ph += TAU * (fc * 0.5) / SR;
    const bub = 0.6 + 0.4 * Math.sin(ph * 0.013 + Math.sin(t * 37) * 3);
    const amp = 0.2 * sm(TL.POUR, TL.POUR + 0.08, t) * (0.7 + 0.3 * fill) * (1 - 0.45 * sm(5, 7, t));
    put(Math.floor(t * SR), bp * amp * bub, 0.25);
  }
  ting(TL.POUR_HIT, 3100, 0.09, 0.3, 4.5);           // glass ring as the stream hits
  ting(TL.POUR_HIT + 0.012, 4700, 0.03, 0.3, 6);
  // overflow: a few fat blubs
  for (let k = 0; k < 5; k++) tone(TL.OVERFLOW + k * 0.11 + rnd() * 0.03, 0.07, 300 + rnd() * 120, 520 + rnd() * 200, 0.07, { pan: 0.3, harm: [1, 0.3], att: 0.005, rel: 0.03 });
  // drips splatting on the counter front
  for (let k = 0; k < 12; k++) tone(TL.DRIP[0] + rnd() * 1.3, 0.05, 900 + rnd() * 500, 400, 0.03, { pan: nz() * 0.5, harm: [1, 0.2], att: 0.003, rel: 0.02 });
}
// ---- 6. water rush building with the flood, settling to a gentle river
bandNoise(TL.FLOOD[0], DUR - TL.FLOOD[0], (u) => 380 + 300 * Math.sin(u * 7), (u, tt) => {
  const t = TL.FLOOD[0] + tt;
  return 0.55 * sm(TL.FLOOD[0], 6.2, t) * (1 - 0.45 * sm(7.2, 8.5, t)) * (0.85 + 0.15 * Math.sin(t * 4.1));
}, (u) => Math.sin(u * 5) * 0.3, 0.25);
// ---- 7. paper rustle on every wave strip
TL.WAVES.forEach((t, i) => rustle(t + 0.02, 0.38, 0.2, i % 2 ? 0.5 : -0.5));
// ---- 8. dog: two yips, hop + soft landing
tone(TL.YIP, 0.09, 900, 1500, 0.11, { pan: -0.35, harm: [1, 0.6, 0.3, 0.15], att: 0.006, rel: 0.03 });
tone(TL.YIP + 0.16, 0.11, 1000, 1650, 0.12, { pan: -0.35, harm: [1, 0.6, 0.3, 0.15], att: 0.006, rel: 0.04 });
bandNoise(TL.DOG_HOP[0], 0.3, (u) => 800 + 1500 * u, (u) => 0.09 * Math.sin(Math.PI * u), -0.3, 0.4);
drum(TL.DOG_HOP[1] - 0.02, 300, 160, 25, 0.08, -0.3, 0.6);
// ---- 9. stall lifts: wooden creak + whoosh, and slow creaks as it rocks
{
  const t0 = TL.LIFT[0];
  bandNoise(t0, 0.7, (u) => 300 + 600 * u, (u) => 0.2 * Math.sin(Math.PI * u), 0, 0.3);
  [t0 + 0.1, t0 + 0.75, t0 + 1.9, t0 + 3.0].forEach((t, k) => {
    const i0 = Math.floor(t * SR), d = 0.35;
    for (let j = 0; j < d * SR; j++) { const tt = j / SR, f = 90 + 40 * Math.sin(tt * 9); const pulse = Math.pow(Math.max(0, Math.sin(TAU * f * tt)), 18); put(i0 + j, pulse * Math.sin(Math.PI * tt / d) * (k ? 0.08 : 0.14), 0.1); }
  });
}
// ---- 10. bicycle bell: tring-tring
[TL.BELL[0], TL.BELL[0] + 0.2].forEach((t) => {
  const i0 = Math.floor(t * SR);
  for (let j = 0; j < SR * 0.8; j++) {
    const tt = j / SR, trem = 0.6 + 0.4 * Math.sin(TAU * 28 * tt);
    const v = (Math.sin(TAU * 2350 * tt) + 0.6 * Math.sin(TAU * 3480 * tt) + 0.3 * Math.sin(TAU * 5200 * tt)) * Math.exp(-tt * 5) * trem;
    put(i0 + j, v * 0.06, -0.5);
  }
});
// ---- 11. moo (low, formant-y, a lazy slide)
tone(TL.MOO, 0.95, 150, 118, 0.085, { pan: 0.5, vib: 0.02, vibF: 5, harm: [1, 0.8, 0.6, 0.45, 0.3, 0.18, 0.1], att: 0.12, rel: 0.25 });
bandNoise(TL.MOO, 0.95, () => 700, (u) => 0.05 * Math.sin(Math.PI * u), 0.5, 0.5);
// ---- 12. one eye pops open (tick) + shrug boing-boing
ting(TL.ONE_EYE, 1800, 0.05, 0, 30);
tone(TL.SHRUG[0], 0.15, 300, 520, 0.07, { harm: [1, 0.3], att: 0.01, rel: 0.05 });
tone(TL.SHRUG[0] + 0.2, 0.18, 520, 300, 0.06, { harm: [1, 0.3], att: 0.01, rel: 0.06 });

// ---- master: soft limiter, fades, write 16-bit WAV
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.9 / Math.max(peak, 1e-6);
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, i / (SR * 0.01)) * Math.min(1, (N - i) / (SR * 0.08));
  const l = Math.tanh(L[i] * g * 1.2) * fade, r = Math.tanh(R[i] * g * 1.2) * fade;
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, l)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r)) * 32767), 46 + i * 4);
}
fs.writeFileSync(out, buf);
console.log('wrote', out, 'peak', peak.toFixed(3));
