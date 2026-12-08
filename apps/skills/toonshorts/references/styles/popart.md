# Pop art / comic — build guide

## What it looks like
Flat loud colours, thick black outlines that are heavier on the lower-right side, halftone dots for shading,
starburst rays and speed lines behind big moments, tilted comic panels for close-ups, drawn sound words.
The colour is printed a few pixels off the black ink, and the whole page is multiplied by paper grain.

Suits: loud, fast gags with one big moment (a honk, a sneeze, a punch, a shout, an explosion of feeling),
street life, "one small person vs a big problem", reaction faces. Not good for quiet or sad stories.

## Engine and structure
Canvas 2D. No WebGL. Example: `<skill>/examples/popart/`.

- `src/core.js` — maths, easing, the two print plates, halftone, path helpers, paper texture.
  - Two off-screen canvases: `C` (colour plate) and `K` (black ink plate). The `G` object draws to both.
  - `PAL` palette, `INK` = the black.
  - `present(X, mx, my)` composites: colour plate, colour plate again shifted by (mx, my) (mis-print),
    ink plate on top, then `PAPER` multiplied over everything.
  - `PAPER` is made once at load from `rng(4242)`.
- `src/parts.js` — props and vehicles: `wheel`, `pax` (passenger in a window), `windowGlass`, `carHatch`,
  `carTaxi`, `carJeep`, `truck`, `bus`, `cow`, `rickshaw`, `driverSeated`, `headProfile`, `sunglasses`,
  `puff`, `drop`, `twinkle`, `parachute`, `hubcap`, `slipper`. `VEH` maps a type name to its draw function.
- `src/actors.js` — close-up rigs and comic effects: `face(o)` (big front face, many expression knobs),
  `hornHand(o)`, `LET` + `word(str, k, t)` (drawn letters, no font), `burst`, `rays`, `speedLines`,
  `BLD` + `building`, `skyCloud`, `street`.
- `src/film.js` — the time line and `frame(t)`.
- `score.js` — makes `score.wav` (10 s) from code, fixed seed.

Time line in `film.js` (top comment says it too):
0–2 s `wideIdle(t)` jam wide shot | 2–4 s `panel(...)` + `faceShot(t)` | 4–5 s second panel + `hornShot(t)` |
5–8 s `blast(t)` | 8–10 s `finale(t)`. `frame(t)` picks the shot by `t`, then calls `present(X, 3, 2)`.
`T_BLAST = 5` is the key beat. Each jam vehicle is a row in `JAM` with its fly-off target `to`, delay `d`,
duration `dur`, and `spin`; `flyState(it, t)` turns that into a curved path (quadratic bezier) as a pure function.

Randomness: `hash(n)` (sin hash) and `rng(seed)` only; nothing uses `Math.random`. The `burst` star outline
re-jitters 12 times a second (`Math.floor(t * 12)` as seed) — that is the only "boil". Motion is full 30 fps.

## Helpers to reuse as-is
- `G.begin()` — clear both plates, fill paper colour. Call first in `frame`.
- `G.shape(path, col, w, heavy)` — flat fill + ink outline; `heavy` pushes a second outline down-right (line weight).
- `G.fill(path, col)` — flat fill; it also erases the ink behind it so later shapes cover earlier lines.
- `G.stroke(path, w, col)`, `G.brush(pts, w, prof)` — tapered brush line (`prof` 0 thin-fat-thin, 1 fat-thin).
- `G.tone(path, col, pitch, frac)` — fill with a regular dot screen (`pat` cache).
- `G.dots(x0,y0,x1,y1,pitch,col,fn)` — halftone where dot size = `fn(x,y)` in 0..1. Use for shading and glows.
- `G.cloud(circles, col, w)` — puffy union with one outside outline.
- `G.at(x, y, rot, sx, sy, fn)` — transform both plates, run `fn`.
- `G.wash(col, a)` — tint the whole frame (used to darken behind a panel).
- Paths: `circ`, `ell`, `rect`, `rr`, `poly`, `roundPoly`, `smoothP` (closed spline), `ribbon`, `star`, `mirror`.
- `ik(sx,sy,tx,ty,l1,l2,bend)` — two-bone arm/leg, returns elbow and hand.
- Easing: `eOut`, `eIn`, `eInOut`, `eBack` (overshoot), `eElastic`, `smooth`, `inv`, `blinkAt(t, period, off)`.
- Effects: `rays(cx,cy,n,rot,col)`, `speedLines(cx,cy,n,rIn,rOut,seed)`, `burst(cx,cy,r,t)`, `twinkle`, `puff`, `drop`.
- `panel(quad, k, inside)` (in `film.js`) — tilted comic panel that pops in with `eBack`; draws `inside()` clipped.

## New character and new scene
1. Copy the whole folder to `<project>/`. Keep `core.js` unchanged.
2. Main character: copy `face(o)` for the close-up and `headProfile` + `driverSeated` for wide shots.
   Change the hair path, nose, moustache, shirt. Keep the knobs (`lid`, `brow`, `look`, `puff`, `mouth`)
   so acting stays easy. Shade skin with `G.dots(...)` inside a clip of the head, not with gradients.
