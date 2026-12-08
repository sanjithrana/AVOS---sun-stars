# The 17 styles

![The first 16 styles](../assets/styles-grid.jpg)

(The grid shows the first 16 styles; 3D roundfolk, the 17th, is not in the picture yet. Show the user a still
from `examples/roundfolk` instead: `node tools/still.js film.html 9.7 out/roundfolk.jpg 0.5` in that folder.)

Each style has a working example in `examples/<slug>/` and a build guide in `references/styles/<slug>.md`.
Start a film in a style with `scripts/new_project.sh <slug> <project dir>`.

For a narrated film, `examples/narrated/` shows how a film follows a voice: shot times and word-by-word captions
come from `voice.json` (made by `scripts/voice.py`) through `lib/timing.js`. The same two lines work in any style
that uses a 2D canvas; for three.js styles, draw the captions on a 2D canvas laid over the WebGL one.

The first 8 are full 10 s story films with their own code-made sound. The next 8 are 4 s segments from one
video where a paper plane flies through 8 worlds; to use one for a full film, follow the "make it a full
story film" part of its guide. The 17th, 3D roundfolk, is a full 12 s story film with sound from `cues.json`.

Speed is seconds per frame, measured with `tools/bench.js` on an Apple-silicon laptop with its GPU.
A 10 s film is 300 frames. Machines without a GPU (many Linux servers) can be several times slower,
most of all for the WebGL, three.js and shader styles.

Difficulty means how hard it is to make a NEW film in the style from the example: easy (change shapes
and timings), medium (new characters need care), hard (new characters need real modelling or posing work).

| Style | Slug | Looks like | Suits | Engine | Difficulty | s/frame | Pick this if |
|---|---|---|---|---|---|---|---|
| Pop art / comic | `popart` | Loud flat colours, thick black outlines, halftone dots, comic panels and starbursts | Loud gags with one big moment, street life, reaction faces | canvas 2D | medium | 0.90 | the story has one explosive beat and big reaction faces |
| Clay | `clay` | Soft modelling-clay blobs with fingerprints on a tabletop, shallow focus | Transformation gags, cute animals, food, "a giant hand fixes it" | ray-march shader (in three.js) | hard | 1.94 | you want the warmest handmade 3D look and the story fits on one tabletop |
| X-ray scan | `xray` | Glowing see-through outlines on near-black, moving gears inside, scan bar, bloom | "What is really inside", hidden machines, how things work | canvas 2D (additive + blur bloom) | hard | 1.00 | the surprise is hidden inside something |
| Paper cutout | `papercut` | Layered craft paper with real soft shadows between layers | Folk tales, street and market life, gentle magic, storybook explainers | three.js | medium | 0.56 | you want cosy handmade storytelling with jointed puppets |
| Pencil | `pencil` | Boiling graphite lines and hatching on a sketchbook page, plus one smooth "real" object | Quiet clever stories where the drawing knows it is a drawing | canvas 2D | medium-hard | 0.70 | a doodle interacts with a real object on the page |
| Miniature town | `minitown` | Toy 3D hill town from above, strong tilt-shift blur, many tiny moving things | Giant meets tiny world, city life, traffic, explainers about places and systems | three.js | hard | 1.18 | the spectacle is a whole busy world and a big intruder |
| Toy bricks | `bricks` | Generic glossy toy bricks with studs, stop-motion on 2s, tabletop focus | Build / break / rebuild gags, small creatures, vehicles, "wrong assembly" jokes | three.js | medium | 0.79 | the joke is things falling apart and snapping back together |
| Oil paint | `oilpaint` | Thick brush strokes with bristles and lit paint ridges on canvas weave | Transformations (grey to colour, dead to alive), calm nature moments | raw WebGL2 | hard | 0.66 | the story is one big change of mood or colour |
| Stick figure | `stick` | Clean black stick person, off-white flat room, one accent colour | Explainers, how-to and why, everyday office or home gags | canvas 2D | easy | 0.22 | clarity matters more than richness |
| Kinetic type | `type` | Huge bold words slam in on the beat, split, stretch and get shoved | Hooks, lists, quotes, punchlines, intros | canvas 2D (system font) | easy-medium | 0.17 | the message is words and rhythm, with no character |
| Old ink cartoon | `ink` | Wobbly dip-pen lines, muted flat colours, caricatures on 12 fps, aged film | Slapstick, grumpy characters, animals, park and street gags, nostalgia | canvas 2D | medium | 0.53 | it is a slapstick gag with a big reaction |
| Collage | `collage` | Torn paper, halftone photo dots, newsprint, tape and stamps, 10 fps | Punchy explainers, lists, history and news-style stories, travel | canvas 2D | easy | 0.70 | you want loud, graphic, fast-to-build explainers |
| Watercolour | `watercolour` | Soft bleeding washes, pooled pigment edges, granulation, loose ink lines | Calm, emotional, nature, poems, memories, "colour returns" reveals | canvas 2D | medium | 0.66 | the story is gentle and slow |
| ASCII terminal | `ascii` | The whole picture made of coloured monospace characters on a dark terminal | Tech and AI topics, coder humour, retro computing | canvas 2D (system monospace font) | medium | 0.65 | the topic is tech and the shapes are big and simple |
| Retro anime lo-fi | `lofi` | 90s anime night city, big moon, lit windows, rain, VHS grain | Late-night mood pieces, music loops, rain, cats, wistful small stories | canvas 2D | medium | 0.99 | you want a cosy night mood with one quiet character |
| Cel-shaded anime | `cel` | Clean ink outlines, flat fills with one hard shadow, big eyes, golden-hour clouds | Character moments, slice of life, reactions, school and city stories | canvas 2D (jointed rig) | hard | 0.26 | one expressive character carries the story |
| 3D roundfolk | `roundfolk` | Simple people with flat white sticker heads and dot eyes in a sunlit 3D world with soft ground shadows and focus blur | True stories, history and odd-but-real facts with people, small comedies with a boss, a problem and a pay-off | three.js (toon + ink outlines) | medium | 0.35 | the story is about people and their reactions, told as a true story |

