#!/usr/bin/env node
// node score.js  ->  score.wav next to this file
// 32.0 s, 48 kHz stereo, 120 bpm, 16 bars: one bright, light instrumental for the 8-segment paper plane video.
// Each 4 s segment = 2 bars. Chords per bar: C G Am F (bars 15-16: F G, then a final C chord at 31.5 s).
// Lead hook (original): a 2-bar phrase A, answered by B, developed as A' and C, then harmonised in the second half.
// Small drum fill at the end of every 2 bars, a soft whoosh on every 4 s cut, a bigger build in bar 14
// (snare roll + riser + kick drop) into the last segment, and a clean ending chord with a short tail.
// Everything is synthesised here with seeded noise; no samples, no copyrighted melody.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 48000, DUR = 32, N = SR * DUR, BEAT = 0.5, BAR = 2;
const L = new Float32Array(N), R = new Float32Array(N);
const duckL = new Float32Array(N), duckR = new Float32Array(N);     // pad + bass (side-chained to the kick)
const leadL = new Float32Array(N), leadR = new Float32Array(N);     // lead bus (gets the ping-pong delay)
const send = new Float32Array(N);                                   // reverb send (mono)
let seed = 20261202; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
const TAU = Math.PI * 2;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function put(bl, br, i, v, pan) { if (i >= 0 && i < N) { bl[i] += v * (1 - pan) * 0.5 * 2 * 0.70710678; br[i] += v * (1 + pan) * 0.5 * 2 * 0.70710678; } }
const add = (i, v, pan = 0) => put(L, R, i, v, pan);

// ------------------------------------------------------------------ arrangement data
const CH = { C: [48, 52, 55], G: [43, 47, 50], Am: [45, 48, 52], F: [41, 45, 48] };
const ROOT = { C: 36, G: 43, Am: 45, F: 41 };
const bars = ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'];
const _ = null;
const PH = {
  A: [76, _, 79, 76, 74, 72, _, 67, 71, _, 74, 79, _, 74, 71, _],
  B: [72, _, 76, 72, 71, 69, _, 64, 65, _, 69, 72, _, 69, 72, _],
  A2: [76, _, 79, 76, 74, 72, 74, 76, 74, _, 79, _, 81, 79, 74, _],
  C: [76, _, 81, 76, 72, _, 71, 69, 72, _, 77, _, 76, _, 74, _],
  END: [81, _, 84, 81, 79, 77, _, 72, 74, _, 79, 83, 86, _, _, _],
};
const SEG = ['A', 'B', 'A2', 'C', 'A', 'B', 'A2', 'END'];
// diatonic third below (C major) for the harmony line
const SCALE = [0, 2, 4, 5, 7, 9, 11];
function thirdBelow(m) {
  const pc = m % 12, oct = Math.floor(m / 12), idx = SCALE.indexOf(pc);
  if (idx < 0) return m - 3;
  const j = idx - 2; return (oct + Math.floor(j / 7)) * 12 + SCALE[(j + 7) % 7];
}

