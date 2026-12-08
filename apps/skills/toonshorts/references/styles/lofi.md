# Retro anime lo-fi (90s anime + VHS) — build guide

Example: `<skill>/examples/lofi/` (4 s segment: night rooftops, a cat on a water tank, a paper plane
crosses a big moon).

## What it looks like

A cosy night city in 90s anime background colours: deep indigo and violet sky in painted bands, a huge
pale moon with soft maria, puffy clouds lit from the moon side, layered skylines with warm lit windows,
abstract neon signs, rain, a wet rooftop with smeared reflections. A character is a simple silhouette
with a thin moon-coloured rim. Over it all: bloom, soft and smeared colour, purple lifted blacks, grain,
scan lines and tape wobble at the bottom edge.

Suits: mood and "late night" pieces, lo-fi music loops, quiet stories about loneliness, cats, rain,
city life, study / work-at-night themes, short wistful twists. Weak for bright daytime comedy or busy
action.

## Engine and how the example is built

Plain canvas 2D, no libraries. Painted layers are built once; each frame composites them with parallax,
draws the live bits, then runs a VHS finish.

- `film.html` — one canvas; loads `src/core.js`, `src/world.js`, `src/film.js` (classic scripts).
- `src/core.js` — maths (`clamp lerp inv smooth h2 n1 rng`), colour helpers `hex`, `mixc`, `rgba`, the
  plane path `planeAt`, `planeRot`, `passTime(x)` (table lookup: when the plane passes x), palette `PAL`,
  and painted-shape helpers: `wobPath` (edges wander a little, nothing vector-clean), `poly`, `rect`,
  `vgrad`, `ell`, `gouache(ctx, x, y, w, h, seed, n, amt)` (dry-brush mottling with `source-atop`),
  `layer()` (a canvas `MX = 80` px wider on each side, for parallax).
- `src/world.js` — static layers built once from fixed seeds: `L_SKY` (banded sky, stars, back clouds,
  moon with glow and maria, front clouds), `L_FAR` (far skyline, haze), `L_MID` (mid buildings, roof
  furniture, sign boards), `L_NR` (near right building with big windows), `L_ROOF` (our wet rooftop,
  reflections, AC unit, vent, pole), `L_TANK` (the water tank). Helpers: `cloud()` (moon-lit puff
  bank), `tankSmall`, `antenna`, `acUnit`, `hut`, `railing`, `building(L, x, top, w, col, o)` and
  `windows()`. Every lit window is pushed into `WINS` with `mode 1` (always on, slight flicker) or
  `mode 2` (turns on when the plane passes, at `tOn = passTime(x) + delay`).
- `src/film.js` — live drawing and finish:
  - prebuilt: `GLOW` sprites per window colour, four `GRAIN` tiles, scan-line strip `cScan`.
  - `drawWindows(L, ox, t)` — lit windows with glow sprites, sequence lights flash on with an overshoot.
  - `glyph(k, s)` + `neon(list, col, I)` — abstract neon shapes (never letters) with a two-pass glow;
    `flick(t)` makes one sign buzz and drop out.
  - the cat: `catShape(ctx, o, dx, dy, col)` draws the silhouette (body, haunches, head, ears, tail,
    muzzle when turned). `drawCat(t, ox)` draws it twice into `cCat` — moon-colour, then the dark body
    shifted by (-9, 8) with `source-atop` — which leaves a thin rim light. Head yaw and pitch follow the
    plane; ear twitches and a blink are timed; the cat steps on 12 fps (`tc`).
  - `drawPlane(t)` (cream top, lavender keel, warm rim, faint wing-tip trails), `laundry(t, ox)`,
    `steam(t, ox)`, `rain(t)` (150 streaks + splashes, closed-form from `h2`).
  - `frame(t)`: a slow camera drift `cam` gives each layer its own offset (`off(5)` sky ... `off(64)`
    tank) for parallax; then cat, plane, rain, `post(t, f)`.
  - `post(t, f)` — the VHS finish: quarter-size bloom (`brightness/contrast/blur` filter, added back
    with `lighter`), soft luma (slight horizontal squeeze), smeared and shifted chroma (`color` blend of
    a 120 px wide copy), faint ghost, purple lift (`screen`), grain (`overlay`), scan lines, row-by-row
    tape wobble (6 px rows, strong in the bottom 110 px), tracking noise streaks, vignette.
  - `window.DUR = 4`, `window.seek(t)`.

Randomness: `rng(seed)` for painting, `RS` reseeded before each painted object, `h2(i, f)` for rain,
grain offset and noise. Nothing reads the clock.

## Helpers to reuse as-is

`core.js` whole (`wobPath`, `poly`, `rect`, `vgrad`, `gouache`, `layer`, `mixc`, `rgba`). From
`world.js`: `cloud`, `building`, `windows`, `antenna`, `tankSmall`, `acUnit`, `railing`, the `WINS`
list. From `film.js`: `drawWindows`, `glyph`/`neon`/`flick`, the rim-light double draw from `drawCat`,
`rain`, `steam`, `laundry`, and `post()` unchanged.

