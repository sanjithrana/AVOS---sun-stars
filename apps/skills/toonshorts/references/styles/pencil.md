# Hand-drawn pencil — build guide

## What it looks like
Graphite lines on a cream sketchbook page with fibres, ruled lines and a spiral binding. Lines wobble, taper at
both ends, and have a faint second "searching" line. Shadows are hatching. Paper tooth shows through every line.
The drawing is redrawn 15 times a second, so the lines "boil". Real objects on the page (a pink eraser, crumbs)
are drawn smooth with soft shadows, which makes the pencil world feel flat and the real things feel real.

Suits: quiet, clever stories where the drawing knows it is a drawing — a doodle escapes, a sketch fixes itself,
something is erased or drawn in. Also small sweet character moments. Not for big colourful action.

## Engine and structure
Canvas 2D. Example: `<skill>/examples/pencil/`.

- `src/core.js` — maths, `kf(t, keys)` keyframes, a JS transform stack (`push`, `pop`, `translate`, `rotate`,
  `scale`, `tp`), shape point generators (`ell`, `spline`), the pencil stroke (`strokeW`, `stroke`), hatching
  (`hatchW`, `hatch`), paper knock-out (`knock`, `fillG`, `holeG`), soft brush sprites (`SPR_ERASE`, `SPR_SMUDGE`,
  `stamp`), paper-tooth grain (`makeGrain`), and `flush()`.
  - All geometry is point lists in local coords; `tp` maps them to page pixels, so line width and wobble do not
    scale with the character.
  - Canvases: `V` visible, `X` = scene (sC), `g` = graphite layer (gC).
- `src/paper.js` — `makePaper()` builds the page once at load (`rng(77)`): colour noise, fibres, ruled lines,
  margin, coffee ring, shavings, spiral binding. Also `drawEraser(x, y, rot, h, dirt)` and `drawCrumb`.
- `src/actors.js` — the bird (`birdSetup`, `bodyXf`, `headXf`, `legs`, `tail`, `wingFolded`, `wingSpread`,
  `birdEye`, `birdBeak`, `drawBird(p, only)`, `birdShadow`, `featherDraw`), the cage (`barX`, `barPts`,
  `cageBackA`, `cageBackB`, `cageFront`), and background doodles (`gull`, `bgDoodles`).
- `src/film.js` — beat times (`T_GRAB`, `T_TOSS`, `T_FLY`, `T_GONE`, bar times `BT`), poses (`basePose`,
  `mixPose`, `prePose`, `rubPose`, `postPose`, `flyPose`, `pose(t)`), the fly path `FPATH`, pre-computed erase
  stamps / smudges / crumbs (`ERASE`, `SMUDGE`, `CRUMBS`), `eraserFree(t)` (toss + bounces), `ticks`, `frame(t)`.
- `score.js` — makes `score.wav`.

Drawing on 2s: `frame(t)` uses `fi = Math.floor(t * 15)`, `tq = fi / 15`, and `BOIL = fi`. Poses use `tq`; the
stroke wobble seed includes `BOIL`, so lines re-wobble 15 times a second. Smooth things (crumbs flying, the
real eraser toss, camera) use `t`.

Layer order in `frame`: page → smudges → doodles + back of cage, rubbed by `eraseStamps`, `flush()` → floor + bird
→ `flush()` → front bars rubbed → `flush()` → crumbs → eraser → marks → feathers → `flush()`. Then a gentle camera
zoom copies `X` to `V`. Each `flush()` bites the paper grain out of the graphite and lays it on the page.

Beats: 0–2 bird sad on perch | 2.2 idea ticks | ~3.7 grabs eraser | 4.2–6.8 rubs out six bars | ~7.1 tosses
eraser | 7.8 flies | ~9.6 gone, feathers drift.

## Helpers to reuse as-is
- `stroke(points, o)` — one pencil line. `o.w` width, `o.a` darkness, `o.wob` wobble, `o.sketch` (0–1) second
  loose line, `o.tin`/`o.tout` taper, `o.acc` extra dark core, `o.seed` fixed seed.
- `hatch(polygon, o)` — parallel lines inside a shape. `o.ang`, `o.gap`, `o.cross` (adds a cross pass at that
  angle), `o.bend`, `o.rag` (ragged ends).
- `knock(polygon)` — clears graphite behind a shape and paints paper there (so a body hides the bars behind).
- `spline(pts, closed, seg)` and `ell(cx, cy, rx, ry, rot, a0, a1)` — make point lists.
- `push/pop/translate/rotate/scale` — use these, not `ctx.translate`, for anything drawn with `stroke`/`hatch`.
- `stamp(ctx, sprite, x, y, r, a)` with `SPR_ERASE` (destination-out on `g`) or `SPR_SMUDGE`.
- `flush()` — finish a layer. `kf(t, [[t, v, ease], ...])` — keyframes.
- `drawEraser`, `drawCrumb` — smooth real-object rendering (gradients + blurred shadow), good template for any
  "real" prop on the page.