// ------------------------------------------------------------------ instruments
function kick(t0, amp = 1) {
  const i0 = Math.round(t0 * SR); let ph = 0;
  for (let j = 0; j < SR * 0.42; j++) {
    const t = j / SR, f = 48 + 120 * Math.exp(-t * 28);
    ph += f / SR;
    const v = Math.sin(TAU * ph) * Math.exp(-t * 7.5) * Math.min(1, t / 0.002) + Math.exp(-t * 400) * 0.25;
    add(i0 + j, Math.tanh(v * 1.4) * 0.48 * amp, 0);
  }
}
function clap(t0, amp = 1, pan = 0) {
  const i0 = Math.round(t0 * SR); let b1 = 0, b2 = 0;
  const w = 2 * Math.sin(Math.PI * 1500 / SR), q = 0.9;
  for (let j = 0; j < SR * 0.28; j++) {
    const t = j / SR, x = rnd(); b1 += w * (x - b1 * q - b2); b2 += w * b1;
    let e = Math.exp(-Math.max(0, t - 0.022) * 22);
    if (t < 0.022) e = Math.exp(-((t % 0.0105) * 300)) * 0.9;
    const v = b1 * e * 0.34 * amp;
    add(i0 + j, v, pan); if (i0 + j < N) send[i0 + j] += v * 0.5;
  }
}
function hat(t0, amp = 1, open = false, pan = 0.25) {
  const i0 = Math.round(t0 * SR); let lp = 0, lp2 = 0;
  const len = open ? 0.28 : 0.06, dec = open ? 13 : 70;
  for (let j = 0; j < SR * len; j++) {
    const t = j / SR, x = rnd(); lp += 0.55 * (x - lp); lp2 += 0.08 * (lp - lp2);
    add(i0 + j, (x - lp) * 0.6 * Math.exp(-t * dec) * 0.16 * amp, pan);
  }
}
function tom(t0, f0, amp = 1, pan = 0) {
  const i0 = Math.round(t0 * SR); let ph = 0;
  for (let j = 0; j < SR * 0.25; j++) { const t = j / SR; ph += f0 * (1 + 0.5 * Math.exp(-t * 30)) / SR; add(i0 + j, Math.sin(TAU * ph) * Math.exp(-t * 14) * 0.28 * amp, pan); }
}
function snare(t0, amp = 1, pan = 0) {
  const i0 = Math.round(t0 * SR); let ph = 0, lp = 0;
  for (let j = 0; j < SR * 0.18; j++) {
    const t = j / SR, x = rnd(); lp += 0.5 * (x - lp); ph += 190 / SR;
    const v = ((x - lp * 0.5) * Math.exp(-t * 26) * 0.22 + Math.sin(TAU * ph) * Math.exp(-t * 30) * 0.16) * amp;
    add(i0 + j, v, pan); if (i0 + j < N) send[i0 + j] += v * 0.3;
  }
}
function crash(t0, amp = 1) {
  const i0 = Math.round(t0 * SR); let lpL = 0, lpR = 0;
  for (let j = 0; j < SR * 1.6; j++) {
    const t = j / SR, a = rnd(), b = rnd(); lpL += 0.6 * (a - lpL); lpR += 0.6 * (b - lpR);
    const e = Math.exp(-t * 2.6) * Math.min(1, t / 0.003) * 0.075 * amp;
    if (i0 + j < N) { L[i0 + j] += (a - lpL) * e; R[i0 + j] += (b - lpR) * e; }
  }
}
// plucky lead: Karplus-Strong string + a soft sine mallet on top, into the lead bus
function pluck(t0, m, amp = 1, pan = 0, len = 0.9) {
  const f = mtof(m), i0 = Math.round(t0 * SR), P = Math.max(2, Math.round(SR / f));
  const buf = new Float32Array(P); for (let k = 0; k < P; k++) buf[k] = rnd() * 0.5 + (k < P / 2 ? 0.25 : -0.25);
  let idx = 0, prev = 0;
  const n = Math.round(SR * len);
  for (let j = 0; j < n; j++) {
    const t = j / SR, s = buf[idx], nx = buf[(idx + 1) % P];
    const v = 0.5 * (s + nx) * 0.994; buf[idx] = v; idx = (idx + 1) % P;
    const lp = prev + 0.6 * (s - prev); prev = lp;
    const mallet = Math.sin(TAU * f * t) * Math.exp(-t * 7) * 0.6 + Math.sin(TAU * f * 2 * t) * Math.exp(-t * 18) * 0.25;
    const fade = j > n - 600 ? (n - j) / 600 : 1;
    const out = (lp * 0.7 + mallet) * 0.2 * amp * fade;
    put(leadL, leadR, i0 + j, out, pan); if (i0 + j < N) send[i0 + j] += out * 0.35;
  }
}
function bassNote(t0, dur, m, amp = 1) {
  const f = mtof(m), i0 = Math.round(t0 * SR); let ph = 0, lp = 0;
  const n = Math.round(SR * dur);
  for (let j = 0; j < n; j++) {
    const t = j / SR; ph = (ph + f / SR) % 1;
    const saw = 2 * ph - 1, cut = 0.02 + 0.10 * Math.exp(-t * 18);
    lp += cut * (saw - lp);
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 3) * (j > n - 300 ? (n - j) / 300 : 1);
    put(duckL, duckR, i0 + j, (lp * 0.8 + Math.sin(TAU * f * t) * 0.6) * env * 0.3 * amp, 0);
  }
}
function padChord(t0, dur, notes, amp = 1, bright = 0.06) {
  const i0 = Math.round(t0 * SR), n = Math.round(SR * dur);
  notes.forEach((m, k) => {
    const f = mtof(m); let p1 = Math.abs(rnd()), p2 = Math.abs(rnd()), lp = 0;
    const pan = (k - (notes.length - 1) / 2) * 0.35;
    for (let j = 0; j < n; j++) {
      const t = j / SR; p1 = (p1 + f * 1.003 / SR) % 1; p2 = (p2 + f * 0.997 / SR) % 1;
      const raw = (2 * p1 - 1) + (2 * p2 - 1);
      lp += bright * (raw - lp);
      const env = Math.min(1, t / 0.12) * Math.min(1, (dur - t) / 0.15);
      const v = lp * env * 0.045 * amp;
      put(duckL, duckR, i0 + j, v, pan); if (i0 + j < N) send[i0 + j] += v * 0.4;
    }
  });
}
// soft whoosh centred on a cut: band-passed noise sweeping up into the cut and fading after it
function whoosh(tc, amp = 1) {
  const t0 = tc - 0.45, len = 0.8, i0 = Math.round(t0 * SR); let b1 = 0, b2 = 0;
  for (let j = 0; j < SR * len; j++) {
    const t = j / SR, u = t / len, fc = 400 + 3200 * Math.sin(Math.min(1, u / 0.56) * Math.PI / 2) - 1400 * sm(0.56, 1, u);
    const w = 2 * Math.sin(Math.PI * fc / SR), x = rnd();
    b1 += w * (x - b1 * 0.7 - b2); b2 += w * b1;
    const env = Math.pow(sm(0, 0.56, u), 2) * (1 - sm(0.56, 1, u));
    add(i0 + j, b1 * env * 0.11 * amp, Math.sin(u * Math.PI * 2) * 0.7);
  }
}
function riser(t0, t1, amp = 1) {
  const i0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR); let b1 = 0, b2 = 0;
  for (let j = 0; j < n; j++) {
    const u = j / n, fc = 300 + 5000 * u * u, w = 2 * Math.sin(Math.PI * fc / SR), x = rnd();
    b1 += w * (x - b1 * 0.5 - b2); b2 += w * b1;
    add(i0 + j, b1 * Math.pow(u, 2) * 0.09 * amp, Math.sin(u * 20) * 0.4);
  }
}

