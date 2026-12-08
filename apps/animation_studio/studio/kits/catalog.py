"""The 29 skills the kits add, in three groups. One implementation (skill.py) serves them all; only the entries below differ."""
from __future__ import annotations

G_STORY, G_ANIM, G_3D = "Kits · Story engines", "Kits · Animation styles", "Kits · 3D styles"

STORY = {
    "cartoon": dict(name="Cartoon Shorts", dir="cartoon", about="Chunky 3D cartoon characters, camera moves and sound effects, built from one narration. The classic kit: a script becomes a funny 40-second short.",
                    examples=["The Pig War: two empires nearly fought over one pig", "The Great Emu War of 1932", "Why the Mona Lisa vanished"]),
    "cartoon3d": dict(name="Cartoon Shorts 3D+2D", dir="cartoon3d", about="The upgraded Cartoon Shorts: 3D worlds with 2D painted cards, richer rooms, a bigger sample library and a story-formula guide.",
                      examples=["Napoleon and the rabbit army", "The pig war", "A bakery that sold a wrong cake"]),
    "science": dict(name="Science Story Shorts", dir="science", about="True science and history stories told as 3D cartoons: a hook, the problem, the twist, the payoff. Facts are kept straight.",
                    examples=["The clock that saved sailors", "The map nobody believed", "The cows that sprouted grass"]),
    "stickman": dict(name="Stickman Shorts", dir="stickman", about="Hand-drawn stickman stories with exact word timing, big poses, doodle props and a comic sound track.",
                     examples=["Why the ocean is salty", "Why onions make you cry", "What is inside a black hole"]),
}

# slug -> (name, one-line look, best for)
ANIM = {
    "stickman": ("Stickman", "Black ink lines on white paper, circle heads, big poses; the joke is in the timing", "jokes, how-things-work, quick stories"),
    "claymation": ("Claymation", "Plasticine stop-motion in real 3D, thumbprints, a little diorama", "kids' stories, food, nature"),
    "anime-watercolor": ("Anime Watercolor", "Hand-painted anime sky, cumulus clouds, watercolour washes", "calm stories, travel, poems"),
    "ascii-art": ("ASCII Art", "The whole picture typed in characters on a dark terminal", "tech, hacking, code, retro"),
    "paper-cutout": ("Paper Cut-out", "A pop-up book of coloured paper with real shadows", "history, fairy tales, kids"),
    "kurzgesagt": ("Flat space vector", "Bold flat vector, gradients and glow, deep space colours", "science, space, biology"),
    "ink-wash": ("Ink Wash", "Sumi-e brush painting: black ink, mist, one red seal", "philosophy, nature, Asia"),
    "voxel-art": ("Voxel Art", "A world of cubes with tiny textures, raised camera", "games, building, maps"),
    "1930s-cartoon": ("1930s Cartoon", "Rubber-hose animation on old film with grain and flicker", "comedy, nostalgia, music"),
    "3d-movie": ("3D Movie style", "Glossy toy-like materials, soft reflections, cinematic camera", "products, stories, trailers"),
}

