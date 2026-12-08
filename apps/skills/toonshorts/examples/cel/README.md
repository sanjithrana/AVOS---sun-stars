# Rooftop catch (cel-shaded anime, 4 s segment)

A girl in a school-style uniform stands on a rooftop at golden hour, hair and skirt blowing. She notices
a paper plane, reaches up and catches it at the middle of the frame, then looks down at it and smiles.

Main techniques: canvas 2D; cel parts (ink outline heavier on the lower right, flat fill, one hard shadow
step, small highlight); a jointed rig with IK arms and legs; layered anime eyes and mouth shapes; wind on
hair, ribbon and pleated skirt; character on 2s (15 fps); big flat-toned cumulus clouds, low sun with
lens glow; speed lines, a catch burst, petals and sparkles.

Files:
- `film.html` — one canvas; loads `src/core.js`, `src/bg.js`, `src/girl.js`, `src/film.js` (classic scripts).
- `src/core.js` — maths, `kf` keyframes, paths, `part`, `tone`, `crescent`, `pen`, `tube`, `ik`.
- `src/bg.js` — sky, clouds, city, rooftop and railing (painted once), `drawWorld`, `lensGlow`.
- `src/girl.js` — the girl: hair, arms, hands, legs, shoes, skirt, blouse, ribbon, face, eyes, mouth.
- `src/film.js` — plane path and catch, `pose(tq)` performance, catch burst, petals, sparkles, `seek`.

Measured speed: 0.26 s per frame (`tools/bench.js`, on an Apple-silicon laptop with its GPU; slower without a GPU)

Render it in place (from this folder):
- one frame: `node tools/still.js film.html 2 out/a.jpg 0.5`
- film: `node tools/render.js film.html out/cel.mp4` (no sound of its own; it was cut into a longer video)

Sound: no `score.js` here. Write a `cues.json` and run `node tools/score.js cues.json out/score.wav` (see
the sample `cues.json` in the project); cues that fit: bed wind, pad, whoosh, riser, thud, chime. For a
code-made music bed, reuse `examples/music/score.js`.

Weak spots:
- Her lower legs and shoes sit in the bottom band (around y 1800) that app buttons cover.
- The character stands on the right half; the left half is sky and sun glare, so the frame is lopsided.
- Background clouds and city are static apart from a slow drift; only the girl and petals carry motion.