3. Size: in the close-up panel the face fills most of the panel (panel is about 950 x 1000 px). In wide shots
   draw the hero at scale 1.6–2.1 (see `finale`, `s = 2.1`) so they are at least ~30% of frame height in key beats.
   The wide jam (`RICK.s = 0.85`) is too small for a key beat — use it only as set-up.
4. Scene: make the background from `sky`, `road`, `street` patterns: flat colour, one halftone gradient
   (`G.dots` with a `smooth` fall-off), a few outlined shapes. Keep y < 430 calm: plain sky + a few dots.
5. Props: copy one vehicle function from `parts.js` as a template. Build it from `roundPoly` + `G.shape`, add
   `windowGlass` with something inside, add `wheel`s. Put new types into `VEH`.
6. Beats: plan 4–5 shots like the example. Use a `panel` for the reaction face and one for the "button press".
   Big moment = `burst` + `rays` + `speedLines` + a white flash (`C.fillRect` with falling alpha) + camera shake.
7. Sound words: `LET` only has B, E, P, X (X is drawn as "!"). For a new word, add letter paths to `LET`
   (each in a 100 px high box) and their widths in `adv` inside `word`. Sound words are drawn letters, not
   a font. Captions are a different thing and may use a font (see "Captions in this style").
8. Palette: 6–8 loud flat colours from `PAL` (red, yellow, cyan, pink, orange, green, navy) on cream paper.
   No gradients. Shade with dots of a darker colour, never with black alpha.

## Captions in this style
A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. In
this style a caption is a comic caption box or a speech balloon.
- Box: a tilted rectangle from `rr(...)` drawn with `G.shape(path, PAL.yellow, w, true)` (cream or white also
  work), so it gets the thick ink line, the heavy lower-right edge and the colour offset from `present`.
  A balloon: `G.cloud(...)` or `smoothP` plus a small tail pointing at the speaker.
- Letters: a bold system sans in capitals, filled in `INK` on the ink plate `K` inside `G.at(...)`, so the
  mis-print and `PAPER` grain touch the words like everything else. For one short shout word, `word()` with
  new `LET` paths is still the best look.
- Size and place: 64–80 px capitals, at most two lines, inside x 90–990, y 450–1450, black on yellow or
  white for high contrast. Put the box above or below the face, never over it.
- In and out: the box slams in on a beat (`eBack` scale from about 1.4 to 1, 2–3 frames of shake, optional
  small `rays` behind it), holds, then snaps off on a cut. Each caption stays at least ~1.5 s (6–8 words
  read at 2–3 words a second). Keep a list `CAPS = [{ from, to, text }]` and draw it from `t` only.
- Any rule about avoiding readable text applies only to background signs and texture; it never means
  "no captions".

## Sound
The example's `score.js` makes `score.wav` with its own synth code (honks, horn, boom, tings). Its times
are written at the top of the file and match the beat times in `film.js`; change both together. For a new
film, edit that `score.js`, or write a `cues.json` and run `node tools/score.js cues.json out/score.wav`.
`tools/score.js` knows only these cue types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck,
marimba, bell, bass), `steps` (soft, hard, squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`,
`click`, `slide`, `rustle`, `rip`. Good fits here: `bed` city under the street, `riser` into the big beat,
`thud` + `whoosh` on it, `pop` on each caption slam, `boing` for a comic take, `tune` bass for the end.

## What must stay true
1. Two plates: colour fills on `C`, black ink on `K`, composited by `present` with the colour offset (mis-print).
2. Thick outlines with the heavier lower-right side (`G.shape(..., heavy)`).
3. Halftone dots for every shade and glow (`G.dots`, `G.tone`), never soft gradients.
4. Comic devices on the big beat: tilted `panel`, `rays`, `speedLines`, `burst`, drawn `word`.
5. Paper grain multiplied over everything (`PAPER`).

## Pitfalls
- Speed: `G.dots` loops over every dot in a rotated square; a full-frame field at pitch 16 is many thousands of
  arcs. Keep pitch >= 14 for big areas and clip the area. `PAPER` multiply is one full-frame draw (fine).
- `G.lw` scales line width; when you scale a character down, set `G.lw = 1 / Math.sqrt(s)` like `jamIdle`, or
  outlines get too thin to read at 360 px.
- Every `G.save()` needs a `G.restore()`; a missing one breaks every later frame of the same browser session.
- `seek` clamps to 9.9999. If you change `window.DUR`, change that clamp too.
- `G.fill` with `INK` goes to the ink plate only; to get black that covers lines, that is correct, but a
  colour fill after it will knock it out again. Draw order = layering.
- Empty frames: after the blast (6.5–7.6 s) the example has a wide empty road with a small hero. Push in closer.

## Review checklist
- 360 px sheet: is the hero's face readable in every key beat? Is the sound word readable? Does the big beat
  read as one shape (burst) and not noise?
- Full-size sheet: outlines closed, no white gaps between fill and line, halftone dots not banding,
  colour offset visible but small (3, 2 px).
- Top band y < 430 is plain sky; bottom y > 1500 is plain road or dots.
- No frame is mostly one flat colour with a tiny figure.
- The white flash lasts 3 frames or less.
