# X-ray scan — build guide

## What it looks like
Glowing see-through outlines on a near-black blue background. Each body part is a faint volume that gets
brighter at its edge, with a crisp hot outline. A vertical scan bar sweeps across and reveals moving machine
parts inside (gears, springs, bellows). Grid, ruler ticks, a breathing trace and a round magnifier inset make it
feel like a scanner screen. Bloom, scan lines and grain on top.

Suits: "what is really inside" stories — a hidden machine, a tiny operator inside a head, a secret in a bag,
how something works. Good for animals and objects with a clear silhouette. Weak for faces and emotion.

## Engine and structure
Canvas 2D with additive blending (`'lighter'`) and cheap blur for bloom. Example: `<skill>/examples/xray/`.

- `src/core.js` — maths, easing, `track(t, keys)` keyframes, `bump`, `rampInt`, colours `COL`, canvases,
  the glow drawing (`shell`, `gline`, `gfill`, `dot`), gears (`gearPath`, `gearShape`, `meshAngle`, `drawGear`),
  `springPath`, `capsule`, `ribbon`, `bezPts`, `along`, and static textures `BG`, `VIG` (vignette + scan lines),
  `GRAIN` (4 grain tiles from `rng(777 + k*31)`).
- `src/cat.js` — the timing table `T` (all beat times in one object), `catPose(t)` (returns pose `P` with body
  frame helpers `P.BW(u,v)` and `P.BWp(px,py)`, head frame `P.HW`, legs, tail), `drawCatShell`, `legShell`,
  `face`, `bodyGears`, `drawCatMech`, `pipePaths`, `legMech`, `drawBowl`.
- `src/room.js` — the tiny control room inside the head: `mousePose`, `drawMouse`, levers (`leverU`, `leverAng`,
  `bigAng`), `drawRoom`, `drawRoomInHead`, `roomToWorld`.
- `src/film.js` — camera (`camera(t, P)`, `camLerp` with log zoom, `applyCam`, `toScreen`), `drawGrid`,
  `drawUI`, `drawReticle`, scan bar (`scanWorldX`, `drawScanBar`, `drawIdleLine`), `drawFloor`, `drawSleepZ`,
  inset (`insetGeom`, `drawInset`, `drawLeader`), `BANDMASK`, `frame(t)`.
- `score.js` — makes `score.wav`.

Layers in `frame(t)`: `X` final canvas gets `BG` + grid + UI. `S` = light layer (additive): floor, cat shell,
bowl. `M` = mechanism layer: drawn fully, then masked with a gradient `destination-in` left of the bar so only
scanned parts show; copied into `S` (plus a brighter copy just behind the bar). Then scan bar, reticle, inset.
`BANDMASK` dims anything in the top and bottom bands. Bloom: `S` drawn down to `B1` (1/4 size, blur 3) and `B2`
(1/8, blur 4), added back. Then `VIG` and a grain tile picked by frame index `fi % 4`.

Beats (from `T`): 0–1.35 sleeping wide | 1.35–3.05 scan sweep reveals gears | 3.15–3.72 push into the head |
3.84–6.5 mouse wakes and pulls levers | 6.5–7.8 cat stands and stretches | 7.8–9.05 walks to the bowl.
No "on 2s"; all at 30 fps. Gear angle `P.A` uses `rampInt` so gears speed up but stay a pure function of t.

## Helpers to reuse as-is
- `shell(g, path, col, a, rim, o)` — the X-ray volume: faint fill, inner rim glow by stacked strokes inside a
  clip, hot outline. `o.fill`, `o.small`, `o.lw` tune it. This one function is most of the look.
- `gline(g, path, col, w, a)` — 3-pass glowing line for inner parts. `dot(g, x, y, r, col, a)` — glow point.
- `drawGear(g, x, y, teeth, r, angle, col, a, spokes)` + `meshAngle(a1, n1, n2, th)` — real meshing gears.
- `springPath(ax, ay, bx, by, coils, width)` — coil spring between two points.
- `capsule(x1,y1,x2,y2,r1,r2)` — tapered limb. `ribbon(pts, w0, w1)` — tapered tail.
- `track(t, [[t, value, ease], ...])` — keyframes with named easing (`io`, `out`, `in`, `back`, `el`, `lin`).
- `bump(t, a, b, c, d)` — rise a→b, fall c→d. `rampInt(t, a, b)` — integral of a ramp (for speeding-up spins).
- `camLerp(a, b, u)` — camera move with even feel across zoom changes. `applyCam(g, cam)`.
- `LW` global — set `LW = zoom ** -0.8` before drawing so lines do not blow out in close-ups.

