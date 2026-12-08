# Chai Flood (paper cutout, 10 s)

A tea seller pours tea from high up. The pour never stops: the lane floods into a paper river and his
stall floats away like a boat while he calmly keeps pouring.

Main techniques: every shape is an extruded piece of code-made craft paper (fibre map, bump, pale cut
edge, hand-cut wobble) on its own depth layer with real soft shadows; jointed puppets with brass pins and
2-bone arms; poses on 2s with per-pose hand jitter; depth of field, grain; code-made sound.

Files:
- `film.html` — page with the three import map.
- `src/timeline.js` — beat times shared with `score.js`, `POSE_FPS`, `quant()`.
- `src/kit.js` — maths, paper textures, materials, outline builders, `wobble`, `piece`, `grp`, `brad`.
- `src/world.js` — palette; background, seller puppet, stall, dog, cow, cyclist, wave strips.
- `src/film.js` — lights and soft shadows, jitter registry, arm IK, `setTime(t)` story, camera, `seek`.
- `src/post.js` — depth of field, bloom, grade, vignette, grain.
- `score.js` — writes `score.wav`.

Measured speed: 0.56 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 2 out/a.jpg 0.5`
- sound: `node score.js`
- film: `node tools/render.js film.html out/papercut.mp4 score.wav`

Weak spots:
- The bottom third is plain sand for the first half, so the early frames feel empty low down.
- The seller is a medium-size figure in a busy set; at 360 px his face is small and competes with the
  stall colours.
- The flood reads as "brown waves"; that it is tea depends on the pour being noticed first.
