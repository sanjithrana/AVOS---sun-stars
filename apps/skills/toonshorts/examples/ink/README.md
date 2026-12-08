# ink — old ink cartoon (4 s segment)

A grumpy, big-nosed gentleman reads a newspaper on a park bench. A paper plane knocks his bowler hat off, a
pigeon grabs the hat and flies away with it, and he turns red and shakes his fist. (Segment 3 of a
"more styles" video.)

Main techniques: wobbly dip-pen lines that swell with direction and taper, flat muted palette with two-tone hard
shadows, caricature proportions, characters on 12 fps with boiling lines, a static background drawn once, and an
old-film finish (off-register colour, paper stains, grain, flicker, scratches, dust, gate weave, vignette, gate mask).

Files:
- `film.html` — the page; loads the two scripts.
- `src/core.js` — maths, palette, colour and ink plates, `pen`, `shape`, `crescent`, `limbPoly`, film finish `present`.
- `src/film.js` — plane path, background, tree, bench, lamp, hat, pigeon, the gentleman, `frame(t)`.

Measured speed: 0.53 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render in place (from this folder; no sound of its own):
- One still: `node tools/still.js film.html 2 out/a.jpg 0.5`
- Full segment: `node tools/render.js film.html out/ink.mp4`

Sound: no `score.js` here. Write a `cues.json` and run `node tools/score.js cues.json out/score.wav` (see
the sample `cues.json` in the project); cues that fit: tune pluck, slide, boing, click, thud. For a
code-made music bed, reuse `examples/music/score.js`.

Weak spots:
- The gentleman is about 25% of frame height; the hat and pigeon are small at 360 px.
- The bottom third is a plain lawn with little happening.
- The story moves fast in 4 s; the hat grab is easy to miss.
