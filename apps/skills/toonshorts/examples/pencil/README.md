# pencil — hand-drawn pencil (10 s)

On a sketchbook page a pencil-drawn bird sits sadly in a drawn cage. It hops, grabs a real pink eraser lying on
the page, rubs out the cage bars one by one, tosses the eraser away and flies off the page, leaving a few feathers.

Main techniques: tapered wobbly graphite strokes with a faint second line, hatching for shadows, paper-tooth
grain bitten out of every graphite layer, lines that boil on 15 fps, a page made in code (fibres, ruled lines,
spiral binding, coffee ring), and one smooth "real" object (the eraser) with soft shadows.

Files:
- `film.html` — the page; loads the four scripts.
- `src/core.js` — maths, keyframes, JS transform stack, `stroke`, `hatch`, `knock`, eraser stamps, grain, `flush`.
- `src/paper.js` — the sketchbook page (made once), the real eraser and crumbs.
- `src/actors.js` — the bird rig, the cage, background doodles.
- `src/film.js` — beat times, poses, erase stamps, eraser toss, feathers, `frame(t)`.
- `score.js` — writes `score.wav` (10 s, made in code).

Measured speed: 0.70 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render in place (from this folder):
- One still: `node tools/still.js film.html 2 out/a.jpg 0.5`
- Full film: `node score.js` then `node tools/render.js film.html out/pencil.mp4 score.wav`

Weak spots:
- The bird is only about 15% of frame height; its face is small at 360 px.
- The bottom third of the page is mostly empty paper (swatches, coffee ring, shavings).
- The rubbed-out bars read clearly only at full size; at 360 px the change is subtle.
- At the end the bird leaves through the top-right corner, inside the top band where app UI sits.
