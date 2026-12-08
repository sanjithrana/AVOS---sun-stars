"""Documentary (Host) skill: the same true-story documentaries as documentary.py (a king, a chai seller, an inventor), but told by one of
Company Story's three ready-made cartoon narrators standing in a paper-cut toy-town world, cut between poses or AI video - exactly Company
Story's proven cast/scenes/animate/voice/finish machinery, reused as-is. Only the research and script are different: general true stories,
not just companies, written from the same hook framework as documentary.py.

Best fit: modern or recent true stories (an inventor, a public figure, a meeting) where a cartoon narrator in modern dress doesn't clash with
the story. For a period piece (a king in his court, a historical figure in period dress) the host's ready-made look won't match the era -
documentary.py (no host, real stock footage instead) usually serves those better.

Durations: exactly 1, 3, 5 and 10 minutes."""
from __future__ import annotations

from ..narration import HOOK_GUIDE, pacing_note
from ..series import writers
from . import base, store
from . import company_story as CS
from . import documentary as DOC

ID = "documentary-host"
INFO = {
    "id": ID, "name": "Documentary (Host)", "group": "True stories", "kind": "story",
    "made_for": "The same true stories as Documentary, told by a cartoon narrator standing in a paper-cut toy-town world (Company Story's "
                "look), cut between drawn poses or AI video.",
    "about": "Research first (Wikipedia, every source kept and every number grounded), then a hook-framework script, ONE ready-made narrator "
             "you pick in front of a toy-town backdrop (AI video for each scene, or free paper-puppet motion), paper cards drawn by code so "
             "every number is exact. One narrator, a light underscore, landscape for YouTube or portrait for reels, from 1 to 10 minutes. "
             "Best for modern subjects - the narrator's modern dress can clash with a period story (a king, an ancient inventor); use "
             "Documentary (no host, real footage) for those.",
    "input": "Any true story, e.g. \"the inventor who refused to sell his patent\", \"the chai seller who met the Prime Minister\"",
    "outputs": ["Research with sources", "Script and scene cards", "Narrated video (16:9 or 9:16 reel)"],
    "aspect": "16:9", "aspects": ["16:9", "9:16"], "seconds": [60, 180, 300, 600], "default_seconds": 180, "native_audio": False,
    "examples": ["The chai seller who met the Prime Minister", "The inventor who refused to sell his patent",
                 "How one engineer built his own billion-dollar company"],
    "credit": "Look and cast reused from Company Story; the hook framework follows the 'stakes, big question, head fake, re-hook' shape.",
    "make": [["media", "Research, script and video"], ["prompts", "Research and script only"]],
    "styles": [["2d", "2D paper-cut"]],
    "motions": [["video", "AI video for every scene (Seedance, needs fal.ai credit)"], ["poses", "Paper puppet: swaying character + paper effects (free)"]],
}
CS.SETTINGS.setdefault("palace", "a grand paper-cut palace with banners and tall doors, a throne room glimpsed beyond")
CS.SETTINGS.setdefault("workshop", "a cluttered paper-cut workshop with tools, gears and half-built machines on the benches")
CS.SETTINGS.setdefault("market", "a paper-cut street market or roadside stall, carts, awnings and a crowd passing by")
CS.SETTINGS.setdefault("home", "a humble paper-cut home or village street, modest and warm")
INFO["characters"] = [{"id": k, "name": v["name"], "about": v["about"]} for k, v in CS.CHARACTERS.items()]
INFO["default_cast"] = {"founder": "executive"}
INFO["lengths"] = [{"seconds": n, "scenes": CS.scenes_for(n), "each": CS.scene_seconds(n)} for n in INFO["seconds"]]
STAGES = ("research", "script", "cast", "scenes", "animate", "voice", "finish")
LABELS = {"research": "Research with sources", "script": "Script and cards", "cast": "Narrator character", "scenes": "Scene pictures and poses",
          "animate": "Motion and cards", "voice": "Narration", "finish": "Final video"}