A common weak spot in almost all examples: the hero is only 15-25% of the frame height in wide shots.
For a new film, frame the key beats closer (see `build-rules.md`, lessons learned).

---

## Pop art / comic (`popart`)

Signature techniques
- Two print plates, colour `C` and ink `K`, through the `G` object; `present()` prints the colour twice with a
  small offset, like off-register printing (`src/core.js`).
- Outlines heavier on the lower right: `G.shape(path, col, w, heavy)` (`src/core.js`).
- Halftone shading and glows with `G.dots(...)` and `G.tone` (`src/core.js`).
- Comic devices on the big beat: `panel()` (`src/film.js`), `rays`, `speedLines`, `burst`, and drawn
  lettering `word()` / `LET` (`src/actors.js`).
- Paper grain `PAPER` multiplied over everything.

Pitfalls
- `G.dots` over big areas is slow; keep the dot pitch at 14 px or more and clip the area.
- The drawn letters `LET` only cover the letters of the example word; a new word needs new letter paths.
  Keep `G.save` / `G.restore` balanced.
- The frame is mostly empty for about a second after the big beat; fill it.

## Clay (`clay`)

Signature techniques
- Characters are smooth-union ellipsoid blobs (`smin` with per-slot blend size) in `dChar()` (`src/shader.js`).
- Surface marks as bump: `fprint()` fingerprints, `clayH()`, `printRidge()`, `groove()`.
- On 2s with `TL.quant()`, plus a small "clay chatter" change per pose and a light flicker (`uFlick`).
- Fake subsurface and wrap lighting in `shadeClay()`.
- Depth of field from the depth stored in the alpha channel (`src/post.js`).

Pitfalls
- The slowest style (up to 130 march steps per pixel at 2x supersampling). Draft with `FILM_QUERY=ss=1`.
- Black or white NaN pixels if the guards are removed (`max(k, 1e-5)`, the `nrm()` fallback, the final NaN check).
- Every extra blob or prop costs time in every march step; shader compile time grows too.

## X-ray scan (`xray`)

Signature techniques
- `shell(g, path, col, a, rim)` see-through volumes: faint core, bright rim, hot outline, drawn additive (`src/core.js`).
- A mechanism layer revealed by the moving scan bar (a `destination-in` gradient mask) in `frame` (`src/film.js`).
- Meshing gears (`drawGear`, `meshAngle`) and springs (`springPath`); gear angles stay a pure function of t with `rampInt`.
- Bloom from blurred copies, scan lines and grain (`src/film.js`, `src/core.js`).
- Scanner UI: `drawGrid`, `drawUI`, the inset `drawInset`.

Pitfalls
- Additive layers blow out to white in close-ups; thin the lines when zoomed in.
- A `ctx.filter` that is not reset blurs everything after it.
- The inset detail is small; at 360 px the inner character is hard to read.

## Paper cutout (`papercut`)

Signature techniques
- `piece()` in `src/kit.js`: wobbly outline, extruded, each on its own depth layer (gaps exaggerated) so every
  layer casts a soft shadow.
- Code-made paper: `paperTextures()` / `paperMat()` (fibre map, bump, pale cut edge); `wobble()` for hand-cut edges.
- On 2s with the joint registry `J()` / `restAll()` / `jitterAll(k)` in `src/film.js`.
- A large shadow map with soft filtering, a warm key light and shallow focus (`src/post.js`).

Pitfalls
- Every piece is a mesh in the shadow pass; hundreds of pieces get slow. Geometry rebuilt per frame must be disposed.
- Pieces at the same depth flicker (z-fighting).
- Calm bands at the bottom can turn into empty areas.

