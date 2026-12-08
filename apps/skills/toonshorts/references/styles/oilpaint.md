# Oil paint (impasto) — build guide

## What it looks like
Every mark is a thick brush stroke with bristle streaks, a loaded start, a ragged dry tail and raised paint
edges. A light from the top-left shows the ridges, and a canvas weave shows in thin areas. Strokes "boil" (are
re-laid slightly) every few frames. New strokes look wet and glossy for a moment. The example uses this to
repaint a grey desert into a flower field: new strokes are laid over the old picture in a wave.

Suits: transformation stories (dead to alive, grey to colour, winter to spring), calm emotional moments,
landscapes, old people, nature, "small act, big result". Weak for fast action and small detail.

## Engine and structure
Raw WebGL2, instanced quads. No three.js. Example: `<skill>/examples/oilpaint/`.

- `src/gl.js` — maths, `kf(t, keys)`, `vnoise`, `fbm`, colour helpers `mix3`/`mul3`, the `Strokes` list class,
  the stroke shader (`VS`, `FS`), the composite shader (`FC`: light from height map + canvas `weave` + grade +
  vignette), `Layer` (one GPU buffer of strokes), `beginPaint(cam, t, step, shimmer)`, `endPaint(grade)`.
  - A stroke = 20 floats: position, angle, length, colour, width, seed, `birth`, `dur`, `shape` (0 stroke, 1 dab),
    `bend`, `thick` (paint height), `boil`, `mode` (0 reveal along its length, 1 pop in with overshoot,
    2 heat shimmer), `streak`.
  - Strokes render to two targets at once: colour and height. Plain "over" blending, so later strokes cover.
- `src/world.js` — `BEFORE` and `AFTER` stroke lists built once at load (`rng(1201)` and others): sky, sun,
  mesas, cracked earth, dead bushes; then swirling sky, hills, grass, flower bands and thousands of flower dabs.
  Each `AFTER` stroke has `birth = waveT(x, y)` (or `skyT`) — the time the repaint wave reaches that spot.
  `AFTER_SPLIT` marks where far flowers end and near flowers start (so the gardener sits between them).
  Perspective helpers: `zOf`, `yOf`, `xOf`.
- `src/actors.js` — painted actors rebuilt every frame: `limb(D, pts, r, col, o)`, `ball(D, ...)`, `ik`, the
  `gardener(D, p)`, `sunflowerGeo`/`sunflower` (twig grows into a sunflower), `drops`, `butterfly`, `petals`.
  `lite(c, k)` and `dark(c, k)` make light and shadow versions of a colour.
- `src/film.js` — `camera(t)` (keyframed push-in then pull-out), `pose(t)` (all acting as `kf` tracks),
  `q2(t)` (snap to 15 fps), `frame(t)`.
- `score.js` — makes `score.wav`.

`frame(t)`: rebuild dynamic lists `D1` (sunflower, drops, gardener) and `D2` (butterflies, petals), upload to
`L_D1`/`L_D2`, then `beginPaint` → draw `L_BEFORE` → far part of `L_AFTER` → `L_D1` → near part of `L_AFTER` →
`L_D2` → `endPaint`. `seek` calls `gl.finish()` before resolving.

Stepping: the gardener is posed on 2s (`pose(q2(t))`). Strokes boil in thirds every 3 frames: the shader uses
`uStep = floor(t * 30 / 3)` plus a per-stroke offset, so not all strokes jump at once. Camera and the repaint
wave run at full 30 fps.

Beats: 0–2 old man shuffles in, sighs | 2.4–4.1 tips the can, four drops fall | 4.05 drop hits, twig wakes |
4.05–7.5 wave repaints the world outward from the plant; sunflower grows | 7.5–10 smile, hat tip, butterflies.

## Helpers to reuse as-is
- `Strokes.add(x, y, ang, len, wid, rgb, o)`, `.seg(x1, y1, x2, y2, wid, rgb, o)`, `.dab(x, y, rx, ry, rot, rgb, o)`.
  Colours are `[r, g, b]` in 0..1.
- `limb(D, points, radius or [r0, r1], col, {lanes, thick, hi, sh})` — paints a limb as a base stroke plus light
  to shadow lanes across it, following the form. The main tool for characters.
- `ball(D, x, y, rx, ry, rot, col)` — round form: base dab, light dab top-left, curved shadow stroke.
- `lite(col, k)`, `dark(col, k)` — keep shadows cool and lights warm.
- `kf(t, [[t, v, ease]])` — keyframes ('lin', 'out', 'in', 'back', default smooth).
- `Layer.set(strokes)`, `Layer.draw(first, count)`; `beginPaint`, `endPaint` — leave as they are.

