# Paper cutout — build guide

Example: `<skill>/examples/papercut/` (10 s, "Chai Flood").

## What it looks like

A diorama of layered cut paper. Every shape is a flat piece of dyed craft paper with fibres, a slightly
wobbly hand-cut edge, a thin pale cut rim, and a real soft shadow on the layer behind it. Puppets are
jointed with brass pins and move on 2s with tiny hand jitter. Warm light from the upper left, shallow
depth of field, grain.

Suits: folk tales, street scenes, village and market life, gentle magic (something keeps growing, a
river appears), explainers with a storybook feel. Good for warm, cosy, "made by hand" stories. Not good
for fast action or anything that needs real 3D turning (pieces only slide, rotate in plane, and scale).

## Engine and how the example is built

three.js with real geometry and real shadow maps. Every paper piece is an `ExtrudeGeometry` about 1.6 px
thick, placed at its own z depth. Authoring units are screen pixels of the wide shot (1080 x 1920, y
down); the kit flips y for three.js.

- `src/timeline.js` — named beat times (`ANTIC`, `RAISE`, `POUR`, `FILL_END`, `OVERFLOW`, `FLOOD`,
  `WAVES[]`, `LIFT`, `SAIL`, `ONE_EYE`, `SHRUG`, ...), `POSE_FPS = 12`, `quant(t)`. `score.js` uses it.
- `src/kit.js` — the paper kit:
  - maths: `clamp lerp sstep ease easeOut easeIn backOut hash rng(seed) track(keys, t)`.
  - `paperTextures(seed)` paints a 1024 px fibre colour map and a matching bump map in a canvas
    (mottling, 7000 fibres, speckles). `initPaper()` makes them once.
  - `paperMat(hex, opts)` — cached pair of materials: dyed face (map + bump, rough 0.93) and a paler
    cut edge.
  - outline builders (arrays of `[x, y]`, y down): `rect`, `rr` (rounded rect), `ell`, `smooth`
    (closed Catmull-Rom), `smoothOpen`, `strip(path, width)` (a ribbon with round caps; width can be a
    function), `arcPath`, `spiralPath`.
  - `wobble(pts, amp, seed)` — the hand-cut edge (resample every 4 px, push along the normal by three
    sine waves).
  - `piece(parent, pts, hex, opts)` — THE builder: wobble, extrude, paper UVs with a random offset per
    piece, optional `curl` (lifts a corner so its shadow widens), `z` layer (small gaps are exaggerated
    x2.2 so shadows show), cast/receive shadow. Options: `z, wob, holes, curl, depth, mat, shadow,
    texScale, noTrack`.
  - `grp(parent, x, y, z)` (group in y-down coords), `place(g, x, y, rot)`, `brad(parent, x, y, z, r)`
    (brass pin at a joint).
- `src/world.js` — everything built once: palette `C`, `buildBackground` (sky, sun, clouds, houses,
  laundry, tree, bunting, lane), `buildSeller` (jointed puppet: torso, head with open/closed eyes,
  pupils, brows, mouth, moustache, two 2-bone arms with `L1`/`L2`, kettle with a `spout` marker),
  `buildStall`, `buildDog`, `buildCow`, `buildCyclist`, `buildWave(W, o)` (one wave strip with ribbons
  and foam curls).
- `src/film.js` — lights, the story and the camera:
  - shadow map 4096, PCF with the shader chunk patched to 16 Vogel taps (smoother wide soft shadows),
    `key.shadow.radius = 9`.
  - jitter registry: `J(group, amt)` stores each animated group's rest transform; `restAll()` resets
    them every frame and `jitterAll(k)` adds a small seeded offset and turn per pose (background groups
    get 0.35, puppets 1.0).
  - `ik(arm, sx, sy, tx, ty, bend, handAng)` — 2-bone arm in the seller's local coords.
  - `setTime(t)` — one long function: per beat, it moves groups with `addXY`, `addRot`, `setXY`,
    `scl` (scale; hides the piece at 0), using `track()` and the `TL` times. The pour stream is rebuilt
    per pose by `buildStream()` (a `strip` along a gravity curve).
  - `shotCam(t)` — smooth push in and pull out, tiny drift; `draw(t)` sets focus and per-pose exposure
    flicker, then `post.render()`.
  - debug knobs read from `window`: `HEMI`, `KEY`, `SHR`, `LSC`, `DOFK`, `EXPO`, `LB`.
- `src/post.js` — `makePost(renderer, W, H)`: depth-of-field from the depth buffer (narrow focus band,
  optional tilt-shift `uTilt`), bloom, ACES, saturation and contrast lift, vignette, grain. Same file as
  minitown and bricks, with a different grade.
- `score.js` — code-made sound written by hand in that file (paper rustle per wave, pour, dog yip,
  bicycle bell, moo); timed from `timeline.js`.

On 2s: `TL.quant(t)` drives `setTime`; the camera and grain use real `t`.
Randomness: `rng(seed)` for textures, `hash(k, id)` for jitter, `hash(id, ...)` for UV offsets. Nothing
reads the clock.

## Helpers to reuse as-is

`kit.js` whole: `piece`, `grp`, `place`, `brad`, `rect`, `rr`, `ell`, `smooth`, `smoothOpen`, `strip`,
`arcPath`, `spiralPath`, `wobble`, `paperMat`, `initPaper`, `track`, easing. From `film.js`: the `J` /
`restAll` / `jitterAll` registry, `setXY/addXY/setRot/addRot/scl`, `ik()`, the shadow chunk patch.
`buildWave()` for any water, grass or hill bands that slide.

