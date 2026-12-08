# toonshorts, vendored into AVOS

The **toonshorts** skill by Sannat Kumar, MIT licensed (see `LICENSE`), from
<https://github.com/sannatkrdev-art/toonshorts-skill>. Copied as it is, except the `assets/` folder (a demo GIF and a
style grid picture, 6 MB) which is left out to keep the repo small; clone upstream if you want those pictures.

## Two ways to use it

**Inside AVOS (no setup).** Eleven of its looks are Video skills now, at the top of the Skills page with a **New** tag:
Pop Art Comic, X-ray Scan, Pencil Sketchbook, Miniature Town, Toy Bricks, Oil Paint, Paper Collage, Lo-fi Night,
Cel Anime, Round Folk and Kinetic Type. AVOS's writer crew writes the script with the toonshorts story formula, edge-tts
narrates it, and the animation kit draws every frame in the built-in browser. The look rules were rewritten as short
AVOS style guides in `animation_studio/studio/kits/assets/anim/references/styles/` because the originals lean on the
example code in `examples/`, which the in-app writer does not see. (Its ASCII, clay, paper-cut, stick figure and
watercolour looks already exist in AVOS.)

**In Claude Code (full skill, all 17 styles, topic bank, posting pack).** Copy this folder to `~/.claude/skills/toonshorts`
(Windows: `C:\Users\<you>\.claude\skills\toonshorts`), open Claude Code and ask for an animated Short. It needs ffmpeg,
Node 18+ and Chrome; `scripts/setup.sh` checks them.