## Pencil (`pencil`)

Signature techniques
- Every line goes through `stroke()` / `strokeW`: tapered, wobbly, with a faint second pass (`src/core.js`).
- Shading only with hatching: `hatch()` / `hatchW`.
- On 2s: `fi = floor(t * 15)`, and the line boil is seeded from it.
- `knock()` and `flush()` bite the paper grain out of the graphite (`src/core.js`).
- One smooth "real" prop (`drawEraser`, `src/paper.js`) against the drawn world.

Pitfalls
- A global seed counter means one new stroke changes the wobble of every later one; give key shapes fixed seeds.
- Hatching is the slow part.
- The example's bird is small and leaves through the top band.

## Miniature town (`minitown`)

Signature techniques
- Tilt-shift: a band of focus plus depth blur in `src/post.js`, with a focus point per shot in `shotCam()`.
- Instanced houses, trees, flowers and 150+ tiny people (`src/world.js`, `src/actors.js`).
- Shiny toy plastic materials and rounded boxes.
- A giant's shadow patched into every material (`src/util.js`).
- Motion as pure functions, for example `truckS(t)` integrates a speed profile exactly.

Pitfalls
- A heavy scene (instances, fur shells, big shadow map).
- The hero gets lost in wide shots at 360 px; the blur can hide the story.
- Never step a simulation per frame; integrate or pre-compute.

## Toy bricks (`bricks`)

Signature techniques
- `brickGeo()` in `src/kit.js`: real bricks with studs, seams and rounded edges.
- `plastic()` clearcoat with small scratches, lit by `studioEnv()` code-made soft boxes.
- `nudge()` per-brick hand jitter on 2s, plus a small exposure flicker per pose (stop-motion feel).
- A seeded, pre-computed scatter (`restFor()`, `scatterPose()`) and a click-back schedule (`clickTime()`).
- The character is data: `region()` parts with pivots and parents (`src/dino.js`).

Pitfalls
- A broken or rebuilt shape reads as a random pile at 360 px; keep a clear silhouette.
- Strong focus blur turns anything off the focus point to mush.
- The scatter must stay seeded and made at load; check bricks rest on the table and do not sink.

## Oil paint (`oilpaint`)

Signature techniques
- A brush-stroke fragment shader writes colour and paint height (`FS` in `src/gl.js`).
- The composite lights the height map from the top left and multiplies a canvas weave.
- Stroke lists (`Strokes.add`, `seg`, `dab`); characters built from `limb()` and `ball()` strokes that follow the form (`src/actors.js`).
- Birth times (`waveT`, `skyT`) make the repaint wave travel through the world (`src/world.js`).
- Strokes boil in thirds every 3 frames; the character moves on 2s.

Pitfalls
- Needs WebGL2; keep `gl.finish()` and `preserveDrawingBuffer`. Without a GPU it is slow.
- About 30,000 static strokes: build the world once, rebuild only the actors each frame. Strokes under 6 px become noise.
- A small character gets lost in a busy field.

## Stick figure (`stick`)

Signature techniques
- Even, thick round-capped lines with a round white head and a small `face(p)` (`src/film.js`).
- A flat palette `COL` with a single accent colour (`src/core.js`).
- Explainer marks for every action (`marks()`, `marksScreen()`).
- `track()` keyframes and `ik()` poses with anticipation and overshoot.
- The room is drawn 1.45x so the figure is 35-40% of the frame height.

Pitfalls
- Mixing room and screen coordinates puts things in the wrong place.
- The plain look shows empty areas fast.
- The plane path and the `seek` clamp are tied to 4 s.

## Kinetic type (`type`)

Signature techniques
- Per-letter sprites with hard shadows: `sprite()`, `lineOf()`, `fitPx()`.
- Spring slams on the beat list `SLAMS`: `spring()`, `slamScale()`, `slamShake()`.
- Words act like objects: split in `whoosh()`, rubber-band stretch in `fly()`, bend and shove in `go()`.
- A busy low-contrast background: ghost rows of words, beat rings, confetti.

Pitfalls
- The system font differs per machine, so the look shifts. Never load a web font.
- Overlapping words read as clutter at 360 px.
- Several timings are hard-wired to 4 s.

## Old ink cartoon (`ink`)

Signature techniques
- Dip pen `pen()` that swells with the nib angle and tapers; `edges()` overshoots corners (`src/core.js`).
- `shape()` and `crescent()`: flat fill with a hard shadow.
- Acting on 12 fps (`tc = floor(t * 12) / 12`) with the line wobble re-seeded each drawing; the background is drawn once.
- `present(t)`: off-register colour, paper, grain, flicker, scratches, dust, vignette, film-gate corners.

