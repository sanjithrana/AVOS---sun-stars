#!/usr/bin/env node
// node tools/bench.js <film.html> [n=8]
// Times seek + screenshot for n evenly spaced frames in one browser session (the first, warm-up frame is
// not counted) and prints the average seconds per frame and the full-render estimate. Use it before a
// long render, and after any change that might make frames slower (aim for under about 1.5 s per frame).
import fs from 'node:fs';
import { launch, openFilm, fail, FPS } from './lib.js';

const [page_, n_] = process.argv.slice(2);
if (!page_) fail('usage: node tools/bench.js <film.html> [n]');
if (!fs.existsSync(page_)) fail('page not found: ' + page_);
const n = Math.max(2, parseInt(n_ || '8', 10));
const browser = await launch();
try {
  const film = await openFilm(browser, page_, { quiet: true });
  const dur = await film.page.evaluate(() => window.DUR);
  const shot = async (t) => { await film.page.evaluate((t) => window.seek(t), t); await film.page.screenshot({ type: 'png' }); };
  await shot(dur * 0.37);                       // warm-up: shader compile, texture upload
  const ms = [];
  for (let i = 0; i < n; i++) {
    const t = +(((i + 0.5) / n) * dur).toFixed(3);
    const t0 = Date.now(); await shot(t); ms.push(Date.now() - t0);
    console.log(`t=${t.toFixed(2)}s  ${ms[i]} ms`);
  }
  const avg = ms.reduce((a, b) => a + b, 0) / ms.length / 1000;
  const frames = Math.round(dur * FPS);
  console.log(`average ${avg.toFixed(2)} s per frame; a full render of ${frames} frames takes about ${Math.ceil(avg * frames / 60)} min (plus about 20 s to encode)`);
  if (film.errors.length) fail(`${film.errors.length} page error(s), see above`);
} finally { await browser.close().catch(() => {}); }
