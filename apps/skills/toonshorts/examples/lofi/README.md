# Night rooftops (retro anime lo-fi, 4 s segment)

A rainy night over city rooftops. A black cat sits on a water tank in front of a huge moon. A paper
plane crosses the moon; the cat turns its head to follow it, and window lights flick on across the city
as the plane passes.

Main techniques: canvas 2D; painted layers with wobbly edges and dry-brush mottling, built once and moved
with parallax; lit windows and abstract neon with glow sprites; a silhouette cat with a rim light (drawn
twice with an offset), posed on 12 fps; rain, steam, laundry; a VHS finish (bloom, chroma smear, purple
lifted blacks, grain, scan lines, tape wobble at the bottom).

Files:
- `film.html` — one canvas; loads `src/core.js`, `src/world.js`, `src/film.js` (classic scripts).
- `src/core.js` — maths, colours, palette, plane path, painted-shape helpers, `gouache`, `layer`.
- `src/world.js` — sky and moon, three skyline layers, our rooftop, the water tank, the window list.
- `src/film.js` — windows, neon, cat, plane, rain, steam, laundry, `frame(t)`, `post()` VHS finish, `seek`.

Measured speed: 0.99 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 2 out/a.jpg 0.5`
- film: `node tools/render.js film.html out/lofi.mp4` (no sound of its own; it was cut into a longer video)

Sound: no `score.js` here. Write a `cues.json` and run `node tools/score.js cues.json out/score.wav` (see
the sample `cues.json` in the project); cues that fit: bed rain, pad, tune pluck and bass, steps soft,
chime. For a code-made music bed, reuse `examples/music/score.js`.

Weak spots:
- The cat is a small silhouette (well under a third of the frame height) and only turns its head.
- One neon sign's abstract glyphs can be read as letters at a glance.
- The frame is dark overall; on a bright phone feed it can look muddy at 360 px.
