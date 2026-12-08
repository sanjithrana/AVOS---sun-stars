#!/usr/bin/env node
// node tools/score.js <cues.json> [out/score.wav]
// Makes a code-made sound track (48 kHz stereo 16-bit WAV) from a cue list. Same seed = same sound.
// No samples and no music from anywhere else, so there is nothing to clear for copyright.
// render.js normalises the loudness to -14 LUFS when it puts the sound into the mp4, so levels here are
// only relative (0.1 quiet, 0.3 normal, 0.6 loud).
//
// cues.json:
// { "duration": 10, "seed": 7, "fade_in": 0.2, "fade_out": 0.6,
//   "cues": [
//     {"type": "bed",    "from": 0, "to": 10, "kind": "room|wind|rain|city|hum", "level": 0.2},
//     {"type": "pad",    "from": 0, "to": 10, "notes": ["D3","A3","D4","F#4"], "level": 0.2, "rise": 1.5},
//     {"type": "tune",   "at": 0.5, "bpm": 120, "notes": ["C5","E5","G5",null,"E5"], "inst": "pluck|marimba|bell|bass", "level": 0.25, "beat": 0.5},
//     {"type": "steps",  "from": 0.4, "to": 2.0, "every": 0.33, "level": 0.25, "kind": "soft|hard|squeak"},
//     {"type": "whoosh", "at": 3.0, "len": 0.6, "level": 0.4, "dir": "up|down", "pan": -0.5},
//     {"type": "thud",   "at": 4.0, "level": 0.6, "pitch": 70},
//     {"type": "pop",    "at": 4.2, "level": 0.4, "pitch": 900},
//     {"type": "boing",  "at": 5.0, "level": 0.3, "pitch": 300},
//     {"type": "chime",  "at": 8.5, "level": 0.3, "note": "E6"},
//     {"type": "riser",  "from": 5.5, "to": 6.5, "level": 0.3},
//     {"type": "click",  "at": 7.0, "level": 0.2, "pitch": 2500},
//     {"type": "slide",  "at": 6.0, "len": 0.8, "from_note": "C6", "to_note": "C5", "level": 0.25},
//     {"type": "rustle", "at": 1.2, "len": 0.5, "level": 0.25},   (paper being moved or crumpled)
//     {"type": "rip",    "at": 2.0, "len": 0.35, "level": 0.3}    (tape or paper torn off)
//   ] }
// Every cue may also have "pan" (-1 left .. 1 right). Times are seconds. Keep the cue times in one place
// shared with the picture (for example read them from your src/timeline.js and write the JSON from a script)
// so picture and sound never drift apart.
//
// Also usable as a module: import { makeScore, writeWav } from './score.js'.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SR = 48000;
const TAU = Math.PI * 2;

export function noteHz(n) {
  if (typeof n === 'number') return n;
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(n).trim());
  if (!m) throw new Error('bad note: ' + n);
  const base = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1].toLowerCase()];
  const semi = base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12;
  return 440 * Math.pow(2, (semi - 69) / 12);
}

