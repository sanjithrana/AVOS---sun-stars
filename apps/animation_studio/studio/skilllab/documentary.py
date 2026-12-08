"""Documentary skill: name any true story (a person, an event, an invention, "the chai seller who met the PM") and get a narrated 16:9
short, built like the hooky, re-hooking documentaries people watch to the end, with NO cartoon host — just real Pexels stock footage where it
fits, title/stat/caption cards burned on top (same renderer Company Story uses), and a plain generated or drawn backdrop as the last resort.

  research   Wikipedia (the article plus a "History of ..." one when there is one), every source kept and every number grounded: a card or a
             line of narration may only use a number that is actually written in a source.
  script     one scene per beat, written from the hook framework (narration.py): don't open at zero, climb in small peaks, re-hook every scene.
  scenes     per scene: try real stock footage first (Pexels, free with a key in Settings); if there is no good clip, fall back to a generated
             still (or a plain drawn card when no picture model is set up either) - then the title/stat/caption/year cards are burned on top.
  voice      one narrator (reuses Company Story's voice step - a silent result stops the run with the reason)
  finish     joins the scenes with the voice and a light documentary underscore (never shorter than the length asked for)

Durations: exactly 1, 3, 5 and 10 minutes, matching how these are actually paced and watched."""
from __future__ import annotations

import json
import re
from datetime import datetime
from typing import Any, Callable

from ..narration import HOOK_GUIDE, pacing_note
from ..series import media, stock, writers
from . import base, cards, compose, store
from . import company_story as _CS
from .company_story import (_about, _num_tokens, checked, directed, scene_seconds, scenes_for, story_text, wiki_article, words_for)

ID = "documentary"
INFO = {
    "id": ID, "name": "Documentary", "group": "True stories", "kind": "story",
    "made_for": "Give any true story - a person, an event, an invention, a meeting - and it researches it, writes it like a documentary "
                "short built to be watched to the end, and cuts it with real stock footage and number cards. No cartoon host.",
    "about": "Research first (Wikipedia, every source kept and every number grounded), then a hook-framework script (don't start at zero, "
             "re-hook every scene), cut over real Pexels stock footage where it fits, title/stat/caption cards on top, one narrator, a light "
             "underscore. Landscape for YouTube or portrait for reels, from 1 to 10 minutes.",
    "input": "Any true story, e.g. \"the king who was once the poorest man in his village\", \"the chai seller who met the Prime Minister\", "
             "\"how a watchmaker beat the clock\", \"the first billionaire in history\"",
    "outputs": ["Research with sources", "Script and cards", "Narrated video (16:9 or 9:16 reel)"],
    "aspect": "16:9", "aspects": ["16:9", "9:16"], "seconds": [60, 180, 300, 600], "default_seconds": 180, "native_audio": False,
    "examples": ["The king who was once the poorest man in his village", "The chai seller who met the Prime Minister",
                 "How a watchmaker beat the clock", "The first billionaire in history"],
    "credit": "The hook framework follows the 'stakes, big question, head fake, re-hook' shape used by retention-first short-form creators.",
    "make": [["media", "Research, script and video"], ["prompts", "Research and script only"]],
}
INFO["lengths"] = [{"seconds": n, "scenes": scenes_for(n), "each": scene_seconds(n)} for n in INFO["seconds"]]
STAGES = ("research", "script", "scenes", "voice", "finish")
LABELS = {"research": "Research with sources", "script": "Script and cards", "scenes": "Scene footage and cards", "voice": "Narration",
          "finish": "Final video"}
UA = "AVOS-animation-studio/1.1 (documentary skill; local app)"

BEATS = ["the HOOK: the single most astonishing true fact, dropped on the viewer with no run-up", "the BIG QUESTION: enough context that a "
         "question forms before you answer it", "the HEAD FAKE: let the facts lead one way, then the true turn", "what happened next, in order",
         "a reversal, a cost or a complication the research gives you", "where it stands now", "the TAKEAWAY: the real lesson, in one or two lines"]

