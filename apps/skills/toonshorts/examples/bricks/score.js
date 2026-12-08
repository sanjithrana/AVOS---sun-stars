#!/usr/bin/env node
// node score.js [score.wav]   (default: score.wav next to this file)
// Code-made sound for Brick Dino (10 s, 48 kHz stereo, seeded): a little toy marimba tune, plastic
// footstep clacks with a table thump, three growing sniffs, an "ahh..." inhale, a big "CHOO!" with a
// brick clatter, silence with one rocking brick, a run of click-in snaps rising in pitch, a "huh?" squeak,
// blink ticks, a shrug boing-boing and a jaunty plastic waddle. Timing comes from src/timeline.js.
import fs from 'node:fs';
import * as TL from './src/timeline.js';
import { buildDino } from './src/dino.js';

const out = process.argv[2] || decodeURIComponent(new URL('./score.wav', import.meta.url).pathname);
const SR = 48000, DUR = 10, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 7171;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const nz = () => rnd() * 2 - 1;
const TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function put(i, v, pan = 0) { if (i < 0 || i >= N) return; L[i] += v * (1 - pan) * 0.5; R[i] += v * (1 + pan) * 0.5; }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// resonant band-pass "plastic" click: noise + a couple of damped modes
function clack(t0, { f = 2600, amp = 0.3, dec = 60, pan = 0, thump = 0, modes = [1, 2.31, 3.9] } = {}) {
  const n = Math.floor(SR * 0.25), i0 = Math.floor(t0 * SR);
  const ph = modes.map(() => rnd() * TAU);
  for (let j = 0; j < n; j++) {
    const tt = j / SR;
    let v = nz() * Math.exp(-tt * 900) * 0.6;
    modes.forEach((m, k) => { v += Math.sin(TAU * f * m * tt + ph[k]) * Math.exp(-tt * dec * (1 + k * 0.7)) / (1 + k); });
    if (thump) v += Math.sin(TAU * (70 + 60 * Math.exp(-tt * 30)) * tt) * Math.exp(-tt * 14) * thump;
    put(i0 + j, v * amp, pan);
  }
}
function noiseSweep(t0, d, f0, f1, amp, pan = 0, shape = (u) => Math.sin(Math.PI * u)) {
  // simple state-variable band-pass over white noise with a gliding centre
  let lo = 0, bp = 0; const i0 = Math.floor(t0 * SR), n = Math.floor(d * SR);
  for (let j = 0; j < n; j++) {
    const u = j / n, f = f0 * Math.pow(f1 / f0, u);
    const F = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR), Q = 0.25;
    const hp = nz() - lo - Q * bp; bp += F * hp; lo += F * bp;
    put(i0 + j, bp * amp * shape(u), pan);
  }
}
function tone(t0, d, f0, f1, amp, { pan = 0, vib = 0, harm = [1, 0.4, 0.2], att = 0.01, rel = 0.06 } = {}) {
  const i0 = Math.floor(t0 * SR), n = Math.floor(d * SR); let ph = 0;
  for (let j = 0; j < n; j++) {
    const tt = j / SR, u = j / n;
    const f = f0 * Math.pow(f1 / f0, u) * (1 + vib * Math.sin(TAU * 6 * tt));
    ph += TAU * f / SR;
    let v = 0; harm.forEach((h, k) => { v += Math.sin(ph * (k + 1)) * h; });
    const env = Math.min(1, tt / att) * Math.min(1, (d - tt) / rel);
    put(i0 + j, v * env * amp, pan);
  }
}
function mallet(t0, midi, amp, pan = 0) {
  const f = mtof(midi), i0 = Math.floor(t0 * SR);
  for (let j = 0; j < SR * 0.6; j++) {
    const tt = j / SR;
    const v = 1.4 * (Math.sin(TAU * f * tt) * Math.exp(-tt * 7) + 0.5 * Math.sin(TAU * f * 3.99 * tt) * Math.exp(-tt * 30) + 0.2 * Math.sin(TAU * f * 9.2 * tt) * Math.exp(-tt * 70)) * Math.min(1, tt / 0.0015);
    put(i0 + j, v * amp, pan);
  }
}
function bass(t0, midi, d, amp) {
  const f = mtof(midi), i0 = Math.floor(t0 * SR);
  for (let j = 0; j < SR * d; j++) { const tt = j / SR; put(i0 + j, (Math.sin(TAU * f * tt) + 0.3 * Math.sin(TAU * 2 * f * tt)) * Math.exp(-tt * 5) * Math.min(1, tt / 0.004) * amp, 0); }
}

