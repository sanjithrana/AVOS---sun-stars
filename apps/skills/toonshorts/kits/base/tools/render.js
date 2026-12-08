#!/usr/bin/env node
// node tools/render.js <film.html> <out.mp4> [audio.wav] [--from S] [--to S] [--step N] [--keep]
// Renders every frame (window.DUR seconds at 30 fps) to <project>/out/frames/<name>/NNNNN.png, then encodes.
// Restart-safe:
//  - frames already on disk are skipped (each is written to .tmp.png first, so a crash never leaves half a frame)
//  - the browser is relaunched if it dies or hangs, and restarted every 150 frames anyway
// Options:
//  --from S --to S  render only that part of the film (seconds), e.g. --to 1 for a 1 s test
//  --step N         render only every Nth frame and hold it (a quick animatic for timing)
//  --keep           keep the PNG frames after a good encode (default: delete them)
// Frames from an older version of the code are deleted first (a stamp of film.html + src/ + DUR is kept
// beside the frames), so a resumed render never mixes old and new frames.
// Encode: H.264, crf 15, yuv420p, faststart. Optional audio is AAC 192k, cut or padded to exactly the
// picture length, -14 LUFS, true peak at or below -1.5 dBTP measured after the AAC encode. After the encode it scans every frame's brightness and warns about
// dark frames and single-frame jumps (glitches). Run ONE render at a time on a machine.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import { launch, openFilm, ff, fail, mkdirp, ROOT, FFPROBE, FPS } from './lib.js';

const RESTART_EVERY = 150;
const FRAME_TIMEOUT = 90000;
const MAX_TRIES = 5;
const DARK = 25;      // average luma (0-255) below this = warning
const GLITCH = 28;    // luma jump vs. both neighbours above this = warning

// race a promise against a timer; the timer is always cleared so node can exit as soon as the work is done
function withTimeout(p, ms, what) {
  let timer;
  const t = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`timeout after ${ms} ms: ${what}`)), ms); });
  return Promise.race([p, t]).finally(() => clearTimeout(timer));
}

class Session {
  constructor(page) { this.pageFile = page; this.browser = null; this.film = null; this.count = 0; }
  async open() {
    this.browser = await launch();
    this.died = new Promise((_, rej) => this.browser.on('disconnected', () => { this.film = null; rej(new Error('browser disconnected')); }));
    this.died.catch(() => {});
    this.film = await openFilm(this.browser, this.pageFile, { quiet: true });
    this.count = 0;
  }
  async close() {
    const b = this.browser;
    this.browser = null; this.film = null;
    if (!b) return;
    try { await withTimeout(b.close(), 10000, 'browser.close'); }
    catch { try { b.process() && b.process().kill('SIGKILL'); } catch {} }
  }
  async ensure() {
    if (this.film && this.browser && this.browser.connected && this.count < RESTART_EVERY) return;
    if (this.browser) await this.close();
    await this.open();
  }
}

const frameName = (i) => String(i).padStart(5, '0') + '.png';