RESEARCH = """You are the research desk for a true-story documentary channel (kings, inventors, ordinary people who did one extraordinary thing).
You get long source texts (Wikipedia articles, sometimes a separate history article). Dig out the STORY: the striking fact, what led to it, the
turn, and where it stands now.
Answer with ONE JSON object only:
{"name":"the short common name of the subject","kind":"person|event|invention|place|era|thing",
 "origin":"one or two sentences: who or what this is and how the story begins, with concrete details from the sources",
 "moments":[{"year":"YYYY or empty","title":"3-6 word name","what":"2-3 sentences with concrete details from the source: the place, the people, "
 "what was at stake, what happened, exact figures as written","kind":"hook|setup|turn|climax|legacy","source":<n>}],
 "numbers":[{"value":"ONE exact figure as written in the source","label":"what it counts","year":"year it refers to or empty","source":<n>}],
 "unknowns":["what the sources leave unclear or where they disagree"]}
Rules:
- Use ONLY the source texts, never outside knowledge or memory. If a famous anecdote is not in the sources, leave it out.
- Every year and number must be written in the cited source.
- 5-8 moments, in time order, covering as many of hook, setup, turn, climax and legacy as the sources support: these are what the video is built on.
- Up to 10 numbers, each with the year it refers to when the source gives one.
- Leave a field empty rather than guess."""

SCRIPT = """You are the head writer of a documentary-shorts channel (the kind of 60-second-to-10-minute videos people watch to the end). You turn
researched facts into a story told like a smart friend who just found this out, never like an encyclopedia.
""" + HOOK_GUIDE + """
RULES: Use ONLY facts, names, years and numbers from the research. Never invent figures, dates, quotes, places or motives; if a detail is not in
the research, leave it out and tell the story with what is known.
Each scene has:
- "narration": English, as many spoken words as the ask gives you for one scene (never more). Build each scene on a researched moment.
- "visual": 3-8 words, concrete and filmable (what a real documentary camera would show for this beat), used to search free stock footage -
  e.g. "an old pocket watch on a workbench", "a crowded tea stall at dawn", "a king's empty throne room". No people's faces named, no logos, no text.
- "place": a short setting description, used only if no stock footage matches.
- "cards": at most one of {"type":"title","kicker":"THE TRUE STORY OF","text":"short subject name"} (scene 1 only), {"type":"stat","value":
  "ONE figure copied exactly from the research","unit":"2-4 words saying what it counts and the year"} (at most 2 per scene, only researched
  figures), {"type":"caption","text":"3-6 word hook line","accent":"the one word to colour red","big":true for a quote-like opening line}, or
  {"type":"year","value":"YYYY"}.
The title is a YouTube title built only from research facts.
Answer with ONE JSON object: {"title":str,"scenes":[{"purpose":str,"narration":str,"visual":str,"place":str,"cards":[...]}]}"""

FIX = """You check a documentary script against its research. Some narration lines use numbers or years that are NOT in the research. Rewrite each
line given so it keeps its meaning and length but uses only numbers and years that appear in the research, or no numbers at all.
Answer with ONE JSON object: {"lines":{"<scene number>":"rewritten narration"}}"""


def _int(v: Any) -> int | None:
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


def _s(v: Any, n: int = 400) -> str:
    return " ".join(str(v or "").split())[:n]


