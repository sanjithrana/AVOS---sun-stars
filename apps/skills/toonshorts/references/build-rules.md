# Build rules

These rules hold for every film, in every style. The style guides in `references/styles/` add the rules
for one look. If a style guide and this file disagree, this file wins.

## 1. The page/seek contract

A film is one web page, `film.html`, plus code in `src/`. The tools in `tools/` open it in headless
Chrome, ask for each frame, and take a screenshot. The page must provide:

- A 1080x1920 canvas (portrait, 9:16). Nothing else on the page.
- `window.DUR` = the length in seconds (for example `10`).
- `window.seek(t)` = draw the frame for time `t` (seconds) and return a Promise that resolves when the
  frame is fully on screen. The usual ending is
  `return new Promise((res) => requestAnimationFrame(() => res()));`
  For WebGL and three.js, call `gl.finish()` (or `renderer.getContext().finish()`) before that, and create
  the context with `preserveDrawingBuffer: true`.
- Draw frame 0 once at load (`window.seek(0)` at the end of the file), so a broken page shows at once.

The tools render at 30 fps: frame `i` is `seek(i / 30)`. A style may hold drawings for 2 or 3 frames
("on 2s", a 15 or 12 fps look) by rounding time inside the drawing code, for example
`const tc = Math.floor(t * 12) / 12;`. The camera, grain and frame count stay at 30 fps.

Page rules:
- No network. No web fonts, no downloaded pictures, no image generators. Everything is drawn in code,
  textures too (paper, canvas weave, grain). System fonts are allowed but look different on each machine.
- three.js is loaded through an import map that points at `./node_modules/three/...`. In a project,
  `node_modules` is a link to the skill's shared packages, made by `new_project.sh`.
- A narrated film also loads `voice.js` (from `scripts/voice.py`) and `lib/timing.js` with classic script tags
  before its own code, and takes its shot times and `window.DUR` from them (see `examples/narrated/`).
- Clamp `t` inside `seek`: `t = Math.min(Math.max(t, 0), DUR - 1e-4)`.

## 2. Determinism (every frame is a pure function of t)

Frames are drawn in any order. The render tool restarts the browser every 150 frames and after a crash.
So the picture at time `t` must depend on `t` only.

- Never use `Date.now()`, `performance.now()` or plain `Math.random()` for anything you can see.
- Use a seeded random function (for example `mulberry32(seed)` in `kits/base/src/film.js`). Make all
  random layouts (stars, grass, crowd, scatter) once at load from a fixed seed.
- Per-frame noise (grain, boil, flicker) is seeded from the frame number: `rng(Math.floor(t * 30) + k)`.
- Do not carry state from one frame to the next (no `x += v` per frame). Write motion as a function of t.
  If you need a simulation (falling bricks, water), pre-compute it at load from a fixed seed into a table,
  then read the table at time t.
- Do not depend on the order of random calls across the whole film. One global seed counter means that
  adding one stroke changes every later stroke. Give each key shape its own seed.
- Test it: `node tools/determinism.js film.html` (or `... film.html 2.5,7`). For each time it draws the
  frame after other frames, again after jumping around, and on a brand-new page, and says whether the three
  are pixel-identical. Run it once the scene works and again after any change to random or cached parts.

## 3. Safe area for Shorts and Reels

The app puts the title, caption, buttons and progress bar over the video. Plan for it.

| Area | Rule |
|---|---|
| x 90-990, y 450-1450 | All story action, the character's face, and anything the viewer must read. |
| y 0-250 | Hidden by app UI. Calm background only. No text. |
| y 250-450 | May be seen, but a label or title may sit here. Keep it calm. |
| y 1450-1480 | Edge. Nothing important. |
| y 1480-1920 | Hidden by captions and buttons. Calm background only. No text, no feet, no key props. |
| Right edge x > 990 | Like, comment and share buttons sit here. Nothing important. |

The background still fills the whole 1080x1920 frame. Open `film.html?guides=1` with the starter to see
the box, and look at `<name>.safe.jpg` from `scripts/review.py`.

## 4. Lessons learned (from making the 16 examples)

1. **Character large and readable at 360 px wide.** That is the size of a feed thumbnail. In the key
   beats the character should be at least about 30% of the frame height. In most of the examples the hero
   is only 15-25% of the height in wide shots, and it is the most common weak spot. Use close-ups and
   punch-ins for the key beats.
2. **No big empty areas.** Every part of the frame has texture, depth or something moving. An empty
   lawn or plain sky in a third of the frame looks unfinished at phone size.
3. **The first frame is the thumbnail.** Frame 0 must already be a good picture with the character in
   it. Never start on black, on a blank page, or on a slow fade in.
4. **Hold the end pose.** The last 1-1.5 s is a held pose that is funny or beautiful, with small life in
   it (blink, breath, cloth). If possible, the end leads back into the start so the video loops.
5. **One impossible surprise.** One thing that cannot happen in real life, set up in the first 2 s and
   paid off around 60-85% of the way through. Not three surprises.
