# oilpaint — oil paint / impasto (10 s)

An old gardener in a dry, cracked desert waters one tiny dead plant. From that spot, brush strokes spread outward
and repaint the grey-brown desert into a bright flower field under a swirling painted sky; the twig becomes a
sunflower and he smiles and tips his hat.

Main techniques: every mark is a WebGL2 instanced brush stroke with bristles, a dry tail and paint height;
the height map is lit from the top-left with a canvas weave; strokes boil in thirds every 3 frames; the gardener
is posed on 2s; new strokes have birth times so a wave repaints the world over the old picture.

Files:
- `film.html` — the page; loads the four scripts.
- `src/gl.js` — maths, `Strokes` list, stroke and composite shaders, `Layer`, `beginPaint`, `endPaint`.
- `src/world.js` — the before and after worlds as fixed stroke lists with birth times (built once at load).
- `src/actors.js` — painted limbs and balls, the gardener, sunflower, water drops, butterflies, petals.
- `src/film.js` — camera, gardener pose, `frame(t)`.
- `score.js` — writes `score.wav` (10 s, made in code).

Measured speed: 0.66 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render in place (from this folder):
- One still: `node tools/still.js film.html 2 out/a.jpg 0.5`
- Full film: `node score.js` then `node tools/render.js film.html out/oilpaint.mp4 score.wav`

Weak spots:
- After the camera pulls back the gardener is only about 18% of frame height and competes with the busy flowers.
- The swirling sky and sun sit close to the top band, which should be calm.
- Needs WebGL2; on a machine without a GPU the render can be slow.