# ---------- research ----------
def research(s: dict, subject: str, log: Callable[[dict], None] | None = None, scenes: int = 6) -> dict:
    from ..explainer import research as R
    srcs: list[dict] = []
    for q in (subject, f"History of {subject}"):
        try:
            for x in R.find(q, 2 if q == subject else 1):
                if x["url"] not in {y["url"] for y in srcs} and (q == subject and not srcs or _about(subject, x)):
                    srcs.append(x)
        except R.ResearchError as e:
            if q == subject and not srcs:
                raise RuntimeError(f"Research found nothing for “{subject}”: {e}. Check the spelling, or try a fuller name.") from e
    srcs = [x for x in srcs if not re.match(r"(list|lists|index|outline) of ", x.get("title", ""), re.I)][:3] or srcs[:1]
    if srcs:
        full, url = wiki_article(srcs[0]["title"])
        if len(full) > len(srcs[0].get("text") or ""):
            srcs[0] = {**srcs[0], "text": story_text(full), "url": srcs[0].get("url") or url}
        hist, hurl = wiki_article(f"History of {srcs[0]['title']}")
        if len(hist) > 2000 and hurl not in {x["url"] for x in srcs}:
            srcs.insert(1, {"title": f"History of {srcs[0]['title']}", "url": hurl, "text": story_text(hist, 14000)})
            srcs[0] = {**srcs[0], "text": srcs[0]["text"][:14000]}
    srcs = srcs[:4]
    out: dict[str, Any] = {"sources": [{"title": x["title"], "url": x["url"]} for x in srcs], "status": "ok"}
    allowed = set().union(*[_num_tokens(x["text"]) for x in srcs]) if srcs else set()
    data = None
    if writers.uses_ai(s):
        body = "\n\n".join(f"[Source {i + 1}] {x['title']}\n{x['text']}" for i, x in enumerate(srcs))
        data = writers.ask(s, "story", writers.system("avos-documentary", RESEARCH), f"Subject: {subject}\n\n{body}\n\nWrite the JSON.",
                           log, max_tokens=4000, temperature=0.1)
    if not isinstance(data, dict):
        data = {"name": subject.strip().title() if subject.islower() else subject.strip(), "kind": "thing", "origin": "", "moments": [],
               "numbers": [], "unknowns": []}
    src = lambda i: out["sources"][i - 1] if isinstance(i, int) and 0 < i <= len(out["sources"]) else None  # noqa: E731
    now = datetime.now().year
    moments = []
    for m in data.get("moments") or []:
        if not isinstance(m, dict) or not _s(m.get("what")):
            continue
        y = _s(m.get("year"), 4)
        y = y if re.fullmatch(r"\d{4}", y) and int(y) <= now and y in allowed else ""
        if checked(_s(m.get("what"), 600) + " " + _s(m.get("title"), 80), allowed):
            moments.append({"year": y, "title": _s(m.get("title"), 80), "what": _s(m.get("what"), 600), "kind": _s(m.get("kind"), 20),
                            "source": src(_int(m.get("source")))})
    nums = []
    for m in data.get("numbers") or []:
        if isinstance(m, dict) and len(_num_tokens(_s(m.get("value")))) == 1 and checked(_s(m.get("value")) + " " + _s(m.get("year")), allowed):
            nums.append({"value": _s(m.get("value"), 40), "label": _s(m.get("label"), 60), "year": _s(m.get("year"), 10), "source": src(_int(m.get("source")))})
    unknowns = [_s(x) for x in data.get("unknowns") or []][:3]
    out.update(name=_s(data.get("name"), 60) or subject, kind=_s(data.get("kind"), 20) or "thing", origin=_s(data.get("origin")),
               moments=moments[:max(8, scenes)], numbers=nums[:max(10, scenes)], unknowns=unknowns[:4])
    out["allowed"] = sorted(allowed)
    return out


def facts_text(r: dict) -> str:
    lines = [f"Subject: {r['name']} ({r['kind']})"]
    if r.get("origin"):
        lines.append(f"Origin: {r['origin']}")
    lines += [f"Moment{' (' + m['year'] + ')' if m.get('year') else ''} [{m.get('kind') or 'moment'}] {m['title']}: {m['what']}" for m in r.get("moments") or []]
    lines += [f"Number: {n['value']} {n['label']}" + (f" (as of {n['year']})" if n.get("year") else "") for n in r.get("numbers") or []]
    if r.get("unknowns"):
        lines.append("Unclear: " + " | ".join(r["unknowns"]))
    return "\n".join(lines)


