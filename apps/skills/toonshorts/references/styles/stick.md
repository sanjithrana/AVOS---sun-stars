# Flat stick-figure explainer — build guide

## What it looks like
A clean black stick person (round white head, simple face, thick round-capped limbs) in a flat off-white room
drawn with even black lines. One accent colour (orange) for props and "explainer marks": ticks, sparkles,
motion arcs, a dashed flight path, speed lines. No texture, no gradients. Smooth 30 fps motion.

Suits: explainers, "how to" and "why" stories, everyday office/home gags, step-by-step lessons, money and
habit topics. Very readable on a phone. Weak where mood or rich atmosphere matters.

## Engine and structure
Canvas 2D. Example: `<skill>/examples/stick/` (a 4 s segment).

- `src/core.js` — maths, easing (`eOut`, `eIn`, `eInOut`, `eBack`), `hash`, `blinkAt`, palette `COL`,
  `track(keys, t)` keyframes (values can be numbers or arrays, optional ease per key), `ik(...)` two-bone IK,
  the room scale (`S = 1.45`, `TX`, `TY`, `toScreen`, `toRoom`), the plane path (`planeAt`, `planeState`,
  `T_REL = 1.6`, `T_END = 4`), and path helpers `rrect`, `line`, `curve`, `disc`, `ring`, `shape`, `poly`.
- `src/film.js` — proportions (`LW = 11`, `HEAD_R = 62`, `TORSO`, `UARM`, `LARM`, `THIGH`, `SHIN`),
  `pose(t)`, `room(t, pl)` (wall, floor, rug, lamp, window, shelf), `failedPlane`, `floorJunk`, `crumple`,
  `deskBack`, `flyingSheet`, `drawPlane`, `face(p)`, `person(p, t)`, `throwArm(p, t)`, `marks` (in room
  coords), `marksScreen` (in screen coords), `star4`, `frame(t)`.

Two coordinate systems: the room is designed in "room" units and drawn 1.45x bigger
(`X.setTransform(S, 0, 0, S, TX, TY)`), so the figure is large. The flying plane is in screen pixels so it can
hit exact screen points. `toScreen`/`toRoom` convert.

Time line (top comment of `film.js`): 0–0.6 fold last crease | 0.6–1.6 lift, admire, wind-up | 1.6 release |
1.6–2.4 follow-through | 2.4–4 shade eyes and watch. All acting is `track` keys in `pose(t)`; the throwing hand
uses a polar path around the shoulder so the swing arcs over the head.

No randomness except `hash`. No "on 2s" — this style moves smoothly. Debug helpers on `window`:
`planePos(t)`, `headGap()` (closest plane-to-head distance), `handAt(t)`.

## Helpers to reuse as-is
- `track([[t, value], [t, value, ease]...], t)` — the main animation tool.
- `ik(sx, sy, tx, ty, l1, l2, bend)` — returns elbow/knee `{ex, ey}` and reached point `{hx, hy}`.
- `line(X, pts, w, col)`, `curve(X, pts, w, col)`, `disc`, `ring(X, x, y, r, w, col, fill)`,
  `shape(X, path, fill, w, col)`, `rrect`, `poly`.
- `blinkAt(t, period, offset)` — 0..1 blink pulse.
- `person(p, t)`, `face(p)`, `throwArm(p, t)` — copy as the base rig; `face` has `look`, `brow`, `mouth`
  ('tongue', 'smile', 'grit', 'oh', grin), `squint`, `blink`.
- `star4(x, y, r, col)` — four-point sparkle.

## New character and new scene
1. Copy the folder. Keep `core.js`.
2. Character: keep the rig (hip, lean, neck, head, two IK arms, two IK legs). Change identity with one or two
   props only: hair tuft shape, glasses, a cap, a tie in the accent colour. Keep `LW` 10–12 and `HEAD_R` 55–70.
3. Size: with `S = 1.45` the figure is about 35–40% of frame height. Keep that. Do not shrink the room scale.
4. Acting: write `pose(t)` as `track` keys for hip, lean, head tilt, each hand and foot. Add anticipation (pull
   back before a throw), overshoot (`eOut`, `eBack`) and a settle. Always add a small idle bob (`Math.sin(t*7)*2`).