// ---- 1. toy marimba walk tune (stomps on the beat), thins out as the nose starts twitching
{
  const step = 0.3;   // eighth notes; quarter = stomp tempo (0.6 s)
  const mel = [60, 64, 67, 64, 65, 69, 67, 64, 60, 64, 67, 72, 71, 67, 65, 62];
  for (let k = 0; k * step < 2.75; k++) {
    const t = 0.2 + k * step;
    mallet(t, mel[k % mel.length] + 12, 0.07, (k % 2 ? 0.25 : -0.25));
    if (k % 2 === 0) bass(t, [48, 53, 48, 55][(k / 2 | 0) % 4], 0.5, 0.08);
  }
  // little tension plinks under the sniffs
  TL.SNIFFS.forEach((s, i) => mallet(s - 0.04, 79 + i * 2, 0.035, 0.3));
}
// ---- 2. stomps: plastic clack + table thump + a rattle of the loose bricks
TL.STEP_PLANTS.forEach((p, k) => {
  clack(p, { f: 900 + k * 40, amp: 0.26, dec: 45, pan: -0.5 + k * 0.25, thump: 0.9 });
  for (let r = 0; r < 4; r++) clack(p + 0.03 + r * 0.025 + rnd() * 0.01, { f: 2400 + rnd() * 1800, amp: 0.05, dec: 90, pan: nz() * 0.6 });
});
// final shuffle step
clack(2.55, { f: 1000, amp: 0.12, dec: 50, thump: 0.4 });
// ---- 3. nose twitch ticks + three growing sniffs + the "ahh..." inhale
for (let i = 0; i < 5; i++) clack(2.58 + i * 0.075, { f: 3800, amp: 0.035, dec: 120, pan: 0.3 });
TL.SNIFFS.forEach((s, i) => noiseSweep(s - 0.05, 0.16 + i * 0.03, 1400, 3200 + i * 600, 0.32 + i * 0.16, 0.2));
noiseSweep(TL.REAR, TL.SNEEZE - TL.REAR, 700, 2600, 0.5, 0.15, (u) => Math.pow(u, 0.6) * (1 - Math.pow(u, 8)));
tone(TL.REAR + 0.02, TL.SNEEZE - TL.REAR - 0.03, 420, 760, 0.05, { vib: 0.02, harm: [1, 0.6, 0.35, 0.2] });   // toy "ahh" voice
// ---- 4. CHOO! + brick clatter
{
  const t = TL.SNEEZE + 0.02;
  noiseSweep(t, 0.32, 3800, 900, 0.95, 0.1, (u) => Math.exp(-u * 4) * Math.min(1, u * 40));
  tone(t, 0.22, 520, 230, 0.12, { harm: [1, 0.7, 0.5, 0.3] });
  for (let j = 0; j < SR * 0.6; j++) { const tt = j / SR; put(Math.floor(t * SR) + j, Math.sin(TAU * (55 + 40 * Math.exp(-tt * 12)) * tt) * Math.exp(-tt * 6) * 0.22, 0); }
  // pieces flying out: a burst of clicks, then landings bunched around 4.5-5.0 with small bounce echoes
  for (let k = 0; k < 26; k++) clack(TL.BURST + rnd() * 0.12, { f: 2000 + rnd() * 2500, amp: 0.06, dec: 110, pan: nz() * 0.8 });
  for (let k = 0; k < 70; k++) {
    const lt = 4.4 + Math.pow(rnd(), 1.4) * 0.65, pan = nz() * 0.8, f = 1300 + rnd() * 2600, a = 0.05 + rnd() * 0.07;
    clack(lt, { f, amp: a, dec: 80, pan });
    clack(lt + 0.12 + rnd() * 0.05, { f: f * 1.05, amp: a * 0.35, dec: 100, pan });
  }
}
// ---- 5. the silence: one brick rocks (tick ... tick)
[5.12, 5.25, 5.36, 5.45].forEach((t, i) => clack(t, { f: 3000, amp: 0.05 * Math.pow(0.7, i), dec: 130, pan: -0.35 }));
// ---- 6. click-in run, rising in pitch (one snap per returning brick)
{
  const bricks = buildDino();
  const n = bricks.length - 1, nSpecial = bricks.filter((b) => b.part === 'armL').length;
  for (let k = 0; k < n; k++) {
    const t = TL.clickTime(k, n, nSpecial), u = k / (n - 1);
    const special = k >= n - nSpecial;
    noiseSweep(t - TL.HOP, 0.12, 2500, 5000, special ? 0.05 : 0.012, nz() * 0.4);   // tiny hop swish
    clack(t, { f: 1500 * Math.pow(2, u * 1.4), amp: special ? 0.34 : 0.2, dec: 70, pan: (u - 0.5) * 0.6, modes: [1, 2.76] });
    clack(t + 0.004, { f: 4200, amp: special ? 0.12 : 0.05, dec: 200 });
  }
  // "ta-da" plink when the last (nose) piece lands
  const last = TL.clickTime(n - 1, n, nSpecial);
  [72, 76, 79, 84].forEach((m, i) => mallet(last + 0.05 + i * 0.06, m + 12, 0.045, 0.2));
}
// ---- 7. blink ticks, "huh?" squeak, shrug boing-boing
TL.BLINK.forEach((b) => clack(b, { f: 5200, amp: 0.04, dec: 220 }));
tone(TL.LOOK + 0.08, 0.32, 520, 980, 0.11, { vib: 0.03, harm: [1, 0.45, 0.25, 0.12], att: 0.02, rel: 0.05 });
tone(TL.LOOK + 0.08, 0.32, 1040, 1960, 0.02, { harm: [1] });
[0, 0.2].forEach((d) => tone(TL.SHRUG + d, 0.16, 300, 520, 0.08, { harm: [1, 0.3], vib: 0.08 }));
// ---- 8. jaunty plastic waddle + tune returns
{
  for (let k = 0; k < 3; k++) {
    const t = TL.WADDLE + 0.22 * (k + 1) - 0.02;
    clack(t, { f: k % 2 ? 1300 : 1050, amp: 0.16, dec: 60, pan: k % 2 ? 0.3 : -0.3, thump: 0.25 });
  }
  TL.STRAY_HOPS.forEach((t) => clack(t, { f: 3300, amp: 0.07, dec: 120, pan: -0.4 }));
  const mel = [67, 72, 71, 72, 74, 72, 76];
  mel.forEach((m, i) => mallet(9.0 + i * 0.15, m + 12, 0.06, i % 2 ? 0.25 : -0.25));
  bass(9.0, 48, 0.4, 0.1); bass(9.3, 55, 0.4, 0.1); bass(9.6, 48, 0.4, 0.1); bass(9.9, 55, 0.1, 0.06);
}
// ---- room tone (very soft) so the silence is not digital zero
{ let a = 0; for (let i = 0; i < N; i++) { a += 0.02 * (nz() - a); const v = a * 0.012; L[i] += v; R[i] += v * 0.95; } }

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
