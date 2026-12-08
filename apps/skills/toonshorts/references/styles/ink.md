# Old ink cartoon — build guide

## What it looks like
An old hand-inked cartoon: wobbly dip-pen lines that swell and taper, 4–5 flat muted colours (teal, brick red,
mustard, grey, cream), round caricature heads with big noses, two-tone hard shadows. The film is aged: paper
stains, gate weave (the picture jitters a little), colour printed slightly off the ink, grain, flicker, scratches,
dust, a dark vignette and rounded film-gate corners. Characters move on 12 fps and their lines boil.

Suits: slapstick gags, grumpy characters, animals, park and street scenes, short "cause and effect" chains,
nostalgic topics. Weak for modern tech subjects or anything that needs fine detail.

## Engine and structure
Canvas 2D. Example: `<skill>/examples/ink/` (a 4 s segment).

- `src/core.js` — maths, `kf(t, keys)`, `lp`, `lpts`, palette `PAL`, two plates `C` (colour) and `K` (ink),
  `G` transform helpers (`G.at`, `G.save`, `G.reset`...), point helpers (`pathOf`, `spline`, `ellP`, `scallop`
  for leafy/cloud outlines, `limbPoly` for tapered limbs), the dip pen `pen(P, o)`, `line(a, b, o)`,
  `edges(P, o)` (each polygon side its own overshooting stroke), `fillC`, `crescent` (hard shadow), `tone`,
  `shape(P, col, o)`, `inkFill`, `hatchIn`, the film finish `FILM` (paper, 3 grain tiles, vignette, gate mask,
  all from `rng(977)`) and `present(t)`.
- `src/film.js` — `planeAt`, `planeRot`, beat times `HIT = 1.7`, `GRAB = 2.55`, background builders
  (`building`, `drawBackground`, `tree`, `bench`), moving things (`cloud`, `lamp`, `hat`, `pigeon`, `plane`),
  the gentleman (`MAN` origin, `hand`, `head(e)`, `man(tc)`), `hatFlight`, `pigeonPos`, `frame(t)`.

Static background is drawn once at load into `bgC`/`bgK` (no boil there, which is correct for painted
backgrounds). `frame(t)`: `tc = Math.floor(t * 12) / 12` (12 fps acting), `BOIL = Math.floor(t * 12)` (re-seeds
pen wobble), copy background plates, draw clouds, lamp, leaves, `man(tc)`, impact star, pigeon + hat, anger
doodles, then `plane(t)` at full 30 fps, then `present(t)`.

`present(t)` order: dark gate → paper colour → colour plate offset (5, 4) → `FILM.paper` multiply → ink plate →
grain (overlay) → flicker → scratches (some last several frames) → dust → vignette → gate mask.

Beats: 0–1.4 man reads, pigeon watches | 1.4 notices | 1.7 plane knocks hat off (`HIT`) | 1.85–2.55 pigeon flies
up and grabs hat (`GRAB`) | 2.4+ man turns red, shakes fist; pigeon flies off with the hat.

## Helpers to reuse as-is
- `pen(points, {w, wob, tin, tout, nib, closed, raw, seed, col})` — the dip-pen line. `nib` makes width depend on
  direction like a real nib. Without `col` it goes to the ink plate.
- `shape(points, colour, {shade, sd, w, poly, edges, seed})` — flat fill + optional hard shadow crescent +
  pen outline. The main building block.
- `crescent(path, col, dx, dy)` — two-tone shadow: the part of a shape not covered by itself shifted.
- `limbPoly(points, w0, w1)` — tapered limb outline with round caps (feed to `shape` with `poly: true`).
- `scallop(cx, cy, rx, ry, bumps, amp, seed)` — tree crowns, bushes, clouds.
- `edges(polygon, o)` — draughtsman corners for buildings, benches, paper.
- `hatchIn(path, x0, y0, x1, y1, gap, angle)` — ink hatching inside a shape.
- `present(t)` — the whole old-film finish.
- `kf(t, [[t, v, ease]])` — keyframes.

## New character and new scene
1. Copy the folder. Keep `core.js`.
2. Character: copy `head(e)` and `man(tc)`. Caricature rules: head about 1/3 of body height, big nose in a
   warm colour, small eyes (white ovals with black pupils), heavy brows, big hands (`hand(x, y, rot, fist)`),
   rubbery limbs from `limbPoly`. Every body part = `shape(..., {shade: darker colour})`.
3. Size: the gentleman is about 25% of frame height. For a story film make the hero 30–40% in key beats
   (scale with `G.at(x, y, 0, s, s, ...)`).