# Added 8 Dec 2026. Each is one style guide in assets/anim/references/styles/<key>.md (plus an optional <key>.script.md for the
# narration). `added` puts them at the top of the Video skills page with a "New" tag for NEW_DAYS days.
ADDED = "2026-12-08"
NEW_DAYS = 45
_TS = "Look rules adapted from the toonshorts skill by Sannat Kumar (MIT), github.com/sannatkrdev-art/toonshorts-skill."
ANIM_NEW = {
    "ink-cel": ("Ink Cel Cartoon", "An old hand-inked cartoon cel: dip-pen ink that swells and tapers, 4-5 locked flat colours, lumpy caricature heads, two-tone hard light and an old-print finish",
                "true stories, history, legends, \"what if\" tales", "Style rules from the Ink Cel Animator prompt, rewritten for AVOS's code-drawn player.", "ink-cel"),
    "cartoon-world": ("Cartoon World Story", "Flat 2D bean-head, stick-limb characters in a colourful painted world with ink outlines, warm light and gliding cameras",
                      "surprising true stories that teach one idea, business lessons", "Script formula and look numbers from the free cartoon-short skill (engine and style research by Mr omi, MIT; adapted by Gydo).", "cartoon-world"),
    "storybook-puppet": ("Storybook Paper Puppets", "A warm sepia storybook: paper cut-out puppets on painterly paper, cream thought bubbles, slow push-ins and big key-word captions",
                         "fables, moral stories, folk tales", "From a storybook-animation prompt (sepia paper-puppet look), rewritten for AVOS.", "storybook-puppet"),
    "desi-story": ("Desi Story (Hindi / Bangla)", "Flat-vector everyday Indian scenes with simple characters, caption cards with key words in red and a big scene tag; narrated in Hindi or Bangla",
                   "Hindi and Bangla life stories with a lesson", "Format inspired by the Bangla story video builder; Hindi and Bangla narration through edge-tts.", "desi-story"),
    "myth-buster-3d": ("Myth-Buster 3D", "Glossy stylized 3D that flips a story everyone believes, with neon-green 'look here' and red danger annotations, fast cuts, punch-ins and shakes",
                       "\"what really happened\" history and science myths", "Script formula and look rules from the Zack D Films-style short skill (Higgsfield workflow), rebuilt for AVOS's code-drawn 3D player.", "myth-buster-3d"),
    "pop-art": ("Pop Art Comic", "Loud flat colours, thick heavy outlines, halftone dots, starbursts and sound words, colour printed off the ink", "loud gags with one big moment, reactions", _TS, "toonshorts"),
    "x-ray": ("X-ray Scan", "Glowing see-through outlines on a dark scanner screen; a scan bar reveals the machine inside", "what is really inside, how things work", _TS, "toonshorts"),
    "pencil-sketch": ("Pencil Sketchbook", "Boiling graphite lines and hatching on a sketchbook page, with one real object on the paper", "clever quiet stories, doodles that come alive", _TS, "toonshorts"),
    "mini-town": ("Miniature Town", "A toy hill town from above with tilt-shift blur, glossy toy cars and tiny people", "giant-meets-tiny gags, how a place works", _TS, "toonshorts"),
    "toy-bricks": ("Toy Bricks", "Tabletop stop-motion with generic studded plastic bricks, on 2s", "build and fall-apart gags, parts snapping into place", _TS, "toonshorts"),
    "oil-paint": ("Oil Paint", "Thick bristle brush strokes with raised paint edges on canvas, boiling and wet", "transformations, calm emotional moments, nature", _TS, "toonshorts"),
    "paper-collage": ("Paper Collage", "Torn magazine paper, halftone, newsprint, tape and crayon, posed at 10 fps", "punchy explainers, lists, history in 30 seconds", _TS, "toonshorts"),
    "lofi-night": ("Lo-fi Night", "A cosy 90s-anime night city with a huge moon, rain, neon and a VHS finish", "mood pieces, late-night stories, quiet twists", _TS, "toonshorts"),
    "cel-anime": ("Cel Anime", "Clean anime cels: plum ink, one hard shadow step, big eyes, huge cumulus skies", "character moments, slice of life, anime-style hooks", _TS, "toonshorts"),
    "round-folk": ("Round Folk", "Simple people with flat sticker faces in a sunlit, lit little world; acting in the face", "true stories with people, comedies of manners", _TS, "toonshorts"),
    "kinetic-type": ("Kinetic Type", "Huge bold words slamming in on the beat on saturated blue; letters split, stretch and bend", "hooks, lists, quotes, punchlines", _TS, "toonshorts"),
}
ANIM.update({k: v[:3] for k, v in ANIM_NEW.items()})
CREDIT = {k: v[3] for k, v in ANIM_NEW.items()}
SCRIPT_GUIDE = {k: v[4] for k, v in ANIM_NEW.items()}       # styles/<name>.script.md, read when the writer writes the narration

STYLES3D = {
    "toy-diorama": ("Toy Diorama", "a toy world on a floating slab of land, drone camera", "journeys, supply chains, step-by-step places"),
    "soft-clay": ("Soft Clay", "plasticine stop-motion on a paper sweep", "growth, nature, kids' science, cooking"),
    "low-poly": ("Low-Poly", "a faceted world, triangle sea, gem clouds", "weather, nature processes, landscapes"),
    "paper-layers": ("Paper Layers", "a cut-paper shadow box with soft layered shadows", "light, colour, nature, picture-book stories"),
    "inflatable": ("Inflatable", "glossy balloon objects that inflate and bounce", "energy, filling up, friendly tech"),
    "glass-lab": ("Glass Lab", "lab glass and coloured liquids in a studio", "chemistry, density, mixing, measuring"),
    "neon-night": ("Neon Night", "synthwave grid, neon outlines, bloom", "internet, signals, gaming, security"),
    "blueprint": ("Blueprint Build", "a drawing plots on blueprint paper, then stands up into a model", "engineering, structures, plans to objects"),
    "voxel": ("Voxel Build", "cubes drop in and build up on a plinth", "growth over time, building, maps"),
    "exploded-view": ("Exploded View", "a product comes apart with numbered callouts", "what's inside a device, parts"),
    "particles": ("Particle Swarm", "36,000 glowing points morph between shapes", "AI, data, ideas, transformations"),
    "data-towers": ("Data Towers", "a bar chart as an architect's model", "real numbers, growth, comparisons"),
    "studio-product": ("Studio Product", "a dark studio, mirror floor, strip lights", "product reveals and launches"),
    "toon-ink": ("Toon Ink", "cel shading, ink outlines, comic captions", "action, space, history, kids"),
    "floating-screens": ("Floating Screens", "app screens as glass cards with rack focus", "apps, websites, user flows"),
}
PREFIX = "kit-"
