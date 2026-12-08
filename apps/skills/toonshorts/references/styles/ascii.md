# ASCII / terminal art — build guide

## What it looks like
The whole picture is a grid of coloured monospace characters on a dark terminal window. Brightness is shown by a
character ramp (` .:-=+*#%@`), shapes are drawn with fitting characters (`/ \ | _ ( ) ~ =`), and colour is per
character. A glow (two blurred copies added back), scan lines and a vignette sit on top. A thin window frame with a
title bar and a prompt line at the bottom that types a command complete the "terminal" idea.

Suits: tech and AI topics, hacker/coder humour, retro computer nostalgia, "what if the computer could see",
simple scenes with big shapes (sea, sun, city, rocket). Weak for faces and fine acting.

## Engine and structure
Canvas 2D, one file. Example: `<skill>/examples/ascii/` (a 4 s segment).

- `src/film.js` holds everything:
  - Maths: `clamp`, `lerp`, `smooth`, `h2` (sin hash), `n1`, `n2` (value noise), `mix3`, `grad(stops, t)`.
  - Grid: `CW = 24`, `CH = 36` px cells, `COLS = 45`, `ROWS = 54`, `FONT` (bold 34 px system monospace),
    `RAMP`, buffers `GC` (char), `GR/GG/GB` (colour), `put(c, r, ch, rgb)`, `rampCh(brightness)`.
    Scene rows `SCENE_TOP = 2` to `SCENE_BOT = 48`; rows below are the prompt area.
  - Plane path `planeAt(t)`, `planeRot(t)`.
  - Scene fields, each returns `{ch, rgb, b}` for one cell centre: `skyCell` (gradient, streaks, sun disc with
    shaped edge characters, stars, clouds via `cloudDensity`), `seaCell` (perspective wave phase, crests, chop,
    sun reflection column, plane wake rings).
  - Ship: polygons `HULL`, `SAIL_A`, `SAIL_B`, `JIB` in local coords, `inPoly`, `shipField(t)` (bob + roll),
    `flagDir(t)`, `shipSample(S, x, y, t)` (maps each cell into ship space and picks a character per part).
  - Sprites as string arrays: `PLANE_RAW` (5 rows), `planeSpriteColor`. (`PLANE` is an unused older version.)
  - `frame(t)`: fill every cell from the fields (ship overrides) → waterline foam → `GULLS` (flap, scatter) →
    character trail behind the plane → darken a halo of cells then stamp the plane sprite → prompt line
    (typing `CMD`, blinking cursor) → draw all glyphs to canvas `txt` with `fillText` → compose on `V`:
    background gradient, `blur(14px)` and `blur(4px)` additive glow, sharp glyphs, `chrome(t)`, scan lines,
    vignette.
  - `chrome(t)`: window border, title bar with three coloured dots and a title, separator above the prompt.

No pre-computed state; every cell is computed fresh per frame. Randomness is `h2` with cell and time-step
inputs (e.g. `Math.floor(t * 8)`), so sparkles change on a fixed beat. Everything snaps to the cell grid, which
gives a natural stepped look without extra "on 2s" code.

Beats (4 s): sea, sun and ship idle | plane enters at x = -140 | gulls scatter as it nears | flag whips round to
follow it | wake rings spread on the water | prompt finishes typing `./fly --paper-plane`.

## Helpers to reuse as-is
- `put(c, r, ch, rgb)` and `rampCh(b)` — the only two ways to draw.
- `grad(stops, t)` — colour gradient from `[[pos, [r,g,b]], ...]`.
- `n2(x, y, seed)` — smooth noise for clouds, streaks, breaking crests.
- `inPoly(P, x, y)` — point in polygon; with a local transform (`shipSample`) it turns any vector shape into
  characters.
- The sprite stamp loop in `frame` (darken a halo, then `put` each non-space character).
- The compose block at the end of `frame` and `chrome(t)` — keep as they are.

## New character and new scene
1. Copy the folder. Keep grid, compose and `chrome`.
2. Write one field function per region (`skyCell`, `groundCell`, `cityCell`...). Each takes pixel `x, y`, `t`,
   cell `c, r` and returns brightness + colour (+ a special character for edges). Pick the region by `y` in `frame`.
3. Big objects: describe them as polygons in local coords and sample like `shipSample`. Choose characters by
   part: edges `/ \ | _`, fills from the ramp, windows `o`, water `~ =`.
