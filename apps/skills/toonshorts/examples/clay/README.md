# Clay Duck (claymation, 10 s)

A ball of yellow clay rolls in and tries to become a duck. The first try is a lumpy blob, the second has
the beak on its back and the feet on its head. A giant thumb presses it flat once, and it pops up as a
perfect duck with a big thumbprint on its side, and quacks.

Main techniques: one ray-marched shader for the whole set (smooth-blended ellipsoid blobs, fingerprints
and tool grooves as bump, fake subsurface light, soft shadows), poses on 2s with per-pose "clay chatter",
depth of field and grain in a post pass, code-made sound.

Files:
- `film.html` — page; loads three through the import map and runs `src/film.js`.
- `src/timeline.js` — all story times (shared with `score.js`), `POSE_FPS`, `quant()`.
- `src/shader.js` — the set as one GLSL fragment shader (`FRAG`): clay, thumb, props, mat, wall, lighting.
- `src/film.js` — key poses, pose blending, eyes, thumb path, camera, uniforms, `window.seek`.
- `src/post.js` — depth of field, bloom, colour grade, vignette, grain.
- `score.js` — writes `score.wav` (kalimba, squelches, thumb squish, quack).

Measured speed: 1.94 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 2 out/a.jpg 0.5`
- sound: `node score.js`
- film: `node tools/render.js film.html out/clay.mp4 score.wav`

Weak spots:
- Slow: up to 130 march steps per pixel at 2x supersampling. For drafts, run the tools with `FILM_QUERY=ss=1` (half the work per pixel).
- The upper ~35% of the frame is plain blurred wall. Good for the label, but the frame feels bottom-heavy.
- The dropped eye stays on the mat to the end; strangers may not notice it, which weakens that gag.
- The quack has no visible sound shape beyond two small rings; it reads better with the sound on.
