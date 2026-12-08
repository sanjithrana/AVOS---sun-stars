# Generic toy bricks (brick stop-motion) — build guide

Example: `<skill>/examples/bricks/` (10 s, "Brick Dino").

Use the words "toy bricks" or "plastic bricks" in titles and captions. Never use a toy brand name.

## What it looks like

A tabletop stop-motion film made of generic glossy plastic bricks with round studs: a studded green
baseplate on a wooden table, a warm paper backdrop, brick trees, flowers and props. The character is
built from real bricks, steps on 2s, and every brick is nudged a hair each pose like an animator's hand
moved it. Shallow depth of field, soft studio light with highlights on the studs.

Suits: build / fall apart / rebuild gags, small creatures, vehicles, "wrong assembly" jokes, mini
disasters (a volcano, a flood of bricks), explainers where parts snap into place. Not good for soft
things (cloth, hair, faces with many expressions).

## Engine and how the example is built

three.js with real meshes. One stud pitch = 1 unit, a plate is `PLATE = 0.4` tall, a brick is 3 plates.

- `src/timeline.js` — beat times (`STEP_PLANTS`, `STEP_LEN`, `SNIFFS`, `REAR`, `SNEEZE`, `BURST`, `ROCK`,
  `REBUILD`, `HOP`, `BLINK`, `LOOK`, `SHRUG`, `WADDLE`, `STRAY_HOPS`), `POSE_FPS = 12`, `quant(t)`, and
  `clickTime(k, n, nSpecial)` (when the k-th brick clicks back in: slow single hops first, then a run).
  `score.js` imports it (one click sound per brick).
- `src/kit.js` — the brick kit:
  - `brickGeo(kind, lx, lz, hp)` — cached geometry for `'box' | 'tile' | 'slope' | 'round' | 'roundtile'`:
    rounded box with a small gap (`GAP = 0.022`, so seams show) plus lathe studs (`studGeo`).
  - `plastic(color, o)` — cached `MeshPhysicalMaterial` with clearcoat and a code-made scratch
    roughness map (`scratchTexture`), so highlights break up like real worn plastic.
  - `COL` — the brick palette. `studioEnv(renderer)` — a PMREM environment of soft boxes made in code
    (key soft box upper left, overhead, right strip, back rim, front bounce); this is what makes the studs
    shine.
  - maths: `clamp lerp sstep ease easeOut easeIn backOut hash rng track`.
- `src/dino.js` — the character as data. `region(part, x0, x1, z0, z1, y, hp, colorAt, layer, kind)`
  fills a box area with staggered bricks (like a real build). Parts: `torso`, `legL`, `legR`, `tail`,
  `head`, `armL`, `armR`, each with a pivot in `PIVOT` and a parent in `PARENT_A`. Eyes, pupils, brows,
  nostrils, teeth and claws carry a `tag`. `PARENT_B` + `HOME_B` describe the wrong rebuild (head on the
  tail, legs on top). `buildDino()` returns the brick list with a local matrix per brick.
- `src/world.js` — `buildWorld(scene)`: wood table (`woodTexture()`), curved paper sweep, baseplate,
  tan tile path, brick trees, flowers, rocks, a small volcano with lava glow and smoke, `groundY(x, z)`,
  and `update(t)` (smoke, flowers that bob when the dino stomps nearby via `world.dinoX`).
- `src/film.js` — the story:
  - `stepInfo(t)` (stomp walk: leg angles, root x, hip drop, stomp shake), `poseA(t)` (walk + sneeze
    build-up), `rootB(t)` and `poseB(t)` (the wrong build: look, shrug, waddle).
  - `brickExtra()` (eye squash for blinks, pupil look, nostril flare, brow lift), `brickWorld()`.
  - `nudge(m, i, t)` — the stop-motion hand: seeded tiny offset and turn per brick per pose.
  - scatter, pre-computed at load from `rng(2026)`: `restFor()` finds a free landing spot,
    `scatterPose(it, t)` is a closed-form ballistic arc + two bounces + settle (gravity `G = 110`).
    `FORGOTTEN` is the one brick left behind; `strayPose()` makes it hop after the dino.
  - rebuild: bricks sorted by part and height, each gets `b.click` from `clickTime`; between scatter
    and click it hops along an arc and lands a hair high, then is pressed in.
  - `setTime(t)` writes each brick's matrix directly (`matrixAutoUpdate = false`).
  - contact shadow blob under the character, sneeze spray of clear round plates.
  - `shotCam(t)` smooth at 30 fps: framing follows the walk, push in on the sniffs, flinch on the
    sneeze, micro shake on each stomp. `draw()` moves the key and rim lights with the target, sets focus,
    and adds per-pose exposure flicker.
- `src/post.js` — `makePost(renderer, W, H)`: depth-of-field (strong, `K = 60`), bloom, grade, grain.
- `score.js` — code-made sound written by hand in that file (stomps, sniffs, sneeze, clatter, a click per
  brick, shrug, waddle).

## Helpers to reuse as-is

`brickGeo`, `plastic`, `COL`, `studioEnv`, `PLATE`, `track` and easing (kit.js); `region` and the
part/pivot/parent pattern (dino.js); `nudge`, `restFor`, `scatterPose`, `clickTime` (timeline.js);
`mesh`, `put`, `woodTexture`, `groundY` (world.js); `post.js` unchanged.

