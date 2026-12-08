#!/usr/bin/env node
// node score.js  ->  score.wav next to this file   (10 s, 48 kHz stereo, all made in code, fixed seed)
// bed: low scanner hum | 0-4.1 purr-snore breathing | 1.35-3.05 scan sweep whine | 2.78 bowl ping | 3.15 push whoosh
// 3.84 alarm beeps | 4.1 squeak | 4.42 goggle snap | 4.64/5.40/5.95 lever clunks + power-up whirr in steps
// 5.97 tail ratchet | 6.5 BIG lever clunk, servo rise | 7.1 spring boing | 7.8-9.05 gear ticking + footfalls
// 8.75 mouse sigh | 9.4 munch | 9.45 content chime
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SR = 48000, DUR = 10, N = SR * DUR, L = new Float32Array(N), R = new Float32Array(N);
let seed = 4711; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
const TAU = Math.PI * 2;
const T = { scan0: 1.35, scan1: 3.05, bowl: 2.78, push0: 3.15, alarm: 3.84, wake: 4.1, gog: 4.3, lev1: 4.64, lev2: 5.4, lev3: 5.95, big: 6.5, stand0: 6.56, str0: 7.08, walk0: 7.8, walk1: 9.05, down1: 9.45, relax: 8.75 };

// scanner hum bed (whole film), brightens a bit when the cat is powered
{
  let lp = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, k = 0.5 + 0.5 * sm(T.big, 7.2, t);
    lp += 0.01 * (rnd() - lp);
    const v = (Math.sin(TAU * 50 * t) * 0.5 + Math.sin(TAU * 100 * t) * 0.25 * k + Math.sin(TAU * 150.4 * t) * 0.08 * k + lp * 0.8) * 0.07 * Math.min(1, t / 0.3);
    L[i] += v; R[i] += v * 0.96;
  }
}
// purr-snore breathing while asleep (period 2.4 s), fades as the mouse wakes
{
  let lp = 0, bp = 0;
  for (let i = 0; i < Math.floor(4.4 * SR); i++) {
    const t = i / SR, br = Math.sin(t * TAU / 2.4 - 0.6), dbr = Math.cos(t * TAU / 2.4 - 0.6);
    const fade = 1 - sm(T.wake - 0.05, T.wake + 0.2, t);
    const inhale = Math.max(0, dbr), exhale = Math.max(0, -dbr);
    lp += 0.05 * (rnd() - lp); bp += 0.3 * (rnd() - bp);
    const purr = (0.5 + 0.5 * Math.sin(TAU * 24 * t)) ** 3;
    const snore = lp * 2.2 * purr * inhale + (bp - lp) * 0.25 * exhale;
    add(i, snore * 0.85 * fade * (0.7 + 0.3 * br), -0.1);
  }
}
// scan sweep: whine rising + airy hiss
{
  let ph = 0, hp = 0, prev = 0;
  for (let i = Math.floor(T.scan0 * SR); i < Math.floor((T.scan1 + 0.15) * SR); i++) {
    const t = i / SR, u = (t - T.scan0) / (T.scan1 - T.scan0);
    const f = 700 + 1500 * u + 12 * Math.sin(t * 40);
    ph += f / SR;
    const x = rnd(); hp = 0.9 * (hp + x - prev); prev = x;
    const env = sm(T.scan0, T.scan0 + 0.15, t) * (1 - sm(T.scan1 - 0.05, T.scan1 + 0.15, t));
    add(i, (Math.sin(TAU * ph) * 0.07 + Math.sin(TAU * ph * 2.01) * 0.02 + hp * 0.04) * env, -0.8 + 1.6 * Math.min(1, u));
  }
}
function bell(t0, f, amp, dec = 3, pan = 0) {
  for (let j = 0; j < SR * 1.6; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, (Math.sin(TAU * f * tt) + 0.35 * Math.sin(TAU * f * 2.76 * tt) * Math.exp(-tt * 6) + 0.2 * Math.sin(TAU * f * 5.4 * tt) * Math.exp(-tt * 12)) * Math.exp(-tt * dec) * amp * Math.min(1, tt / 0.002), pan); }
}
bell(T.bowl, 1567.98, 0.12, 4, 0.6); bell(T.bowl + 0.09, 2093, 0.08, 5, 0.6);
// push-in whoosh
{
  let b1 = 0, b2 = 0;
  for (let j = 0; j < SR * 0.7; j++) {
    const tt = j / SR, u = tt / 0.7, fc = 300 + 1800 * u * u, w = 2 * Math.PI * fc / SR;
    b1 += w * (rnd() - b1 - 0.5 * b2); b2 += w * b1;
    add(Math.floor(T.push0 * SR) + j, Math.max(-1, Math.min(1, b1)) * Math.sin(u * Math.PI) * 0.35, 0);
  }
}
// alarm beeps (in sync with the blinking lamp, 4.5 Hz)
for (let k = 0; k < 9; k++) {
  const t0 = T.alarm + k / 4.5; if (t0 > T.lev1) break;
  for (let j = 0; j < SR * 0.09; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, (Math.sign(Math.sin(TAU * 1320 * tt)) * 0.3 + Math.sin(TAU * 1320 * tt) * 0.7) * Math.min(1, tt / 0.004, (0.09 - tt) / 0.01) * 0.05, 0.15); }
}
// mouse squeak on wake (two chirps)
function squeak(t0, f0, f1, len, amp, pan = 0) {
  let ph = 0;
  for (let j = 0; j < SR * len; j++) { const tt = j / SR, u = tt / len, f = f0 + (f1 - f0) * Math.sin(u * Math.PI * 0.5) + 80 * Math.sin(tt * 90); ph += f / SR; add(Math.floor(t0 * SR) + j, (Math.sin(TAU * ph) + 0.25 * Math.sin(TAU * ph * 2)) * Math.sin(u * Math.PI) * amp, pan); }
}
squeak(T.wake, 1900, 3300, 0.16, 0.16, 0.1); squeak(T.wake + 0.17, 2600, 3500, 0.08, 0.1, 0.1);
// clicks / clunks
function click(t0, amp, f = 3000, dec = 300, pan = 0) { for (let j = 0; j < SR * 0.05; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, (rnd() * 0.6 + Math.sin(TAU * f * tt)) * Math.exp(-tt * dec) * amp, pan); } }
function clunk(t0, amp, f = 140) {
  for (let j = 0; j < SR * 0.35; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, (Math.sin(TAU * (f - 60 * tt) * tt) * Math.exp(-tt * 16) + rnd() * 0.5 * Math.exp(-tt * 70) + Math.sin(TAU * f * 3.1 * tt) * 0.3 * Math.exp(-tt * 40)) * amp); }
  click(t0 - 0.06, amp * 0.25, 2200, 400);
}
click(T.gog + 0.15, 0.12, 4200, 500, 0.1);
clunk(T.lev1 + 0.02, 0.3); clunk(T.lev2 + 0.02, 0.3, 130); clunk(T.lev3 + 0.02, 0.3, 120);
clunk(T.big + 0.02, 0.6, 80);
// eye lamps: electric zap
for (let j = 0; j < SR * 0.25; j++) { const tt = j / SR; add(Math.floor((T.lev1 + 0.02) * SR) + j, Math.sign(Math.sin(TAU * 120 * tt)) * (0.5 + 0.5 * rnd()) * Math.exp(-tt * 14) * 0.08, 0.3); }
// power-up whirr in steps (motor pitch climbs after each lever), then runs as the motor during the walk
{
  let ph = 0, lp = 0;
  const steps = [[T.lev1, 70, 110], [T.lev2, 110, 165], [T.lev3, 165, 220], [T.big, 220, 330]];
  for (let i = Math.floor(T.lev1 * SR); i < N; i++) {
    const t = i / SR;
    let f = 70;
    for (const [t0, a, b] of steps) if (t >= t0) f = a + (b - a) * sm(t0, t0 + 0.35, t);
    f += 8 * Math.sin(t * 7);
    ph += f / SR; const p = ph % 1;
    const saw = 2 * p - 1; lp += 0.08 * (saw - lp);
    const env = sm(T.lev1, T.lev1 + 0.1, t) * (1 - 0.55 * sm(7.3, 7.6, t)) * (1 - sm(9.2, 9.8, t));
    const swell = 1 + 0.6 * Math.exp(-Math.max(0, t - steps.reduce((m, s) => (t >= s[0] ? s[0] : m), 0)) * 4);
    add(i, (lp * 0.5 + Math.sin(TAU * ph * 2) * 0.12) * env * swell * 0.11, -0.05);
  }
}
// tail ratchet: three cranks of quick ticks
for (let k = 0; k < 12; k++) click(T.lev3 + 0.04 + k * 0.035 + Math.floor(k / 4) * 0.03, 0.13, 2500 + (k % 4) * 200, 350, -0.5);
// stand: servo rise + heavy thump
squeak(T.stand0, 300, 700, 0.45, 0.06);
for (let j = 0; j < SR * 0.4; j++) { const tt = j / SR; add(Math.floor((T.stand0 + 0.3) * SR) + j, Math.sin(TAU * (60 - 30 * tt) * tt) * Math.exp(-tt * 10) * 0.35); }
// stretch: spring boing
{
  let ph = 0;
  for (let j = 0; j < SR * 0.9; j++) { const tt = j / SR, f = 180 + 90 * Math.sin(tt * 26) * Math.exp(-tt * 3) + 60 * tt; ph += f / SR; add(Math.floor((T.str0 + 0.05) * SR) + j, Math.sin(TAU * ph) * Math.exp(-tt * 3.2) * 0.12 * Math.min(1, tt / 0.01), 0.2); }
}
// walk: gear ticks (12/s) + footfall thuds with clank
{
  const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const d = (t) => 150 * eio(Math.min(1, Math.max(0, (t - T.walk0) / (T.walk1 - T.walk0))));
  const CYC = 118 / 0.62;
  let prevPh = 0, prevTick = 0;
  for (let i = Math.floor(T.walk0 * SR); i < Math.floor(T.walk1 * SR); i += 48) {
    const t = i / SR, ph = d(t) / CYC;
    for (const o of [0.25, 0.5, 0.75]) if (prevPh + o < 1 && ph + o >= 1) {
      for (let j = 0; j < SR * 0.25; j++) { const tt = j / SR; add(i + j, (Math.sin(TAU * (90 - 40 * tt) * tt) * Math.exp(-tt * 18) * 0.3 + Math.sin(TAU * 1900 * tt) * Math.exp(-tt * 60) * 0.06), o === 0.5 ? -0.3 : 0.3); }
    }
    prevPh = ph;
    const tk = Math.floor(ph * 40);
    if (tk !== prevTick) { click(t, 0.07, 3400, 500, (tk % 2) ? 0.4 : -0.4); prevTick = tk; }
  }
}
// mouse content sigh (falling squeak)
squeak(T.relax, 2600, 1500, 0.3, 0.08, -0.2);
// munching at the bowl
for (let k = 0; k < 4; k++) { const t0 = T.down1 - 0.05 + k * 0.17; for (let j = 0; j < SR * 0.06; j++) { const tt = j / SR; add(Math.floor(t0 * SR) + j, rnd() * Math.exp(-tt * 70) * 0.16, 0.4); } }
// content chime
[[9.45, 784], [9.55, 988], [9.65, 1175], [9.78, 1568]].forEach(([t0, f]) => bell(t0, f, 0.1, 2.6, 0.1));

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
