# Mini Town (miniature tilt-shift town, 10 s)

A tiny milk truck drives through a busy toy hill town. A giant cat paw comes down from the sky, hooks
the truck with one claw and lifts it away; tiny people shake their fists and the cat slow-blinks at us.

Main techniques: three.js set with instanced houses, trees, flowers and over 150 tiny people; glossy
clearcoat toy vehicles; a shell-fur giant cat; a soft "giant shadow" patched into every material;
tilt-shift depth of field; five camera shots; code-made sound.

Files:
- `film.html` — page with the three import map.
- `src/util.js` — maths, keyframes, materials, the giant-shadow material patch.
- `src/world.js` — terrain, road, plaza, houses, stalls, bunting, trees, clouds (built once, seeded).
- `src/actors.js` — milk truck, traffic, tiny people, runaway bottle, exhaust.
- `src/cat.js` — fur shells, eyes, lids, paw with claws, `poseLimb`.
- `src/film.js` — paw path, hook and swing, cat acting, giant shadow, five shots, `seek`.
- `src/post.js` — depth of field with tilt-shift band, bloom, grade, grain.
- `score.js` — writes `score.wav`.

Measured speed: 1.18 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 2 out/a.jpg 0.5`
- sound: `node score.js`
- film: `node tools/render.js film.html out/minitown.mp4 score.wav`

Weak spots:
- In the opening wide shot the truck is small; at 360 px it is hard to find among the cars.
- In the crowd shot the cat is a soft orange shape far behind; its face does not read at thumbnail size.
- Heavy scene (thousands of instances, fur shells, 4096 shadow map); check the speed before a long render.
