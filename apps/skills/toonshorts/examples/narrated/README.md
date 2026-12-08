# Narrated (voice-driven starter)

A 15 s test film: a tomato wants to touch the sun, climbs a hill, jumps, and a giant flower lifts him up. It is
the blank starter's scene, but **every beat and every caption follows the voice**. Change the script, make the
voice again, and the film re-times itself.

How it works
- `script.json`: five narration lines, each with a shot name (`meet`, `walk`, `jump`, `flower`, `end`).
- `scripts/voice.py` turns it into `voice.wav`, `voice.json` (line and word times) and `voice.js`
  (`window.VOICE`). The committed `voice.json`/`voice.js` are from `--dry-run` (estimated times, silent).
- `film.html` loads `voice.js`, then `lib/timing.js`, then `src/film.js`.
- `src/film.js`: `Timing.create(window.VOICE, { hold: 1.2 })` gives `T.dur` (voice + held end pose),
  `T.shot('jump')` (start/end of that line) and `T.progress('walk', t)` (0..1 across a line).
  `Timing.drawCaption(g, T, t, { y: 640 })` draws big 1-3 word captions with the spoken word highlighted.
- `cues.json`: code-made sound bed for `tools/score.js`; `scripts/mix.py` ducks it under the voice.

Make it (from a project made with `scripts/new_project.sh narrated <dir>`):
```
python3 <skill>/scripts/voice.py script.json . --engine say        # or ElevenLabs (needs the key), or --dry-run
node tools/score.js cues.json out/score.wav
python3 <skill>/scripts/mix.py . out/score.wav auto out/mix.wav
node tools/render.js film.html out/film.mp4 out/mix.wav
```

Measured speed: 0.22 s per frame (`tools/bench.js`, same laptop as the other examples).

Weak spots
- The scene is the plain starter: flat shapes, little texture. It shows the timing method, not a finished look.
- The hero is about 25% of the frame height; the jump brings his head close to the caption line.
- Word times from `--engine say` and `--dry-run` are estimates spread by letter count; only ElevenLabs gives
  real word times.
