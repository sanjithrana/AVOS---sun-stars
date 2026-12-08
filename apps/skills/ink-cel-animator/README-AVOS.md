# Ink Cel Animator, in AVOS

`SKILL.md` is the Ink Cel Animator prompt as you supplied it (from YouMind), for use in Claude Code. No licence came
with it; check you may share it before pushing it to a public repo.

## Inside AVOS
Two skills come from it:

- **Ink Cel Film (drawn in code)** (Video skills, group "Story films"): the prompt's own pipeline, built as a render engine in
  `animation_studio/studio/skilllab/inkcel/`:
  - `ink.py`: the one ink function (Catmull-Rom, pressure, tapered ends, wobble, filled polygons; never a plain stroke),
    plus ticks, dots, dash rows, cracks, masonry, wood grain, scrolls and glints.
  - `cast.py`: caricature characters as jointed cut-out rigs: body, lit arm and shaded arm with drawn hands (padded
    joints, knuckle creases, nails that stop at the tip, a ring), and 8 heads (neutral, blink, anger, joy, shock, grief,
    fear, smug) with dropped jaws, teeth drawn one by one, hooded lilac eyes. Poses snap on a spring with overshoot.
  - `sets.py`: 17 location kinds in depth layers (sky, back, mid, front) with two-tone diagonal light, day or night.
  - `props.py`: 50 props, so every noun gets a drawing.
  - `film.py`: word-timed shots, camera moves with parallax and clamped to the set, background life, blur-whips
    between shots, the old-cartoon finish (soften + unsharp, off-register colour, mottling, bloom, warm tone, lifted
    blacks, vignette, luma grain), yellow 1-3 word captions that arrive dim for 3 frames, CRF 17 encode.
  - Stages: plan (script, 3 titles, facts to check, cast, sets, palette, shots) -> voice -> design sheet + one still per
    shot -> film.
- **Ink Cel Cartoon** (kit animation style): the same look as a style guide for the kit's browser-drawn player.

Not yet in the engine, compared with the prompt: SVG through rsvg-convert (Pillow polygons at 2x instead), your own
voiceover upload, a sound-effects pack, reference-frame comparison, and approval stops between steps (use "Script and
shot list only" first, then Continue).
