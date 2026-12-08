#!/usr/bin/env node
// node score.js [score.wav]   (default: score.wav next to this file)
// Code-made sound for Clay Duck (10 s, 48 kHz stereo, seeded): a light toy tune (kalimba plucks + soft
// bass), the ball's soft roll and thud, squelchy stretches for each try, a sad deflate with a slide
// whistle down, a looming whoosh and a big soft squish for the thumb, a pop, and a toy quack at the end.
// Timing comes from src/timeline.js so picture and sound agree.
import fs from 'node:fs';
import * as TL from './src/timeline.js';

const out = process.argv[2] || decodeURIComponent(new URL('./score.wav', import.meta.url).pathname);
const SR = 48000, DUR = 10, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 4242;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const nz = () => rnd() * 2 - 1;
const TAU = Math.PI * 2;
function put(i, v, pan = 0) { if (i < 0 || i >= N) return; L[i] += v * (1 - pan) * 0.5; R[i] += v * (1 + pan) * 0.5; }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// band-passed noise with a gliding centre (state-variable filter)
function noiseSweep(t0, d, f0, f1, amp, { pan = 0, q = 0.25, shape = (u) => Math.sin(Math.PI * u), wob = 0, wobF = 18 } = {}) {
  let lo = 0, bp = 0; const i0 = Math.floor(t0 * SR), n = Math.floor(d * SR);
  for (let j = 0; j < n; j++) {
    const u = j / n, f = f0 * Math.pow(f1 / f0, u) * (1 + wob * Math.sin(TAU * wobF * j / SR));
    const F = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR);
    const hp = nz() - lo - q * bp; bp += F * hp; lo += F * bp;
    put(i0 + j, bp * amp * shape(u), pan);
  }
}
function tone(t0, d, f0, f1, amp, { pan = 0, vib = 0, vibF = 6, harm = [1, 0.4, 0.2], att = 0.01, rel = 0.06, curve = 1 } = {}) {
  const i0 = Math.floor(t0 * SR), n = Math.floor(d * SR); let ph = 0;
  for (let j = 0; j < n; j++) {
    const tt = j / SR, u = Math.pow(j / n, curve);
    const f = f0 * Math.pow(f1 / f0, u) * (1 + vib * Math.sin(TAU * vibF * tt));
    ph += TAU * f / SR;
    let v = 0; harm.forEach((h, k) => { v += Math.sin(ph * (k + 1)) * h; });
    put(i0 + j, v * Math.min(1, tt / att) * Math.min(1, (d - tt) / rel) * amp, pan);
  }
}
function pluck(t0, midi, amp, pan = 0) {          // kalimba-ish
  const f = mtof(midi), i0 = Math.floor(t0 * SR);
  for (let j = 0; j < SR * 0.7; j++) {
    const tt = j / SR;
    const v = (Math.sin(TAU * f * tt) * Math.exp(-tt * 6) + 0.35 * Math.sin(TAU * f * 2 * tt) * Math.exp(-tt * 14) + 0.25 * Math.sin(TAU * f * 5.4 * tt) * Math.exp(-tt * 45)) * Math.min(1, tt / 0.002);
    put(i0 + j, v * amp, pan);
  }
}
function bass(t0, midi, d, amp) {
  const f = mtof(midi), i0 = Math.floor(t0 * SR);
  for (let j = 0; j < SR * d; j++) { const tt = j / SR; put(i0 + j, (Math.sin(TAU * f * tt) + 0.3 * Math.sin(TAU * 2 * f * tt)) * Math.exp(-tt * 5) * Math.min(1, tt / 0.005) * amp, 0); }
}
function thud(t0, amp, f = 90, pan = 0) {
  const i0 = Math.floor(t0 * SR); let lp = 0;
  for (let j = 0; j < SR * 0.3; j++) {
    const tt = j / SR; lp += 0.08 * (nz() - lp);
    put(i0 + j, (Math.sin(TAU * (f * 0.6 + f * 0.6 * Math.exp(-tt * 28)) * tt) * Math.exp(-tt * 15) + lp * 1.5 * Math.exp(-tt * 40)) * amp, pan);
  }
}
// wet clay squelch: wobbling low band of noise + a gurgly pitched blob
function squelch(t0, d, amp, up = true, pan = 0) {
  noiseSweep(t0, d, up ? 260 : 700, up ? 900 : 220, amp, { pan, q: 0.18, wob: 0.35, wobF: 23 });
  noiseSweep(t0, d, up ? 900 : 2200, up ? 2600 : 700, amp * 0.35, { pan, q: 0.3, wob: 0.25, wobF: 31 });
  tone(t0, d, up ? 110 : 260, up ? 300 : 90, amp * 0.5, { pan, vib: 0.12, vibF: 27, harm: [1, 0.5, 0.3, 0.15], att: 0.02, rel: d * 0.5 });
}
function pop(t0, amp, f = 420) {
  const i0 = Math.floor(t0 * SR);
  for (let j = 0; j < SR * 0.12; j++) { const tt = j / SR; put(i0 + j, (Math.sin(TAU * f * (1 + 2.2 * Math.exp(-tt * 55)) * tt) * Math.exp(-tt * 34) + nz() * 0.5 * Math.exp(-tt * 300)) * amp, 0); }
}
// toy duck quack: buzzy saw through two moving formants, falling pitch, nasal
function quack(t0, d, amp, f0 = 330) {
  const i0 = Math.floor(t0 * SR), n = Math.floor(d * SR); let ph = 0, b1 = 0, l1 = 0, b2 = 0, l2 = 0;
  for (let j = 0; j < n; j++) {
    const u = j / n, f = f0 * (1.12 - 0.3 * u + 0.05 * Math.sin(u * 40));
    ph += f / SR; ph -= Math.floor(ph);
    const src = (ph < 0.3 ? 1 : -0.45) + (ph * 2 - 1) * 0.5;
    const F1 = 2 * Math.sin(Math.PI * (1250 - 350 * u) / SR), F2 = 2 * Math.sin(Math.PI * (2700 - 500 * u) / SR);
    const h1 = src - l1 - 0.22 * b1; b1 += F1 * h1; l1 += F1 * b1;
    const h2 = src - l2 - 0.2 * b2; b2 += F2 * h2; l2 += F2 * b2;
    const env = Math.min(1, u / 0.06) * Math.pow(1 - u, 0.6);
    put(i0 + j, (b1 * 0.6 + b2 * 0.35 + src * 0.08) * env * amp, 0.1);
  }
}

