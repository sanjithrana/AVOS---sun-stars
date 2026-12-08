# cartoon-short, vendored into AVOS

The free **cartoon-short** skill (engine and style research by Mr omi, MIT, see `LICENSE`; adapted by Gydo). Copied
as it is.

## Two ways to use it

**Inside AVOS (no setup).** Video skills → **Cartoon World Story** (top of the page, tagged New). The writer crew uses this
skill's script formula (paradox hook, escalation, "You see," pivot, ironic callback) and the look rules from
`references/STYLE_BIBLE.md`, rewritten as an AVOS style guide (`cartoon-world.md` in the kit's styles folder). It is
drawn in 2D canvas with painted depth, not the three.js + Remotion engine in `templates/`.

**In Claude Code (the full skill, with the three.js + Remotion renderer).** Copy this folder to `~/.claude/skills/cartoon-short`
and type `/cartoon-short`. Read `guide.pdf` first. Rendering needs Node, Python 3, ffmpeg and a Remotion project with
`@remotion/three`.
