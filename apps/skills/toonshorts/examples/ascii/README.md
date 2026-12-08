# ascii — ASCII / terminal art (4 s segment)

A terminal window shows a sunset sea with a sailing ship, all made of coloured characters. A paper plane made of
characters flies over, gulls scatter, the ship's flag whips round to follow it, wake rings spread on the water,
and a prompt line at the bottom types a command. (Segment 6 of a "more styles" video.)

Main techniques: a 45 x 54 grid of monospace cells filled per frame by field functions (sky, sea) and polygon
sampling (ship), a brightness character ramp with per-character colour, string-array sprites, glow from two
blurred additive copies, scan lines, vignette, window chrome and a typing prompt.

Files:
- `film.html` — the page; loads the one script.
- `src/film.js` — everything: grid, plane path, sky/sea/ship fields, gulls, trail, plane sprite, prompt, compose, chrome.

Measured speed: 0.65 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render in place (from this folder; no sound of its own):
- One still: `node tools/still.js film.html 2 out/a.jpg 0.5`
- Full segment: `node tools/render.js film.html out/ascii.mp4`

Sound: no `score.js` here. Write a `cues.json` and run `node tools/score.js cues.json out/score.wav` (see
the sample `cues.json` in the project); cues that fit: click, bed hum, tune bell, pad, chime. For a
code-made music bed, reuse `examples/music/score.js`.

Weak spots:
- The top band is not calm: stars, title bar, clouds and gulls sit where app UI and a label would go.
- The plane snaps from cell to cell, so its motion looks jumpy.
- The sun and sea dominate; the ship hardly moves and the plane is easy to lose at 360 px.
- Some characters (an overline and a full block) may be missing from another machine's monospace font.
