# Collage city (collage / mixed media, 4 s segment)

A paper plane made of a folded newspaper scrap flies left to right across a torn-paper city. Buildings
flip, peel and re-stick as it passes, a cut-out eye follows it, a cloud on a stick gets pushed and springs
back, and a pink halftone hand reaches up to grab it.

Main techniques: canvas 2D; paper textures painted in code (duotone halftone, newsprint, kraft, graph,
stripes, dots); torn edges with white fibre rims; pieces drawn with soft drop shadows that grow when
lifted; tape, stamps and crayon; 10 poses a second with seeded jitter; grain and vignette.

Files:
- `film.html` — one canvas; loads `src/core.js` then `src/film.js` (classic scripts).
- `src/core.js` — maths, texture painters, torn/cut piece makers, `put`, `tape`, `crayon`, `finish`.
- `src/film.js` — plane path, stamps, buildings with two faces and a reaction each, eye, hand, birds,
  clouds, `frame(t)`, `seek`.

Measured speed: 0.70 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 2 out/a.jpg 0.5`
- film: `node tools/render.js film.html out/collage.mp4` (no sound of its own; it was cut into a longer video)

Sound: no `score.js` here. Write a `cues.json` and run `node tools/score.js cues.json out/score.wav` (see
the sample `cues.json` in the project); cues that fit: rustle, rip, pop, click, tune marimba. For a
code-made music bed, reuse `examples/music/score.js`.

Weak spots:
- No character and no story beyond the fly-through; the hand grab at the end is the only gag.
- The bottom ~20% is a flat kraft strip; fine for app UI, but it adds nothing.
- The plane sits on a very busy board; at 360 px it reads mainly by its red tape stripe.
