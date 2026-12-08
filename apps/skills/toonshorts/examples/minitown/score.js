#!/usr/bin/env node
// node score.js  ->  score.wav next to this file
// Code-made sound for Mini Town (10 s, 48 kHz stereo, seeded): music-box bed + tiny town bustle and birds,
// truck putter + brake squeak, shadow whoosh, paw thump, deep purr, claw tink, lift whoosh,
// glass bottle clink + roll, tiny angry squeaks, a soft chime on the happy blink.
import fs from 'node:fs';

const SR = 48000, DUR = 10, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 4242;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const nz = () => rnd() * 2 - 1;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
function put(i, v, pan = 0) { if (i < 0 || i >= N) return; L[i] += v * (1 - pan) * 0.5 * 2 / 2; R[i] += v * (1 + pan) * 0.5; }

// ---- music box bed (original little tune, C major pentatonic), fades under the shadow, returns softly at the blink
{
  const notes = [72, 76, 79, 84, 81, 79, 76, 79, 72, 74, 76, 79, 81, 79, 76, 74];
  const step = 0.27;
  const play = (t0, midi, amp) => {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    for (let j = 0; j < SR * 1.2; j++) {
      const i = Math.floor(t0 * SR) + j; if (i >= N) break;
      const tt = j / SR;
      const v = (Math.sin(TAU * f * tt) + 0.35 * Math.sin(TAU * f * 2.01 * tt) * Math.exp(-tt * 6) + 0.15 * Math.sin(TAU * f * 3.98 * tt) * Math.exp(-tt * 9)) * Math.exp(-tt * 3.2) * Math.min(1, tt / 0.002) * amp;
      put(i, v, (midi % 5 - 2) * 0.15);
    }
  };
  for (let k = 0; k * step < 4.6; k++) { const t = k * step; play(t, notes[k % notes.length], 0.05 * (1 - sm(3.4, 4.5, t))); }
  // ending: slow, warm three notes during the blink
  [[9.25, 79], [9.5, 84], [9.75, 88]].forEach(([t, m]) => play(t, m, 0.05));
}
// ---- tiny town bustle: soft murmur + little voice blips + birds (0-7.2 s), hushes when the cat arrives
{
  let a = 0, b = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    a += 0.08 * (nz() - a); b += 0.02 * (a - b);
    const k = 0.05 * (1 - 0.75 * sm(4.0, 5.2, t)) * (1 - sm(9.0, 9.6, t) * 0.6);
    L[i] += (a - b) * k; R[i] += (a - b) * k * 0.9;
  }
  for (let n = 0; n < 70; n++) {                     // chatter blips: tiny high "voices"
    const t0 = rnd() * 4.4, f = 900 + rnd() * 900, d = 0.05 + rnd() * 0.07, pan = nz() * 0.7;
    for (let j = 0; j < SR * d; j++) {
      const tt = j / SR, i = Math.floor(t0 * SR) + j;
      const env = Math.sin(Math.PI * tt / d);
      put(i, Math.sin(TAU * (f * tt + 40 * Math.sin(TAU * 9 * tt) / 9)) * env * 0.012, pan);
    }
  }
  for (let n = 0; n < 9; n++) {                      // birds
    const t0 = 0.2 + rnd() * 4.0, f0 = 3200 + rnd() * 1500, pan = nz();
    for (let c = 0; c < 3; c++) for (let j = 0; j < SR * 0.06; j++) {
      const tt = j / SR, i = Math.floor((t0 + c * 0.09) * SR) + j;
      put(i, Math.sin(TAU * (f0 * tt + 6000 * tt * tt)) * Math.sin(Math.PI * tt / 0.06) * 0.018, pan);
    }
  }
}
// ---- truck putter: little engine pulses that follow the speed, stop at the brake
{
  let ph = 0, lp = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const speed = t < 3.8 ? 1 : t < 4.6 ? 1 - 0.35 * sm(3.8, 4.6, t) : t < 5.5 ? 0.65 : 0.65 * (1 - sm(5.5, 5.85, t));
    const on = (1 - sm(5.85, 6.3, t)) * (t < 2.5 ? 0.7 : t < 5.0 ? 1.0 : 0.6);
    ph += (9 + 7 * speed) / SR;
    lp += 0.05 * (nz() - lp);
    const pulse = Math.pow(0.5 + 0.5 * Math.cos(TAU * ph), 6);
    const v = (pulse * (0.6 * Math.sin(TAU * 70 * t) + lp * 2.0)) * 0.07 * on;
    L[i] += v; R[i] += v * 0.85;
  }
  // brake squeak
  for (let i = Math.floor(5.48 * SR); i < 5.88 * SR; i++) {
    const t = i / SR, tt = t - 5.48;
    put(i, Math.sin(TAU * (2300 * tt - 400 * tt * tt)) * Math.sin(Math.PI * tt / 0.4) * 0.03, 0.2);
  }
}
// ---- shadow whoosh (3.4-4.8) + cat rise whoosh (5.0-6.3) + lift whoosh (6.6-7.4): low filtered noise swells
function whoosh(a, b, amp, cut = 0.01) {
  let l1 = 0, l2 = 0;
  for (let i = Math.floor(a * SR); i < b * SR && i < N; i++) {
    const t = i / SR, u = (t - a) / (b - a);
    l1 += cut * (nz() - l1); l2 += cut * (l1 - l2);
    const env = Math.sin(Math.PI * u) ** 2;
    put(i, l2 * env * amp * 9, (u - 0.5) * 0.8);
  }
}
whoosh(3.3, 4.9, 0.9, 0.012);
whoosh(4.95, 6.3, 0.8, 0.008);
whoosh(6.55, 7.5, 0.7, 0.02);
// ---- paw lands: deep soft thump
{
  const t0 = 5.62;
  for (let j = 0; j < SR * 0.6; j++) {
    const tt = j / SR, i = Math.floor(t0 * SR) + j;
    put(i, Math.sin(TAU * (48 * tt - 20 * tt * tt)) * Math.exp(-tt * 7) * 0.5 + nz() * Math.exp(-tt * 30) * 0.06, 0);
  }
}
// ---- deep purr from 6.0 to the end (louder on the close-up)
{
  let lp = 0;
  for (let i = Math.floor(5.9 * SR); i < N; i++) {
    const t = i / SR;
    lp += 0.03 * (nz() - lp);
    const cyc = (t * 24) % 1, breath = 0.6 + 0.4 * Math.sin(TAU * 0.55 * t);
    const am = Math.pow(Math.sin(Math.PI * cyc), 3);
    const amp = 0.22 * sm(5.9, 6.6, t) * (0.55 + 0.45 * sm(8.85, 9.1, t)) * (t > 7.8 && t < 8.9 ? 0.55 : 1);
    const v = (Math.sin(TAU * 52 * t) * 0.6 + lp * 3) * am * breath * amp;
    L[i] += v; R[i] += v;
  }
}
// ---- glassy tinks: claw hook, bottle clinks
function tink(t0, f, amp, decay = 18, pan = 0) {
  const parts = [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.9, 0.1]];
  for (let j = 0; j < SR * 0.8; j++) {
    const tt = j / SR, i = Math.floor(t0 * SR) + j;
    let v = 0; for (const [m, a] of parts) v += Math.sin(TAU * f * m * tt) * a * Math.exp(-tt * decay * Math.sqrt(m));
    put(i, v * amp * Math.min(1, tt / 0.0008), pan);
  }
}
tink(6.22, 1900, 0.05, 25, 0.1);
tink(7.12, 2600, 0.09, 14, -0.2);          // bottle hits the road
tink(7.24, 2700, 0.05, 16, -0.15);
// ---- the roll: glass rattle that slows down with the bottle (7.12 -> 9.2)
{
  let lp = 0;
  for (let i = Math.floor(7.12 * SR); i < 9.3 * SR; i++) {
    const t = i / SR, u = Math.min(1, (t - 7.12) / 2.1);
    const rate = 14 * (1 - u) + 1.5;                    // rotations feel
    lp += 0.25 * (nz() - lp);
    const rumble = lp * (0.5 + 0.5 * Math.sin(TAU * rate * (t - 7.12))) * 0.06 * (1 - sm(8.8, 9.3, t));
    const loud = t > 7.8 && t < 8.9 ? 1.4 : 0.8;
    put(i, rumble * loud, 0.3);
  }
  for (let k = 0; k < 9; k++) { const t = 7.3 + k * 0.2 + k * k * 0.012; if (t < 9.1) tink(t, 3000 + (k % 3) * 250, 0.018 * (1 - k / 11), 22, 0.3); }
}
// ---- tiny angry squeaks (7.15 - 8.9): lots of little shouty chirps
for (let n = 0; n < 60; n++) {
  const t0 = 7.15 + rnd() * 1.7, f = 1800 + rnd() * 1600, d = 0.06 + rnd() * 0.08, pan = nz() * 0.8;
  const loud = t0 > 7.8 ? 1 : 0.6;
  for (let j = 0; j < SR * d; j++) {
    const tt = j / SR, i = Math.floor(t0 * SR) + j;
    const ff = f * (1 + 0.25 * Math.sin(TAU * 14 * tt)) * (1 - tt * 1.5);
    const env = Math.sin(Math.PI * tt / d);
    put(i, (Math.sin(TAU * ff * tt) + 0.4 * Math.sin(TAU * ff * 2 * tt)) * env * 0.02 * loud, pan);
  }
}

// ---- normalise lightly, fade edges, write 16-bit WAV
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.85 / Math.max(peak, 1e-6);
const out = process.argv[2] || decodeURIComponent(new URL('./score.wav', import.meta.url).pathname);
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const f = Math.min(1, i / (SR * 0.02), (N - i) / (SR * 0.15));
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g * f)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g * f)) * 32767), 46 + i * 4);
}
fs.writeFileSync(out, buf);
console.log('wrote ' + out + ' peak ' + peak.toFixed(3));
