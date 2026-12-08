# Clay (claymation) — build guide

Example: `<skill>/examples/clay/` (10 s, "Clay Duck").

## What it looks like

Soft modelling clay on a green cutting mat, shot close on a warm tabletop. Shapes are smooth blobs that
melt into each other, with fingerprints, tool grooves and lumps on the surface. The character moves on 2s
(12 poses a second) and every pose sits a hair differently, like real stop motion. Strong depth of field.

Suits: small transformation gags (a lump tries to become something and fails), cute animals, food,
"how it's made" jokes, anything where a giant hand or tool can step in. One character, one table, one
short story. It does not suit wide worlds, crowds or fast action.

## Engine and how the example is built

Raw ray-marching in one GLSL fragment shader, run on a full-screen quad inside three.js (three is only
used for the renderer, uniforms and the post passes). No meshes.

- `film.html` — import map for `three`, loads `src/film.js` as a module.
- `src/timeline.js` — every story time as named constants (`ROLL_STOP`, `SETTLE`, `TRY1{...}`,
  `TRY2{...}`, `THUMB{...}`, `POP{...}`, `END{...}`), plus `POSE_FPS = 12` and `quant(t)`.
  `score.js` imports the same file, so sound and picture always agree.
- `src/shader.js` — exports `FRAG` and `NS` (19 blob slots). Holds the whole set:
  - character: `dChar(p)` smooth-unions up to 19 ellipsoids (`sdEll`) from uniforms `uC/uR/uM/uK`,
    adds `lumpD()` (kneaded bumps + fixed thumb dents), cuts the big thumbprint dent (`uDent*`) and the
    thumb itself out with `smax`.
  - props: `dThumb()`, `dProps()` (pink/blue/orange lumps, wooden tool, far tubs), `dRings()` (quack
    rings), `dCrumbs()` (one crumb per grid cell).
  - surface detail is a bump, not geometry: `clayH()` (noise + `fprint()` fingerprints),
    `printRidge()` (the spiral thumbprint), `groove()` (tool lines on wings/tail), `hChar()`, `bump()`.
  - lighting: `shadeClay()` = wrapped diffuse key + sky fill + mat bounce + rim + fake subsurface
    (thickness from `dChar(p - n*0.32)`) + gloss + fresnel. `softShadow()` 30 steps, `calcAO()` 5 taps.
  - background: `tableColor()` (mat grid, knife cuts, clay trail behind the roll, wood) and
    `wallColor()`. Output is linear colour in rgb and view depth in alpha.
- `src/film.js` — the animation, all in JS:
  - poses are tables of slots built with `mk({...})`: `BALL`, `BLOB1`, `SAG`, `WRONG`, `PANCAKE`, `DUCK`.
    Each slot = centre `c`, radii `r`, rotation `q`.
  - pose tools: `mixP(A,B,u)`, `squash(P, sy)` (volume-keeping), `rotGroup(P, names, pivot, q)`,
    `setEyes(P, gaze, open)`, plus per-beat functions `wrongPose(t)`, `duckPose(t)`, `lostEye(t,P)`.
  - `state(t)` picks the beat from `TL`, blends poses, then adds "clay chatter": every slot's centre
    and radii are nudged by `hash(k, i)` where `k` is the pose number.
  - `apply(st)` writes the slots to uniforms and computes the bounding sphere `uBound`.
  - `shotCam(t)` is smooth at 30 fps (keyframed `track()` for height and distance, hand-held drift,
    table jolts when the thumb and duck land).
  - `draw(t)`: `state(TL.quant(t))` for the clay, `shotCam(t)` for the camera, light flicker per pose
    (`uFlick`), focus distance for the post, then `post.render()`.
  - `window.CAM_OVERRIDE` lets you test other camera angles without editing `shotCam`.
- `src/post.js` — `makePost(renderer, W, H, SS)`: depth-of-field from the alpha depth (CoC, golden-angle
  bokeh gather at half size), small bloom, ACES, saturation, contrast, warm tint, vignette, grain.
- `score.js` — code-made sound written by hand in that file (plucked tune, squelches, a falling whistle,
  thumb squish, a toy quack), timed from `src/timeline.js`. `node score.js` writes `score.wav`.

