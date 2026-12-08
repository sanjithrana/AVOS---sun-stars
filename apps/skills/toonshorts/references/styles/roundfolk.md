# 3D roundfolk (sticker-head people in a lit 3D world) — build guide

Example: `<skill>/examples/roundfolk/` (12 s, "The Last Apple").

## What it looks like

A small, rich, sunlit 3D world (soft toon shading, real sun shadows on the ground, hazy distance, shallow
depth of field) with very simple people in it. Each person has a big round head that reads as a flat white
sticker: no shading on the face, a thick dark ink outline, two tiny solid dot eyes, short thick brows and
one small mouth shape. Bodies are plain costume shapes (a dress, a shirt and shorts, a long coat) with tube
arms and round mitten hands. The contrast is the look: a lit world, flat readable faces.

Most of the acting is in the face. It changes every 0.2-0.5 s (blink, eye dart, brow, mouth), the body
sways a little, and every beat gets a clear pose (point, arms up, hold, lean) and an emotion pop
(`!`, `?`, sweat drop, heart) over the head.

Suits: true-story and "how it really happened" Shorts, history and odd-but-real facts with people in them,
small comedies of manners (a boss says no, it gets worse, a turn, the pay-off), explainers where a person
reacts to a thing. One to four characters, one place per scene. Weak for fast action and big crowds (each
person is a full rig) and for anything that needs hands or detailed props held in the fingers.

## Engine and how the example is built

three.js with real meshes. Soft 4-band toon material on everything that is lit, a 4096 sun shadow map,
hemisphere fill, fog, an inverted-hull ink outline on every solid mesh (constant width in pixels), and the
shared depth-of-field + bloom + grade post. Motion is smooth at 30 fps (no stepping on 2s).

- `film.html` — import map for `three`, loads `src/film.js`.
- `src/util.js` — maths (`clamp lerp sstep ease easeOut easeIn backOut noise1 track rng mixHex rgba`),
  `toon(color, o)` (MeshToonMaterial with the soft ramp), `paint`/`cachedTex`/`grime` (canvas textures),
  `rbox`, `mesh(geo, mat, o)`, `lathe([[r, y], ...])`, `strut(a, b, r, mat)`, `lumpy(r, R)` (soft blob for
  foliage and bushes) and `outline(root, width)` (the ink hulls; call once after the scene is built).
- `src/folk.js` — the character kit (details below): `person(o)`, `act(f, o, t)`, `faceAll(root, camera)`,
  `handPos(f, i)`, `headPos(f)`, and the name lists `BODIES POSES EXPRESSIONS HAIRS HATS`.
- `src/world.js` — `buildWorld(scene, sunDir)`: sky dome shader, vertex-coloured ground with a dirt path
  (`groundY(x, z)` is flat where people act), the apple tree with a `crown` group that can shake, the hero
  apple and its twig, fence, cottage, back trees, bushes, far hills, clouds, instanced grass tufts and
  flowers, and leaves that fall after a shake. `update(t, { shakeAt })`.
- `src/film.js` — the story: beat times `T`, `POPS` (emotion pops), `poseGirl(t)` and `poseGramps(t)` as
  chains of `if (t < T.x) return act(...)`, `placeApple(t)` (hangs, jiggles, falls, lands in her hands),
  `shotCam(t)` with three shots split by `SHOTS = [0, 4.2, 8.2]`, a small camera kick on hits, and `draw(t)`.
- `src/post.js` — the minitown post with the tilt-shift band off: depth of field from the depth buffer,
  bloom, ACES, saturation, contrast, vignette, grain.
- `src/pops.js` — `drawPop(ctx, ev, age, x, y)` on a 2D canvas over the 3D one.
- `cues.json` — the sound, for `tools/score.js`.

Measured speed: 0.35 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU).

## The character kit (`src/folk.js`)

- `person({ body, outfit, hair, hat, hatCol, skin, shoes, seed })`. Origin between the feet, facing +Z.
  - `body`: `child` (0.62 scale, head 1.34x bigger), `adult`, `elder` (slight stoop), `tall`, `big`.
  - `outfit`: `{ kind: 'shirt' | 'dress' | 'coat', top, bottom, stripe, belt, buttons }`.
  - `hair`: `{ style: 'short' | 'long' | 'bun' | 'curly' | 'bald', col }`. `hat`: `none beanie cap sunhat`.
- `act(f, { pose, arms, poseL, poseK, expr, look, mouth, lean, turn, tilt, nod, speed, hop, blink }, t)` sets
  everything at once; any field you leave out goes back to its default, so each beat states the full pose.
  - `pose`: `stand walk run point wave cheer up hold brace shrug chin`. `walk`/`run` only swing the legs;
    the film moves the person (`f.position`) as a function of t. `arms` lays an arm pose over a walk.
    `poseL` gives the left arm a different pose (`{ pose: 'up', poseL: 'stand' }` = one arm up).
    `poseK` 0..1 blends from rest into the pose (ramp it over ~0.25 s instead of snapping).
  - `expr`: `neutral calm happy laugh smug shock scared worried angry sad cry think confused determined
    embarrassed shout`. `look: [x, y]` moves the eyes (-1..1); `turn`/`nod`/`tilt` move the head
    (negative `nod` looks up); `mouth` 0..1 flaps a talking mouth; `hop` lifts the body in metres.
- Unknown names throw, so a typo fails the frame instead of silently drawing a neutral face.
- The face is painted on a 512 px canvas and projected onto the head along a direction between the head's
  forward and the camera, so a face in profile still shows three-quarters. When the head is small on
  screen the features grow (up to 1.8x) so emotion still reads in a wide shot.
- Blinks and eye darts run on their own from a per-person phase; set `blink` to override.
- A soft contact blob sits under the feet (and fades during a hop), on top of the real sun shadow.

