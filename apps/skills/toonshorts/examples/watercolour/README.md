# Dawn lake (watercolour and ink, 4 s segment)

A misty lake at dawn painted in cool blue-grey: hills, a leaning tree, reeds and a fisherman in a small
boat. A white paper plane flies across, and a warm sunrise wash bleeds out through the wet paper behind
it. The ducks take off, the lantern lights, the reeds bend in its wake.

Main techniques: canvas 2D; a code-made watercolour engine (stacked deformed washes, pooled pigment
edges, granulation, dry-brush, blooms, lifted paper, loose ink); the whole scene painted twice at load
(cool and warm) and revealed through a per-pixel spreading wet-front mask; sliced reflections; paper
grain multiplied over the frame.

Files:
- `film.html` — one canvas; loads `src/core.js` then `src/film.js` (classic scripts).
- `src/core.js` — noise, paper masks, `wash`, `lift`, `bloom`, `ink`, shape helpers.
- `src/film.js` — palettes, scene layout, `paint()`, reed and boat sprites, `buildMask(t)`, birds,
  reflection, plane, `frame(t)`, `seek`.

Measured speed: 0.66 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 2 out/a.jpg 0.5`
- film: `node tools/render.js film.html out/watercolour.mp4` (no sound of its own; it was cut into a longer video)

Sound: no `score.js` here. Write a `cues.json` and run `node tools/score.js cues.json out/score.wav` (see
the sample `cues.json` in the project); cues that fit: bed wind or rain, pad, tune bell, chime, whoosh.
For a code-made music bed, reuse `examples/music/score.js`.

Weak spots:
- The fisherman is small and does not act; there is no character moment.
- The warm wash spreads only along the plane's path, so the right half stays cool until late.
- Slow start: two full paintings and per-pixel paper masks are built before the first frame.
- The plane is plain paper white and can blend into the pale sky without its shadow wash.
