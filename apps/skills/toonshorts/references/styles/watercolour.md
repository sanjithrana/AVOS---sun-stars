# Watercolour and ink — build guide

Example: `<skill>/examples/watercolour/` (4 s segment: a paper plane crosses a misty dawn lake).

## What it looks like

A painting on cold-press paper: soft wet washes that bleed, darker pigment pooled at the drying edges,
granulation in the paper's dips, dry-brush streaks on the water, "cauliflower" blooms, clouds lifted back
to paper, and loose broken ink lines on top. In the example the world starts cool blue-grey, and a warm
sunrise wash spreads out behind the plane through the wet paper.

Suits: calm and emotional stories, nature, travel, poems and quotes, memories, folk tales, slow reveals
("colour comes back to the world"), seasons. Weak for fast action or many characters; small figures
(the fisherman) work better than big acting faces.

## Engine and how the example is built

Plain canvas 2D, no libraries. Everything heavy is painted once at load into offscreen canvases; each
frame only composites them and paints the moving parts.

- `film.html` — one canvas; loads `src/core.js` then `src/film.js`.
- `src/core.js` — the paint engine:
  - maths and noise: `clamp lerp inv smooth h2 n1 rng gauss`, `vn(x, y, s)` (value noise from a seeded
    lattice `LAT`), `fbm(x, y, oct, s)`, `mk(w, h)`.
  - paper and pigment masks, built per pixel at load: `PAPER` (cold-press grain, multiplied over the
    final frame), `GRAN` (granulation), `DRY` and `DRYH` (dry-brush, horizontal for water), `SPECK`.
  - geometry: `spline(P, closed, seg)`, `blob(cx, cy, rx, ry, seed, n, irr, rot)`,
    `ribbon(P, w0, w1)` (tapered stroke polygon), `deform(P, depth, vr, r, jit, cap)` (midpoint
    displacement where each point carries its own wetness), `tracePoly`.
  - `wash(dst, polys, col, o)` — THE brush. Stacks `n` thin layers of a deformed polygon (so edges are
    soft and irregular), then optionally: `blur` (wet-in-wet), `charge` (a second pigment dropped in),
    `edge` (dark pooled rim), `speck`, `gran`, `dry`, `dryh` (pigment removed by paper masks), `fade`
    (thins to clean paper for mist), `holes`, and composites with `multiply` (glazing). Key options:
    `op` (final opacity), `n` (layers), `d0/v0/d1/v1/j1` (how far edges wander), `seed`.
  - `lift(d, poly, a, blur, seed)` — lifts pigment back to paper (clouds, sparkles).
  - `bloom(d, x, y, rad, col, seed, str)` — back-run with pale centre and crinkled dark rim.
  - `ink(d, P, { w, skip, wob, tin, tout, seed, raw, col })` — loose pen line with pressure wobble,
    tapered ends and dry-pen skips.
- `src/film.js` — the segment:
  - `PALS.cool` and `PALS.warm` — two palettes for the same layout.
  - shared geometry: `ridge()` → `HILLS`, `band()`, `circ()`, `SUN`, `TRUNK`, `BRANCHES`, `CLUMPS`,
    `REEDS`. Both paintings use the same shapes so they register exactly.
  - `paint(pal, warm)` paints the whole scene (sky, lifted clouds, blooms, four hill layers fading to
    mist, far trees and hut, lake with reflections and brush drags, sun glitter, bank, tree, leaves,
    spatter, ink). Called twice at load: `COOL` and `WARM`.
  - `paintReeds(pal, side)` and `paintBoat()` paint sprites on transparent sheets.
  - `buildMask(t)`: the spreading wash. At half size (540x960) it computes, per pixel, a wet front grown
    from stamps along the plane's past path (`TS`, `frontR(age)`), shaped by noise `NZ` (cauliflower
    lobes); writes a soft mask and a dark rim (`cTint`).
  - `frame(t)`: draw `COOL`, draw `WARM` through the mask, multiply the rim, boat reflection in sliced
    strips, lantern light, ripple rings (`ink` ellipses), birds (`drawBird`: sitting, alert, take-off
    along a curve), the boat, reeds bent by a gust (`sheared()` draws the sheet in 10 px slices with a
    growing offset), the plane (`plane()`: paper white with blue glaze shadows and ink edges), then
    `PAPER` multiplied over everything.
  - `window.DUR = 4`, `window.seek(t)`.

No stepping on 2s here: watercolour reads best smooth. Randomness: `rng(seed)` everywhere and the fixed
`LAT` lattice. Nothing reads the clock.

## Helpers to reuse as-is

`core.js` whole: `wash`, `lift`, `bloom`, `ink`, `blob`, `ribbon`, `spline`, `deform`, `fbm`, `vn`, the
paper masks. From `film.js`: `ridge`, `band`, the two-palette `paint(pal, warm)` pattern, `buildMask`
(any "colour spreads from a path" effect), `sheared` (wind on grass and reeds), `drawBird`,
the sliced reflection loop.

