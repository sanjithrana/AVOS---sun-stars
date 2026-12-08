#!/usr/bin/env node
// node tools/determinism.js <film.html> [t1,t2,...]
// Checks that each frame is a pure function of t. For each time t (default: 25% and 60% of the film):
//   A = seek(t) on a page that has just drawn other frames first
//   B = seek(t) again after jumping to the start, the end and another time
//   C = seek(t) on a brand-new page (like the browser restart the render tool does every 150 frames)
// and reports whether A, B and C are pixel-identical. If not, it prints how different they are (PSNR) and
// saves the frames as out/determinism_<t>_<A|B|C>.png to look at. Exit code 1 when any frame differs.
// Typical causes: Date.now(), unseeded Math.random(), state carried from the previous frame (x += v),
// a simulation stepped per frame, a canvas not cleared, a texture or cache filled lazily on first use.
import fs from 'node:fs';
import path from 'node:path';
import { launch, openFilm, ff, fail, mkdirp, ROOT } from './lib.js';

const [page_, times_] = process.argv.slice(2);
if (!page_) fail('usage: node tools/determinism.js <film.html> [t1,t2,...]');
if (!fs.existsSync(page_)) fail('page not found: ' + page_);

const browser = await launch();
let bad = 0;
try {
  const film = await openFilm(browser, page_, { quiet: true });
  const dur = await film.page.evaluate(() => window.DUR);
  const times = times_ ? times_.split(',').map(Number) : [+(dur * 0.25).toFixed(3), +(dur * 0.6).toFixed(3)];
  const shot = async (page, t) => { await page.evaluate((t) => window.seek(t), t); return page.screenshot({ type: 'png' }); };
  for (const t of times) {
    await shot(film.page, Math.max(0, t - 1));            // something else first
    const A = await shot(film.page, t);
    await shot(film.page, 0); await shot(film.page, dur - 1 / 30); await shot(film.page, dur * 0.8);
    const B = await shot(film.page, t);
    const fresh = await openFilm(browser, page_, { quiet: true });
    const C = await shot(fresh.page, t);
    await fresh.page.close();
    const same = A.equals(B) && A.equals(C);
    if (same) { console.log(`t=${t}s  OK: identical in all three cases`); continue; }
    bad++;
    const dir = path.join(ROOT, 'out'); mkdirp(dir);
    const f = (k) => path.join(dir, `determinism_${t}_${k}.png`);
    fs.writeFileSync(f('A'), A); fs.writeFileSync(f('B'), B); fs.writeFileSync(f('C'), C);
    const psnr = (x, y) => {
      const r = ff(['-i', x, '-i', y, '-lavfi', 'psnr', '-f', 'null', '-']);
      return (r.stderr.match(/average:([\w.]+)/) || [])[1];
    };
    console.log(`t=${t}s  DIFFERENT: A vs B ${A.equals(B) ? 'same' : 'PSNR ' + psnr(f('A'), f('B')) + ' dB'}, ` +
      `A vs fresh page ${A.equals(C) ? 'same' : 'PSNR ' + psnr(f('A'), f('C')) + ' dB'} ` +
      `(frames saved as out/determinism_${t}_A/B/C.png)`);
  }
  if (film.errors.length) console.error(`${film.errors.length} page error(s), see above`);
} finally { await browser.close().catch(() => {}); }
if (bad) fail(`${bad} time(s) not deterministic. Fix before rendering: see references/build-rules.md section 2`);
console.log('determinism check passed');
