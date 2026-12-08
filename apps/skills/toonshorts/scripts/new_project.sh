#!/bin/bash
# Start a film project from one of the 17 style examples (or a blank starter).
#   scripts/new_project.sh <style-slug|blank> <project dir> [seconds]
# seconds (optional) = the planned film length; BIBLE.md's story table is written for it. The style's code
# keeps its own length until you change window.DUR (the script prints where).
# Copies kits/base (tools, package.json, sample cues.json), then the style's example on top (film.html,
# src/, score.js), links the shared node packages, writes BIBLE.md with the story table, and makes the
# folder a git repo so the code can be committed before each long render.
set -e
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
USAGE="usage: new_project.sh <style-slug|blank> <project dir> [seconds]   (slugs: $(ls "$SKILL/examples" | grep -v '^music$' | tr '\n' ' ')blank)"
STYLE=${1:?$USAGE}
DIR=${2:?$USAGE}
WANT=${3:-}
if [ -n "$WANT" ] && ! awk -v d="$WANT" 'BEGIN{exit !(d+0>0 && d+0<=180)}'; then echo "seconds must be a number between 1 and 180 (got $WANT)"; exit 1; fi
if [ "$STYLE" != blank ] && [ ! -f "$SKILL/examples/$STYLE/film.html" ]; then echo "unknown style: $STYLE"; echo "$USAGE"; exit 1; fi
if [ -e "$DIR" ] && [ -n "$(ls -A "$DIR" 2>/dev/null)" ]; then echo "$DIR exists and is not empty; pick a new folder"; exit 1; fi
mkdir -p "$DIR"
DIR="$(cd "$DIR" && pwd)"

# 1. the kit (no installed packages, no renders)
( cd "$SKILL/kits/base" && tar --exclude node_modules --exclude out --exclude BIBLE.template.md -cf - . ) | ( cd "$DIR" && tar -xf - )
# 2. the style example on top (replaces the starter film.html and src/)
if [ "$STYLE" != blank ]; then
  rm -rf "$DIR/src" "$DIR/film.html"
  ( cd "$SKILL/examples/$STYLE" && tar --exclude node_modules --exclude tools --exclude lib --exclude out --exclude '*.wav' --exclude '*.mp4' --exclude README.md -cf - . ) | ( cd "$DIR" && tar -xf - )
  cp "$SKILL/examples/$STYLE/README.md" "$DIR/STYLE_NOTES.md" 2>/dev/null || true
fi
# 3. shared node packages through a link (installed once by setup.sh)
if [ -d "$SKILL/kits/base/node_modules" ]; then ln -s "$SKILL/kits/base/node_modules" "$DIR/node_modules"
else echo "note: node packages are missing; run $SKILL/scripts/setup.sh, then: ln -s $SKILL/kits/base/node_modules $DIR/node_modules"; fi
# 4. BIBLE.md with the story table
DURLINE=$(cd "$DIR" && grep -n 'DUR *= *[0-9.]*' src/*.js 2>/dev/null | head -1 || true)
CODEDUR=$(echo "$DURLINE" | grep -o 'DUR *= *[0-9.]*' | grep -o '[0-9.]*$' || true)
if [ -z "$CODEDUR" ] && grep -q 'Timing.create' "$DIR"/src/*.js 2>/dev/null && [ -f "$DIR/voice.json" ]; then
  CODEDUR=$(python3 -c "import json,sys; print(round(json.load(open(sys.argv[1]))['duration'] + 1.2, 1))" "$DIR/voice.json" 2>/dev/null || echo 15)
  VOICED=1
fi
[ -z "$CODEDUR" ] && CODEDUR=10
DUR=${WANT:-$CODEDUR}
B1=$(awk -v d="$DUR" 'BEGIN{printf "%.1f", d*0.2}'); B2=$(awk -v d="$DUR" 'BEGIN{printf "%.1f", d*0.6}'); B3=$(awk -v d="$DUR" 'BEGIN{printf "%.1f", d*0.85}')
sed -e "s/__STYLE__/$STYLE/g" -e "s/__TITLE__/$(basename "$DIR")/g" -e "s/__DUR__/$DUR/g" \
    -e "s/__B1__/$B1/g" -e "s/__B2__/$B2/g" -e "s/__B3__/$B3/g" "$SKILL/kits/base/BIBLE.template.md" > "$DIR/BIBLE.md"
mkdir -p "$DIR/out"
printf 'out/\nnode_modules\n*.wav\n*.mp4\n.DS_Store\n' > "$DIR/.gitignore"
if command -v git >/dev/null; then (cd "$DIR" && git init -q 2>/dev/null && echo "git repo made (commit before every long render)"); fi
echo "project ready: $DIR  (style: $STYLE, story table for ${DUR} s, the code is ${CODEDUR} s now)"
if [ -n "${VOICED:-}" ]; then
  echo "  this film's length follows voice.json (voice length + 1.2 s). Write script.json, then:"
  echo "    python3 $SKILL/scripts/voice.py script.json . [--engine say | --dry-run]"
  echo "    node tools/score.js cues.json out/score.wav && python3 $SKILL/scripts/mix.py . out/score.wav auto out/mix.wav"
elif [ "$DUR" != "$CODEDUR" ]; then
  echo "  change the length in the code: set window.DUR = $DUR in $(echo "$DURLINE" | cut -d: -f1-2) (file:line)"
  CL=$(cd "$DIR" && grep -n 'clamp(+t, 0, [0-9.]*)\|clamp(t, 0, [0-9.]*)' src/*.js 2>/dev/null | head -3 || true)
  [ -n "$CL" ] && echo "  and the time clamp in window.seek:" && echo "$CL" | sed 's/^/    /'
  echo "  then stretch the beat times to the new length (see the style guide's notes on making a longer film)"
fi
echo "  one frame:      node tools/still.js film.html 1.5 out/still.jpg 0.5"
echo "  review sheets:  node tools/shoot.js film.html out/review.jpg auto   (360 px, full size, and safe area)"
echo "  pure-of-t test: node tools/determinism.js film.html"
echo "  speed check:    node tools/bench.js film.html"
echo "  1 s test:       node tools/render.js film.html out/test.mp4 --to 1"
[ -f "$DIR/score.js" ] && echo "  sound:          node score.js out/score.wav" || echo "  sound:          node tools/score.js cues.json out/score.wav"
echo "  final:          node tools/render.js film.html out/film.mp4 out/score.wav"
echo "  check:          python3 $SKILL/scripts/review.py out/film.mp4"