On 2s: `TL.quant(t)` floors time to 1/12 s for the clay only. The camera, post grain and focus use the
real `t`, so the frame rate stays 30 fps.

Randomness: none at run time. `hash(k, i)` (sin-hash in JS) and the stable `h31/h33/h21` hashes in GLSL.
`uSeed = k` changes the lump pattern per pose.

Supersampling: `SS` comes from `?ss=` in the URL and defaults to 2 (the set renders at 2160x3840). To draft
faster, pass it through the tools with the `FILM_QUERY` env var, for example
`FILM_QUERY=ss=1 node tools/shoot.js film.html out/review.jpg auto`. Use the default (2) for the final render.

NaN and precision guards already in the code (keep them):
- `sdEll` divides by `max(k1, 1e-5)`; the dent uses a radius-scaled distance that is safe at its centre.
- `nrm()` returns `(0,1,0)` if the gradient length is near zero; `bump()` clamps the gradient to ±2.5.
- the march uses a relative hit test `d < 0.0011 * t` and steps `0.92 * d`; bounding spheres
  (`gCA`, `gTA`, `gPA` flags) skip the expensive SDFs far away, and `gE` keeps bound estimates out of
  shadows and AO.
- last lines of `main()`: `max(col, 0)` and `if (!(col.r >= 0.0 && col.r < 1e4)) col = ...` (catches NaN).
- the post clamps colour to 30 before blur so one hot pixel cannot smear.

## Helpers to reuse as-is

- `track(keys, t)` — keyframes `[[t, v], [t, v, easeFn]]`, eased between keys.
- `ease`, `easeOut`, `easeIn`, `backOut(t, s)` (overshoot), `sstep(a, b, x)`, `hash(a, b)`.
- `mk(spec)`, `clone(P)`, `mixP(A, B, u)`, `squash(P, sy, pivotY)`, `rotGroup(P, names, pivot, q)`,
  `setEyes(P, gaze, open)` — the whole pose toolkit.
- `apply(st)` and `invRot(q, m3)` — slot table to uniforms.
- GLSL: `smin`, `smax`, `sdEll`, `sdCaps`, `vn`, `vn2`, `fprint`, `clayH`, `groove`, `bump`, `shadeClay`,
  `softShadow`, `calcAO`, `tableColor`, `wallColor`.
- `makePost(renderer, W, H, SS)` from `post.js` (set `post.common.uFocus/uRange/uK` each frame).

## Making a new character and scene

1. Write the beats first in `src/timeline.js` (named times, `POSE_FPS = 12`). Keep `quant`.
2. Rename `SLOTS` for your character (keep the count at or under 19, or change `NS` in `shader.js` —
   more slots cost time in every step). Give each slot a colour in `SLOT_COL`, a blend softness in
   `SLOT_K` (0.2-0.3 for body masses that should melt together, 0.03-0.06 for parts that sit on top like
   eyes and beaks), and gloss in `SLOT_GL` (high only for eyes).
3. Build 3-6 key poses with `mk({...})`. Units: the duck is about 3 units tall; the camera at distance
   ~15 with fov 26 makes that roughly 35-40% of the frame height. Keep your character in that range.
4. Write `state(t)` as a chain of `if (t < TL.X)` blocks that blend poses with `mixP` and `backOut`.
   Add anticipation with `squash(P, 0.7...)` before each change and an overshoot after. Keep the chatter
   loop and the `squash` at the end.
5. Eyes: reuse `setEyes()`; blink by lerping the eye colour to the lid colour (see `apply`).
6. Props: edit `dProps()` (add `if` blocks that each return an id) and colour them in the `else`
   branch of `main()`. Things far from the action should have a cheap bound test first.
7. A giant hand or tool: copy `dThumb()` + its `smax` cut in `dChar()` + the skin branch in `main()`.
8. Scene: change the mat colours in `tableColor()` and the wall in `wallColor()`. Keep a warm key from the
   upper left (`KEYDIR`) and a rim from behind (`RIMDIR`).
