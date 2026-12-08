# stick — flat stick-figure explainer (4 s segment)

A stick person at a desk folds the last crease of a paper plane, admires it, winds up and throws it; the plane
flies out to the right while the person shades their eyes and watches. (Segment 1 of a "more styles" video:
the plane leaves at x = 1220, y = 1000 at t = 4.)

Main techniques: uniform thick round-capped black lines, round white head with a small expressive face,
flat off-white room with one orange accent, explainer marks (ticks, sparkle, wind-up arcs, swing smear,
dashed flight path, eyeline), keyframed IK poses with anticipation and overshoot, smooth 30 fps.

Files:
- `film.html` — the page; loads the two scripts.
- `src/core.js` — maths, `track` keyframes, IK, room scale, plane path, line and shape helpers.
- `src/film.js` — pose, room, desk and floor props, plane, face, person, throwing arm, marks, `frame(t)`.

Measured speed: 0.22 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render in place (from this folder; no sound of its own):
- One still: `node tools/still.js film.html 2 out/a.jpg 0.5`
- Full segment: `node tools/render.js film.html out/stick.mp4`

Sound: no `score.js` here. Write a `cues.json` and run `node tools/score.js cues.json out/score.wav` (see
the sample `cues.json` in the project); cues that fit: pop, whoosh, click, boing, chime. For a code-made
music bed, reuse `examples/music/score.js`.

Weak spots:
- The last 1.5 s is only watching; little changes on screen.
- The room is plain; the lamp cord and shelf reach into the top band.
- No held-on-2s drawing or texture, so it can feel like a slide animation next to richer styles.
