# Pencil Sketchbook

Graphite lines on a cream sketchbook page with paper fibres, ruled lines and a spiral binding. Lines wobble, taper at both ends and carry a faint second "searching" line. Shadows are hatching. The drawing is redrawn 15 times a second so the lines boil.

## Must have
- The page: cream `#f3ecdc` with fibre noise, faint blue ruled lines, a red margin line, a spiral binding down one side. Paper tooth bites into every graphite line (draw the line, then knock out a grain texture with `destination-out` at low alpha).
- Every line is a tapered wobbly stroke in graphite grey `#4a4a4a`, plus a faint lighter second pass slightly offset. No plain constant `ctx.stroke`.
- Shading is hatching (parallel short lines, cross-hatch for darker), never fills or gradients on drawn things.
- Boil: re-seed the wobble with `Math.floor(t * 15)` so drawings shift a hair 15 times a second.
- Contrast trick: one REAL object on the page (a pink eraser, a pencil, crumbs, a coffee ring) drawn smooth with a soft shadow, so the pencil world feels flat and the real thing feels real.

## Make any script work
Quiet clever stories where the drawing knows it is a drawing: a doodle escapes, a sketch fixes itself, something is erased or drawn in, an arrow points to the answer. Diagrams and little characters with simple faces.

## Motion
Drawings appear by being drawn (reveal the stroke along its length); erasing is the eraser rubbing and the lines fading. Characters on 2s. Gentle page drift.

## Text
Captions handwritten in graphite on the page, 64-80 px, as if written in the margin or on a sticky note; they write themselves on.

## Avoid
Colour fills on drawn things, clean vector lines, big colourful action, forgetting the boil.