## Making a new character and scene

1. Sketch the wide shot on a 1080 x 1920 grid. Decide layers: sky (z -150 and lower), far town, mid,
   stall/set, puppet (around z -50 to +40), foreground water or grass (z 50-130).
2. Copy `buildSeller` as the template for a puppet. One `grp` per moving part (torso, head, each arm
   segment, eyes, mouth). Draw each part as a few `piece` calls: base shape, a darker fold, a lighter
   highlight strip, details on higher `z`. Put `brad()` at every joint.
3. Size: the seller is about 640 px from cap to hip at the wide shot (~33% of frame height). Keep a
   character at least that big; the face must read at 360 px wide, so eyes ~30 px and a clear mouth.
4. Faces: build both open and closed eyes and toggle `.visible`; move pupils with `setXY`; brows as
   separate groups. That is enough acting for this style.
5. Arms: keep `L1`, `L2` and `ik()`; pick `bend` per arm. Hands are their own small pieces.
6. Register every animated group with `J()`. Puppets 1.0, background 0.35, water 1.2.
7. Write `setTime(t)` beat by beat with `track()` keyframes and `backOut` for overshoots. Start each move
   with a small opposite move (see `anticSquash`).
8. Background: copy `buildBackground` and change the shapes and palette `C`. Fill every area with
   something (bunting, laundry, clouds, tufts). Keep sky shapes simple and calm in the top 430 px.
9. Things that grow or appear: scale with `scl(g, sx, sy)` from 0, or slide in a strip from off-frame.
10. Keep `post.js`; set focus just in front of the puppet's layer (`uFocus = cam.z + 55`).

Palette: warm, dusty, mid-saturation craft paper (ochre, terracotta, teal, marigold, cream). Never pure
white or black; ink is `0x2a1b14`. Each piece needs a darker and a lighter partner colour for folds.

## Captions in this style

A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Make
it a cut-paper card that lives in the diorama.
- Card: `piece(g, rr(...), C.cream, { z })` on a high `z`; it gets a wobbly edge and a real soft shadow.
  Pin it with `brad()`.
- Letters: draw the words into a canvas (bold rounded sans, ink colour `C.ink`), make a
  `THREE.CanvasTexture` from it and put it on a plane just in front of the card (transparent, same `z`
  gap rules). Letters cut as real `piece` outlines also work for one or two big words.
- Keep the card inside the focus band (near the puppet's layer) or the depth of field blurs it.
- Size and place: 64–80 px letters on the final frame, at most two lines, inside x 90–990, y 450–1450.
  Keep it off the puppet's face; the sky just under y 450 or the ground area are usual spots.
- In and out on 2s: register the card group with `J()` so it gets the same per-pose jitter, slide it in
  from off-frame with `track()` + `backOut`, or grow it with `scl()` from 0. Exit the same way. Each
  caption stays at least ~1.5 s (2–3 words a second).
- Put caption times in `src/timeline.js` and drive them from `t` only.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound

The example's `score.js` makes `score.wav` with its own synth code and reads its beat times from
`src/timeline.js`. For a new film, edit that `score.js`, or write a `cues.json` and run
`node tools/score.js cues.json out/score.wav`. `tools/score.js` knows only these cue types: `bed` (room,
wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass), `steps` (soft, hard, squeak), `whoosh`,
`thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`, `rustle`, `rip`. Good fits here: `bed` city
or wind, `tune` pluck or marimba, `rustle` as a caption card slides in, `whoosh`, `boing` for a shrug,
`chime` at the end.

## What must stay true to the look

1. Real cast shadows between layers (the z gaps, 4096 map, 16-tap soft PCF).
2. Paper texture: fibre map + bump on every face (`paperMat`) and the pale cut edge.
3. Wobbly hand-cut outlines (`wobble`) — never perfect vectors.
4. Motion on 2s with per-pose jitter (`jitterAll`), parts only slide, rotate in plane and scale.
5. Warm key light from the upper left and shallow depth of field.

## Pitfalls

- Piece count: every `piece` is a mesh with its own geometry and two shadow passes. Thousands of pieces
  slow load time and every frame. Reuse groups, keep tiny details `shadow: false`.
- Per-frame geometry: `buildStream()` makes new geometry each frame and disposes the old. Copy that
  dispose step if you rebuild anything, or memory grows across 150 frames.
- Shadow acne or missing shadows: keep `bias -0.0002`, `normalBias 0`, and the shadow camera box big
  enough for the whole set (`left/right/top/bottom` in film.js). If a whole layer goes dark, the box is
  cutting it off.
- z order: two pieces on the same z flicker (z-fighting). Give every overlapping piece a distinct `z`.
- `scl()` hides a group at scale < 0.01; a part that should appear later must start at 0, not at 1.
- Calm bands: the bottom of the example is plain sand until the flood comes. Add texture (tufts, stones)
  so the first frame is not half empty.

## Review checklist (360 px and full-size sheets)

- 360 px: the character's face and pose read; the main action is inside x 90-990, y 450-1450.
- Every layer drops a visible soft shadow on the one behind it; no floating flat stickers.
- Full size: fibres and cut rims visible on large pieces; edges wobble slightly.
- Motion steps on 2s; jitter is small (no swimming of the whole background).
- No z-fighting shimmer between frames; no shadow stripes (acne) on flat walls.
- Eyes blink, something small always moves (steam, flags, laundry, tail).
- Top 430 px calm, bottom below 1500 calm but not empty.