4. Acting on 12 fps: drive poses with `tc`, not `t`. Use big squash, a hold before each action, and "takes"
   (eyes pop, body jumps, `imp` in `man`). Add anger/shock doodles (spiral, star, zig-zag) like the example.
5. Scene: build the background once in a `drawBackground()` with a fixed `rng(seed)`: sky (paper colour), sun
   with ray strokes, a skyline from `building`, a hedge from `spline`, lawn with tufts. Keep it a little less
   saturated than the characters.
6. Palette: only `PAL` colours (teal, brick, mustard, grey, cream families) + ink. Each colour has D (dark) and L
   (light) for shadows and highlights. No pure white, no pure black.

## Make it a full 10–15 s story film
- Set `window.DUR`, and change the `seek` clamp `clamp(+t, 0, 3.9999)`.
- In `present(t)` the gate weave fade uses `(4 - t) / 0.3`; replace 4 with your duration or the jitter fades
  at the wrong time.
- `planeAt` is built for 4 s; replace with your own prop paths.
- Beats: 0–2 set-up (character doing a normal thing), 2–6 build (two small disturbances, each with a take),
  6–8.5 the big gag, 8.5–end held reaction pose with boil.
- For cuts, draw a second background into another pair of canvases at load and switch by time.
- Add sound with a `cues.json` (see "Sound" below).

## Captions in this style
A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption is an old-cartoon title card or a lettered panel.
- Card: a cream panel with `shape(P, PAL.cream, {...})` and a pen border from `edges()` (corners overshoot a
  little). A small scroll or flourish drawn with `pen()` at the ends fits the period.
- Letters: a bold serif or bold sans from the system, filled in `INK` on the ink plate `K`, so `present()`
  gives the words the same colour offset, grain, flicker, scratches and vignette. Boil the words with the
  characters: move each word 1 px with a seed from `BOIL`.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450, dark ink on cream for high
  contrast. Keep away from the corners (vignette and gate mask) and off the hero's face.
- In and out on 12 fps (`tc`): pop in with a short squash-and-stretch, hold, then cut or pop out. Each
  caption stays at least ~1.5 s (2–3 words a second). Keep flicker small so the words never dip too dark.
- Keep caption times with `HIT`, `GRAB` and the other beats, and draw them from `t` only.

## Sound
The example has no sound of its own and no `score.js`. Write a `cues.json` and run
`node tools/score.js cues.json out/score.wav` (see the sample `cues.json` in the project). `tools/score.js`
knows only these cue types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass),
`steps` (soft, hard, squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`,
`rustle`, `rip`. Good fits for an old cartoon: `tune` pluck or marimba as a bouncy theme, `slide` for a
fall or a take, `boing` for a bounce, `click` for small knocks, `steps` soft for tiptoes, `thud` for the
hit. For a music bed made in code, reuse `<skill>/examples/music/score.js` (change tempo, chords, tune and
length at the top).

## What must stay true
1. Dip-pen lines that swell with direction and taper (`pen` with `nib`), boiling on 12 fps.
2. Limited flat muted palette with two-tone hard shadows (`crescent`).
3. Caricature proportions: big head, nose, hands; rubber limbs.
4. Old-film finish from `present`: off-register colour, grain, flicker, scratches, dust, vignette, gate mask.

## Pitfalls
- `SEED` and `BOIL` are global. `frame` sets `SEED = 1` each frame; strokes without a fixed `seed` take the next
  number, so adding a stroke shifts the wobble of later ones (not random, but the look changes).
- Things drawn with `t` move at 30 fps over 12 fps characters; only the plane does this on purpose.
- The vignette + gate mask darken the corners a lot; keep key action away from the frame edges.
- Flicker is random per frame (from `h2(f, ...)`): fine, but very bright flicker frames can trip the render
  tool's glitch scan. Keep its range small.
- Large flat lawn areas read as empty at 360 px (the bottom third in the example). Add props or move the ground line.
- Background text: the newspaper is drawn shapes, not font text. Keep fake print like that so it never
  spells a word or brand by accident. This is about background texture only; captions are fine (see
  "Captions in this style").

## Review checklist
- 360 px: hero's face and take readable? The gag object (hat, plane) visible? Colours still distinct after grain?
- Full size: pen lines taper, corners overshoot a little, shadows sit on the side away from the sun, no gaps
  between colour and ink beyond the intended 5, 4 px offset.
- Boil visible on characters, not on the background.
- Top 430 px calm (sky, sun, clouds only), bottom 420 px calm (lawn), corners not hiding anything.
