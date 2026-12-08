# toonshorts

<p align="center"><img src="assets/demo.gif" alt="One paper plane, many styles" width="320"></p>

A free Claude Code skill for making short animated story videos (YouTube Shorts, Instagram Reels)
entirely in code. No image generator, no video generator, no editor.

It bundles three things in one place:

1. **17 animation styles**, each with a working example you can render and a build guide.
2. **A researched topic bank**: 20 niches with the proof behind each, and 200 ready ideas, each with a
   link so you can check it.
3. **The story craft**: story formulas with beat sheets, hook patterns (English and Hinglish), voice and
   sound, a posting plan, and an honest page on money and platform rules.

<p align="center"><img src="assets/styles-grid.jpg" alt="The first 16 styles" width="520"></p>

## Honest notes first

- **Nothing here promises views or income.** Most Shorts from small channels stay small. The topic bank
  shows where the odds are better; it does not remove the risk. Read `references/money-and-rules.md`.
- **You need Claude Code**, which is a paid product. The skill itself, and everything it must have
  (ffmpeg, Node, Chrome), is free.
- **Two optional add-ons need your own key.** Exa makes the research better (it has a free tier).
  ElevenLabs makes the voice; posting on a monetised channel needs one of its paid plans. Without
  them the skill still works: normal web search, and your own voice or captions only.
- **Facts must be checked.** Every idea in the bank has a source link. Open it before you post.
- **The sound is made by code** and the model cannot hear it. Listen on a phone before posting.

## Install

```bash
git clone https://github.com/sannatkrdev-art/toonshorts-skill.git ~/.claude/skills/toonshorts
```
```bash
~/.claude/skills/toonshorts/scripts/setup.sh
```

Needs ffmpeg, Node 18 or newer, and Chrome or Chromium. Built and tested on macOS (Apple silicon).
Linux should work but is not tested. A machine with no GPU will render several times slower.

## Use

In Claude Code, say one of these:

- "Make me an animated Short." (It helps you pick a topic and a style.)
- "Give me topics for a faceless animation channel in Hindi."
- "Animate this fact in the paper cutout style: ..."

The skill then goes through nine stages: setup, topic, script, style, storyboard, build, review,
sound and render, and a posting pack. It waits for your yes on the script and the storyboard before it
builds anything.

## The 17 styles

Pop art, clay, X-ray scan, paper cutout, pencil, miniature town, toy bricks, oil paint, stick figure,
kinetic type, old ink cartoon, collage, watercolour, ASCII terminal, retro anime lo-fi, cel-shaded anime,
3D roundfolk (simple sticker-head people in a lit, soft-shadowed 3D world; good for true stories).
(The styles grid picture above shows the first 16; 3D roundfolk is not in it yet.)

A 10-second film is 300 frames. On an Apple-silicon laptop the styles take 0.2 to 2 seconds per frame,
so one film renders in 1 to 10 minutes. See `references/styles.md` for the full table.

## What is inside

- `SKILL.md`: the nine stages.
- `references/topics.md`: the niche guide. `references/idea-bank.md`: the 200 ideas.
- `references/story-formula.md`, `hooks.md`: how to write the Short.
- `references/voice-and-sound.md`, `posting.md`, `money-and-rules.md`.
- `references/styles.md` and `references/styles/<style>.md`: the style table and one build guide each.
- `references/build-rules.md`, `helper-brief.md`: page rules, safe area, review gate.
- `examples/<style>/`: the working source of each style.
- `kits/base/`: the render tools (`still`, `shoot`, `render`, `bench`, `score`) and a starter film.
- `scripts/`: `setup.sh`, `new_project.sh`, `voice.py` (ElevenLabs voice with word timings, plus free
  fallbacks), `mix.py`, `review.py`.
- `references/research.md`: how the skill researches a topic (Exa if you have it, web search if not).
- `research/`: the raw research notes with every source and the date it was read.

## Try an example

```bash
~/.claude/skills/toonshorts/scripts/new_project.sh papercut ~/my-first-short
```
```bash
cd ~/my-first-short && node tools/render.js film.html out/film.mp4 --to 2
```

## Licence

MIT, see [LICENSE](LICENSE). The research files quote numbers from public pages; each one links to its
source.