9. Camera: start from `shotCam()`; keep the hand-held breathing and add a jolt on each impact.
10. Sound: see "Sound" below.

Palette: saturated clay primaries (yellow, orange, pink, blue) on a dark green mat and a warm beige wall.
Albedo values stay below about 0.95; white clay is cream, black is very dark grey.

## Captions in this style

A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. The
shader has only 19 blob slots, so do not model letters in the SDF. Draw captions on a second 1080x1920 2D
canvas stacked exactly on top of the WebGL canvas (the render tools screenshot the page, so both are
captured). Draw it after `post.render()`, so depth of field never blurs the words.
- Look: clay letters. A fat rounded bold sans in a clay colour (cream, yellow or pink), a darker rim of
  the same hue, a soft shadow down-right and a lighter highlight up-left (three offset fills), so the
  words look pressed from the same clay under the same warm key light.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450. The top of the frame is plain
  wall, so the band just under y 450 to about y 650 is a calm spot; keep words off the character's face.
- Motion on 2s: position the caption with `TL.quant(t)` and add 1–2 px of per-pose wobble per letter from
  `hash(k, i)`, like the clay chatter. Enter with a squash pop (`backOut`, y scale about 0.6 → 1.1 → 1),
  exit with a squash down. Each caption stays at least ~1.5 s (2–3 words a second).
- Keep a caption list in `src/timeline.js` next to the other beats and draw it from `t` only.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound

The example's `score.js` makes `score.wav` with its own synth code and reads its beat times from
`src/timeline.js`. For a new film, edit that `score.js` (change the cue times to your `TL` names), or write
a `cues.json` and run `node tools/score.js cues.json out/score.wav`. `tools/score.js` knows only these cue
types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass), `steps` (soft, hard,
squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`, `rustle`, `rip`. Good fits
here: `bed` room, `tune` pluck or marimba, `thud` for landings, `boing` and `slide` for squashy moves, `pop`
for each caption, `chime` at the end.

## What must stay true to the look

1. Smooth-union blobs (`smin` with per-slot `uK`) — no hard edges anywhere on the character.
2. Surface marks: fingerprints (`fprint`), the kneading noise, tool grooves. Without them it reads as
   plastic or CG.
3. On 2s with per-pose chatter (`hash(k, i)` nudges) and per-pose light flicker (`uFlick`).
4. Fake subsurface glow in `shadeClay()` (warm `sssCol` at thin edges) and the warm key light.
5. Shallow depth of field from `post.js` with focus on the character.

## Pitfalls

- Speed: this is the slowest style in the set. Every pixel marches up to 130 steps, then normal,
  30 shadow steps and 5 AO taps, at 2x supersampling. Each extra slot or prop multiplies the cost. Draft
  at `SS = 1`; run `node tools/bench.js film.html` after every big change.
- Shader compile time grows with loops over `NS`; the first frame can take many seconds. Do not unroll.
- Black or flat-grey pixels mean a NaN or a missed hit. Check: zero radius slots (radii are clamped to 0.02
  in `apply`), a slot hidden inside another, a dent with a zero radius.
- Banding or "onion rings" on big flat surfaces: the hit threshold is relative to distance; do not raise it.
- A lost step in determinism: never read `Date.now()`; `uSeed` must come from the pose number `k`.
- The top of the frame is plain wall. That is fine for the label band, but do not leave the middle empty:
  props and crumbs fill it.
- Very thin parts (legs on the WRONG pose are 0.075 wide) can break up in the march; make them at least
  ~0.07 and give them a low `uK`.

## Review checklist (360 px and full-size sheets)

- 360 px: can you tell what the character is and what changed between poses? Is the face (eyes) readable?
- The character is at least ~30% of frame height in the key beats and inside x 90-990, y 450-1450.
- Full size: fingerprints and grooves visible on the body; no smooth "CG" patches.
- No black dots, grey holes, or seams where blobs meet (look at the neck and eye sockets).
- Focus lands on the face, not on the mat behind it.
- The clay visibly steps on 2s while the camera stays smooth; light flicker is subtle, not strobing.
- Shadow under the character touches the mat (no floating).
- First frame (t = 0) is already a good picture.