SCRIPT = """You are the head writer of a documentary-shorts channel (the kind of 60-second-to-10-minute videos people watch to the end). A
single cartoon narrator stands in front of each backdrop and tells the story; he never speaks lines of dialogue, only narrates.
""" + HOOK_GUIDE + """
RULES: Use ONLY facts, names, years and numbers from the research. Never invent figures, dates, quotes, places or motives.
Each scene has:
- "narration": English, as many spoken words as the ask gives you for one scene (never more).
- "place": the BACKDROP (no people - the narrator is placed on it afterwards), e.g. "a grand throne room", "a roadside tea stall at dawn".
- "visual": the objects/symbols that tell the moment, no people, no readable text or logos.
- "poses": three gestures for the narrator, each ONLY from: "arms open wide, welcoming", "pointing toward the right", "presenting with one "
  "hand out", "hand on chin, thinking", "holding a tablet or paper", "on the phone", "fists raised, cheering", "standing proud, hands on hips".
- "setting": origin|factory|city|boardroom|world|palace|workshop|market|home (the nearest one), "move": slow push in|slow pull out|pan left|pan right.
- "cards": paper cards: {"type":"title","kicker":"THE TRUE STORY OF","text":"short subject name"} (scene 1 only), {"type":"stat","value":
  "ONE figure from the research","unit":"2-4 words, what it counts and the year"} (at most 2 per scene), {"type":"caption","text":"3-6 word "
  "hook line","accent":"one word to colour red"}, {"type":"year","value":"YYYY"}.
Answer with ONE JSON object: {"title":str,"scenes":[{"purpose":str,"narration":str,"place":str,"visual":str,"poses":[str,str,str],
"setting":str,"move":str,"cards":[...]}]}"""


def _cs_shaped(r: dict) -> dict:
    """documentary.research()'s dict, reshaped so Company Story's norm_script/fix_narration/facts_text (which read founded/founder/home/
    parent/story_moments/milestones/how_it_works/rivals/turning_points) work on it unmodified."""
    return {**r, "founded": "", "founder": "", "home": "", "parent": "", "story_moments": r.get("moments") or [], "milestones": [],
            "how_it_works": [], "rivals": [], "turning_points": []}


def do_research(pid: str) -> None:
    p = store.load(pid)
    base.step(pid, "research", status="working")
    r = _cs_shaped(DOC.research(base.sdict(p), p["subject"], base.logger(pid), CS.scenes_for(float(p.get("seconds") or 180))))
    base.put(pid, research=r, title=r["name"])
    base.step(pid, "research", status="done",
              note=f"{len(r['sources'])} sources, {len(r.get('story_moments') or [])} story moments, {len(r['numbers'])} checked numbers")
    store.say(pid, f"Research ready: {len(r['sources'])} sources.")


def do_script(pid: str) -> None:
    p = store.load(pid)
    base.step(pid, "script", status="working")
    total = float(p.get("seconds") or 180)
    n, secs = CS.scenes_for(total), CS.scene_seconds(total)
    r = p["research"]
    if not writers.uses_ai(base.sdict(p)):
        raise writers.WriterError("Documentary (Host) needs an AI writer for the script (pick Groq or another AI crew in Models); the research is ready.")
    system = writers.directed("avos-documentary-host-writer", SCRIPT)
    lo, hi = CS.words_for(secs)
    head = (f"Write a {n}-scene documentary short about {r['name']}. Each scene is on screen for about {secs} seconds, so each narration is "
            f"{lo}-{hi} spoken words.\nScene jobs in order: {DOC._beats_doc(n)}.\n{pacing_note(n)}\n\n"
            f"Research (the only facts you may use):\n{CS.facts_text(r)}\n\n"
            f"Numbers you may use: {', '.join(sorted(CS.fact_numbers(r), key=lambda x: (len(x), x)))}\n")
    d = writers.ask(base.sdict(p), "story", system, head + f"Write the JSON script, with exactly {n} scenes.", base.logger(pid),
                    max_tokens=4000, temperature=0.5)
    sc = CS.fix_narration(base.sdict(p), r, CS.norm_script(d, r, n), base.logger(pid))
    house_note = CS.directed(sc)
    base.put(pid, script=sc, title=sc["title"])
    dropped = sum(x["dropped"] for x in sc["scenes"])
    fixed = sum(1 for x in sc["scenes"] if x["warning"])
    note = "; ".join(t for t in (f"{dropped} card(s) dropped: their numbers weren't in the research" if dropped else "",
                                 f"{fixed} narration line(s) corrected or flagged" if fixed else "", house_note) if t)
    base.step(pid, "script", status="done", note=note)


# cast / scenes / animate / voice / finish are Company Story's own, proven stages: they only ever read generic
# fields (script.scenes[].picture/pose_pics/video/voice, aspect, characters.founder), so they work unmodified here.
RUN = {"research": do_research, "script": do_script, "cast": CS.do_cast, "scenes": CS.do_scenes, "animate": CS.do_animate,
       "voice": CS.do_voice, "finish": CS.do_finish}
outputs_of = CS.outputs_of
last_stage = CS.last_stage
reset = CS.reset