Pitfalls
- `present` and `seek` assume 4 s; change both for a longer film.
- The vignette and gate mask darken the corners; keep key action away from them.
- The bottom third of the example is an empty lawn.

## Collage (`collage`)

Signature techniques
- Code-made paper painters: `texHalf`, `texNews`, `texKraft`, `texGraph`, `texStripe`, `texDots` (`src/core.js`).
- Torn edges with a white fibre rim: `roughen()` + `insetPoly()` in `makePiece()`.
- Drop shadows that grow when a piece lifts: `put(..., {lift})`.
- 10 fps posing (`n = floor(t * 10)`) with seeded jitter, and pieces that flip, peel and swap.
- `tape()`, stamps, `crayon()`, and `finish()` for grain and vignette.

Pitfalls
- The example has no character; a story needs one added.
- Canvas shadow and alpha settings leak if `save` / `restore` is skipped. Jitter must use the 10 fps step, not t.
- Texture noise everywhere can flatten the picture; keep one clear focal piece.

## Watercolour (`watercolour`)

Signature techniques
- `wash()` in `src/core.js`: stacked, deformed layers with dark pooled edges, granulation, dry brush and glazing.
- `lift()` and `bloom()` for paper whites and back-runs; `ink()` for loose broken pen lines.
- The scene is painted twice (`paint(pal, warm)`), and a wet-front mask (`buildMask(t)`) reveals the second one.
- Paper texture `PAPER` multiplied last.

Pitfalls
- Slow load (two full paintings plus per-pixel masks); never call `wash` per frame.
- Too many layers turn to mud.
- A pale character vanishes on pale washes without a shadow wash behind it.

## ASCII terminal (`ascii`)

Signature techniques
- Everything goes through `put(c, r, ch, rgb)` on a 45x54 grid of 24x36 px cells.
- Brightness picks a character from a ramp (`RAMP`, `rampCh`) using field functions such as `skyCell`, `seaCell`.
- Vector shapes sampled into characters (`inPoly`, `shipSample`).
- Glow from blurred additive copies, plus scan lines and vignette.
- Terminal framing (`chrome(t)`) and a typing prompt line.

Pitfalls
- The monospace font and some glyphs differ by machine.
- The two full-frame blurs are the main cost. Detail smaller than one cell disappears; cell-snapped motion can look jumpy.
- The example fills the top band (title bar, stars); move that into the safe area or keep it calm.

## Retro anime lo-fi (`lofi`)

Signature techniques
- Painted wobbly shapes and dry brush: `wobPath()`, `gouache()` (`src/core.js`).
- A silhouette character with a moon rim light (`drawCat()` draws the shape twice, offset).
- Lit windows (`WINS`, `drawWindows`) and abstract neon (`glyph`, `neon`, `flick`).
- `post()` VHS finish: bloom, colour smear, lifted blacks, grain, scan lines, tape wobble at the bottom.
- Layer parallax and rain and steam that always move.

Pitfalls
- `post()` is the main cost per frame; do not add more full-frame filters.
- Neon glyphs can read as letters by accident; check none spells a word or a brand.
- A silhouette needs a light area behind the head.

## Cel-shaded anime (`cel`)

Signature techniques
- `part()`: ink outline, heavier on the lower right, plus a flat fill (`src/core.js`).
- One hard shadow step via `crescent()` / `tone()`; tapered `pen()` lines.
- Layered eyes and swapped mouths (`eye()`, `mouth()` in `src/girl.js`).
- The character on 2s (`q15()`) while effects stay smooth; wind waves on hair, ribbon and skirt.
- Flat-toned `cumulus()` clouds, `lensGlow()`, speed lines and a burst on the key beat.

Pitfalls
- Posing is the real cost: many keyframe tracks per gesture.
- The example's feet sit in the bottom band hidden by captions; frame the character higher.
- Seams from draw order; keep flash frames short.

## 3D roundfolk (`roundfolk`)

Signature techniques
- Sticker heads: an unlit white head with a thick ink hull and the face painted on a canvas, projected toward
  the camera (`stickerHead()` and `faceTo` in `src/folk.js`).
- Faces by name (`EXPRESSIONS`: dot eyes, thick brows, one small mouth) with automatic blinks and eye darts;
  poses by name (`POSES`), all through `act(f, {...}, t)`.
- A lit world: soft 4-band `toon()` material, a 4096 sun shadow map, hemisphere fill, fog, and
  `outline(scene)` ink lines of constant pixel width on every solid mesh (`src/util.js`).
- Emotion pops over heads on a 2D overlay (`src/pops.js`), and a drifting camera in every shot.

Pitfalls
- The 9:16 frame is narrow: two heads overlap easily in a two-shot. Spread people in x, not in depth.
- Meshes added after `outline(scene)` get no ink line.
- A person seen from behind shows no face; turn them toward the camera on beats that need the face.
