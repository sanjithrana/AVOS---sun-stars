# X-ray Scan

Glowing see-through outlines on a near-black blue screen. Each part is a faint volume brighter at its edge with a crisp hot outline; a scan bar sweeps across and reveals the hidden machine inside. Scanner dressing, bloom, scan lines and grain.

## Must have
- Background `#04101c`-ish with a faint moving grid, ruler ticks along the edges, corner brackets, a small breathing trace line.
- Shells: every part drawn additively (`globalCompositeOperation = "lighter"`): a faint core fill, a brighter rim, then a thin hot cyan/white outline. Lower alpha for far parts so overlaps don't blow out to white.
- Hidden inside: gears, springs, bellows, wires, a tiny operator, a secret object. They are drawn fully first, then masked so they only show where the scan bar has passed (a `destination-in` gradient mask that follows the bar).
- Finish: bloom (two small blurred copies added back), horizontal scan lines, grain; dim the top and bottom bands.
- A round magnifier inset can zoom into one detail.

## Make any script work
"What is really inside": how something works, a hidden machine, a secret in a bag, why an animal moves like that. Each beat scans a new object or a deeper layer.

## Motion
The scan bar sweeps on the beat; inner parts move (gears mesh, springs compress) and keep moving with the body. Slow camera drift; a zoom into the inset on reveals.

## Text
Captions as scanner readouts: bold monospace in cyan or white with a soft glow, framed by thin corner brackets with a small label (SCAN 02). Type on at ~20-25 characters a second; flicker off in 2-3 frames. Keep them away from the subject's head.

## Avoid
Leaked `ctx.filter` (always reset to "none"), 1 px lines that shimmer (use >= 1.4 px), all-dark frames: keep the subject bright and big, faces and emotion close-ups.