// ------------------------------------------------------------------ sequence
const kicks = [];
for (let b = 0; b < 16; b++) {
  const t0 = b * BAR, seg = b >> 1, chord = bars[b], last = b === 15;
  const build = b === 13;
  // kick: four on the floor (bar 14 drops the last beat for the lift; final bar plays to beat 3)
  for (let q = 0; q < 4; q++) {
    if (build && q === 3) continue;
    if (last && q === 3) continue;
    const amp = seg === 0 ? 0.75 : 1;
    kick(t0 + q * BEAT, amp); kicks.push(t0 + q * BEAT);
  }
  if (build) for (const q of [2.5]) { kick(t0 + q * BEAT, 0.6); kicks.push(t0 + q * BEAT); }
  // clap on 2 and 4 from segment 2
  if (seg >= 1) for (const q of [1, 3]) { if (last && q === 3) continue; clap(t0 + q * BEAT, seg >= 4 ? 1 : 0.85); }
  // hats: off-beat 8ths, then 16ths from segment 3 with accents; open hat on the last off-beat
  for (let s = 0; s < 16; s++) {
    const t = t0 + s * BEAT / 4;
    if (last && s >= 13) continue;
    if (s % 4 === 2) hat(t, seg >= 2 ? 1 : 0.8, s === 14 && seg >= 4, 0.25);
    else if (seg >= 2 && s % 2 === 1) hat(t, 0.38, false, -0.3);
    else if (seg >= 5 && s % 4 === 0) hat(t, 0.25, false, 0.4);
  }
  // pad: one chord per bar, voiced an octave up
  const padAmp = seg === 0 ? 0.8 : seg === 6 ? 0.9 : 1;
  padChord(t0, BAR, CH[chord].map((m) => m + 12), padAmp, build ? 0.04 + 0.12 * 1 : seg >= 4 ? 0.08 : 0.06);
  // bass from segment 2: bouncy 8ths (root, root, octave, root, rest, root, octave, fifth)
  if (seg >= 1) {
    const r = ROOT[chord], pat = [0, 0, 12, 0, null, 0, 12, 7];
    pat.forEach((iv, k) => { if (iv === null) return; if (last && k >= 6) return; bassNote(t0 + k * BEAT / 2, 0.24, r + iv, k === 0 ? 1.1 : 0.9); });
  }
  // soft marimba-ish arpeggio in 16ths from segment 3 (very quiet, adds sparkle)
  if (seg >= 2 && !last) {
    const ns = CH[chord].map((m) => m + 24);
    for (let s = 0; s < 16; s += 2) pluck(t0 + s * BEAT / 4, ns[(s / 2) % 3] + (s % 6 === 4 ? 12 : 0), seg >= 4 ? 0.28 : 0.22, (s % 4 ? 0.5 : -0.5), 0.35);
  }
}
// lead hook (+ harmony from segment 5)
SEG.forEach((name, seg) => {
  const ph = PH[name], t0 = seg * 4;
  ph.forEach((m, k) => {
    if (m === null) return;
    // longer sustain when the next step is a rest
    const len = ph[k + 1] === null ? 0.9 : 0.6, t = t0 + k * BEAT / 2;
    pluck(t, m, 1, -0.1, len);
    if (seg >= 4) pluck(t + 0.004, thirdBelow(m), 0.5, 0.35, len);
    if (seg === 7) pluck(t + 0.008, m - 12, 0.35, -0.4, len);
  });
});
// fills at the end of every 2 bars (last beat before each cut) + whoosh on every cut
for (let k = 1; k <= 7; k++) {
  const tc = k * 4;
  if (k !== 7) {
    const fills = [[[0, 196], [0.125, 165], [0.25, 147], [0.375, 131]], [[0.25, 165], [0.375, 131]], [[0, 220], [0.125, 220], [0.25, 165], [0.375, 131]]];
    const f = fills[k % 3];
    for (const [dt, fr] of f) tom(tc - 0.5 + dt, fr, 0.9, (fr - 165) / 120);
    snare(tc - 0.125, 0.6);
  }
  whoosh(tc, k === 7 ? 1.3 : 1);
}
// bigger lift into the last segment: snare roll accelerating through bar 14, riser, then crash at 28
{
  const t0 = 26, steps = [];
  for (let s = 0; s < 8; s++) steps.push(t0 + s * 0.25 * 0.5 * 2 * 0.5);       // 8ths over the first 2 beats (26-27)
  for (let s = 0; s < 8; s++) steps.push(27 + s * 0.0625);                      // 16ths... then 32nds (27-27.5)
  for (let s = 0; s < 8; s++) steps.push(27.5 + s * 0.0625);
  steps.forEach((t, k) => snare(t, 0.3 + 0.7 * (k / steps.length), (k % 2 ? 0.2 : -0.2)));
  riser(26, 28, 1);
}
crash(8, 0.5); crash(16, 0.7); crash(24, 0.6); crash(28, 1);
// ending: final C chord on 31.5 with a short tail
{
  const t = 31.5;
  kick(t, 1); kicks.push(t); crash(t, 0.8);
  [60, 64, 67, 72, 76, 79].forEach((m, k) => pluck(t + k * 0.012, m, 0.8, (k - 2.5) * 0.25, 0.5));
  bassNote(t, 0.5, 36, 1.2);
  padChord(t, 0.5, [60, 64, 67, 72], 1.2, 0.1);
}