## Palette, light and camera

- World: warm, saturated, slightly soft (grass `#7fb24a`/`#5f9a3c`, dirt `#d9b07a`, bark `#8a5a36`, roofs
  `#c25a3c`, plaster `#f2e6cc`), sky from `#3f86d6` to a warm horizon `#fbe3bc`, warm fog.
- Characters: the head is always white (`#ffffff`) or a very light tint; costume colours are single loud
  colours (yellow dress, blue coat, red hat) so each person is one readable shape. Ink is `#1e2030`.
- Light: one warm sun from front-left and high (`SUN_DIR`), hemisphere fill so shadows stay coloured, the
  shadow box (`sun.shadow.camera`) about ±10 m around the action. One light mood per scene.
- Camera: every shot is a designed angle and every shot drifts (slow push or slide). Use 3-5 shots in
  10-15 s: a low three-quarter tracking shot, an eye-level two-shot, a low close two-shot looking up.
  The frame is 9:16, so it is narrow: two people side by side must stand within ~1.2 m of each other.
- Focus: `post.common.uFocus` on the face that matters; `uRange` ~1 m, `uK` ~7. Background soft, not mush.

## Making a new character and scene

1. Write the beats as named times in `T` and list the pops in `POPS`. Plan 3-5 shots in `SHOTS`.
2. Make each person with `person({...})` by name. Give each one costume colour that no one else wears.
3. Build the place in `world.js`: keep the ground flat (`groundY` = 0) where people stand, replace the tree,
   fence and cottage with your set from `rbox`, `lathe`, `lumpy` and canvas textures. Every prop gets 3+
   sub-shapes (a door has a frame, a window has a sill) so nothing reads as a bare primitive.
4. Call `outline(scene)` once, after everything is added (meshes added later get no ink line).
5. Write one `poseX(t)` per person: position and `rotation.y` from `track()`, then a chain of
   `if (t < T.x) return act(...)`. Each beat changes the face; big beats also change the pose.
6. Walk speed must match the legs: about 1.0 m/s for a child at `speed: 1`, 1.3-1.5 m/s for an adult.
7. Held or dropped props: compute them after the people are posed (`scene.updateMatrixWorld(true)`, then
   `handPos(f, 0/1)`), as in `placeApple`.
8. Shots: write `shotCam(t)` returning `{ pos, tgt, fov, focus }`; keep a drift in every shot.
9. Call `faceAll(scene, camera)` after the camera is set and before `post.render`, every frame.

## Captions in this style

A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time.
- Draw captions on the 2D overlay canvas that already holds the pops (drawn after `post.render`, so depth of
  field never blurs them): a bold rounded sans, white fill with a thick ink `#1e2030` stroke (about 17% of
  the size), one key word in yellow `#ffd45a`.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450, usually low in the box
  (y 1250–1420) and never over a face. Move a caption up for a shot where feet and hands are the action.
- In and out: pop in over 0.08 s from 85% scale, cut out on the next caption. Each caption stays at least
  ~1.5 s (2–3 words a second). Keep caption times next to `T` and draw them from `t` only.
- For a narrated film, `lib/timing.js` gives word times from `voice.json`; draw 1-2 words at a time.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound

The example's sound is `cues.json`: `node tools/score.js cues.json out/score.wav`. Its times are copied from
`T` in `src/film.js`; change both together. `tools/score.js` knows only these cue types: `bed` (room, wind,
rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass), `steps` (soft, hard, squeak), `whoosh`, `thud`,
`pop`, `boing`, `chime`, `riser`, `click`, `slide`, `rustle`, `rip`. Good fits here: `bed` wind or room,
`tune` marimba, `steps` under every walk, `pop` on every emotion pop, `boing` for hops, `thud` + `rustle`
for a hit, `slide` down for a sad beat, `chime` at the pay-off.

## What must stay true to the look

1. Heads are flat white stickers with a thick ink outline; the face is never lit or shaded.
2. Faces are tiny dots, thick brows and one small mouth; no noses, no fingers, no realistic detail.
3. The world is lit: soft toon bands, sun shadows on the ground under every person, warm haze, focus blur.
4. Ink outlines on every solid object, the same pixel width near and far.
5. The face changes every 0.2-0.5 s; the body never freezes completely.

## Pitfalls

- A held cache that depends on history breaks the frame-is-a-function-of-t rule. The face cache rounds
  the face state before painting for this reason; keep it that way if you add face parts.
- Meshes added after `outline(scene)` have no ink line; double-sided, transparent and plane meshes never do.
- Low camera angles hide hair that sits behind the head; the hair mass is placed high for this reason.
- Two heads overlapping in a two-shot is the most common framing mistake: spread people in x, not in depth.
- Shadow acne on the ground: keep `bias -0.0004`, `normalBias 0.03`; if the camera moves far from the
  origin, move `sun.target` with it.
- Profile faces: the decal turns toward the camera, but a person seen from behind shows no face. Turn the
  person (`rotation.y`) toward the camera on every beat that needs the face.
- A prop that covers a face (the apple in the hands): lower the arms with `poseK` or move the prop.

## Review checklist (360 px and full-size sheets)

- 360 px: is every face readable (eyes, brows, mouth) in every shot? Is each person one clear shape?
- Every person has a ground shadow and touches the ground (look at the feet; hops leave a lighter blob).
- No two heads overlap; nobody is cut by the frame edge in a beat where they act.
- The face changes on every beat; pops sit above heads, inside the safe box.
- Full size: ink lines unbroken, no shadow acne, no outline gaps on hats and hair.
- Focus is on the face that matters; the background is soft but still readable as a place.
- First frame is already a good picture; the end holds a clear pose.
- Run `node tools/determinism.js film.html` once the timeline is in place.
