# Collage / mixed media — build guide

Example: `<skill>/examples/collage/` (4 s segment: a paper plane crosses a torn-paper city).

## What it looks like

A board of pasted paper: torn magazine pieces with white fibre rims, halftone "photo" dots in two
colours, newsprint columns, graph paper, kraft paper, stripes, polka dots, tape strips, postage stamps,
rubber stamps and wax crayon scribbles. Every piece drops a small soft shadow. Pieces are re-placed at
10 poses a second (each held 3 frames) with a little jitter, so it feels hand-animated.

Suits: punchy explainers, list videos, news-style or "history in 30 seconds" stories, music and mood
pieces, city and travel, anything that mixes "real-looking" cut-outs (eyes, hands, objects) with
graphic shapes. Characters work best as cut-out puppets with a few big parts.

## Engine and how the example is built

Plain canvas 2D, no libraries. Two classic scripts share globals (load order matters).

- `film.html` — one 1080x1920 canvas, loads `src/core.js` then `src/film.js`.
- `src/core.js` — the kit:
  - maths: `clamp lerp inv smooth eOut eBack h2 (hash) n1 (1D noise) rng(seed)`, `mk(w, h)` (offscreen
    canvas), `pathOf(points)`, palette `COL`, the main context `V`.
  - texture painters (each paints the rect 0..w, 0..h of a context): `texHalf` (duotone halftone photo:
    gradient + dots whose size follows a blotchy field; options `pitch`, `ang`, `field`), `texNews`
    (newsprint columns, headlines, tiny halftone photos), `texKraft`, `texGraph`, `texStripe`,
    `texSolid`, `texDots`, `speckle`, and `windows()` (pasted paper windows).
  - edges: `roughen(P, seed, amp)` (torn edge), `insetPoly()` (the white fibre rim inside the tear).
  - pieces: `makePiece(poly, w, h, paint, { torn, seed, amp, rim, margin })` paints a piece once into its
    own canvas; `pathPiece(path, w, h, paint, margin)` does the same for a Path2D with a white cut
    margin (scissor-cut look). `put(P, x, y, { ax, ay, rot, sx, sy, lift, shadow })` draws a piece onto
    `V` with a drop shadow; `lift` 0..1 makes the shadow bigger and softer (piece lifted off the board).
  - extras: `tape(x, y, len, rot, width, colour)`, `crayon(points, colour, width, seed)`.
  - finish: `FIN` (grain tile + vignette, built once) and `finish(n)` (overlay grain that shifts per
    pose, vignette).
- `src/film.js` — the segment:
  - `planeAt(t)`, `planeRot(t)`, `tAtX(x)` (when the plane passes a given x; used to trigger reactions).
  - printed things built once: `STAMP`, `RUBBER`, `stampOn`, `rubberOn`, `crayonX`.
  - buildings: `roofPoly()` and the `BLD` list. Each building has two faces `A` and `B` (painted once
    into `pA` and `pB`) and a reaction: `flip` (squash x through 0 and swap face), `peel` (lift from one
    edge), `swap` (hop and swap). `b.t0 = tAtX(...)` sets when it reacts.
  - other pieces: sky, graph strip, horizon, newspaper bit, ground strips, clouds (`cloudPoly`,
    `cloudPaint`), `SUN`, `EYE` + `IRIS`, `HAND`, `BIRD` + `WING`, `SCRAPS`, `PLANE`.
  - `BG` — the static board baked once into a canvas.
  - `frame(t)`: `n = floor(t * 10)` is the pose number, `ts = n / 10` the stepped time; `J(id, k, amp)`
    gives the seeded per-pose jitter. Draw order: board, crayon halo, sun (turns one notch per pose),
    back clouds on sticks, the eye that follows the plane, back row of buildings, tape, the cloud the
    plane pushes (spring), birds, the hand that grabs at the plane, front row, ground, scraps kicked up,
    the plane, `finish(n)`.
  - `window.DUR = 4`, `window.seek(t)` draws and resolves on the next animation frame.

On "10 fps": everything uses `ts`/`n` except the plane position, which uses the real `t` so the cut into
the next segment matched. In a stand-alone film you may step the hero too.

Randomness: `rng(seed)` for all painting, `h2(id, n)` for jitter. Nothing reads the clock.

## Helpers to reuse as-is

All of `core.js`: `texHalf`, `texNews`, `texKraft`, `texGraph`, `texStripe`, `texSolid`, `texDots`,
`windows`, `roughen`, `insetPoly`, `makePiece`, `pathPiece`, `put`, `tape`, `crayon`, `finish`.
From `film.js`: `STAMP`/`stampOn`, `RUBBER`/`rubberOn`, `crayonX`, `cloudPoly`, the `drawB` reaction
code (flip / peel / swap), the `J()` jitter pattern, `stick()` (a cut-out on a wooden stick).

## Making a full 10-15 s story film from it

The example is a 4 s fly-through with no real character. To make a story film:
1. Set `window.DUR = 12` (or your length) and change the clamp in `window.seek` to `clamp(+t, 0, DUR - 1e-4)`.
2. Delete the plane-path rules (`planeAt` exact ends). Write your beats as named times at the top of
   `film.js` (set-up 0-2 s, build, surprise, held end pose) and drive reactions from them instead of
   `tAtX`.