export function makeScore(spec) {
  const dur = spec.duration || 10, N = Math.round(SR * dur);
  const L = new Float32Array(N), R = new Float32Array(N);
  let seed = (spec.seed || 1) >>> 0 || 1;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
  const put = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan) * 0.5 * 1.4; R[i] += v * (1 + pan) * 0.5 * 1.4; } };
  const at = (t) => Math.floor(t * SR);
  const env = (tt, a, d) => Math.min(1, tt / Math.max(a, 1e-4)) * Math.exp(-tt * d);

  const voice = {
    pluck: (f, tt) => (Math.sin(TAU * f * tt) + 0.35 * Math.sin(TAU * 2 * f * tt) * Math.exp(-tt * 9)) * env(tt, 0.003, 5),
    marimba: (f, tt) => (Math.sin(TAU * f * tt) + 0.25 * Math.sin(TAU * 4 * f * tt) * Math.exp(-tt * 30)) * env(tt, 0.002, 7),
    bell: (f, tt) => [[1, 1], [2.01, 0.45], [2.76, 0.3], [5.4, 0.12]].reduce((s, [m, a]) => s + Math.sin(TAU * f * m * tt) * a * Math.exp(-tt * 1.6 * m), 0) * Math.min(1, tt / 0.004),
    bass: (f, tt) => (Math.sin(TAU * f * tt) + 0.2 * Math.sin(TAU * 2 * f * tt)) * env(tt, 0.01, 3.5),
  };

  for (const c of spec.cues || []) {
    const lv = c.level ?? 0.3, pan = c.pan ?? 0;
    switch (c.type) {
      case 'bed': {
        const i0 = at(c.from ?? 0), i1 = Math.min(N, at(c.to ?? dur));
        let a = 0, b = 0, h = 0;
        const kind = c.kind || 'room';
        for (let i = i0; i < i1; i++) {
          const t = i / SR, fade = Math.min(1, (t - (c.from ?? 0)) / 0.5, ((c.to ?? dur) - t) / 0.5);
          const n = rnd();
          let v = 0;
          if (kind === 'rain') { a += 0.3 * (n - a); b += 0.02 * (a - b); v = (a - b) * 1.2; }
          else if (kind === 'wind') { a += 0.01 * (n - a); h = 0.6 + 0.4 * Math.sin(t * 0.9 + Math.sin(t * 0.37) * 2); v = a * 6 * h; }
          else if (kind === 'city') { a += 0.004 * (n - a); v = a * 8 + 0.04 * Math.sin(TAU * 55 * t); }
          else if (kind === 'hum') { v = 0.25 * Math.sin(TAU * 60 * t) + 0.12 * Math.sin(TAU * 120 * t) + 0.05 * n; }
          else { a += 0.05 * (n - a); v = a * 1.5; }                         // room tone
          L[i] += v * lv * fade; R[i] += v * lv * fade * (kind === 'hum' ? 1 : 0.92);
        }
        break;
      }
      case 'pad': {
        const i0 = at(c.from ?? 0), i1 = Math.min(N, at(c.to ?? dur)), rise = c.rise ?? 1.0;
        const fs_ = (c.notes || ['C3', 'G3', 'C4', 'E4']).map(noteHz);
        for (let i = i0; i < i1; i++) {
          const tt = (i - i0) / SR, left = (i1 - i) / SR;
          const g = Math.min(1, tt / rise, left / 0.8);
          let v = 0;
          fs_.forEach((f, k) => { v += Math.sin(TAU * f * tt + k) * 0.6 + Math.sin(TAU * f * 1.003 * tt) * 0.3 + Math.sin(TAU * 2 * f * tt) * 0.08; });
          v = v / fs_.length * g * lv;
          L[i] += v; R[i] += v * 0.97;
        }
        break;
      }
      case 'tune': {
        const beat = (c.beat ?? 0.5) * 60 / (c.bpm || 120);
        const vf = voice[c.inst || 'pluck'] || voice.pluck;
        (c.notes || []).forEach((n, k) => {
          if (n == null) return;
          const f = noteHz(n), i0 = at((c.at ?? 0) + k * beat);
          for (let j = 0; j < SR * 1.6; j++) put(i0 + j, vf(f, j / SR) * lv, pan + 0.15 * Math.sin(k));
        });
        break;
      }
      case 'steps': {
        const every = c.every ?? 0.35;
        for (let t0 = c.from ?? 0, k = 0; t0 < (c.to ?? dur); t0 += every, k++) {
          let lp = 0;
          const i0 = at(t0), p = pan + (k % 2 ? -0.15 : 0.15);
          for (let j = 0; j < SR * 0.15; j++) {
            const tt = j / SR; lp += 0.2 * (rnd() - lp);
            let v;
            if (c.kind === 'hard') v = Math.sin(TAU * 140 * tt) * Math.exp(-tt * 60) * 0.6 + lp * Math.exp(-tt * 50);
            else if (c.kind === 'squeak') v = Math.sin(TAU * (1200 + 600 * tt * 10) * tt) * Math.exp(-tt * 30) * 0.4;
            else v = Math.sin(TAU * 90 * tt) * Math.exp(-tt * 40) * 0.5 + lp * Math.exp(-tt * 28) * 0.8;
            put(i0 + j, v * lv, p);
          }
        }
        break;
      }
      case 'whoosh': {
        const len = c.len ?? 0.6, i0 = at(c.at ?? 0);
        let a = 0, b = 0;
        for (let j = 0; j < SR * len; j++) {
          const x = j / (SR * len), shape = Math.sin(Math.PI * Math.pow(x, c.dir === 'down' ? 0.6 : 1.4));
          const k = 0.02 + 0.25 * (c.dir === 'down' ? 1 - x : x);
          const n = rnd(); a += k * (n - a); b += 0.01 * (a - b);
          put(i0 + j, (a - b) * 2.2 * shape * lv, pan + (x - 0.5) * 0.8);
        }
        break;
      }
      case 'thud': {
        const f = c.pitch ?? 70, i0 = at(c.at ?? 0);
        let lp = 0;
        for (let j = 0; j < SR * 0.6; j++) {
          const tt = j / SR; lp += 0.08 * (rnd() - lp);
          const v = Math.sin(TAU * f * tt * (1 + 0.6 * Math.exp(-tt * 30))) * Math.exp(-tt * 9) + lp * Math.exp(-tt * 25) * 1.5;
          put(i0 + j, v * lv, pan);
        }
        break;
      }
      case 'pop': {
        const f = c.pitch ?? 900, i0 = at(c.at ?? 0);
        for (let j = 0; j < SR * 0.12; j++) {
          const tt = j / SR;
          put(i0 + j, Math.sin(TAU * f * tt * (1 + 2 * Math.exp(-tt * 60))) * Math.exp(-tt * 45) * lv, pan);
        }
        break;
      }
      case 'boing': {
        const f = c.pitch ?? 300, i0 = at(c.at ?? 0);
        for (let j = 0; j < SR * 0.7; j++) {
          const tt = j / SR, ff = f * (1 + 0.35 * Math.sin(TAU * 14 * tt) * Math.exp(-tt * 4)) * (1 + tt * 0.6);
          put(i0 + j, Math.sin(TAU * ff * tt) * Math.exp(-tt * 5) * Math.min(1, tt / 0.005) * lv, pan);
        }
        break;
      }
      case 'chime': {
        const f = noteHz(c.note ?? 'E6'), i0 = at(c.at ?? 0);
        for (let j = 0; j < SR * 2.2; j++) put(i0 + j, voice.bell(f, j / SR) * lv, pan);
        break;
      }
      case 'riser': {
        const i0 = at(c.from ?? 0), i1 = Math.min(N, at(c.to ?? dur));
        let a = 0;
        for (let i = i0; i < i1; i++) {
          const x = (i - i0) / Math.max(1, i1 - i0), tt = (i - i0) / SR;
          a += (0.02 + 0.3 * x) * (rnd() - a);
          const v = (a * 1.5 + 0.3 * Math.sin(TAU * (200 + 900 * x * x) * tt)) * x * x;
          put(i, v * lv, pan);
        }
        break;
      }
      case 'click': {
        const f = c.pitch ?? 2500, i0 = at(c.at ?? 0);
        for (let j = 0; j < SR * 0.03; j++) { const tt = j / SR; put(i0 + j, (Math.sin(TAU * f * tt) * 0.6 + rnd() * 0.4) * Math.exp(-tt * 200) * lv, pan); }
        break;
      }
      case 'slide': {
        const f0 = noteHz(c.from_note ?? 'C6'), f1 = noteHz(c.to_note ?? 'C5'), len = c.len ?? 0.8, i0 = at(c.at ?? 0);
        let ph = 0;
        for (let j = 0; j < SR * len; j++) {
          const x = j / (SR * len), f = f0 * Math.pow(f1 / f0, x) * (1 + 0.01 * Math.sin(TAU * 6 * j / SR));
          ph += TAU * f / SR;
          put(i0 + j, Math.sin(ph) * Math.sin(Math.PI * Math.min(1, x * 1.05)) * lv, pan);
        }
        break;
      }
      case 'rustle': {                                   // paper: crackly high noise in many small grains
        const len = c.len ?? 0.5, i0 = at(c.at ?? 0);
        let hp = 0, prev = 0, grain = 0;
        for (let j = 0; j < SR * len; j++) {
          const x = j / (SR * len);
          if (j % 240 === 0) grain = Math.pow(Math.abs(rnd()), 3) * 1.6;      // a new crinkle every 5 ms
          const n = rnd(); hp = 0.75 * (hp + n - prev); prev = n;            // high-pass: bright paper hiss
          const shape = Math.sin(Math.PI * x) * (0.4 + grain);
          put(i0 + j, hp * shape * 0.6 * lv, pan + 0.3 * Math.sin(x * 9));
        }
        break;
      }
      case 'rip': {                                      // tape or paper tear: fast clicks that speed up, plus a hiss
        const len = c.len ?? 0.35, i0 = at(c.at ?? 0);
        let lp = 0, next = 0;
        for (let j = 0; j < SR * len; j++) {
          const x = j / (SR * len);
          lp += 0.5 * (rnd() - lp);
          let v = lp * 0.5 * Math.sin(Math.PI * Math.min(1, x * 1.2));
          if (j >= next) { v += rnd() * 1.4; next = j + Math.floor(SR * (0.012 - 0.009 * x) * (0.6 + 0.4 * Math.abs(rnd()))); }
          put(i0 + j, v * lv * (1 - 0.6 * x), pan);
        }
        break;
      }
      default: throw new Error('unknown cue type: ' + c.type + ' (known: bed pad tune steps whoosh thud pop boing chime riser click slide rustle rip)');
    }
  }
  return { L, R, dur, fadeIn: spec.fade_in ?? 0.2, fadeOut: spec.fade_out ?? 0.5 };
}

export function writeWav(file, { L, R, fadeIn = 0.2, fadeOut = 0.5 }) {
  const N = L.length;
  let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const g = 0.8 / Math.max(peak, 1e-6);
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    const fade = Math.max(0, Math.min(1, i / (SR * Math.max(fadeIn, 1e-3)), (N - i) / (SR * Math.max(fadeOut, 1e-3))));
    buf.writeInt16LE(Math.round(Math.tanh(L[i] * g) * fade * 32000), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.tanh(R[i] * g) * fade * 32000), 46 + i * 4);
  }
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, buf);
}

// realpath on both sides: the examples reach this file through a tools/ symlink
if (process.argv[1] && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cues, out = 'out/score.wav'] = process.argv.slice(2);
  if (!cues) { console.error('usage: node tools/score.js <cues.json> [out/score.wav]'); process.exit(1); }
  const spec = JSON.parse(fs.readFileSync(cues, 'utf8'));
  writeWav(out, makeScore(spec));
  console.log(`wrote ${out} (${spec.duration || 10} s, ${(spec.cues || []).length} cues)`);
}
