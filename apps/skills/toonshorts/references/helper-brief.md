# Briefing a helper model

A film is a lot of code and a lot of looking. Split the work:

- **The lead model plans and reviews.** It agrees the topic, script and style with the user, writes
  `BIBLE.md` (story table, character, timings), looks at every contact sheet, and decides what is fixed,
  hidden or cut. It does not write most of the code.
- **A helper model builds.** It writes and runs the film code for one clip, makes the agreed test
  pictures, and reports back with paths and timings. A cheaper model is fine for this.
- **At most two helpers at a time, and only one heavy render on the machine at a time.** The other
  helper may write code or make single stills.

## The brief

Fill in the parts in <> and give the whole thing to the helper. The helper sees nothing else, so put
every fact it needs in the brief.

---

You are building one short animated film in code, in the folder `<project>`. Read these first:
`<project>/BIBLE.md` (the story table), `<skill>/references/build-rules.md` (rules for every film),
`<skill>/references/styles/<slug>.md` (how this style is built) and `<project>/STYLE_NOTES.md`.
The project already holds a working example of the style (`film.html`, `src/`, `score.js`). Keep its
helpers and replace its story.

- Style: <slug>. Engine: <canvas 2D | WebGL | three.js | ray-march shader>.
- Length: <10> s, `window.DUR = <10>`, 30 fps, 1080x1920.
- Character: <who, look, colours, the one detail that reads at 360 px wide>. It is at least 30% of the
  frame height in the key beats.
- Story beats (from BIBLE.md):
  - 0-<2> s set-up: <...> (frame 0 is the thumbnail: the character is already in it)
  - <2>-<6> s build: <...>
  - <6>-<8.5> s the surprise: <the one impossible thing>
  - <8.5>-<10> s held end pose: <...>
- Words on screen: <none | exact text, where, when>.
- Sound: <update score.js cue times to match the new beats | none>.
- Stays out: brand names, logos, real people, text in the top 250 px and bottom 440 px.

Rules
- Every frame is a pure function of t: no clocks, no unseeded random, no state carried between frames.
- All action inside x 90-990, y 450-1450. Background fills the whole frame. No big empty areas.
- Anticipation before moves, overshoot and settle after, blinks, something always moving.
- Use the style's own helpers for everything you draw, so the look stays the same.
- One heavy render at a time. Test small first: one still, then the sheets, then `--to 1`.
- Keep per-frame time under about 1.5 s (`node tools/bench.js film.html`).
- Write only inside `<project>`. Commit with git when a step works.
- Do not judge your own frames as final. Report them; the lead looks.

Done means
1. `node tools/shoot.js film.html out/review.jpg auto` made `out/review_360.jpg` and `out/review_full.jpg`.
2. You looked at both and fixed what you could (empty frames, clipped parts, small character).
3. <`node tools/render.js film.html out/film.mp4 out/score.wav` and `python3 <skill>/scripts/review.py out/film.mp4`>.

Report (short)
- Paths of every picture and video you made.
- Seconds per frame.
- What you changed, as a list.
- What still looks weak, said plainly. Do not call anything "acceptable for code".

---

## Fix lists

After looking at the helper's sheets, send back a **numbered fix list**, most important first. Each item
is one concrete change and a way to check it:

1. The character is too small at 2-5 s: move the camera in so the body is about 600 px tall; check it
   reads in `review_360.jpg` cell 3.
2. The bottom third is an empty lawn at 6 s: add the dog from the set-up walking past; check no cell has
   a plain area bigger than a quarter of the frame.
3. The jump has no wind-up: add a 0.25 s crouch before 3.0 s; check frame 2.9 shows the crouch.

Ask for the same sheet again, so before and after can be compared. Two or three rounds is normal. If
something still looks wrong after three rounds, hide it by framing or cut it.
