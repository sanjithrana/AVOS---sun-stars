# popart — pop art / comic (10 s)

An auto-rickshaw driver is stuck in a huge traffic jam. He takes one deep breath and presses his horn; the honk
blows the whole jam (cars, bus, a cow) into the sky, and he drives off on the empty road in sunglasses.

Main techniques: two print plates (colour + black ink) printed slightly off-register, halftone dot shading,
thick outlines heavier on the lower-right, tilted comic panels for close-ups, starburst rays, speed lines,
a drawn sound word (no font), paper grain multiplied over everything.

Files:
- `film.html` — the page; loads the four scripts.
- `src/core.js` — maths, easing, the `G` two-plate drawing object, halftone, paths, paper, `present`.
- `src/parts.js` — vehicles, the cow, the rickshaw and driver, small props.
- `src/actors.js` — big face, thumb + horn, drawn letters, burst, rays, speed lines, street backdrop.
- `src/film.js` — time line (wide jam, face panel, horn panel, blast, finale) and `frame(t)`.
- `score.js` — writes `score.wav` (10 s, made in code).

Measured speed: 0.90 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render in place (from this folder):
- One still: `node tools/still.js film.html 2 out/a.jpg 0.5`
- Full film: `node score.js` then `node tools/render.js film.html out/popart.mp4 score.wav`

Weak spots:
- In the opening wide shot the driver is small (about 15% of frame height); the face only reads in the panels.
- Around 6.5–7.6 s the frame is mostly empty yellow sky and road with a small rickshaw.
- The blast frames are very busy; at 360 px the flying vehicles become noise.
- The letter set only has B, E, P and "!" — any new word needs new letter shapes.