## Making a full 10-15 s story film from it

1. Set `window.DUR` to your length and change the clamp in `window.seek` to `clamp(+t, 0, DUR - 1e-4)`.
2. Replace `planeAt`/`passTime` with your own event times. Window `mode 2` lights can be keyed to any
   time (e.g. when the character's song starts, lights come on across the city).
3. Beats: write named times at the top. Lo-fi stories are slow: 3-4 beats in 12 s is enough (a small
   wish, a small surprise, a warm end). Keep the camera drift slow; one gentle push-in is the most.
4. Character: keep the silhouette + rim approach (`catShape` drawn twice). Make it bigger than the
   example's cat: at least 600 px tall in the key beat, placed around x 300-800, y 900-1450. Add a lit
   face (a window glow on one side) if it must emote; eyes as two warm glints are enough.
5. Pose on 12 fps (`Math.floor(t * 12) / 12`) for the character; keep rain, steam and wobble at 30 fps.
6. Sound: none in the example. Write a `cues.json` (see "Sound" below).

## Designing a new scene

1. Sky: banded gradient (copy `buildSky`), a big moon or a sunset glow as the light source.
2. 3-4 building layers from far (light, hazy, small windows) to near (dark, big windows with curtains).
   Each layer gets a moon-coloured top edge.
3. Light colours only from `PAL`: amber, hot, teal, magenta windows; neon cyan and magenta.
4. Foreground: the character's perch (tank, balcony, window sill) as the darkest shape, with a rim.
5. Keep the top 430 px as sky with stars and a cloud; the action sits in y 900-1450.

## Captions in this style

A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption looks like a subtitle on an old anime tape.
- Look: a bold rounded sans in cream (`PAL.moon`) or soft yellow, with a thick dark plum outline (stroke
  first, then fill) and a small soft shadow. A thin warm glow around it ties it to the window lights.
- Draw it before `post(t, f)` so it gets a little bloom, grain and scan lines. If the chroma smear makes it
  soft at 360 px, draw it after `post` instead with only its own faint glow.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450. The action sits low (y
  900–1450), so the sky area around y 500–750 is the usual spot; keep it off the moon if the character's
  head is in front of it.
- In and out: fade in over 0.2–0.3 s with 2–3 frames of small sideways tape jitter (from `h2`), hold,
  fade out. Each caption stays at least ~1.5 s (2–3 words a second).
- Keep a caption list next to the beat times and draw it from `t` only.
- The abstract-neon rule below is for background signs only. Captions spell the real words.

## Sound

The example has no sound of its own and no `score.js`. Write a `cues.json` and run
`node tools/score.js cues.json out/score.wav` (see the sample `cues.json` in the project). `tools/score.js`
knows only these cue types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass),
`steps` (soft, hard, squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`,
`rustle`, `rip`. Good fits here: `bed` rain (or city), a warm `pad`, `tune` pluck and bass for a slow
lo-fi line, `steps` soft for the cat, a quiet `whoosh` for the plane, `chime` when the lights come on. For
a music bed made in code, reuse `<skill>/examples/music/score.js` (change tempo, chords, tune and length at
the top; slow it to about 70–85 bpm for this style).

## What must stay true to the look

1. Painted, slightly wobbly shapes and dry-brush mottling (`wobPath`, `gouache`) — no clean vectors.
2. Limited night palette (indigo, violet, teal) with warm window lights and glow sprites.
3. Silhouette characters with a thin rim light from the moon (double draw with offset).
4. The VHS finish in `post()`: bloom, chroma smear, lifted purple blacks, grain, scan lines, bottom wobble.
5. Layered parallax drift and something always moving (rain, steam, flicker).

## Pitfalls

- Per-frame cost: `post()` does many full-frame `drawImage` calls, a blur filter at quarter size and
  320 row slices; it is the main cost. Do not add more full-frame filters.
- `ctx.filter` blur on full-size canvases is very slow; keep it on the small bloom buffer.
- Background neon must stay abstract: `glyph()` shapes can look like letters by accident. Check that no
  sign spells a word or a brand. This is about background signs only; captions are fine (see "Captions in
  this style").
- Silhouettes read only against lighter areas. Put the character's head in front of the moon or a lit
  window, not against dark buildings.
- Too much VHS hurts: the tape wobble and noise belong in the bottom band (y > 1800), where app UI
  covers it. Keep the middle steady.
- Layer canvases are `W + 2*MX` wide; drift more than `MX` (80 px) shows an empty edge.

## Review checklist (360 px and full-size sheets)

- 360 px: the character's silhouette and head turn read; the moon is the brightest shape.
- Full size: edges wobble a little, mottling visible in flat areas, rim light continuous on the character.
- Windows flick on in a ripple, not all at once; neon is abstract.
- VHS effects visible but the middle of the frame is stable and sharp enough.
- Rain and steam move every frame; the character steps on 12 fps.
- No empty edge from parallax drift; top band calm.