## Making a new character and scene

1. Design the character on stud graph paper: x forward, z across, y in plates. Keep the silhouette
   chunky; 8-16 studs long and 25-35 plates tall reads well.
2. Write it like `dino.js`: one `region()` call per layer per part, colours by column with `colorAt`.
   Mark eyes, pupils and other face bricks with a `tag` so they can blink and look.
3. Give each moving part a `PIVOT` and `PARENT_A`. The pose function multiplies parent matrix x
   (pivot offset) x rotation, like `poseA()`.
4. Size: at camera distance ~70 and fov 30 the dino is about a third of the frame height. Keep a new
   character at least that big in the key beats; frame tighter for the face.
5. Walk: copy `stepInfo()`; change `STEP_PLANTS` for the rhythm. Always land each step with a small
   stomp (camera micro-shake + body bob).
6. Break apart: keep the pre-computed scatter (`scatterPose`). Change `G`, heights and spin for drama.
   Send 2-4 bricks toward the lens (`NEAR`) — big blurry foreground bricks sell the scale.
7. Rebuild or transform: define `PARENT_B`/`HOME_B` for the new shape and let `clickTime` schedule it.
8. Set: reuse `buildWorld`; swap trees, flowers and the volcano for your props using `put(...)`.
   Keep the paper sweep behind and the wood table edge in front.
9. Use `nudge` on every brick that moves, never on bricks that rest on the ground.

Palette: classic toy brick colours from `COL` (bright green, yellow, red, blue, orange, white, tan).
Two main colours plus one accent on the character. Background stays warm and soft.

## Captions in this style

A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time.
- Short title (1–3 words): stud letters. Draw the word into a small canvas (about 5x7 cells per letter),
  read the pixels, and place one 1x1 plate per filled cell with `brickGeo('box', 1, 1, 1)` and
  `plastic(COL.yellow)` (or white or red) on a dark plate behind. Let the plates click in with a
  `clickTime`-style schedule and `nudge` on 2s. This is many bricks; keep it to short words.
- Full 6–8 word caption: a second 1080x1920 2D canvas stacked exactly on top of the WebGL canvas (the
  render tools screenshot the page, so both are captured), drawn after `post` so the strong depth of field
  cannot blur it. Style it as a brick tile sign: a rounded plate shape in a `COL` colour with a row of small
  stud circles along the top edge, a bold rounded sans in white or dark grey, a short soft shadow.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450, high contrast, off the eye.
- In and out on 2s: position from `TL.quant(t)` with a 1–2 px per-pose nudge; hop in with a click, hop
  out the same way. Each caption stays at least ~1.5 s (2–3 words a second). Keep caption times in
  `src/timeline.js`, draw them from `t` only, and write "toy bricks", never a brand.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound

The example's `score.js` makes `score.wav` with its own synth code and reads its beat times from
`src/timeline.js` (one click per brick from `clickTime`). For a new film, edit that `score.js`, or write a
`cues.json` and run `node tools/score.js cues.json out/score.wav`. `tools/score.js` knows only these cue
types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass), `steps` (soft, hard,
squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`, `rustle`, `rip`. Good fits
here: `tune` marimba, `steps` hard for plastic feet, `click` for every brick that snaps in (and each
caption), `thud` for a fall, `boing` for a shrug, `bed` room.

## What must stay true to the look

1. Real brick geometry: studs, small gaps between bricks, rounded edges (`brickGeo`).
2. Glossy clearcoat plastic with scratch roughness lit by the soft-box environment (`plastic`,
   `studioEnv`) — highlights on every stud.
3. Motion on 2s with per-brick `nudge` and per-pose light flicker.
4. Shallow depth of field and a tabletop scale (table edge, paper sweep).
5. Movement made of whole bricks: pieces pop, hop and click; nothing bends.

## Pitfalls

- Brick count: each brick is a mesh with a merged studded geometry; hundreds of bricks plus the scatter
  is fine, thousands is slow. Use `tile` (no studs) for hidden layers.
- Determinism: the scatter must be computed once at load from a fixed seed (`rng(2026)`), never
  simulated frame by frame. `placed` is filled in order, so keep the item order stable.
- Bricks sinking into the table or floating: rest height comes from the rotated bounding box in
  `restFor()`; if you add new kinds, check the lowest corner.
- Shadow acne on the baseplate studs: keep `bias -0.0004`, `normalBias 0.02`.
- Too much blur: `K = 60` is strong. A character far from the focus point turns to mush at 360 px.
  Keep `fpt` on the face.
- The rebuilt or broken shape can read as a random pile at thumbnail size. Give it a clear silhouette
  and one recognisable part (the eye) on top.

## Review checklist (360 px and full-size sheets)

- 360 px: the character reads as a creature (eye visible) in every key beat; the broken pile reads as
  "it fell apart", the rebuild as "wrong".
- Full size: studs and seams visible, highlights on the clearcoat, no plastic that looks like clay.
- Bricks step on 2s and jitter slightly; resting bricks stay still.
- No bricks intersecting each other or the ground after landing.
- Focus is on the face; foreground bricks are soft, not sharp.
- Top 430 px is calm backdrop; action inside y 450-1450.
- The word for the bricks in any text is generic ("toy bricks"), never a brand.
