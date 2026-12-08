# Music bed (code-made)

A 32 s bright instrumental made entirely in code: 120 bpm, 16 bars, chords C G Am F, a short original
lead tune, light drums, a soft whoosh every 4 s and a clean ending chord. It was made as the one music
track laid under the 8 paper-plane segments (`stick` ... `cel`). No samples, no copied melody.

Make it: `node score.js` (writes `score.wav` next to this file) or `node score.js <out.wav>`.

Reuse it: copy `score.js` into a project and change the tempo, chords, tune and length at the top of the
file. Keep the seeded noise so the same code always gives the same sound. `tools/render.js` sets the
loudness to -14 LUFS when it puts the sound into the mp4.

Weak spots: it is a simple synth sound and gets repetitive after about 30 s. Listen on headphones and on
a phone speaker before posting.
