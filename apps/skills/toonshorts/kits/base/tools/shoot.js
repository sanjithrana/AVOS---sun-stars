#!/usr/bin/env node
// node tools/shoot.js <film.html> <out.jpg> <t1,t2,...> [cols] [--cell 360] [--full] [--guides]
// Opens the film in headless Chrome, seeks to each time, screenshots, and tiles the frames into one grid
// JPG with the time burnt into each cell. Cells are 360 px wide by default: that is about the size of a
// Shorts/Reels thumbnail in a feed, so if the character does not read here it will not read on a phone.
//   --cell N   cell width in px (use 1080 for a full-size sheet, or keep --full)
//   --full     also keep each frame at full size next to the sheet as <out>_t<time>.jpg
//   --guides   draw the safe area on every cell (green box x 90-990, y 450-1450; red bands = hidden by app UI)
// Shortcut for both review sheets at once: node tools/shoot.js film.html out/review.jpg auto
//   "auto" = 8 evenly spaced times across window.DUR; writes <out>_360.jpg (4 per row),
//   <out>_full.jpg (full-size cells, for detail) and <out>_safe.jpg (360 px cells with the safe area drawn on:
//   check every caption and every key action is inside the green box before the full render).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { launch, openFilm, ff, fail, mkdirp, label, guidesFilter } from './lib.js';

function tile(cells, out, cols) {
  const rows = Math.ceil(cells.length / cols);
  const dir = path.dirname(cells[0]);
  const pat = path.join(dir, path.basename(cells[0]).replace(/\d{3}(\.png)$/, '%03d$1'));
  ff(['-framerate', '1', '-start_number', '0', '-i', pat,
    '-vf', `tile=${cols}x${rows}:padding=4:margin=4:color=0x1d2440`, '-frames:v', '1', '-q:v', '3', out]);
}

async function main() {
  const argv = process.argv.slice(2);
  const full = argv.includes('--full');
  const guides = argv.includes('--guides');
  let cell = 360;
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--full' || argv[i] === '--guides') continue;
    if (argv[i] === '--cell') { cell = parseInt(argv[++i], 10) || 360; continue; }
    pos.push(argv[i]);
  }
  const [page_, out, times_, cols_] = pos;
  if (!page_ || !out || !times_) fail('usage: node tools/shoot.js <film.html> <out.jpg> <t1,t2,...|auto> [cols] [--cell 360] [--full]');
  if (!fs.existsSync(page_)) fail('page not found: ' + page_);
  const auto = times_ === 'auto';

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shoot-'));
  const browser = await launch();
  let errors = [], times = [];
  const t0 = Date.now();
  try {
    const film = await openFilm(browser, page_);
    errors = film.errors;
    if (auto) {
      const dur = await film.page.evaluate(() => window.DUR);
      if (!(dur > 0)) fail('window.DUR is missing');
      const n = 8;
      // first frame (the thumbnail), then even steps, last one just before the end (the held end pose)
      times = Array.from({ length: n }, (_, i) => +(i === n - 1 ? dur - 1 / 30 : (i * dur) / (n - 1)).toFixed(3));
    } else {
      times = times_.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
      if (!times.length || times.some((t) => !Number.isFinite(t))) fail('bad time list: ' + times_);
    }
    for (let i = 0; i < times.length; i++) {
      await film.page.evaluate((t) => window.seek(t), times[i]);
      await film.page.screenshot({ path: path.join(tmp, `raw_${String(i).padStart(3, '0')}.png`), type: 'png' });
    }
  } finally {
    await browser.close().catch(() => {});
  }
  const spf = (Date.now() - t0) / 1000 / times.length;

  mkdirp(path.dirname(path.resolve(out)));
  const cols = Math.max(1, Math.min(times.length, cols_ ? parseInt(cols_, 10) : (auto ? 4 : 3)));
  const base = out.replace(/\.jpg$/i, '');
  const sizes = auto ? [[360, base + '_360.jpg', 26, false], [1080, base + '_full.jpg', 54, false], [360, base + '_safe.jpg', 26, true]]
    : [[cell, out, cell >= 720 ? 54 : 26, guides]];
  for (const [w, file, fs_, g] of sizes) {
    const cells = [];
    for (let i = 0; i < times.length; i++) {
      const c = path.join(tmp, `cell${w}${g ? 'g' : ''}_${String(i).padStart(3, '0')}.png`);
      ff(['-i', path.join(tmp, `raw_${String(i).padStart(3, '0')}.png`),
        '-vf', `${g ? guidesFilter() : ''}scale=${w}:-2:flags=lanczos${label(`t=${times[i].toFixed(2)}s`, fs_)}`, c]);
      cells.push(c);
    }
    tile(cells, file, cols);
    console.log(`wrote ${file}  (${times.length} frames, ${w} px cells, ${fs.statSync(file).size} bytes)`);
  }
  if (full) {
    for (let i = 0; i < times.length; i++) {
      ff(['-i', path.join(tmp, `raw_${String(i).padStart(3, '0')}.png`), '-q:v', '2', `${base}_t${times[i].toFixed(2)}.jpg`]);
    }
    console.log(`kept full-size frames as ${base}_t<time>.jpg`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`about ${spf.toFixed(2)} s per frame (including page load)`);
  if (errors.length) fail(`${errors.length} page error(s), see above`);
}

main().catch((e) => fail(e.stack || String(e)));
