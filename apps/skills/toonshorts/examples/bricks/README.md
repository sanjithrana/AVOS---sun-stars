# Brick Dino (generic toy bricks, 10 s)

A toy-brick dinosaur stomps across a brick table, sneezes, and bursts into a pile of bricks. The bricks
hop back in the wrong order (head on the tail, legs on top); it shrugs and waddles on.

Main techniques: real brick geometry (studs, seams), clearcoat plastic with scratch roughness under a
code-made soft-box light, part/pivot rig, poses on 2s with a per-brick "hand nudge", a seeded
pre-computed scatter, scheduled click-in rebuild, strong depth of field, code-made sound.

Files:
- `film.html` — page with the three import map.
- `src/timeline.js` — beat times, `quant()`, `clickTime()` (shared with `score.js`).
- `src/kit.js` — `brickGeo`, `plastic`, `COL`, `studioEnv`, maths.
- `src/dino.js` — the dinosaur as a brick list, part pivots, the wrong-build layout.
- `src/world.js` — table, paper sweep, baseplate, path, trees, flowers, volcano, smoke.
- `src/film.js` — walk, sneeze, scatter, rebuild, waddle, camera, lights, `seek`.
- `src/post.js` — depth of field, bloom, grade, grain.
- `score.js` — writes `score.wav` (stomps, sneeze, clatter, one click per brick).

Measured speed: 0.79 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 2 out/a.jpg 0.5`
- sound: `node score.js`
- film: `node tools/render.js film.html out/bricks.mp4 score.wav`

Weak spots:
- The wrong rebuild is a busy green tangle at 360 px; the "head on the tail" joke needs a closer frame.
- The upper third is plain blurred backdrop, so the frame feels low-heavy.
- The burst is mostly one green colour; individual flying bricks are hard to tell apart in the blur.