async function renderFrames(pageFile, dir, opt) {
  const s = new Session(pageFile);
  await s.open();
  const dur = await s.film.page.evaluate(() => window.DUR);
  if (!(dur > 0)) fail('window.DUR is missing or not positive: ' + dur);
  const total = Math.round(dur * FPS);
  const first = Math.max(0, Math.round((opt.from || 0) * FPS));
  const last = Math.min(total, opt.to != null ? Math.round(opt.to * FPS) : total);   // exclusive
  if (last <= first) fail(`nothing to render: --from ${opt.from} --to ${opt.to} (film is ${dur} s)`);
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.tmp.png')) fs.rmSync(path.join(dir, f));
  const stamp = codeStamp(pageFile, dur), stampFile = path.join(dir, 'stamp.txt');
  const oldStamp = fs.existsSync(stampFile) ? fs.readFileSync(stampFile, 'utf8').trim() : null;
  const pngs = fs.readdirSync(dir).filter((f) => /^\d{5}\.png$/.test(f));
  if (pngs.length && oldStamp !== stamp) {
    for (const f of pngs) fs.rmSync(path.join(dir, f));
    console.log(`the film code changed since the last render: deleted ${pngs.length} old frame(s) in out/frames/${path.basename(dir)}/`);
  } else if (pngs.length) console.log(`code unchanged: reusing frames already on disk`);
  fs.writeFileSync(stampFile, stamp + '\n');
  const want = [];
  for (let i = first; i < last; i += opt.step) want.push(i);
  console.log(`DUR=${dur}s -> ${total} frames at ${FPS} fps; rendering ${want.length} (frames ${first}-${last - 1}${opt.step > 1 ? `, every ${opt.step}th` : ''}) into ${path.relative(process.cwd(), dir) || dir}/`);

  const t0 = Date.now();
  let done = 0, relaunches = 0;
  for (const i of want) {
    const file = path.join(dir, frameName(i));
    if (fs.existsSync(file) && fs.statSync(file).size > 0) continue;
    for (let tries = 1; ; tries++) {
      try {
        await s.ensure();
        const tmp = file.replace(/\.png$/, '.tmp.png');
        await withTimeout(Promise.race([s.film.page.evaluate((t) => window.seek(t), i / FPS), s.died]), FRAME_TIMEOUT, `seek(${i / FPS})`);
        await withTimeout(Promise.race([s.film.page.screenshot({ path: tmp, type: 'png' }), s.died]), FRAME_TIMEOUT, 'screenshot');
        fs.renameSync(tmp, file);
        s.count++; done++;
        break;
      } catch (e) {
        console.error(`frame ${i}: try ${tries} failed: ${String(e.message || e).split('\n')[0]}`);
        if (tries >= MAX_TRIES) { await s.close(); throw new Error(`frame ${i} failed ${MAX_TRIES} times, giving up`); }
        relaunches++;
        await s.close();
      }
    }
    if (done % 30 === 0 && done) {
      process.stdout.write(`  frame ${i + 1}/${total}  (${((Date.now() - t0) / 1000 / done).toFixed(2)} s per frame)\n`);
    }
  }
  await s.close();
  const secs = (Date.now() - t0) / 1000;
  if (done) console.log(`rendered ${done} new frames in ${secs.toFixed(1)} s = ${(secs / done).toFixed(2)} s per frame, ${relaunches} browser relaunch(es) after errors`);
  return { dur, total, first, last, want };
}

function measure(file, filter) {
  const r = ff(['-nostats', '-i', file, '-vn', '-af', (filter ? filter + ',' : '') + 'ebur128=peak=true', '-f', 'null', '-']);
  const s = r.stderr.slice(r.stderr.lastIndexOf('Summary:'));
  return { I: +(s.match(/I:\s+(-?[\d.]+) LUFS/) || [])[1], TP: +(s.match(/Peak:\s+(-?[\d.]+) dBFS/) || [])[1] };
}