## New character and new scene
1. Copy the folder; keep `core.js` and `paper.js` (you may edit what is printed on the page).
2. Character: copy `drawBird`. Draw order inside: `knock(body)` → `hatch(...)` for the shadow side → `stroke(body)`
   outline → details. Pose with a plain object like `basePose()` (x, y, rot, squash, head offset, look, lids,
   mood) and blend poses with `mixPose`.
3. Size: the bird is drawn at `BS = 1.65` and is only about 15% of frame height. For a new film use a bigger
   scale so the hero is ~30% of frame height in key beats (a head radius of 90+ px on the page).
4. Main line weight: `w` 5–6 for outlines (`O` in `drawBird`), 2–3.5 for details, 1.5–2 for hatching.
   `LW = 1.7` scales all of it. Construction lines: `w` 1, `a` 0.15–0.2.
5. Scene: a few large simple drawn objects (cage, table, window) plus 2–3 small doodles in the margins
   (`bgDoodles`). Leave paper visible — that is the style — but no big blank areas in the safe zone.
6. The trick: one real object (eraser, pencil, coin, sticky note) drawn smooth with a real shadow, and the
   pencil world reacts to it. Pre-compute what it changes (like `ERASE` stamps with their times) at load.
7. Palette: graphite only (`GRAPHITE`), plus at most one soft colour accent (the example uses pink cheeks and
   the pink eraser). The page is cream.

## Captions in this style
A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption is hand lettering in graphite on the page.
- Best look: draw each letter as a few `stroke()` calls (simple capital letters from straight lines and
  `spline` curves, `w` 5–6, fixed `seed` per letter), so the words wobble, taper and boil like the drawing.
- Quicker look: a bold system handwriting-like font (list fallbacks, test on the render machine), filled
  in graphite on the graphite layer `g` before a `flush()`, so the paper tooth bites through it. Add boil
  by moving each word 1–2 px and turning it ±0.5° with a seed from `BOIL`. Underline the key word with one
  `stroke()`.
- Size and place: 64–80 px letters, at most two lines, inside x 90–990, y 450–1450, dark graphite (`a`
  near 1) on cream for high contrast. Use the ruled lines as a guide; keep words off the character.
- In and out on 2s: write the caption in letter by letter over 0.3–0.6 s using `tq`, hold it, then rub it
  out with `SPR_ERASE` stamps. Each caption stays at least ~1.5 s (2–3 words a second). Keep a caption
  list next to the beat times in `film.js` and draw it from `t` only.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound
The example's `score.js` makes `score.wav` with its own synth code (room tone, rustles, rubbing strokes,
chirps). Its times are written at the top of the file and match the beat times in `film.js`; change both
together. For a new film, edit that `score.js`, or write a `cues.json` and run
`node tools/score.js cues.json out/score.wav`. `tools/score.js` knows only these cue types: `bed` (room,
wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass), `steps` (soft, hard, squeak), `whoosh`,
`thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`, `rustle`, `rip`. Good fits here: `bed` room,
`rustle` as each caption is written, `click` for small ticks, `tune` pluck, `whoosh` for a fly-off,
`chime` at the end.

## What must stay true
1. Every line is `stroke()`: tapered, wobbly, with the faint second pass — no plain `ctx.stroke`.
2. Shading is `hatch()`, never fills or gradients on drawn things.
3. Drawn on 2s with boil (`BOIL = fi` at 15 fps).
4. Paper grain bitten out of graphite (`flush`) on a textured page.
5. Contrast between flat drawn world and one smooth real object.

## Pitfalls
- `SEED++` is a global counter: if a stroke has no fixed `seed`, adding one stroke earlier shifts the wobble of
  every later stroke. Not random between renders, but your look changes. Give important shapes fixed seeds.
- Forgetting `flush()` before drawing a real object: the object lands under graphite drawn later.
- `push()` without `pop()` leaks into the next character. `frame` resets `M` and `MS` each frame — keep that.
- `makePaper()` is a per-pixel loop over 1080x1920 at load: a few hundred ms per page open. Fine, but do not
  call it per frame.
- Hatching many shapes is the slow part (each hatch line is a full `strokeW`). Use `gap` >= 4.5.
- Things that use `t` instead of `tq` move at 30 fps over a 15 fps drawing. That is fine for real objects; for
  drawn things it looks wrong. Pick on purpose.
- Bird exits through the top-right top band at the end in the example; keep exits inside the safe area.

## Review checklist
- 360 px: does the character read as a shape (dark outline + hatching) against the paper? Is the real object
  obvious? Is the change (erased bars, drawn thing) visible at this size?
- Full size: line ends taper, no hard straight machine lines, hatching follows the form, paper grain visible in
  dark areas, no black blobs where many passes overlap.
- Boil is visible but not jittery (compare two frames 1/15 s apart).
- Nothing important in y < 430 or y > 1480. No large blank page in the middle.