## New character and new scene
1. Copy the folder. Keep `gl.js` unchanged.
2. World: write `buildBefore()` / `buildAfter()` style functions in `world.js`. Lay big areas as rows of long
   strokes (sky: 200–340 px long, 45–60 px wide; ground: rows whose height grows toward the viewer). Colour each
   stroke from a field function + `fbm` noise. Then smaller strokes, then accents.
3. If the story is a change, give the new layer `birth` times from a wave function like `waveT(x, y)`. Sort each
   group by birth. Use `mode: 1` (pop) for flowers/objects, default reveal for long strokes.
4. Character: copy `gardener(D, p)`. Build it from `limb` for arms, legs, body and `ball` for head, nose, hands.
   Put colours in one table and blend dull→vivid with `p.viv` if the world changes mood.
5. Size: the gardener is drawn with `GK = 1.2`; with the camera at zoom 1.85 he is big, but at zoom 1.0 he is
   only ~18% of frame height. Keep the camera close (1.4+) in key beats or raise `GK`.
6. Acting: write `pose(t)` as `kf` tracks (lean, head angle, hand position, smile). Pose on 2s with `q2(t)`.
7. Palette: before = 4–5 muted greys/browns; after = saturated complementary pairs (blue/orange sky,
   red/green flowers). Stroke colours vary slightly per stroke in the shader — keep base colours clean.
8. Keep the top band calm: the example sky uses `calm = smooth(380, 520, y)` to make strokes there smaller and
   quieter. Do the same.

## Captions in this style
A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption is painted.
- Painted letters: draw the words into an offscreen 2D canvas (bold sans), sample that mask on a grid, and
  add short `Strokes.seg` / `Strokes.dab` marks where it is filled, 10–14 px wide, following the letter
  direction. Build one list per caption at load, give the strokes `birth` times that sweep left to right
  (default reveal mode), and draw that `Layer` only while the caption is on.
- Back the words with a calm patch of a few big strokes in one light colour (a cream band), so the busy
  field does not eat the letters. Dark letters on light paint, or light on dark, for high contrast.
- Size and place: letters 64–80 px tall, at most two lines, inside x 90–990, y 450–1450. Keep them off the
  hero. Strokes thinner than about 6 px turn to noise at 360 px.
- In and out: the letters paint on over 0.4–0.8 s and boil with the rest; on exit stop drawing the layer
  on a cut, or paint the cream band over them. Each caption stays at least ~1.5 s (2–3 words a second).
  Keep caption times with the beats in `film.js`; everything comes from `t` only.
- If painted letters do not read at 360 px, use a second 1080x1920 2D canvas on top (bold sans in paint
  colours on a soft brushed card).
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound
The example's `score.js` makes `score.wav` with its own synth code (wind, clinks, drops, pad, chime).
Its times are written at the top of the file and match the beat times in `film.js`; change both together.
For a new film, edit that `score.js`, or write a `cues.json` and run
`node tools/score.js cues.json out/score.wav`. `tools/score.js` knows only these cue types: `bed` (room,
wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass), `steps` (soft, hard, squeak), `whoosh`,
`thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`, `rustle`, `rip`. Good fits here: `bed` wind,
`pad` that swells on the change, `steps` soft, `riser` under the repaint, `tune` pluck or bell, `chime`.

## What must stay true
1. Every mark is a shader brush stroke with bristles, dry tail and height (`FS`), never flat fills.
2. Height map lit from the top-left + canvas weave (`FC`).
3. Strokes follow the form (lanes along limbs, swirls in the sky, rows on the ground).
4. Boil in thirds every 3 frames; character on 2s.
5. Wet gloss on fresh strokes (`wet` in `FS`).

## Pitfalls
- Needs WebGL2. In headless Chrome without a GPU it falls back to software and can be slow. The page throws
  `WebGL2 not available` if it has none.
- `preserveDrawingBuffer: true` and `gl.finish()` in `seek` are needed so the screenshot sees the frame. Keep them.
- Stroke count drives speed. The example has ~30k static strokes plus a few hundred dynamic ones per frame.
  Build static lists once; only rebuild actors per frame.
- `Strokes` grows its buffer when full; give a good starting capacity to avoid copies every frame.
- `birth = -100` (default) means "always there". A stroke with `birth > t` is not drawn at all.
- Draw order is layering. If the character must stand among flowers, split the layer like `AFTER_SPLIT`.
- Very small strokes (< 6 px wide) lose the bristle look and turn into noise at 360 px.
- After the repaint the field is very busy; the character can get lost. Keep a quieter pocket around them
  (the example lowers flower size near the gardener and the plant).

## Review checklist
- 360 px: hero shape readable against the busy field? Before/after change obvious in one glance?
- Full size: ridges lit from top-left, weave visible in thin paint, no plastic smooth areas, no stroke "confetti"
  where strokes are too small.
- Boil present but calm (compare frames 3 apart).
- Top band calm (soft sky), bottom calm (big low-detail strokes).
- No black or empty frame at start; first frame is a finished painting.
