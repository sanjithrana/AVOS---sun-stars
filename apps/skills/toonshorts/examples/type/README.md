# type — kinetic typography (4 s segment)

Big bold words slam in on the beat (READY / STEADY?, WHOOSH, FLY, GO, ZOOM!) and a small paper plane cuts
through them: it punches WHOOSH apart, drags FLY like a rubber band until it snaps, and shoves GO off the edge.
(Segment 2 of a "more styles" video.)

Main techniques: per-letter sprites with a hard shadow made from a system font, spring slams with overshoot and
screen shake on a 120 bpm beat, letters split by clip paths, a word stretched by slicing it into 640 strips,
scrolling outline words, beat rings and confetti behind, a yellow speed streak and trailing small words.

Files:
- `film.html` — the page; loads the two scripts.
- `src/core.js` — maths, `spring`, colours, font, plane path, `sprite` letter baking.
- `src/film.js` — word builders, background, one function per word act, streak and trail, plane, `frame(t)`.

Measured speed: 0.17 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render in place (from this folder; no sound of its own):
- One still: `node tools/still.js film.html 2 out/a.jpg 0.5`
- Full segment: `node tools/render.js film.html out/type.mp4`

Sound: no `score.js` here. Write a `cues.json` and run `node tools/score.js cues.json out/score.wav` (see
the sample `cues.json` in the project); cues that fit: thud on every slam, whoosh, pop, riser, tune bass.
For a code-made music bed, reuse `examples/music/score.js`.

Weak spots:
- The look depends on the system font; on another machine the words can look different.
- Around 2.7–3.0 s FLY, GO and the small trail words overlap and read as clutter at 360 px.
- The plane is small next to the words and easy to lose.