// ------------------------------------------------------------------ mix: side-chain, delay, reverb, master
// side-chain envelope from the kicks
const duck = new Float32Array(N).fill(1);
for (const tk of kicks) { const i0 = Math.round(tk * SR); for (let j = 0; j < SR * 0.3; j++) { const i = i0 + j; if (i >= N) break; duck[i] = Math.min(duck[i], 1 - 0.55 * Math.exp(-j / SR * 12)); } }
for (let i = 0; i < N; i++) { L[i] += duckL[i] * duck[i]; R[i] += duckR[i] * duck[i]; }
// ping-pong dotted-8th delay on the lead
{
  const d = Math.round(0.375 * SR), fb = 0.32, mix = 0.3; const dl = new Float32Array(N), dr = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const inL = leadL[i], inR = leadR[i];
    const pl = i >= d ? dr[i - d] : 0, pr = i >= d ? dl[i - d] : 0;
    dl[i] = (inL + inR) * 0.5 + pl * fb; dr[i] = pr * fb + 0;
    L[i] += inL + (i >= d ? dl[i - d] : 0) * mix; R[i] += inR + (i >= d ? dr[i - d] + dl[i - d] * 0.2 : 0) * mix;
  }
}
// small Schroeder room on the send
{
  const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((x) => Math.round(x * SR / 44100));
  const outL = new Float32Array(N), outR = new Float32Array(N);
  combs.forEach((len, k) => {
    const buf = new Float32Array(len); let idx = 0, lp = 0; const fb = 0.78;
    for (let i = 0; i < N; i++) { const y = buf[idx]; lp = y * 0.6 + lp * 0.4; buf[idx] = send[i] + lp * fb; idx = (idx + 1) % len; if (k % 2) outR[i] += y; else outL[i] += y; }
  });
  for (const out of [outL, outR]) for (const len0 of [556, 441]) {
    const len = Math.round(len0 * SR / 44100), buf = new Float32Array(len); let idx = 0;
    for (let i = 0; i < N; i++) { const b = buf[idx], x = out[i]; const y = -x + b; buf[idx] = x + b * 0.5; idx = (idx + 1) % len; out[i] = y; }
  }
  for (let i = 0; i < N; i++) { L[i] += outL[i] * 0.09; R[i] += outR[i] * 0.09; }
}
// gentle master: normalise, soft saturation, end fade, peak at -1.5 dBFS
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g1 = 0.95 / Math.max(peak, 1e-6), sat = (x) => Math.tanh(x * 1.15) / Math.tanh(1.15);
for (let i = 0; i < N; i++) {
  const t = i / SR, fade = Math.min(1, t / 0.01) * (1 - sm(31.82, 32, t));
  L[i] = sat(L[i] * g1) * fade; R[i] = sat(R[i] * g1) * fade;
}
let p2 = 0; for (let i = 0; i < N; i++) p2 = Math.max(p2, Math.abs(L[i]), Math.abs(R[i]));
const target = Math.pow(10, -1.5 / 20), g2 = target / p2;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * g2 * 32767))), 44 + i * 4);
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * g2 * 32767))), 46 + i * 4);
}
const out = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'score.wav');
fs.writeFileSync(out, buf);
console.log('wrote', out, `(${DUR} s, ${SR} Hz stereo) peak ${(20 * Math.log10(target)).toFixed(2)} dBFS`);
