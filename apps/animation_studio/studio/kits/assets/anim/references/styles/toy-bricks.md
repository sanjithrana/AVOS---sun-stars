# Toy Bricks

A tabletop stop-motion film made of generic glossy plastic bricks with round studs: a studded green baseplate on a wooden table, a warm paper backdrop, brick trees and props, built characters that move on 2s. Drawn in 2D canvas with a three-quarter view.

## Must have
- Bricks: rectangles with a lit top face showing round studs (each stud an ellipse with a highlight and a tiny shadow), a front face and a darker side face; thin dark gaps between bricks; slightly rounded corners. Generic bricks only: no logos on studs, no known brand minifigures.
- Glossy plastic: a bright specular highlight on each stud and a soft reflection strip on faces.
- Set: green studded baseplate, wooden table edge in front, warm paper sweep behind, shallow depth of field (blur far bricks).
- Characters built from whole bricks; nothing bends: movement is pieces popping, hopping and clicking into place.
- Stop-motion feel: animate on 2s (`Math.floor(t * 12)`) and nudge every brick by a hair each pose; a tiny light flicker per pose.

## Make any script work
Build / fall apart / rebuild gags, little creatures and vehicles, wrong-assembly jokes, mini disasters (a volcano, a flood of bricks), explainers where parts snap into place one by one.

## Motion
Bricks drop in with a small bounce and a click; collapses scatter bricks with gravity and spin; camera slides slowly like a slider on a table.

## Text
Captions built from bricks or printed on a flat tile (a smooth brick top), bold sans, inside the safe area.

## Avoid
Soft bending shapes (cloth, hair), real toy brand marks or characters, smooth 30 fps motion on characters.