4. Characters: an ASCII face or animal must be at least ~8 cells high to read (about 290 px). Use string-array
   sprites like `PLANE_RAW` with 2–3 frames for animation (swap by `Math.floor(t * 6) % 2`), and darken the cells
   around them so they pop.
5. Make the world react: rings, colour blooms, objects turning — computed from the hero's position (`P` in
   `seaCell`).
6. Palette: dark background, 3–4 colour families with a gradient each (sky purple→pink→orange, sea blue→cyan),
   white/yellow for the hero, green for the prompt, dim grey for UI text.

## Make it a full 10–15 s story film
- Set `window.DUR` and change the `seek` clamp `clamp(+t, 0, 3.9999)`.
- `planeAt` uses `Math.sin(PI * t / 4)` and is tuned for 4 s; write new paths.
- Typing speed: `CMD` types at 15 characters per second from 0.2 s; use several prompt lines as "chapters"
  (each beat types a new command, the scene answers).
- Beats: 0–2 scene + first command | 2–6 a second command changes the scene (rain, night, a new object) |
  6–8.5 surprise (the hero breaks the grid, characters scatter, colours invert) | 8.5–end calm loop.
- Add sound with a `cues.json` (see "Sound" below).

## Captions in this style
A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. Here
a caption is a typed terminal line.
- The example prompt row (`PROMPT` + `CMD`) sits near the bottom, below y 1450, so it is only dressing.
  Put captions in a second, bigger text grid inside the scene: about 40 x 72 px cells with a bold
  64 px monospace (same font list as `FONT`), so a line holds about 22 characters and two lines hold
  6–8 words.
- Clear the scene cells behind the caption (a dark box, like the halo darkening around the plane), then
  type `> ` and the words in the prompt green or white. Draw into `txt` before the compose block, so the
  glow, scan lines and vignette apply.
- Size and place: letters at least 64 px tall, at most two lines, inside x 90–990, y 450–1450, bright on
  dark for high contrast. Keep it off the hero object.
- In and out: type at 15–25 characters a second with a blinking cursor, like `CMD`, hold, then clear the
  box on the next command. Each caption stays at least ~1.5 s after it is fully typed (2–3 words a
  second). Work out the typed length from `t` only, as the example does for `CMD`.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound
The example has no sound of its own and no `score.js`. Write a `cues.json` and run
`node tools/score.js cues.json out/score.wav` (see the sample `cues.json` in the project). `tools/score.js`
knows only these cue types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass),
`steps` (soft, hard, squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`,
`rustle`, `rip`. Good fits here: `click` for each typed key, `bed` hum for the machine, `tune` bell with
short high notes as bleeps, a soft `pad`, `riser` into the surprise, `chime` when a command finishes. For a
music bed made in code, reuse `<skill>/examples/music/score.js` (change tempo, chords, tune and length at
the top).

## What must stay true
1. Every pixel of the picture is a monospace character on the cell grid (`put`), nothing drawn freely.
2. Brightness by character ramp + per-character colour.
3. Glow (blurred additive copies) + scan lines + vignette.
4. Terminal framing: window chrome and a typing prompt line.

## Pitfalls
- Fonts: the system monospace font differs by machine. Characters like `‾` and `█` may be missing and show as
  boxes. Test stills on the render machine, or stick to plain ASCII.
- Speed: two full-frame `blur()` filters per frame are the main cost (14 px blur is heavy). 2,430 `fillText`
  calls are fine. Changing `fillStyle` per cell is cheap only because the code skips repeats (`last`).
- Detail smaller than one cell (24 x 36 px) disappears. Plan shapes big.
- Motion is stepped by whole cells; slow objects look jerky. Move things at >= 1 cell per 2 frames or accept it.
- The example fills the top band (stars, title bar, clouds, gulls) — the safe-area rule asks for a calm top
  430 px. Dim or empty the sky rows above y 430 in a new film.
- `h2` with time-step inputs makes sparkle patterns jump; keep the step slow (8–10 per second) or it flickers.

## Review checklist
- 360 px: does the main object read as a shape, not just texture? Is the hero brighter than everything near it?
- Full size: no missing-glyph boxes, characters aligned on the grid, edges use shaped characters, glow not
  washing out colour.
- Prompt text typed correctly, no half-cut characters at the frame edge.
- Top 430 px calm and dark enough for a label; bottom area holds only the prompt.