// Sound for the mp4: the part of the wav that matches the rendered frames, padded with silence or cut so it
// is exactly as long as the picture, set to -14 LUFS, and limited so the true peak AFTER the AAC encode is at
// or below -1.5 dBTP. AAC adds a little overshoot, so the encoded file is measured and the gain and limiter
// are corrected until both targets are met (usually 1-3 rounds).
const TARGET_I = -14, MAX_TP = -1.5;
function encodeAudio(wav, startSec, durSec, m4a) {
  const base = `atrim=start=${startSec.toFixed(4)},asetpts=PTS-STARTPTS,apad,atrim=end=${durSec.toFixed(4)},asetpts=PTS-STARTPTS`;
  const m0 = measure(wav, base);
  console.log(`audio in: ${m0.I} LUFS integrated, true peak ${m0.TP} dBFS (this part, ${durSec.toFixed(2)} s)`);
  const silent = !Number.isFinite(m0.I) || m0.I < -50;      // near-silent (e.g. a dry-run voice): never boost noise
  if (silent) console.warn('WARNING: the sound in this part is silent or almost silent; it is not made louder');
  let g = silent ? 0 : TARGET_I - m0.I, limDb = -2.0, m = null;
  for (let k = 1; k <= 6; k++) {
    const lim = Math.pow(10, limDb / 20).toFixed(4);
    const f = `${base},volume=${g.toFixed(2)}dB,aresample=192000,alimiter=limit=${lim}:attack=1:release=50:level=false,aresample=48000`;
    ff(['-i', wav, '-vn', '-af', f, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', durSec.toFixed(4), m4a]);
    m = measure(m4a);
    if (silent || !Number.isFinite(m.I)) break;
    const okI = Math.abs(m.I - TARGET_I) <= 0.5, okTP = m.TP <= MAX_TP;
    if (okI && okTP) break;
    if (k === 6) { console.warn(`WARNING: audio ended at ${m.I} LUFS, true peak ${m.TP} dBTP after 6 rounds`); break; }
    if (!okTP) limDb -= (m.TP - MAX_TP) + 0.2;          // pull the limiter down by the overshoot
    g += TARGET_I - m.I;                                // and correct the loudness
  }
  return m;
}

// Frames are linked into a plain numbered sequence (held frames repeat for --step), then encoded.
function encode(dir, want, last, out, wav, startSec) {
  const seq = path.join(dir, 'seq');
  fs.rmSync(seq, { recursive: true, force: true });
  mkdirp(seq);
  let n = 0;
  want.forEach((i, k) => {
    const next = k + 1 < want.length ? want[k + 1] : last;
    for (let j = i; j < next; j++) fs.symlinkSync(path.join(dir, frameName(i)), path.join(seq, frameName(n++)));
  });
  const durSec = n / FPS;
  const vid = wav ? path.join(dir, 'video.mp4') : out;
  ff(['-framerate', String(FPS), '-i', path.join(seq, '%05d.png'), '-map', '0:v:0',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-movflags', '+faststart', '-frames:v', String(n), vid]);
  fs.rmSync(seq, { recursive: true, force: true });
  if (!wav) return null;
  const m4a = path.join(dir, 'audio.m4a');
  const m = encodeAudio(wav, startSec, durSec, m4a);
  ff(['-i', vid, '-i', m4a, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-movflags', '+faststart', '-t', durSec.toFixed(4), out]);
  fs.rmSync(vid, { force: true }); fs.rmSync(m4a, { force: true });
  return m;
}

// A stamp of everything that decides how a frame looks: film.html, every file under src/ and lib/, voice.js,
// window.DUR and FILM_QUERY. Frames left from an older version of the code are deleted, never mixed with new ones.
function codeStamp(pageFile, dur) {
  const h = crypto.createHash('sha256');
  const root = path.dirname(path.resolve(pageFile));
  const add = (f) => { h.update(path.relative(root, f)); h.update(fs.readFileSync(f)); };
  add(path.resolve(pageFile));
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f); else if (e.isFile()) add(f);
    }
  };
  walk(path.join(root, 'src'));
  walk(path.join(root, 'lib'));
  for (const f of ['voice.js']) if (fs.existsSync(path.join(root, f))) add(path.join(root, f));
  h.update(`DUR=${dur};FPS=${FPS};Q=${process.env.FILM_QUERY || ''}`);
  return h.digest('hex').slice(0, 16);
}

function probe(out) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,nb_frames,duration:format=duration', '-of', 'json', out], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffprobe failed: ' + r.stderr);
  return JSON.parse(r.stdout);
}

function brightnessCheck(out, offset) {
  const r = ff(['-nostats', '-i', out, '-vf', 'signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-an', '-f', 'null', '-']);
  const y = [...r.stdout.matchAll(/YAVG=([\d.]+)/g)].map((m) => +m[1]);
  const dark = [], glitch = [];
  y.forEach((v, i) => {
    if (v < DARK) dark.push(i);
    if (i > 0 && i < y.length - 1 && Math.abs(v - y[i - 1]) > GLITCH && Math.abs(v - y[i + 1]) > GLITCH) glitch.push(i);
  });
  const fmt = (list) => list.map((i) => `${i + offset} (t=${((i + offset) / FPS).toFixed(2)}s, Y=${y[i].toFixed(1)})`).join(', ');
  if (!y.length) { console.warn('WARNING: brightness scan read no frames'); return 0; }
  console.log(`brightness: ${y.length} frames scanned, mean Y ${(y.reduce((a, b) => a + b, 0) / y.length).toFixed(1)}, min ${Math.min(...y).toFixed(1)}, max ${Math.max(...y).toFixed(1)}`);
  if (dark.length) console.warn(`WARNING: ${dark.length} frame(s) darker than ${DARK}: ${fmt(dark.slice(0, 40))}${dark.length > 40 ? ' ...' : ''}`);
  if (glitch.length) console.warn(`WARNING: ${glitch.length} possible glitch frame(s) (jump > ${GLITCH} vs both neighbours): ${fmt(glitch)}`);
  if (!dark.length && !glitch.length) console.log('brightness check: no dark or glitch frames');
  return y.length;
}

async function main() {
  const argv = process.argv.slice(2);
  const opt = { step: 1, keep: false, from: 0, to: null };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--step') opt.step = Math.max(1, parseInt(argv[++i], 10) || 1);
    else if (argv[i] === '--from') opt.from = +argv[++i];
    else if (argv[i] === '--to') opt.to = +argv[++i];
    else if (argv[i] === '--keep') opt.keep = true;
    else pos.push(argv[i]);
  }
  const [pageFile, out, wav] = pos;
  if (!pageFile || !out) fail('usage: node tools/render.js <film.html> <out.mp4> [audio.wav] [--from S] [--to S] [--step N] [--keep]');
  if (!fs.existsSync(pageFile)) fail('page not found: ' + pageFile);
  if (wav && !fs.existsSync(wav)) fail('audio not found: ' + wav);
  const name = path.basename(out).replace(/\.[^.]+$/, '');
  const dir = path.join(ROOT, 'out', 'frames', name);
  mkdirp(dir);
  mkdirp(path.dirname(path.resolve(out)));

  const { total, first, last, want } = await renderFrames(pageFile, dir, opt);
  const missing = want.filter((i) => !fs.existsSync(path.join(dir, frameName(i))));
  if (missing.length) fail(`missing frames: ${missing.slice(0, 20).join(', ')}`);

  console.log('encoding ' + out + ' ...');
  const am = encode(dir, want, last, out, wav, first / FPS);
  const info = probe(out);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  if (!v) fail('encode produced no video stream');
  if (wav && !a) fail('encode produced no audio stream');
  console.log(`wrote ${out}: ${fs.statSync(out).size} bytes, ${(+info.format.duration).toFixed(3)} s, video ${v.codec_name} ${v.width}x${v.height} ${v.nb_frames} frames` +
    (a ? `, audio ${a.codec_name} ${(+a.duration).toFixed(3)} s` : ', no audio') + (first > 0 || last < total ? ` (part: ${(first / FPS).toFixed(2)}-${(last / FPS).toFixed(2)} s)` : ''));
  if (wav && am) {
    const m = measure(out);
    console.log(`audio out (in the mp4): ${m.I} LUFS integrated, true peak ${m.TP} dBTP (targets: -14 LUFS, at or below -1.5 dBTP)`);
  }
  if (opt.step === 1) {
    const scanned = brightnessCheck(out, first);
    if (scanned && scanned !== last - first) console.warn(`WARNING: scanned ${scanned} frames but expected ${last - first}`);
  }
  if (!opt.keep) {
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`deleted frames in out/frames/${name}/`);
  }
}

main().catch((e) => fail(e.stack || String(e)));
