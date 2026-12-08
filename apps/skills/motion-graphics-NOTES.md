# LumReels, properly looked at this time

Last round I dismissed LumReels in one line. That wasn't a fair look, and you were right to push back - here's
what a real look found, what actually works, and what came back into AVOS because of it.

## What LumReels actually is

LumReels (MIT licence, `github.com/lumtekvn/lumreels`) is a real, working product: an AI agent writes a short
video's "scene" as text, picks from 100+ style templates, adds Vietnamese TTS, and renders the result - CLI and
MCP server included, built so another AI agent can drive it end to end. It doesn't draw anything itself, though:
it's a wrapper around **HyperFrames** (`github.com/heygen-com/hyperframes`, Apache-2.0, built by HeyGen, 21,000+
GitHub stars), which is the real engine - compositions are plain HTML/CSS pages with GSAP timelines and three.js,
rendered frame-by-frame through a headless Chrome and stitched together with ffmpeg.

I didn't take this on faith. I installed HyperFrames myself (`npx hyperframes doctor` confirmed ffmpeg, Chrome and
Node all present) and rendered a real 1080x1920 video from a composition I wrote - it works, and it works well.
Both licences (MIT for LumReels, Apache-2.0 for HyperFrames) are compatible with this Apache-2.0 repo, so there was
no licensing reason not to bring the workflow in.

There's one rough edge worth recording: HyperFrames' `--variables` / `window.__hyperframes.getVariables()`
mechanism, meant to let one composition be rendered with different text/numbers each time, did not actually
substitute the values in my testing - repeated renders came back byte-identical regardless of what I passed.
I couldn't find a fix in the time this was worth spending on it. If you ever vendor HyperFrames directly, budget
time to either chase that bug or (what I'd recommend) skip the runtime-variables feature and have the calling code
write out a complete, pre-filled HTML composition instead - simpler, and it never depends on that API at all.

## Why a Node/Chromium service wasn't added

Bringing in HyperFrames as advertised would mean a new microservice: Node, `npx`, and a headless Chromium instance,
mirroring how `apps/blender_service/` already wraps Blender over HTTP. Before building that, I read what's already
in this repo: `apps/animation_studio/studio/skilllab/motion_graphics.py` is a pre-existing skill that reimplements
this exact category of content - AI-spec-driven motion graphics - in pure Python (Pillow + ffmpeg), and its own
docstring says why: so a run "needs nothing the studio container does not already have - no Node, no npx, no
Chromium." Adding a second, Node-based way to do the same job would contradict a choice this codebase already made
on purpose.

So instead of a new service, I extended the one that's already here, in the same spirit, with two of LumReels'
most common template categories:

| New kind | What it does |
|---|---|
| `stat` | A big number counts up from zero and lands, with a label above it and an optional caption below - the "the number that matters" opener. |
| `quote` | A quote rises into place line by line, holds, then a short rule and the attribution fade in underneath. |

Both are original Pillow/ffmpeg code - drawn the same way as the four scenes already there (`graph`, `lineart`,
`route`, `breakdown`), not ported from LumReels' or HyperFrames' source, which I never had reason to open (only
HyperFrames' own public docs and my own sandbox testing). They cost nothing to run, need no AI picture or video
model, and render in a few seconds, same as the other four.

### Where the code is

- `studio/skilllab/mgscenes.py` - the two new scene functions, `stat()` and `quote()`, added to the existing
  `SCENES` dict.
- `studio/skilllab/motion_graphics.py` - `KINDS`, the AI-writer's `SPEC` prompt, `guess_kind()` (a line with one
  plain number becomes `stat`; a quoted line, or one with "said"/"once said", becomes `quote`), `fallback()` and
  `norm()` (so both kinds work with or without an AI writer attached), and the skill's examples and docstring.
- `apps/animation_studio/tests/test_motion_graphics.py` - new tests: which kind a line resolves to, what the
  no-AI fallback produces, what `norm()` keeps from an AI writer's answer versus what it has to discard, and (where
  ffmpeg is installed) that both scenes actually render real frames. All pass locally.

Try it with a line like `"we hit 2.3M downloads this year"` (stat) or `"the obstacle is the way" - Marcus Aurelius`
(quote) - same Motion Graphics skill, no new setting to turn on.
