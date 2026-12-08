# The Last Apple (3D roundfolk, 12 s)

A girl walks down a village path to an apple tree and spots one shiny apple far above her. She jumps for
it three times and fails. An old man strolls in, thinks, and taps the trunk once; the apple drops straight
into her hands and they both laugh.

Main techniques: three.js set with soft toon shading, a 4096 sun shadow map and ink outlines (inverted
hull, constant pixel width); sticker-head people from a small character kit (flat white heads, canvas-painted
faces projected toward the camera, automatic blinks and eye darts, named poses and expressions); emotion
pops on a 2D overlay; three designed shots that always drift; depth of field; code-made sound from a cue list.

Files:
- `film.html` — page with the three import map.
- `src/util.js` — maths, keyframes, toon material, canvas textures, geometry helpers, `outline()`.
- `src/folk.js` — the character kit: `person`, `act`, `faceAll`, `handPos`, `headPos`.
- `src/world.js` — sky, ground and path, apple tree (shakes), fence, cottage, trees, grass, falling leaves.
- `src/film.js` — beat times, acting per person, the apple drop, three shots, `seek`.
- `src/pops.js` — `!`, `?`, sweat drop and heart over the heads.
- `src/post.js` — depth of field, bloom, grade, grain (the minitown post with tilt-shift off).
- `cues.json` — the sound cues for `tools/score.js`.

Measured speed: 0.35 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 9.7 out/a.jpg 0.5`
- sound: `node tools/score.js cues.json out/score.wav`
- film: `node tools/render.js film.html out/roundfolk.mp4 out/score.wav`

Weak spots:
- Shot A is a profile walk; the face shows three-quarters only because the face decal turns to the camera.
- The old man faces the trunk for about a second during the tap, so his face is half hidden there.
- One place and one light mood; a longer story needs a second set and a mood change (dusk, night).