## Making a full 10-15 s story film from it

1. Set `window.DUR` to your length and change the clamp in `window.seek` to `clamp(+t, 0, DUR)`.
2. Replace `planeAt` with your hero's path or pose function. `tAtX(x)` and `buildMask` take any path;
   for a story, feed `buildMask` stamps from your own event (a footstep, a brush, a tear falling).
3. Beats: write named times at the top (set-up 0-2 s, build, surprise, held end). The cool/warm swap
   is a strong surprise; you can also paint three states (e.g. winter, spring, night) and reveal them in
   turn with masks.
4. Characters: paint them once per pose as sprites with `wash` + `ink` (like `paintBoat()`), at least
   500-600 px tall for the key beats. Animate by swapping 2-4 painted pose sprites, plus small
   transforms (bob, tilt). Painting a full character with `wash` every frame is too slow.
5. Keep a camera mostly still. If you need movement, paint the background wider and drift it slowly.
6. Sound: none in the example. Write a `cues.json` (see "Sound" below).

## Designing a new scene

1. Paint far to near: sky bands with big `blur`, then a crisper glaze, then lifted clouds and blooms;
   hills with `fade` toward mist; water with `dryh`; foreground dark and strong.
2. Use 2-3 pigments per area, charge one into another (`charge`), always `edge` on mid and near shapes.
3. Ink only some edges, with `skip` so lines break. Never outline everything.
4. Keep a big quiet sky in the top 430 px and the darkest, richest shapes at the sides and bottom.

## Captions in this style

A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption is lettering in ink on a pale painted band.
- Band: paint a soft pale `wash` strip (low `op`, big `blur`, light `edge`) once at load as a sprite, one
  per caption, or lift the area with `lift()` so the paper shows through.
- Letters: a bold serif or a plain bold sans from the system, filled in a dark pigment (deep indigo or
  sepia) with `multiply`, drawn once soft (1–2 px blur, low alpha) and once sharp on top, so the edge looks
  like ink on damp paper. Bake the letters into the band sprite at load; `wash` is too slow per frame.
- Draw the sprite before `PAPER` is multiplied, so the paper grain shows through the words.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450, dark on pale for high
  contrast. The calm sky just under y 450 or a quiet water area are good spots; keep off the hero.
- In and out: smooth, like the rest. Reveal through a soft noisy mask that spreads left to right over
  0.4–0.6 s (the `buildMask` idea at small size), then fade out. Each caption stays at least ~1.5 s
  (2–3 words a second). Keep a caption list next to the beats and draw it from `t` only.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound

The example has no sound of its own and no `score.js`. Write a `cues.json` and run
`node tools/score.js cues.json out/score.wav` (see the sample `cues.json` in the project). `tools/score.js`
knows only these cue types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass),
`steps` (soft, hard, squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`,
`rustle`, `rip`. Good fits here: `bed` wind or rain, a soft `pad`, `tune` bell with a few slow notes,
`chime` as a caption appears, a quiet `whoosh` for a passing bird or plane, `riser` under the colour
change. For a music bed made in code, reuse `<skill>/examples/music/score.js` (change tempo, chords, tune
and length at the top; slow it down for this style).

## What must stay true to the look

1. Stacked, deformed wash layers with multiply glazing (`wash`) — no flat fills.
2. Pigment pooled at edges (`edge`) and granulation in the paper (`gran`, `PAPER` multiplied last).
3. Soft wet edges next to a few crisp ones; lifted whites for light (`lift`).
4. Loose broken ink lines (`ink` with `skip`, `wob`).
5. Calm, smooth motion; colour changes travel like wet paint (`buildMask`).

## Pitfalls

- Load time: `paint()` runs twice and the paper masks loop over every pixel of 1080x1920. The first
  frame can take many seconds. Do not call `paint` or `wash` inside `frame()`.
- Per-frame cost: `buildMask` loops over 540x960 pixels times up to ~50 stamps. Longer films with more
  stamps get slower; cap the stamp count or reuse an older mask.
- `ctx.filter = 'blur(...)'` is slow on large canvases; blur small sheets, not the full frame, per frame.
- White on white: the paper plane is unpainted paper. It needs its blue shadow wash (`plane()`) or it
  vanishes against pale sky.
- Mud: too many multiply layers turn grey-brown. Keep 2-3 pigments per area and leave clean paper.
- State leaks: `wash` resets its own scratch canvases, but your code must reset `globalCompositeOperation`
  and `filter` on `V` after each special draw.

## Review checklist (360 px and full-size sheets)

- 360 px: reads as watercolour in one second (soft blooms, paper grain); the hero is findable.
- Full size: dark edges on washes, granulation in flat areas, ink lines broken, no hard vector fills.
- The colour change travels from the event, with a crinkled wet front, not a straight wipe.
- Something always moves (birds, ripples, reeds, lantern flicker).
- No grey mud; whites come from paper, not from opaque white paint (except the hero highlight).
- Top band calm sky; action inside y 450-1450.
