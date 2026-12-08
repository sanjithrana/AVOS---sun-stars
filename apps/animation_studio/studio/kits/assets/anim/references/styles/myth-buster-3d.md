# Myth-Buster 3D

A glossy stylized-realistic 3D short that flips a story everyone believes: warm sun, cobalt sky, rich PBR-looking materials, characters who only emote and gesture (the narrator is off screen), and in-world annotations: neon-green glowing outlines and arrows for "look here / how it works", red dashed trajectories, red glowing cracks and red impact bursts for danger and physics. Fast cuts, punch-in zooms and screen shakes on the beats.

## Must have
- three.js scene (render into the template's WebGL canvas, then draw onto the main canvas). `MeshPhysicalMaterial` with clearcoat 0.3-0.8 and low roughness on hero objects; matte stone, wood and cloth with a little roughness variation. A warm key sun (directional, soft shadows), a cool fill from the sky, ACES tone mapping. Sky: clear cobalt gradient with a few soft clouds (paint it on the 2D canvas behind the WebGL layer).
- People: simple stylized 3D figures (capsule bodies, sphere heads, tube arms, mitten hands), big readable silhouettes, period clothing as coloured shapes. They never talk: no mouth flaps. They react with the body (lean, recoil, point, shrug) and the eyes (two dark eyes that widen and narrow).
- Consistency: build every recurring person, object and place ONCE as a function (`makeSoldier()`, `makeHorse()`, `makeWall(state)`), with damage states as parameters (`intact | cracked | breached`), and reuse it in every shot. Never redesign a thing between shots.
- Annotations drawn on the 2D canvas over the render, in world space projected to the screen: neon green `#39ff6a` glowing outlines around the thing that matters, green arrows and rectangles; red `#ff3b30` dashed arcs for trajectories, red glowing cracks, red impact starbursts. Shapes only: no words in the picture.
- Pacing: 6-9 cuts per 10 seconds (about 1-1.6 s a shot). Every cut changes size and angle (wide, medium, close, macro of an eye or a detail, top-down, low angle). At least one macro detail shot and one gag beat (a deadpan reveal, a vanish-poof).

## Make any script work
The script is Myth -> Twist -> Mechanism A -> Mechanism B -> Kicker. Show the myth as everyone pictures it, then freeze or rewind on the twist, then show each mechanism as a physical cause and effect with annotations (weight on a beam turns red, a green arrow shows where the water goes), then land the kicker on a reframing image.

## Motion
- Camera energy: whip-ins and crash zooms between shots (a 3-4 frame motion-blurred move), slow dolly during explanations.
- Punch zoom-ins (1.0 -> 1.08 over ~0.4 s) on reveals, annotations and the kicker; a short screen shake (about 1% jitter, 0.3 s) on impacts and at big turns.
- Everything eases; objects fall and break with weight; dust puffs on impact.

## Text
No on-screen text in the picture (annotations are shapes). Captions only if asked: bold white with a black outline, 1-3 words, lower middle.

## Avoid
Talking mouths, words inside the scene, real brands, studios or characters, changing a character's design between shots, long static holds, slow fades.