def fact_numbers(r: dict) -> set[str]:
    return _num_tokens(facts_text(r)) | {str(datetime.now().year)}


# ---------- script ----------
def _beats_doc(n: int) -> str:
    if n <= len(BEATS):
        return "; ".join(f"{i + 1}. {b}" for i, b in enumerate(BEATS[:n]))
    order = (BEATS[:-1] * ((n // (len(BEATS) - 1)) + 1))[: n - 1] + [BEATS[-1]]
    return "; ".join(f"{i + 1}. {b}" for i, b in enumerate(order))


def norm_script(d: Any, r: dict, n: int) -> dict:
    allowed = fact_numbers(r)
    if not isinstance(d, dict) or not isinstance(d.get("scenes"), list) or not d["scenes"]:
        raise writers.WriterError("The AI writer didn't return a usable script. Try again, or pick another AI crew.")
    scenes = []
    for i, sc in enumerate(d["scenes"][:n]):
        sc = sc if isinstance(sc, dict) else {}
        narr = _s(sc.get("narration"))
        keep, dropped = [], 0
        for c in sc.get("cards") or []:
            if not isinstance(c, dict) or c.get("type") not in ("title", "stat", "caption", "year"):
                continue
            c = {k: (v if isinstance(v, bool) else " ".join(str(v).split())[:60]) for k, v in c.items() if isinstance(v, (str, int, float, bool))}
            if c["type"] == "title":
                if i:
                    continue
                c["text"] = (c.get("text") or r["name"])[:40]
            if c["type"] == "stat" and len(_num_tokens(c.get("value", ""))) != 1:
                dropped += 1
                continue
            if not checked(" ".join(str(v) for k, v in c.items() if k != "type"), allowed):
                dropped += 1
                continue
            keep.append(c)
        if i == 0 and not any(c["type"] == "title" for c in keep):
            keep.insert(0, {"type": "title", "kicker": "THE TRUE STORY OF", "text": r["name"]})
        stats = [c for c in keep if c["type"] == "stat"][:2]
        keep = [c for c in keep if c["type"] != "stat"] + stats
        caps = [c for c in keep if c["type"] == "caption"]
        keep = [c for c in keep if c["type"] != "caption"] + caps[:1]
        scenes.append({"n": i + 1, "purpose": _s(sc.get("purpose") or BEATS[i % len(BEATS)], 160), "narration": narr,
                       "visual": _s(sc.get("visual"), 120), "place": _s(sc.get("place"), 240), "cards": keep, "dropped": dropped,
                       "move": "slow push in", "setting": "", "rival": False,
                       "warning": "" if checked(narr, allowed) else "The narration has a number the research doesn't show."})
    if len(scenes) < n:
        raise writers.WriterError(f"The AI writer wrote {len(scenes)} of {n} scenes. Try again.")
    title = _s(d.get("title"), 100)
    if not title or not checked(title, allowed):
        title = f"{r['name']}: The True Story"
    return {"title": title, "scenes": scenes}


def _sentences(t: str) -> list[str]:
    return [x for x in re.split(r"(?<=[.!?])\s+", t.strip()) if x]


def fix_narration(s: dict, r: dict, sc: dict, log: Callable[[dict], None] | None = None) -> dict:
    allowed = fact_numbers(r)
    bad = [x for x in sc["scenes"] if not checked(x["narration"], allowed)]
    if not bad:
        return sc
    lines: dict = {}
    try:
        got = writers.ask(s, "story", writers.system("avos-documentary-check", FIX),
                          "Research:\n" + facts_text(r) + "\n\nLines to fix:\n" + json.dumps({str(x["n"]): x["narration"] for x in bad}, ensure_ascii=False),
                          log, max_tokens=1200, temperature=0.2)
        lines = (got or {}).get("lines") or {} if isinstance(got, dict) else {}
    except Exception:  # noqa: BLE001 - the cut below still makes it safe
        lines = {}
    for x in bad:
        new = _s(lines.get(str(x["n"])))
        if new and checked(new, allowed) and len(new.split()) >= 8:
            x["narration"], x["warning"] = new, "Rewritten: the first line used a number the research doesn't show."
            continue
        kept = [t for t in _sentences(x["narration"]) if checked(t, allowed)]
        if len(" ".join(kept).split()) >= 6:
            x["narration"], x["warning"] = " ".join(kept), "A sentence with a number the research doesn't show was cut."
        else:
            x["warning"] = "The narration has a number the research doesn't show: edit it before you share the video."
    return sc


def script(s: dict, r: dict, n: int, log: Callable[[dict], None] | None = None, secs: int = 10) -> dict:
    if not writers.uses_ai(s):
        raise writers.WriterError("Documentary needs an AI writer for the script (pick Groq or another AI crew in Models); the research is ready.")
    system = writers.directed("avos-documentary-writer", SCRIPT)
    lo, hi = words_for(secs)
    head = (f"Write a {n}-scene documentary short about {r['name']}. Each scene is on screen for about {secs} seconds, so each narration is "
            f"{lo}-{hi} spoken words.\nScene jobs in order: {_beats_doc(n)}.\n{pacing_note(n)}\n\n"
            f"Research (the only facts you may use):\n{facts_text(r)}\n\nNumbers you may use: {', '.join(sorted(fact_numbers(r), key=lambda x: (len(x), x)))}\n")
    d = writers.ask(s, "story", system, head + f"Write the JSON script, with exactly {n} scenes.", log, max_tokens=4000, temperature=0.5)
    sc = fix_narration(s, r, norm_script(d, r, n), log)
    house_note = directed(sc)
    sc["house_note"] = house_note
    return sc


# ---------- scenes: real footage first, a generated still next, a drawn card last ----------
def _still_fallback(w: int, h: int, sc: dict) -> bytes:
    """No stock match and no picture model: a plain, calm paper-card background so the run never stops on a scene."""
    bg = compose.paper_scene(w, h, seed=sc.get("n") or 1)
    return bg


def _backdrop(pid: str, p: dict, sc: dict, s: dict, w: int, h: int, secs: float) -> tuple[Any, str]:
    """`src` for cards.burn: a stock clip path, a still picture (as a one-item list), or a drawn fallback (also a list)."""
    aspect = p.get("aspect") or "16:9"
    seed = media.seed_of(pid, sc["n"], sc.get("version", 1))
    if stock.ready():
        try:
            raw = stock.clip(sc.get("visual") or sc.get("place") or p.get("subject") or "", secs, aspect, seed)
            path = store.pdir(pid) / f"S{sc['n']:02d}_stock.mp4"
            path.write_bytes(raw)
            return path, "stock footage (Pexels)"
        except Exception as e:  # noqa: BLE001 - a generated or drawn backdrop keeps the run going
            store.say(pid, f"Scene {sc['n']}: no stock footage match ({str(e)[:140]}). Trying a generated picture instead.", "warn")
    prompt = (f"A real, well-lit documentary photograph. SCENE: {sc.get('place') or sc.get('visual') or ''}. {sc.get('visual') or ''}. "
              "Natural light, true-to-life colour, no text, no logos, no watermark, no people's faces in close-up.")
    try:
        img, info = media.picture(prompt, [], w, h, seed, f"{pid}-S{sc['n']}", s=s)
        return [img], str(info.get("model") or "")
    except Exception as e:  # noqa: BLE001
        store.say(pid, f"Scene {sc['n']}: no picture model ready either ({str(e)[:140]}). Drew a plain backdrop in code instead.", "warn")
        return [_still_fallback(w, h, sc)], "drawn in code"


def do_research(pid: str) -> None:
    p = store.load(pid)
    base.step(pid, "research", status="working")
    r = research(base.sdict(p), p["subject"], base.logger(pid), scenes_for(float(p.get("seconds") or 180)))
    base.put(pid, research=r, title=r["name"])
    base.step(pid, "research", status="done",
              note=f"{len(r['sources'])} sources, {len(r.get('moments') or [])} moments, {len(r['numbers'])} checked numbers")
    store.say(pid, f"Research ready: {len(r['sources'])} sources.")


def do_script(pid: str) -> None:
    p = store.load(pid)
    base.step(pid, "script", status="working")
    total = float(p.get("seconds") or 180)
    sc = script(base.sdict(p), p["research"], scenes_for(total), base.logger(pid), secs=scene_seconds(total))
    base.put(pid, script=sc, title=sc["title"])
    dropped = sum(x["dropped"] for x in sc["scenes"])
    note = f"{dropped} card(s) dropped: their numbers weren't in the research" if dropped else ""
    base.step(pid, "script", status="done", note=note or (sc.get("house_note") or ""))


def do_scenes(pid: str) -> None:
    from .. import config
    p = store.load(pid)
    s, aspect = base.sdict(p), (p.get("aspect") or "16:9")
    w, h = base.SIZES.get(aspect, base.SIZES["16:9"])
    secs = scene_seconds(float(p.get("seconds") or 180))
    base.step(pid, "scenes", status="working")
    d = store.pdir(pid)
    engines: list[str] = []
    for sc in p["script"]["scenes"]:
        base.check(pid)
        if sc.get("video") and store.file_path(pid, sc["video"]):
            continue
        src, engine = _backdrop(pid, p, sc, s, w, h, secs + 3)
        engines.append(engine)
        out = cards.burn(src, sc["cards"], d / f"S{sc['n']:02d}.mp4", w, h, secs + 3, config.ffmpeg(), active=secs + 0.5)
        store.update(pid, lambda q, n=sc["n"], name=out.name: q["script"]["scenes"][n - 1].update(video=name))
    kinds = sorted(set(engines))
    base.step(pid, "scenes", status="done", model=" + ".join(kinds) or None,
              note="" if kinds == ["stock footage (Pexels)"] else
              "Add a free Pexels key in Settings (Images & video) for real stock footage on every scene." if "stock footage (Pexels)" not in kinds else "")


def outputs_of(p: dict) -> list[dict]:
    scenes = (p.get("script") or {}).get("scenes") or []
    out = [{"key": f"scene{sc['n']}", "step": "scenes", "title": f"{sc['n']}. {(sc.get('purpose') or sc.get('visual') or 'Scene').strip()[:40]}",
            "kind": "video" if sc.get("video") else "text", "file": sc.get("video"), "prompt": None} for sc in scenes]
    out.append({"key": "final", "step": "finish", "title": "The film", "kind": "video", "file": p.get("video"), "prompt": None})
    return out


# voice and finish are already fully generic (scenes[].voice/video, aspect, music): reused as-is from Company Story.
RUN = {"research": do_research, "script": do_script, "scenes": do_scenes, "voice": _CS.do_voice, "finish": _CS.do_finish}


def last_stage(p: dict) -> str:
    return "script" if p.get("media") == "prompts" else "finish"


def reset(p: dict, step: str, n: int | None = None) -> None:
    order = STAGES[STAGES.index(step):]
    scenes = (p.get("script") or {}).get("scenes") or []
    for st in order:
        p.setdefault("steps", {}).pop(st, None)
        if st == "research":
            p.pop("research", None)
        if st in ("research", "script"):
            p.pop("script", None)
        if st in ("research", "script", "scenes"):
            for sc in scenes:
                if n is None or sc.get("n") == n:
                    sc.pop("video", None)
        if st in ("research", "script", "scenes", "voice"):
            for sc in scenes:
                if n is None or sc.get("n") == n:
                    sc.pop("voice", None)
                    sc.pop("voice_seconds", None)
        if st in ("research", "script", "scenes", "voice", "finish"):
            p.pop("video", None)
            p.pop("finalSeconds", None)
    p["version"] = int(p.get("version", 1)) + 1