const { TRY1: T1, TRY2: T2, THUMB: TH, POP: PP, END: E } = TL;

// ---- 1. playful tune (120 bpm, C major), ducks out under the thumb, comes back happy at the end
{
  const step = 0.25;
  const mel = [72, null, 76, 79, null, 76, 77, 74, 72, null, 76, 79, 84, null, 79, 76, 74, null, 77, 81, null, 77, 76, 72];
  for (let k = 0; k * step < 5.2; k++) {
    const t = 0.05 + k * step, m = mel[k % mel.length];
    if (m) pluck(t, m, 0.055, k % 2 ? 0.3 : -0.3);
    if (k % 4 === 0) bass(t, [48, 53, 55, 48][(k / 4 | 0) % 4], 0.45, 0.07);
    if (k % 4 === 2) noiseSweep(t, 0.05, 5000, 7000, 0.02, { pan: 0.2, q: 0.6 });
  }
  const end = [72, 76, 79, 84, 88, 84, 91];
  end.forEach((m, i) => pluck(PP.land + 0.05 + i * 0.125, m, 0.07, i % 2 ? 0.3 : -0.3));
  bass(PP.land + 0.05, 48, 0.5, 0.1); bass(PP.land + 0.55, 55, 0.5, 0.09);
  [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79]].forEach((ch, i) => ch.forEach((m, k) => pluck(8.75 + i * 0.25 + k * 0.012, m + 12, 0.035, k % 2 ? 0.3 : -0.3)));
  bass(8.75, 48, 0.3, 0.08); bass(9.0, 53, 0.3, 0.08);
  [72, 76, 79, 84].forEach((m, k) => pluck(9.7 + k * 0.015, m, 0.06, k % 2 ? 0.25 : -0.25)); bass(9.7, 48, 0.3, 0.1);
}
// ---- 2. roll in: soft rumble that slows, a thud at the stop, tiny wobble boing
{
  let lp = 0, lp2 = 0;
  for (let j = 0; j < SR * 1.25; j++) {
    const tt = j / SR; lp += 0.012 * (nz() - lp); lp2 += 0.2 * (lp - lp2);
    const sp = tt < TL.ROLL_STOP ? Math.pow(1 - tt / TL.ROLL_STOP, 0.6) : 0.25 * Math.max(0, 1 - (tt - TL.ROLL_STOP) / 0.4);
    put(j, lp2 * 1.8 * sp * (0.7 + 0.3 * Math.sin(TAU * (9 * sp + 2) * tt)), -0.5 + tt * 0.5);
  }
  thud(TL.ROLL_STOP, 0.3, 85);
  tone(TL.ROLL_STOP + 0.05, 0.4, 150, 120, 0.06, { vib: 0.25, vibF: 11, rel: 0.3 });
}
// ---- 3. try 1: effort creak, squelchy bulge, eye slides (thin whistle), plop, sad deflate + slide whistle down
{
  tone(T1.scrunch, T1.bulge - T1.scrunch, 90, 150, 0.09, { vib: 0.1, vibF: 24, harm: [1, 0.6, 0.4, 0.2], rel: 0.03 });
  noiseSweep(T1.scrunch, T1.bulge - T1.scrunch, 300, 500, 0.12, { q: 0.2, wob: 0.3, wobF: 24 });
  squelch(T1.bulge, 0.26, 0.4, true);
  tone(T1.eyeSlide, T1.eyeDrop - T1.eyeSlide, 1500, 620, 0.035, { harm: [1, 0.15], att: 0.05, rel: 0.05, curve: 1.8, pan: -0.1 });
  thud(T1.eyeDrop + 0.12, 0.12, 300); pop(T1.eyeDrop + 0.3, 0.05, 700);
  // deflate: breathy noise falling + slide whistle down
  noiseSweep(T1.sag, 0.5, 2400, 500, 0.16, { q: 0.5, shape: (u) => Math.pow(1 - u, 0.8) * Math.min(1, u * 12) });
  tone(T1.sag - 0.02, 0.62, 880, 250, 0.11, { vib: 0.02, vibF: 7, harm: [1, 0.12, 0.05], att: 0.03, rel: 0.12, curve: 1.3 });
  squelch(T1.round, 0.22, 0.18, false);
}
// ---- 4. try 2: longer strain rising, a bigger squelch + pop, "huh?" squeaks on each look, beak flaps, second slide whistle (shorter, questioning)
{
  const d = T2.pop - T2.scrunch;
  tone(T2.scrunch, d, 85, 210, 0.11, { vib: 0.12, vibF: 26, harm: [1, 0.6, 0.45, 0.25, 0.1], rel: 0.03 });
  noiseSweep(T2.scrunch, d, 280, 800, 0.14, { q: 0.2, wob: 0.35, wobF: 26, shape: (u) => u });
  squelch(T2.pop, 0.24, 0.5, true); pop(T2.pop + 0.14, 0.3, 380);
  tone(T2.lookA, 0.16, 520, 760, 0.05, { harm: [1, 0.3], rel: 0.05 });
  tone(T2.lookB, 0.16, 600, 430, 0.05, { harm: [1, 0.3], rel: 0.05 });
  for (const f of [T2.flap1, T2.flap2]) { thud(f, 0.1, 420, -0.3); thud(f + 0.17, 0.08, 480, -0.3); }
  tone(4.62, 0.5, 700, 330, 0.07, { vib: 0.03, vibF: 7, harm: [1, 0.12, 0.05], att: 0.03, rel: 0.12, curve: 1.2 });
  tone(T2.lookUp + 0.05, 0.22, 400, 900, 0.045, { harm: [1, 0.3], rel: 0.06 });            // "uh-oh"
}
// ---- 5. thumb: low looming whoosh, big soft SQUISH with a table thump, squeak while held, sticky lift
{
  noiseSweep(TH.enter, TH.touch - TH.enter, 120, 520, 0.4, { q: 0.35, shape: (u) => u * u });
  tone(TH.enter, TH.touch - TH.enter + 0.05, 70, 45, 0.16, { harm: [1, 0.3], att: 0.3, rel: 0.05 });
  squelch(TH.touch, TH.flat - TH.touch + 0.12, 0.85, false);
  noiseSweep(TH.touch, 0.4, 1800, 250, 0.5, { q: 0.45, shape: (u) => Math.pow(1 - u, 1.2) * Math.min(1, u * 20), wob: 0.3, wobF: 35 });
  thud(TH.flat - 0.05, 0.75, 60); thud(TH.flat - 0.03, 0.3, 130);
  tone(TH.flat + 0.08, 0.3, 240, 300, 0.035, { vib: 0.1, vibF: 30, harm: [1, 0.5, 0.3] });
  noiseSweep(TH.lift, 0.3, 500, 2600, 0.22, { q: 0.3, wob: 0.3, wobF: 40, shape: (u) => Math.sin(Math.PI * u) });   // sticky peel
  pop(TH.lift + 0.2, 0.16, 300);
  noiseSweep(TH.lift + 0.1, 0.35, 500, 140, 0.18, { q: 0.35, shape: (u) => 1 - u });
}
// ---- 6. quiver (fast little wobbles), then POP + rising boing, landing thud
{
  for (let k = 0; k < 6; k++) { const t = PP.quiver + 0.04 + k * 0.083; tone(t, 0.06, 150 + k * 28, 190 + k * 28, 0.05 + k * 0.012, { harm: [1, 0.5, 0.25], rel: 0.02 }); }
  noiseSweep(PP.quiver, PP.pop - PP.quiver, 250, 700, 0.1, { q: 0.2, wob: 0.4, wobF: 12, shape: (u) => u });
  pop(PP.pop, 0.75, 330); squelch(PP.pop, 0.2, 0.35, true);
  tone(PP.pop + 0.02, 0.36, 260, 880, 0.1, { harm: [1, 0.25, 0.1], att: 0.01, rel: 0.1, curve: 0.6 });
  thud(PP.land, 0.4, 95);
}
// ---- 7. end: blink ticks, tail wiggle swishes, proud QUACK (+ a small echo quack), ring puffs
{
  for (const b of [E.blink1, E.blink2]) pop(b, 0.05, 1500);
  for (let k = 0; k < 6; k++) noiseSweep(E.wiggle + k * 0.083, 0.07, k % 2 ? 1500 : 2100, k % 2 ? 2400 : 1300, 0.07, { pan: k % 2 ? -0.45 : -0.15, q: 0.5 });
  noiseSweep(E.quackAntic, 0.15, 900, 400, 0.08, { q: 0.5 });        // little inhale
  quack(E.quack, 0.3, 0.6, 340);
  for (const t of [E.quack + 0.02, E.quack + 0.19]) noiseSweep(t, 0.2, 700, 1800, 0.07, { pan: 0.4, q: 0.4 });
}
// ---- room tone (very soft) so the silence is not digital zero
{ let a = 0; for (let i = 0; i < N; i++) { a += 0.02 * (nz() - a); const v = a * 0.012; L[i] += v; R[i] += v * 0.95; } }

// ---- master: normalise, soft clip, fades, write 16-bit WAV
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