3. Add a character as a cut-out puppet: body, head, two arms, two legs, each a `makePiece` or
   `pathPiece` with a halftone or solid paint. Draw it with `put(part, x, y, { ax, ay, rot })` where
   (ax, ay) is the joint. Swap whole pieces for expressions (eyes open / closed, mouth shapes) — that is
   how real collage animation works.
4. Size: the hero should be 600+ px tall in key beats (~30% of the frame). Use a "photo" face (halftone
   eye like `EYE`/`IRIS`) for a strong read at 360 px.
5. Add scene changes by swapping boards (`BG`) with a paper-tear wipe: a big torn `makePiece` that slides
   across.
6. Sound: none in the example. Write a `cues.json` (see "Sound" below).

## Designing a new scene

1. Choose a limited palette from `COL` (4-5 loud colours + cream, kraft, black).
2. Block the frame: big background sheets (sky, horizon, ground) as torn pieces baked into `BG`.
3. Mid layer: 6-10 shapes each with a different texture (halftone, newsprint, graph, stripe, dots). Mix
   torn edges and scissor-cut edges.
4. Add 3-5 "found" objects (eye, hand, bird, stamp) and stick or tape them on.
5. Leave the top 430 px as one calm sheet; keep busy textures in y 450-1450.

## Captions in this style

A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption is a ransom-note line of torn paper strips.
- One strip per word or per 2–3 words, each a `makePiece` (torn) or `pathPiece` (scissor cut) painted with
  a different paper: `texSolid` in a loud `COL` colour, `texKraft`, `texNews` with a plain patch, white.
  Inside the paint function fill the letters with a bold system sans (vary weight and case a little per
  strip), dark on light or white on a loud colour, for high contrast. Build all strips once at load.
- Place them with `put(strip, x, y, { rot, lift })`, a small different turn per strip, and hold them with
  `tape(...)`. Jitter them per pose with `J(id, n, amp)` like every other piece.
- Size and place: letters 64–80 px, at most two lines, inside x 90–990, y 450–1450. Keep strips off the
  hero; the calm sheet just under the top band is a good spot.
- In and out at 10 poses a second (`n`): peel each strip on (lift 1 → 0 over 2–3 poses, one strip after
  another), hold, then peel off or tear away. Each caption stays at least ~1.5 s (2–3 words a second).
- Keep a caption list next to the beat times and draw it from `t` (through `n`) only.
- The "no real words" rule in Pitfalls is for background texture only. Captions must spell the real words.

## Sound

The example has no sound of its own and no `score.js`. Write a `cues.json` and run
`node tools/score.js cues.json out/score.wav` (see the sample `cues.json` in the project). `tools/score.js`
knows only these cue types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass),
`steps` (soft, hard, squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`,
`rustle`, `rip`. Good fits here: `rustle` on pose changes and each strip that peels on, `rip` for tape and
paper tears, `pop` for pieces that land, `click` for stamps, `tune` marimba as a light theme. For a music
bed made in code, reuse `<skill>/examples/music/score.js` (change tempo, chords, tune and length at the top).

## What must stay true to the look

1. Many paper types in one frame: halftone dots, newsprint, kraft, graph (`tex*`).
2. Torn edges with white fibre rims (`roughen` + `insetPoly`) next to clean scissor cuts.
3. Drop shadows that grow when a piece lifts (`put(..., { lift })`).
4. 10 fps posing with seeded jitter (`J`), pieces swapped rather than morphed.
5. Tape, stamps and crayon on top; grain and vignette from `finish`.

## Pitfalls

- Load time: every `makePiece` paints textures pixel by pixel at load. Many large pieces make the first
  frame slow; the per-frame cost is mostly `drawImage` with shadows, which is cheap.
- Canvas shadows (`shadowBlur`) on hundreds of draws per frame add up; bake static groups into `BG`.
- State leaks: every function must `save()`/`restore()`; a leftover `shadowColor` or `globalAlpha`
  changes every later draw. `frame()` resets the transform and modes at the start — keep that.
- The look can turn into noise: too many textures at the same size. Keep one big calm sheet behind and
  vary scale.
- Background text: `texNews` draws fake lines, not words. Keep background newsprint, stamps and scraps
  free of real words and logos, so fake print never spells a word or brand by accident. This rule is for
  background texture only; it does not mean "no captions" (see "Captions in this style").
- The jitter must use `n` (the pose), not `t`, or it shimmers every frame.

## Review checklist (360 px and full-size sheets)

- 360 px: the hero (character or plane) stands out from the busy board; it has the strongest contrast.
- Full size: torn rims and halftone dots crisp, not blurry; shadows under every piece.
- Pieces hold for 3 frames and jump between poses; nothing slides smoothly except what you chose.
- Top band calm; no background fake text big enough to look like real words (captions are separate).
- No piece is cut off by a missing `PAD` (shadows clipped at piece canvas edges).