6. **Acting principles.**
   - Anticipation before every big move (crouch before a jump, wind-up before a throw).
   - Overshoot and settle after it (`easeOutBack`, a damped spring).
   - Ease in and out; never a linear move for a body.
   - Eyes blink. Something small always moves (hair, cloth, dust, light, grain). No frozen frames.
   - A clear silhouette: the pose must read as a black shape.
   - Hold a key pose for at least 8-10 frames so it can be read.
7. **Readable with sound off.** The story works with no words and no voice. Words on screen are optional
   extras, inside the safe area.
8. **Stay inside the style.** Every element (including text, UI and effects) is drawn with the style's
   own helpers. A smooth vector shape in a pencil film, or a flat fill in an oil-paint film, breaks the look.
   (The pencil example does this on purpose with one "real" eraser; that is the joke.)
9. **Speed.** Aim for under about 1.5 s per frame (`node tools/bench.js film.html`). A 10 s film is 300
   frames: 1 s per frame is 5 minutes. Big full-frame blurs, per-pixel loops and shader steps are the
   usual costs. Build anything static once at load.

## 5. Shaders: NaN guards and precision

A NaN in a shader shows as black or white pixels, often only in some frames. Guard every risky step:
- `max(x, 1e-5)` before `pow`, `log`, `sqrt` and before dividing; `normalize` only non-zero vectors
  (fall back to a fixed normal).
- Smooth-min with a blend size `k`: use `max(k, 1e-5)`.
- Ray marching: cap the steps and the distance; when the march fails, return the background, not a NaN.
- At the end: `if (any(isnan(col)) || any(isinf(col))) col = vec3(0.0);` and clamp the colour.
- Use `highp` floats. Keep time values small (seconds, not milliseconds) in `sin(t * k)`.
- Bloom and blur passes spread one bad pixel into a big square. If you see a dark or bright block in one
  frame, look for a NaN first.
- The render tool's brightness scan flags single-frame jumps; check every one.

## 6. Review gate

Do this before showing a frame to the user, and again on the final film. The one question:
**would a stranger on a phone understand this frame and name the style in one second?**

1. Contact sheets of the same frames:
   - while building: `node tools/shoot.js film.html out/review.jpg auto` writes
     `out/review_360.jpg` (8 frames, 360 px cells = feed size), `out/review_full.jpg` (full-size cells) and
     `out/review_safe.jpg` (360 px cells with the safe area drawn on every cell). Add `--guides` to any
     other `shoot.js` sheet to draw the safe area on it.
   - on the final mp4: `python3 <skill>/scripts/review.py out/film.mp4` writes `.sheet360.jpg`,
     `.sheetfull.jpg` and `.safe.jpg` (safe area on every cell).
2. Look at both sheets (open the jpg files). At 360 px: is the character readable? Is the story clear
   with no words? Is any frame empty, dark, broken or clipped? At full size: seams, holes, sharp edges in
   soft styles, NaN patches, text that reads as a real word or brand by accident.
3. Check the safe area on every cell of `out/review_safe.jpg` BEFORE the full render: every caption and
   every key action is inside the green box (x 90-990, y 450-1450), and nothing anyone must read sits in
   the red bands. Fixing a caption position after a 10-minute render wastes the render.
4. Check the style guide's own checklist (`references/styles/<slug>.md`).
5. Fix and look again. Weak parts are fixed, hidden by framing, or cut. Never excused.
6. Machine checks: `review.py` checks frame count (= seconds x 30), duration, 1080x1920, H.264 yuv420p,
   loudness about -14 LUFS, true peak (above -1 dBTP is a FIX; `render.js` aims at -1.5 dBTP or lower),
   dark frames and single-frame brightness jumps.
   A deliberate flash is allowed with `--allow <time>`.
7. Tell the user honestly what is still weak (2-3 things), and that the code-made sound needs their ears.

## 7. Rendering

- **One render at a time on a machine.** Headless Chrome uses the GPU and several CPU cores. Two renders
  at once are slower than one after the other, and can time out.
- Test small first: one frame (`tools/still.js`), then the sheets, then a 1 s part
  (`tools/render.js film.html out/test.mp4 --to 1`), then a quick animatic (`--step 4`), and only then the
  full render.
- Commit the project with git before a long render, so the film can be rebuilt exactly.
- `render.js` is restart-safe: run the same command again after a crash and it carries on.
- Old frames are never mixed with new ones. `render.js` keeps a stamp (a hash of `film.html`, every file
  in `src/`, `window.DUR` and `FILM_QUERY`) beside the frames in `out/frames/<name>/`. If the code changed
  since those frames were drawn, it deletes them and says so. The render range is not in the stamp on
  purpose: a 1 s test and the full render with the same code share their frames. Code the page loads from
  outside `src/` (rare) is not in the stamp; delete `out/frames/<name>/` by hand after changing it.
- The sound is cut or padded with silence to exactly the picture length, set to -14 LUFS, and limited so
  the true peak measured after the AAC encode is -1.5 dBTP or lower.
- After the render, run `scripts/review.py` and look at the sheets.
