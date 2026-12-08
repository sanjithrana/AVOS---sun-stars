#!/usr/bin/env node
// node tools/still.js <film.html> <t> <out.jpg> [scale]
// One frame at time t (seconds), 1080x1920, saved as JPEG. scale < 1 shrinks it (0.5 = 540 wide).
// Also prints how long the seek + screenshot took (a rough seconds-per-frame number).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { launch, openFilm, ff, fail, mkdirp, W } from './lib.js';

const [page_, t_, out, scale_] = process.argv.slice(2);
if (!page_ || t_ === undefined || !out) fail('usage: node tools/still.js <film.html> <t> <out.jpg> [scale]');
if (!fs.existsSync(page_)) fail('page not found: ' + page_);
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'still-'));
const tmp = path.join(tmpDir, 'f.png');
const browser = await launch();
let errors = [], ms = 0;
try {
  const film = await openFilm(browser, page_);
  errors = film.errors;
  const t0 = Date.now();
  await film.page.evaluate((t) => window.seek(t), +t_);
  await film.page.screenshot({ path: tmp, type: 'png' });
  ms = Date.now() - t0;
} finally { await browser.close().catch(() => {}); }
mkdirp(path.dirname(path.resolve(out)));
const sc = +(scale_ || 1);
ff(['-i', tmp, ...(sc !== 1 ? ['-vf', `scale=${Math.round(W * sc)}:-2:flags=lanczos`] : []), '-q:v', '2', out]);
fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(`wrote ${out}  (seek + screenshot ${ms} ms; the first frame is often slower)`);
if (errors.length) fail(`${errors.length} page error(s), see above`);
