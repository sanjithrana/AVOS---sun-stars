# Paper Collage

A board of pasted paper: torn pieces with white fibre rims, halftone "photo" dots in two colours, newsprint columns, graph paper, kraft paper, stripes and polka dots, tape strips, stamps and wax crayon scribbles. Every piece casts a small soft shadow; pieces are re-placed 10 times a second with a little jitter.

## Must have
- Paper textures made once at setup on offscreen canvases: two-colour halftone, newsprint (grey columns of fake lines), graph paper, kraft brown with fibres, stripes, polka dots. No readable real text or real logos.
- Torn edges: roughen the polygon edge and draw a white fibre rim just inside it; mix with clean scissor-cut pieces.
- Drop shadow under every piece; the shadow grows and softens when a piece lifts.
- 10 fps posing: positions update on `Math.floor(t * 10)` with a seeded jitter of 1-3 px and a fraction of a degree; pieces are swapped, not morphed.
- On top: tape strips, rubber stamps, crayon scribbles; light grain and vignette.

## Make any script work
Punchy explainers, list videos, "history in 30 seconds", news-style stories, mood pieces. Characters are cut-out puppets with a few big parts (a head cut from halftone, a body of kraft paper, crayon arms).

## Motion
Pieces slap down with a tiny bounce, slide in on tape, get torn away. Camera mostly still with small nudges; big beats get a quick zoom.

## Text
Captions as ransom-note letters cut from different papers, or a label maker strip, 64-80 px, inside the safe area.

## Avoid
Smooth tweening of characters, one paper type everywhere, real magazine photos or logos.
