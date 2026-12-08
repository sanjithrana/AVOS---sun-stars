# Miniature town (tilt-shift toy world) — build guide

Example: `<skill>/examples/minitown/` (10 s, "Mini Town").

## What it looks like

A toy-like 3D hill town seen from above: rounded houses, glossy toy vehicles, tiny capsule people,
saturated greens and roof colours, soft sun. Strong tilt-shift blur at the top and bottom of the frame
makes it look like a real tabletop model. Lots of tiny things move at once. A "real-size" giant (here a
furry cat) can enter from outside the model.

Suits: "giant meets tiny world" gags, city life, traffic, "a day in a toy town", explainers about places
or systems (where water goes, how a market works), seasonal scenes. Weak for close emotional acting:
the tiny people are too small for faces.

## Engine and how the example is built

three.js scene with real meshes, a 4096 sun shadow map, a sky dome shader, fog, a room environment map
(`RoomEnvironment` through `PMREMGenerator`) and the shared depth-of-field post. Motion is smooth at
30 fps (no stepping on 2s in this style).

- `src/util.js` — maths (`clamp lerp sstep ease easeOut easeIn backOut hash1 rng track`), `srgb()`,
  `std(color, o)` (MeshStandardMaterial with the shadow patch) and the giant-shadow patch:
  `SH` uniforms + `patch(mat)` darkens every patched material inside a soft capsule on the ground (used
  for the cat's paw shadow sweeping over the town).
- `src/world.js` — `buildWorld(scene)` builds the set once from `rng(4242)` and returns
  `{ update(t), stalls, houses, ... }`:
  - height field `H0(x, z)` (hills, back ridge, valley), road as a Catmull-Rom curve `road`
    (`road.at(s)`, `road.nearest(x, z)`), the flattened ground `Hf(x, z)` used by everything to stand
    on the ground, the `PLAZA` point.
  - sections: sky dome, vertex-coloured terrain with patchwork fields, road and sidewalk ribbons with
    canvas textures (`canvasTex`), plaza with fountain (water drops), instanced houses (bodies, roofs,
    windows, doors, chimneys), church and windmill, market stalls with striped awnings and produce,
    bunting, instanced trees, bushes and 4000 flowers, clouds. Animated bits push functions into
    `updaters` (windmill, bunting, fountain, trees, clouds).
- `src/actors.js` — `buildActors(scene, world)`: `makeTruck()` (glossy `phys()` materials, driver, big
  bottle on the roof), `makeCar(kind, color)`, a traffic plan, over 150 instanced people (legs, arms,
  torso, head, hair as five `InstancedMesh`es with per-instance colour), the runaway bottle and exhaust
  puffs. `truckS(t)` integrates a speed profile (cruise, slow, brake) so the truck's position is a pure
  function of t. `roadPose(s, lat)` places anything on the road. `update(t, ctx)` poses every person
  (walk cycle, look up, shake fists) and vehicle.
- `src/cat.js` — the giant: shell fur (`shellGeometry`, `furMaterial`, `furMesh` with 26+ shells,
  `alphaToCoverage`), glossy eye shader with a pupil size uniform, lids, ears, whiskers, the paw with toe
  beans and claws, and `poseLimb(mesh, A, B, r)` to stretch a fur cylinder between two points.
- `src/film.js` — wiring and story: `catHeadY(t)`, `pawPose(t)` (keyframes relative to the truck's
  stop point), `hookPose(t)` (truck attached to the claw, then swings like a pendulum), `posePaw`,
  `updateCat`, the giant shadow capsule, and `shotCam(t)` with five shots split by `SHOTS = [2.5, 5.0,
  7.8, 8.9]`. Each shot returns `{ pos, tgt, fov, fpt (focus point), range, K, tilt }`. `draw(t)` moves
  the sun's shadow box to follow the camera target and feeds focus to the post. `window.CAM_OVERRIDE`
  for testing angles.
- `src/post.js` — `makePost(renderer, W, H)`: CoC from depth, `uTilt` + `uBandY` + `uBandH` add extra
  screen-space blur above and below a band (the tilt-shift), bokeh gather, bloom, ACES, saturation 1.2,
  contrast, vignette, grain.
- `score.js` — code-made sound written by hand in that file (music-box tune, town bustle, truck, purr,
  clinks, tiny squeaks); times are written in the file, no shared timeline.

Randomness: `rng(4242)` for the world, `rng(9001)` for actors, sin-hash for noise. All built at load.
One subtle trick: `setTime(6.719)` is called once at load to record where the bottle drops, so later
frames do not depend on earlier ones.

## Helpers to reuse as-is

`util.js` whole (`track`, easing, `rng`, `std`, `patch`, `SH`, `srgb`). From `world.js`: `vnoise`,
`H0`/`Hf` pattern, `road` (`at`, `nearest`), `canvasTex`, the instanced house and tree builders. From
`actors.js`: `phys()`, `bottleGeometry`, `makeTruck`, `makeCar`, `roadPose`, the people instancing and
walk cycle. From `cat.js`: `furMaterial`, `shellGeometry`, `poseLimb`. `post.js` unchanged.

## Making a new character and scene

1. Pick the hero object (a vehicle, an animal, a giant hand) and the place. The hero must be big in the
   key beats: plan close shots where it fills 30-50% of the frame height. The town itself is the
   wide-shot spectacle; the wide shot alone is not enough at 360 px.
2. Ground: change `H0` (hills, river bed) and the road points `ROAD_PTS`. Everything stands on `Hf`.
3. Buildings and props: reuse the instanced builders; change colours in the palette arrays. Keep
   rounded boxes (`RoundedBoxGeometry`) and simple shapes — sharp CG detail kills the toy look.
4. Hero vehicle or toy: copy `makeTruck()`; build from rounded boxes, spheres and lathes with `phys()`
   (clearcoat plastic). Drive it with an arc-length function like `truckS(t)` (integrate speed, never
   accumulate frame by frame).
5. People: keep the instanced capsule people; give each a `kind` and per-person timing (`tLook`,
   `tAngry`) so crowds react in a ripple, not in sync.
6. A giant: copy `cat.js` for fur, or make a simpler giant (a hand, a foot) with large soft shapes and
   the `SH` shadow capsule sweeping over the town before it appears.
7. Shots: write `shotCam(t)` as a list of shots; each returns a focus point `fpt` on the hero. Use 3-5
   cuts in 10 s; the tilt-shift band follows the focus point automatically (`uBandY`).
8. Make the first shot a beautiful wide of the town with the hero visible and moving.

Palette: bright, clean, saturated (grass greens, yellow fields, red/blue/orange roofs, white walls),
warm sun `0xffe0b0`, cool sky fill. Fog fades the far hills to warm haze.

## Captions in this style

A "captioned silent fact" (12–20 s, no voice) needs a caption of about 6–8 words on screen at a time. The
tilt-shift blurs the top and bottom of the frame, so most words in the 3D world would be soft.
- Usual way: a second 1080x1920 2D canvas stacked exactly on top of the WebGL canvas (the render tools
  screenshot the page, so both are captured), drawn after `post` so nothing blurs it. Style it as a toy
  sign: a white rounded board with a coloured border from the roof palette, a bold rounded sans in dark
  navy or red, a small soft shadow.
- In-world way, for one short sign: a board on a post built with `canvasTex` on a rounded box, placed on
  the focus point so it sits inside the sharp band.
- Size and place: 64–80 px, at most two lines, inside x 90–990, y 450–1450. Keep it off the hero and the
  giant's face; the sharp band follows the hero, so a caption usually sits just above or below it.
- In and out: smooth 30 fps like the rest. Pop in with `backOut` (scale 0.8 → 1), drop out with a short
  `easeIn`. Each caption stays at least ~1.5 s (2–3 words a second).
- Keep caption times with the shot times (`SHOTS`) and draw them from `t` only.
- Any rule about fake or unreadable text (signs, labels, print in the background) is for background
  texture only, so it never spells a word or brand by accident. It never means "no captions".

## Sound

The example's `score.js` makes `score.wav` with its own synth code. Its times are written in the file and
must match the beats in `film.js`; change both together. For a new film, edit that `score.js`, or write a
`cues.json` and run `node tools/score.js cues.json out/score.wav`. `tools/score.js` knows only these cue
types: `bed` (room, wind, rain, city, hum), `pad`, `tune` (pluck, marimba, bell, bass), `steps` (soft, hard,
squeak), `whoosh`, `thud`, `pop`, `boing`, `chime`, `riser`, `click`, `slide`, `rustle`, `rip`. Good fits
here: `bed` city, `tune` bell or marimba for a music-box feel, `steps` squeak for tiny people, `whoosh`
for a giant shadow, `thud` for a big landing, `pop` for each caption, `chime` at the end.

## What must stay true to the look

1. Tilt-shift: narrow focus band plus `uTilt` blur at top and bottom (`post.js`).
2. High camera looking down at a small world; objects with rounded toy proportions.
3. Saturated colours and soft sun shadows (4096 map, small radius).
4. Many tiny things moving at once (traffic, walkers, windmill, bunting, clouds).
5. Glossy plastic materials on vehicles (`phys()` clearcoat).

## Pitfalls

- Speed: thousands of instances, fur shells and a 4096 shadow map. Fur with many shells over a big area
  of the screen is the most expensive part. Run `node tools/bench.js film.html` after adding a giant.
- Shadow box: the sun follows `c.tgt` with a fixed ±42 box. If the camera looks far away, shadows vanish
  at the edge of the box. Widen it or move the target.
- Shadow acne on terrain: keep `bias -0.0003` and `normalBias 0.025`.
- The hero gets lost: in the example's first shot the truck is small at 360 px. Push in sooner or make
  the hero brighter than its surroundings.
- Fur shells need `alphaToCoverage` and `frustumCulled = false`; seen edge-on they look thin.
- Determinism: never step a simulation per frame. Integrate speed analytically (see `truckS`) or
  pre-compute at load.
- Blur hides problems in drafts but also hides the story. Check that the focus point is on the hero in
  every shot.

## Review checklist (360 px and full-size sheets)

- 360 px: is the hero findable in one second in every shot? Is the giant's face readable when it appears?
- The tilt-shift band sits on the action, not on empty grass.
- Full size: no shadow acne on walls or terrain, no popping instances, no people floating above ground.
- Something moves in every frame (traffic, crowd, windmill); crowds do not move in lock-step.
- Cuts land on beats; each shot is at least ~1.2 s long.
- Top 430 px: calm sky or soft blur, no key action.