## New character and new scene
1. Copy the folder. Keep `core.js` and most of `film.js` (background, UI, bar, bloom, grain).
2. Pick a subject with a strong outline (dog, fish, robot, suitcase, car). Write `<thing>Pose(t)` like
   `catPose`: one body frame (centre, length, height, angle) and a `BW(u, v)` helper so inner parts ride the body.
3. Build the shell from 3–6 closed paths (`smoothP`, `capsule`, `ribbon`), each drawn with `shell(...)` in amber
   (`COL.amber`). Far limbs at lower alpha. Clip the body so the head is not double-drawn (see `drawCatShell`).
4. Inner machine: list 4–6 gears with `meshAngle` chained from one driver (`bodyGears`), one spring, one pumping
   part. Use cyan/green/blue (`COL.cyan`, `COL.green`, `COL.blue`) inside, amber outside. Contrast matters.
5. The surprise lives in the inset: copy `drawInset` and replace `drawRoomInHead` with your hidden scene.
6. Size: the subject must be at least ~30% of frame height in key beats. The example's wide shots (zoom ~1.0)
   give only ~15–18%; set the wide zoom to 1.4–1.6 or make the body bigger. Make the inset radius 220+ px.
7. Times: put every beat time in one `T` object and drive camera, pose and UI from it.
8. Palette: background `#03060d`–`#081629`; outer shell amber; inner parts cyan/green/blue; one red/pink accent
   for alarms. Nothing else.

## Captions in this style
A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption is a scanner readout.
- Look: a bold monospace or bold sans in `COL.cyan` or `COL.white`, with a soft glow (draw it once on a
  blurred or `'lighter'` pass, then sharp on top, like `gline` does for lines). Frame it with thin corner
  brackets like `drawReticle` and an optional small label line (`SCAN 02`) in the same colours.
- Draw on the final canvas `X` after `BANDMASK`, bloom and grain, so the words stay sharp and are not
  dimmed. The dark background already gives high contrast.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450. Keep it away from the inset
  and the subject's head; above the subject (y 450–650) or below it is usual.
- In and out: type the line on at about 20–25 characters a second, or let the scan bar reveal it as it
  passes (`scanWorldX`). Exit with a 2–3 frame flicker off. Each caption stays at least ~1.5 s
  (2–3 words a second).
- Put caption times in the `T` object with the other beats and draw them from `t` only.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound
The example's `score.js` makes `score.wav` with its own synth code (hum, purr, whine, beeps, clunks).
Its times are written at the top of the file and match `T` in `src/cat.js`; change both together. For a
new film, edit that `score.js`, or write a `cues.json` and run `node tools/score.js cues.json out/score.wav`.
`tools/score.js` knows only these cue types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck,
marimba, bell, bass), `steps` (soft, hard, squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`,
`click`, `slide`, `rustle`, `rip`. Good fits here: `bed` hum, `riser` under the scan sweep, `click` for
typed caption letters and gear ticks, `tune` bell for short beeps, `boing` for a spring, `chime` at the end.

## What must stay true
1. `shell()` volumes: faint core, bright rim, hot thin outline, all additive.
2. Inner parts hidden until the scan bar passes (`M` layer + `destination-in` gradient mask).
3. Bloom (two small blurred copies added back) + scan lines (`VIG`) + grain.
4. Scanner screen dressing: grid that moves with the camera, corner brackets, rulers, a trace.
5. Moving mechanics (meshing gears, a spring) that follow the body.

## Pitfalls
- Additive layers saturate: many overlapping `shell` calls turn white. Lower alpha `a` for far parts.
- When the camera zooms, set `LW` (see `catLW` in `frame`) or rims get fat and bloom washes out the close-up.
  Bloom strength already drops with zoom (`bk`).
- `ctx.filter = 'blur(...)'` must be reset to `'none'` after use; a leaked filter blurs everything later.
- Mask order: draw the mechanism fully first, then mask; masking first hides nothing.
- `BANDMASK` dims top and bottom on the light layer only; UI drawn on `X` (rulers, bars) still shows there,
  so keep UI inside y 450–1450.
- Dark frames: the render tool warns on dark frames. Most of this style is dark; keep the subject bright and big.
- Thin lines (1 px) shimmer in the encode; keep inner lines >= 1.4 px.

## Review checklist
- 360 px sheet: can you see what the subject is in each frame? Is the inside surprise (the inset) readable?
- Is the scan reveal visible as a clear edge (bar + brighter fresh parts)?
- Full-size: gears mesh (teeth do not pass through each other), springs attach to the right points, no white
  blow-out, no hard banding in the bloom.
- No frame is mostly empty black; the subject is at least ~30% of height in key beats.
- Top 430 px and bottom 420 px: only faint grid and a little glow.
