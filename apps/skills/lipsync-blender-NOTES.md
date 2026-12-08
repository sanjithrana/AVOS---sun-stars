# Lip-sync + the Blender look: what changed and why

Not a skill to pick in the app - just notes on this round's change, since `SKILLS-GUIDE.md` is long and I didn't
want to guess where your own edits to it now end. Paste this section in wherever you like, or leave it here.

## Free, local lip-sync for the Blender mannequin

`studio/lipsync.py` turns a shot's own narration recording into mouth-shape cues (Rhubarb Lip Sync's
A-H/X alphabet) and `apps/blender_service/avos_scene.py` opens and closes the mannequin's jaw to match them -
`explainer/engines.py`'s existing "blender" engine now carries this along for free, with no AI avatar model needed:

| Piece | What it does |
|---|---|
| `studio/lipsync.py: analyze(wav, dialog)` | Runs the real [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) binary (MIT licence) if it's installed (`RHUBARB_BIN` env var, or on `PATH`); nothing of its code is vendored here, only the binary is called as a subprocess, same as ffmpeg. |
| `studio/lipsync.py: _energy(wav)` | Without Rhubarb: a loudness-envelope fallback (ffmpeg `astats`), so lip-sync always works, just less precisely - it can't tell "oo" from "ah", but it opens and closes with the voice. |
| `explainer/engines.py: scene_spec()` | When a speaking shot has its own `line.wav`, attaches the cues to the actor as `"visemes"` before the scene goes to the Blender service. |
| `blender_service/avos_scene.py: Jaw` bone + `apply_visemes()` | A small hinge bone at the chin (built-in mannequin only - a library/Mixamo character doesn't have it) rotates open/closed across the shot to match the cues. |

To get the more accurate Rhubarb analysis instead of the loudness fallback, install the official binary into the
animation-studio image (its release zips are plain binaries, nothing to build): add a `RUN curl -L ... | unzip ...`
step to `apps/animation_studio/Dockerfile` for your platform's release from the project's GitHub releases page, and
set `RHUBARB_BIN=/opt/rhubarb/rhubarb`. Without it, AVOS just uses the free fallback - no setup needed.

## Two more repos looked at, and why only one idea came back

You asked me to look at `danielswolf/rhubarb-lip-sync`, `wrong-nebula/sculta` and `lumtekvn/lumreels` for lip-sync and
"the Blender part":

- **Rhubarb Lip Sync** (MIT) is the lip-sync feature above - a CLI tool, called as a subprocess, nothing copied in.
- **Sculta** is a Rust mesh-modelling engine - a headless alternative to Blender for *building* 3D models (not
  animating or rendering them), under **GPL-3.0-or-later**. Like OpenMontage before it, its code can't be merged into
  this Apache-2.0 repo; unlike OpenMontage, it also doesn't do what you asked for (lip-sync, or Blender's
  character/scene rendering) - it's a modelling tool, closer to a CAD program. If you ever want new `.glb` props for
  `apps/blender_assets/props/` (a sword, a crown, a custom prop no built-in shape covers), Sculta can be run
  separately (`npx -y sculta eval ...`, its own install) and the `.glb` it exports just gets dropped into that
  folder - AVOS picks it up with no code changes, the same as a prop downloaded from Sketchfab.
- **LumReels** (MIT) - see the superseding note below. The one-line dismissal I gave it the first time around
  ("overlaps with Kit styles, nothing brought in") was wrong to stop at; after a proper look, two of its template
  ideas are now in AVOS. See `motion-graphics-NOTES.md` for what actually came of it.
