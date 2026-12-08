# Cartoon World Story

Flat 2D cartoon people with bean heads and stick limbs, standing in a colourful painted world that feels 3D: thin black ink outlines on everything, saturated colours, warm key light with blue-purple shadows, deep blurred backgrounds and gliding cameras.

## Must have
- Characters: flat 2D, bean-shaped heads (never perfect circles), simple outlined faces, stick or tube limbs, thin black outline, flat colours. They are LIT by the scene: a darker shade on the side away from the light and a soft ground shadow under their feet. Every character gets one readable feature (hat, moustache, uniform, apron).
- The world feels 3D in 2D canvas: a perspective ground plane with a vanishing point, buildings and props drawn as boxes with a lit face, a shade face and a top; painted texture (dabs, brick lines, wood grain) on every surface; thin black ink on edges and creases.
- Colour: very saturated, high contrast, deep darks. Warm key light + blue/purple shadows; window light pools that tint whoever stands in them. Light changes with the story: noon for the setup, golden sunset for the climb, night-blue for the "You see" explanation.
- Depth: 3-4 layers (sky, far, mid, near); the far layers blurred (`ctx.filter = "blur(6px)"` then reset) and hazed toward the sky colour.

## Make any script work
- Illustrate every sentence literally; props carry the joke (a frog, a milk cart, a sign, a bolt that snaps).
- A named everyman as the lead; the crowd reacts (laughs, doubts, gasps) as small extras.
- Effects as flat 2D sprites in the world: sparkles on impact, dust puffs, splash, speed lines, music notes, light shafts, glow bursts.

## Motion
- Hard cuts almost never. Change subject by following a moving object (a ball, a bullet, a stream) or a whip pan with motion blur, or a 6-8 frame dissolve when the place changes.
- The camera mostly holds or slowly pushes in; moves are ease-out bursts (fast first frame, settling over ~8-10 frames). Low camera heights, a dutch tilt for drama and falls.
- Characters bob, blink and gesture; a reaction lands just before its word.

## Text
No captions unless the person asked. Signs and labels in the world are fine if short and drawn in the art.

## Avoid
Pastel washed-out colour, flat unlit characters, perfect-circle heads, thick sticker outlines, hard cuts every line, copying any channel's characters or shots.

## Code starter
```js
const poly = (pts, fill, ink = "#111", lw = 2) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); };
// a lit box in fake perspective: front, side, top, each a flat tone, then ink edges
function box(x, y, w, h, d, col, shade, top) {
  const dx = d * .6, dy = -d * .4;
  poly([[x, y], [x + w, y], [x + w, y - h], [x, y - h]], col);
  poly([[x + w, y], [x + w + dx, y + dy], [x + w + dx, y - h + dy], [x + w, y - h]], shade);
  poly([[x, y - h], [x + w, y - h], [x + w + dx, y - h + dy], [x + dx, y - h + dy]], top);
}
```
