# Ink Cel Cartoon

An old hand-inked cartoon cel drawn entirely in code: thin dip-pen ink that swells and tapers, 4-5 flat locked colours, lumpy caricature heads, two-tone hard light, and an old-cartoon print finish. New original cast every story.

## Must have
- LINE: every line is a filled variable-width polygon, never `ctx.stroke` with a constant width. About 3-5 px at 1080 wide, swelling with "pressure" mid-stroke and ending in points, with a slight wobble. Ink is warm sepia-black `#170b08`; the finest strokes are dark red `#4d140a` at ~70% opacity. Never thick even sticker outlines, never navy or pure #000.
- COLOUR: pick 4-5 colours from the story's world and lock them for the whole film: one blue (cobalt or periwinkle), one warm skin tone for the whole cast (hot pink, salmon or orange-red), one pale (cream or lilac), one or two accents (gold, red, green). Skin gets exactly one darker shade tone and one lighter tone where bone catches light. Flat fills, no gradients on characters.
- CAST: caricature, not anatomy. Big lumpy heads with small features crowded in the middle; one silhouette feature per lead you could read across a room (huge jaw, long nose, moustache, hat, hairstyle). Vary builds: one huge, one thin, one short. Small hooded eyes with lilac whites. Age is structure: jowls, double chin, nose-to-jowl folds, bags under the eyes. Facial hair solid with barbed edges. Never a real living person; never a known studio character.
- TEXTURE: short ticks and dots, never long hatching. Dash rows for fur and knit, pores and stubble ticks on skin, real patterns on cloth (plaid, scrolls, florals), broken course lines and branching cracks on stone, grain ticks on wood.
- LIGHT: always two flat tones split by a hard diagonal edge. Night: lit surfaces pink/salmon, shadow cobalt, pale moon with a soft halo. Day: pale blue sky, warm lit faces, blue-violet shadow. Interiors: one warm shaft of light from a window or door. One sparkle glint on any lamp, coin or blade.
- FINISH (whole frame, every frame): soften ink ~1 px then sharpen so strokes get a faint pale rim; slow slight mottling on flat fills; colour shifted ~2 px off the ink (draw the colour plate offset, ink plate on top); gentle bloom, warm tone, blacks lifted to deep brown, light vignette, fine grain in brightness only.

## Make any script work
- Every noun in the script gets a drawn prop in the same ink and colours: money, letters, food, animals, weapons. Never leave a noun as a word.
- Each lead gets at least five heads drawn as separate parts: neutral, blink, anger, smug/joy, shock (add grief or fear when needed). Open mouths are fully drawn: lip rim, dark interior, tongue, teeth one by one. Shock = big lilac eye discs with pinprick pupils; anger = tiny pupils, brows driven down, flared nostrils.
- Hands: two separate hands, one lit one shaded, padded joints, short dark nail that stops at the fingertip.
- Sets in depth layers (sky, back, mid, front) for parallax; blur the set behind a close-up.

## Motion
- Rhythm: close-up, wide, prop insert, reaction. Never the same framing twice in a row; a second character reacting in at least a quarter of shots.
- The picture changes about every 2.3 s; something moves in almost every frame (smoke, embers, birds, water, flags, a crowd).
- Camera never still: push-ins, drifts, orbits, punch-ins on reveals. No hard cuts: change places with a 4-6 frame zoom-whip or blur-whip.
- Acting snaps: a pose change lands in one frame and overshoots on a spring. Calm = slow breathing and a blink; smug = chin up, head cocked; shock = head back, hands fly off what they hold; anger = fist up, chest heaving. Faces change every 0.3-0.8 s.
- Seed every body part with its own fixed seed so it redraws identically each frame; only what you change moves.

## Text
Captions are part of this look: bold rounded yellow `#ffe21a` with a dark outline, lower middle (inside the safe area), 1-3 words at a time timed to the narration words; each chunk arrives dim for 3 frames, then full. Draw captions after the finish so they stay crisp. Keep them clear of faces and hands.

## Avoid
Thick even outlines, gradients on characters, long hatching strokes, two characters with the same silhouette, a nail past the fingertip (claws), tight close-ups that hide acting hands, the camera showing past the edge of a set, the whole drawing shimmering between frames (a part not reseeded).

## Code starter
```js
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function catmull(p, n) { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((j) => .5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3))); } }
  o.push(p[p.length - 1]); return o; }
// one ink stroke: points -> filled tapered polygon (Catmull-Rom smoothing, pressure, wobble). Seeded: same t, same line.
function inkPoly(pts, w, seed, col = "#170b08") {
  const r = mulberry(seed), sm = catmull(pts, 6), L = [], R = [];
  for (let i = 0; i < sm.length; i++) {
    const a = sm[Math.max(0, i - 1)], b = sm[Math.min(sm.length - 1, i + 1)], u = i / (sm.length - 1);
    const press = Math.sin(Math.PI * u) ** 0.7 * (0.85 + r() * 0.3), ww = w * press / 2, wob = (r() - .5) * .8;
    const nx = -(b[1] - a[1]), ny = b[0] - a[0], d = Math.hypot(nx, ny) || 1;
    L.push([sm[i][0] + nx / d * ww + wob, sm[i][1] + ny / d * ww]); R.push([sm[i][0] - nx / d * ww, sm[i][1] - ny / d * ww + wob]);
  }
  ctx.fillStyle = col; ctx.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill();
}
```
