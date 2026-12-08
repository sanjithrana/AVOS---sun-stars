# xray — X-ray scan (10 s)

A fat sleeping cat is seen as an X-ray. A scan bar reveals gears and springs inside, and in its head a tiny mouse
at a control desk. The mouse pulls levers, then the big one: the cat stands, stretches and walks to its bowl.

Main techniques: additive glow "shell" volumes (faint core, bright rim, hot outline), a mechanism layer masked by
the moving scan bar, real meshing gears and coil springs that ride the body, a round magnifier inset, scanner UI
(grid, rulers, trace), two-level bloom, scan lines and grain.

Files:
- `film.html` — the page; loads the four scripts.
- `src/core.js` — maths, keyframe `track`, glow drawing (`shell`, `gline`, `dot`), gears, springs, textures.
- `src/cat.js` — beat times `T`, `catPose(t)`, cat shell, face, inner mechanism, bowl.
- `src/room.js` — the control room and mouse inside the head, levers.
- `src/film.js` — camera, background and UI, scan bar, inset, bloom and grain, `frame(t)`.
- `score.js` — writes `score.wav` (10 s, made in code).

Measured speed: 1.00 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render in place (from this folder):
- One still: `node tools/still.js film.html 2 out/a.jpg 0.5`
- Full film: `node score.js` then `node tools/render.js film.html out/xray.mp4 score.wav`

Weak spots:
- In the wide shots the cat is only about 15–18% of frame height, with a lot of empty dark space above and below.
- The magnifier inset is small (radius 150–180 px); the mouse is hard to read at 360 px.
- The "mouse inside the head" idea depends on the 3.2–4.8 s close-up; a viewer who misses it sees only a cat waking up.