5. Scene: one room or place with 3–5 simple props drawn with `shape` (fill + 6–7 px black line). Use the accent
   colour on 2–3 things only. Add one thing that reacts (lamp swing, paper blown off, window clouds).
6. Explainer marks: for every action add a mark — ticks for effort, a sparkle for "done", arcs for wind-up, a
   smear for a fast swing, a dashed path for flight, a dotted eyeline for "looking at". Copy `marks`/`marksScreen`.
7. Palette: `COL.bg` off-white, `COL.ink` near-black, one accent (`acc`, `accL`, `accD`), greys for far things.
   Change the accent per series if you like, but keep only one.

## Make it a full 10–15 s story film
The example is a 4 s plane throw. For a real story:
- Set `window.DUR = 12` (or your length) and change the `seek` clamp `clamp(+t, 0, 4)` to the new length.
- `T_END = 4` and `planeAt` are tied to 4 s; replace them with your own prop paths.
- Lay out beats: 0–2 set-up (who, where, the problem), 2–7 build (2–3 tries that fail, each with a mark),
  7–10 surprise, 10–12 held end pose with a small loop.
- Add cuts by switching `S`, `TX`, `TY` per beat (close-up = bigger `S`), or ease them with `track` for a push-in.
- Add sound with a `cues.json` (see "Sound" below).

## Captions in this style
A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption is plain explainer text that matches the clean lines.
- Look: a bold system sans in `COL.ink` on the off-white background, with the key word in the accent
  colour or underlined with `line(X, pts, 7, COL.acc)`. If the area behind is busy, put it on a rounded
  card: `shape(X, rrect(...), COL.bg, 7)`.
- Draw it in screen pixels: reset the transform (`X.setTransform(1, 0, 0, 1, 0, 0)`) before drawing, like
  `marksScreen`, so the room scale `S` does not resize it.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450, dark on light for high
  contrast. Above the figure's head (y 450–650) is the usual spot; never over the face.
- In and out: smooth 30 fps like the rest. Slide up 30 px and pop in with `eBack` over about 0.25 s, add a
  small `star4` sparkle when it lands, fade out over 0.2 s. Each caption stays at least ~1.5 s
  (2–3 words a second).
- Keep a caption list next to the beats and draw it from `t` only, with `track` or easing on `t`.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound
The example has no sound of its own and no `score.js`. Write a `cues.json` and run
`node tools/score.js cues.json out/score.wav` (see the sample `cues.json` in the project). `tools/score.js`
knows only these cue types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass),
`steps` (soft, hard, squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`,
`rustle`, `rip`. Good fits here: `pop` for each caption and sparkle, `whoosh` for a throw or swing,
`click` for ticks, `boing` for a fail, `chime` for "done", `tune` pluck as a light theme. For a music
bed made in code, reuse `<skill>/examples/music/score.js` (change tempo, chords, tune and length at the top).

## What must stay true
1. Uniform thick round-capped black lines; round white head with a tiny expressive face.
2. Flat off-white background, one accent colour, no texture or gradients.
3. Explainer marks on every action.
4. Clear poses with anticipation and overshoot; big readable silhouettes.

## Pitfalls
- `track` with array values needs arrays of the same length on every key.
- IK snaps if the target is farther than `l1 + l2` (it clamps) — the arm goes straight; keep targets reachable.
- Mixed coordinate systems: something drawn in room units after `X.setTransform(1, 0, 0, 1, 0, 0)` lands in the
  wrong place. Reset the transform deliberately in `frame` like the example.
- The look is plain, so empty areas show fast. Fill the safe area with props, but keep the top 430 px simple
  (the example's lamp cord and shelf sit there; keep it that light).
- The last 1.5 s of the example is just watching; in a longer film every beat needs a visible change.

## Review checklist
- 360 px: face expression readable? Pose readable as a silhouette? Accent props easy to spot?
- Full size: line widths equal, no gaps at joints, hands and feet attach, marks not covering the face.
- Each beat has one clear action and one mark.
- Top 430 px and bottom 420 px calm. The pictures alone tell the story; captions add the fact.
