"""Ink Cel Film: any story as an animated short that looks like an old hand-inked cartoon cel, drawn fully in code.

This is the Ink Cel Animator prompt built as a skill with its own render engine (`inkcel/`): no picture model, no video
model, no stock art. The writer crew writes the script, three titles, the cast, the sets, the locked palette and the
shot list as JSON; everything after that is code:

  plan     script (present tense, opens mid-moment, ~3.5 words a second), 3 titles, facts to check, cast, sets, palette,
           one shot per clause (who, expression, body action, camera, framing, prop)
  voice    edge-tts narration with a time for every word; every shot, action and caption hangs on those times
  design   the design sheet (every lead with all their heads, the sets, the palette) and a contact sheet, one still per shot
  film     every frame: jointed cut-out rigs posed on springs, sets in depth layers with parallax, background life,
           blur-whips between shots, the old-cartoon finish, then word-timed captions, encoded at CRF 17

Where it differs from the prompt, on purpose: shapes are drawn with Pillow polygons at 2x rather than SVG through
rsvg-convert (the service has no librsvg; the ink polygons are the same), and sound is the narration only (no effects
pack upload yet).
"""
from __future__ import annotations

import io
import json
import re
from typing import Any

from ..series import writers
from . import base, store
from .inkcel import cast as C, film as F, props as P, sets as S

ID = "ink-cel-film"
ADDED = "2026-12-08"
QUALITY = {"hd": (1080, 1920), "fast": (720, 1280)}
INFO = {
    "id": ID, "name": "Ink Cel Film (drawn in code)", "group": "Story films", "kind": "inkcel", "added": ADDED,
    "made_for": "Any story as an old hand-inked cartoon: caricature cast, two-tone light, word-timed captions, drawn frame by frame in code",
    "about": "The Ink Cel Animator workflow with its own render engine. The AI writes the script, three titles, the cast, the sets, a locked "
             "palette and a shot per clause; then every frame is drawn in code: dip-pen ink that swells and tapers, jointed cut-out "
             "characters with a head for every expression, sets in depth layers, blur-whips between shots and the old-cartoon print finish. "
             "No picture or video model, so a run costs nothing but the writer.",
    "input": "A true event, a legend, a \"what if\", or a topic. Or paste your own script (45+ words) and it is kept word for word",
    "outputs": ["The script and shot list", "The design sheet", "One still per shot", "The film"],
    "aspect": "9:16", "aspects": ["9:16"], "seconds": [10, 30, 60, 90], "default_seconds": 60, "native_audio": True, "free": True,
    "examples": ["The king who melted his kingdom's coins", "The Great Emu War of 1932", "A baker who bet his shop on one cake",
                 "What if the moon disappeared for a day"],
    "credit": "Follows the Ink Cel Animator prompt (style, structure, build and gotchas), with AVOS's own Python render engine.",
    "make": [["media", "Script, design and film"], ["prompts", "Script and shot list only"]],
    "cta": ["Write the script and shots", "Make the film"],
    "note": "Needs an AI writer for the script and shot list (or paste your own script), and internet for the voice (edge-tts). "
            "Drawing takes about 5 minutes per minute of film at 720x1280, about 12 at 1080x1920. Check the facts list in the plan "
            "before you post a true story.",
    "motions": [["fast", "720x1280 (faster)"], ["hd", "1080x1920 (full HD, slower)"]],
    "motions_label": "Size",
    "slow": "Every frame is drawn one by one: about 5-12 minutes per minute of film", "slow_label": "drawn in code",
}
INFO["lengths"] = [{"seconds": n, "scenes": max(1, round(n / 2.3)), "each": 2.3} for n in INFO["seconds"]]
STAGES = ("plan", "voice", "design", "film")
LABELS = {"plan": "Script, titles and shot list", "voice": "The voice", "design": "Design sheet and shot stills", "film": "The film"}
WORDS_PER_SECOND = 3.5

PLAN = f"""You are the writer and director of an animated short in an old hand-inked cartoon-cel style. Answer with ONE JSON object and nothing else.

THE SCRIPT
- Open in the middle of the worst or strangest moment, in present tense, in one line. Then: who this is, what they wanted, the turn,
  the twist, and one closing line that lands the point. Short sentences. About {WORDS_PER_SECOND} words a second, almost no pauses.
- True stories: keep every fact true. List each factual claim in "facts" with "sure": true only if you are confident; never invent quotes,
  numbers or names. Historical figures are fine as caricatures. Never a real living person; never a known cartoon character.
- If the person gave their own script, use it EXACTLY, word for word.

TITLES: three, in the form "He [did X] for [Y]" or "How [someone] [outcome]".

CAST (1-3, new and original): every lead gets one silhouette feature readable across a room. Vary the builds: one huge, one thin, one short.
  build: {"|".join(C.BUILDS)}   features (1-2): {"|".join(C.FEATURES)}   hat: {"|".join(C.HATS)}
  age: old|middle|young   outfit: accent1|accent2|blue|pale   pattern: plaid|brocade|dots|plain

SETS (1-3), built from the story. kind: {"|".join(S.KINDS)}
PALETTE: lock 5 colours from the story's world: blue (cobalt or periwinkle), skin (one warm tone for the whole cast: hot pink, salmon or
orange-red), pale (cream or lilac), accent1 and accent2 (gold, red, green...). time: day|night.

SHOTS: break the script into clauses; one shot per clause, in order, and the shot texts together must be the script word for word.
Each shot: text (the clause), set, who (cast ids on screen), focus (who acts), expr ({"|".join(C.EXPRESSIONS)}), expr2 (optional change
mid-shot), action ({"|".join(F.ACTIONS)}), react (optional {{"who": id, "expr": ...}}: a second character reacting - in at least a
quarter of the shots), prop (every noun gets a visual; one of: {"|".join(P.PROPS)}; or ""), framing (close|wide|insert|reaction: cycle
close-up, wide, prop insert, reaction; never the same twice in a row; insert needs a prop), camera ({"|".join(F.CAMERAS)}).
If a clause cannot be acted out, rewrite the clause (unless the person gave their own script).

JSON: {{"titles":["..","..",".."],"title":"..","script":"..","facts":[{{"claim":"..","sure":true}}],"palette":{{"blue":"#..","skin":"#..","pale":"#..","accent1":"#..","accent2":"#.."}},
"time":"day","cast":[{{"id":"..","name":"..","build":"..","features":[".."],"hat":"..","age":"..","outfit":"..","pattern":".."}}],
"sets":[{{"id":"..","kind":".."}}],"shots":[{{"text":"..","set":"..","who":[".."],"focus":"..","expr":"..","expr2":null,"action":"..","react":null,"prop":"..","framing":"..","camera":".."}}]}}"""


def subject_of(text: str) -> str:
    """Keep a pasted script whole (the default subject is cut at 120 characters)."""
    return str(text or "").strip()[:6000]


def own_script(subject: str) -> str | None:
    return " ".join(subject.split()) if len(subject.split()) >= 45 else None


def _size(p: dict) -> tuple[int, int]:
    return QUALITY.get(p.get("motion") or "fast", QUALITY["fast"])


def outputs_of(p: dict) -> list[dict]:
    return [{"key": "design", "step": "design", "title": "Design sheet: cast, heads, sets, palette", "kind": "image", "file": p.get("design"), "prompt": "plan"},
            {"key": "stills", "step": "design", "title": "One still per shot", "kind": "image", "file": p.get("stills"), "prompt": "script"},
            {"key": "final", "step": "film", "title": "The film", "kind": "video", "file": p.get("video"), "prompt": None}]


def last_stage(p: dict) -> str:
    return "plan" if p.get("media") == "prompts" else "film"


def reset(p: dict, step: str, n: int | None = None) -> None:
    order = STAGES[STAGES.index(step):]
    for st in order:
        p.setdefault("steps", {}).pop(st, None)
    if "plan" in order:
        p.pop("plan", None)
        (p.get("prompts") or {}).pop("plan", None)            # the script (edited or not) is kept and planned again
    if "voice" in order:
        p.pop("words", None)
    if "design" in order:
        p.pop("design", None)
        p.pop("stills", None)
    if "film" in order:
        p.pop("video", None)


# ---------- stages ----------
def do_plan(pid: str) -> None:
    p = store.load(pid)
    base.step(pid, "plan", status="working")
    s = base.sdict(p)
    script = (p.get("prompts") or {}).get("script") or own_script(p["subject"])
    seconds = int(p.get("seconds") or INFO["default_seconds"])
    if not writers.uses_ai(s):
        if not script:
            raise RuntimeError("This skill needs an AI writer for the script and shot list. Pick one in Models, or paste your own script (45+ words).")
        plan = F.normalize({}, script)
        base.put(pid, plan=plan, title=plan["title"], prompts={"script": script, "plan": json.dumps(_brief(plan), indent=1, ensure_ascii=False)[:20000]})
        base.step(pid, "plan", status="done", note=f"Your script, {len(plan['shots'])} shots planned without an AI writer (one cast and set)")
        return
    ask = (f"The person's own script (use it exactly, word for word):\n{script}" if script
           else f"Story or topic: {p['subject']}\nLength: about {int(seconds * WORDS_PER_SECOND)} words ({seconds} seconds).")
    out = writers.ask(s, "story", writers.system("avos-ink-cel", PLAN), ask, base.logger(pid), max_tokens=7000, temperature=.7)
    if not isinstance(out, dict) or not str(out.get("script") or script or "").strip():
        raise writers.WriterError("The AI writer didn't return a usable plan. Try again, or pick another AI crew (Models).")
    text = script or " ".join(str(out.get("script")).split())
    plan = F.normalize(out, text)
    unsure = [f["claim"] for f in plan["facts"] if isinstance(f, dict) and not f.get("sure")]
    base.put(pid, plan=plan, title=plan["title"],
             prompts={"script": text, "plan": json.dumps(_brief(plan), indent=1, ensure_ascii=False)[:20000]})
    note = f"{len(text.split())} words, {len(plan['shots'])} shots, {len(plan['cast'])} characters, {len(plan['sets'])} sets. Titles: " + " / ".join(plan["titles"] or [plan["title"]])
    if unsure:
        note += f". Could not confirm: {'; '.join(unsure[:3])}"
    base.step(pid, "plan", status="done", note=note[:600])


def _brief(plan: dict) -> dict:
    """What the person reads: titles, facts, cast, sets, palette and the shot list."""
    return {"titles": plan["titles"], "facts": plan["facts"], "palette": plan["palette"], "time": plan["time"],
            "cast": [{k: c[k] for k in ("id", "name", "build", "features", "hat", "age")} for c in plan["cast"]],
            "sets": plan["sets"], "shots": [{k: v for k, v in sh.items() if v} for sh in plan["shots"]]}


def do_voice(pid: str) -> None:
    from ..kits import voice as V
    p = store.load(pid)
    base.step(pid, "voice", status="working")
    _need_edge_tts()
    script = (p.get("prompts") or {}).get("script") or p["plan"]["shots"] and " ".join(sh["text"] for sh in p["plan"]["shots"])
    info = V.narrate(script, p.get("voice") or "male", store.pdir(pid))
    words = json.loads((store.pdir(pid) / "words.json").read_text("utf-8"))
    base.put(pid, words=words, voiceFile=info["file"])
    base.step(pid, "voice", status="done", model="edge-tts", note=f"{info['seconds']:.0f} s, {info['words']} words timed")


def _need_edge_tts() -> None:
    import importlib.util
    if importlib.util.find_spec("edge_tts") is None:
        import subprocess
        import sys
        for extra in ([], ["--break-system-packages"]):
            if subprocess.run([sys.executable, "-m", "pip", "install", "-q", *extra, "edge-tts"], capture_output=True).returncode == 0:
                break
        importlib.invalidate_caches()


def _film(p: dict, W: int, H: int, log=None) -> F.Film:
    return F.Film(p["plan"], p.get("words") or [], W, H, F.build_assets(p["plan"], W, log))


def do_design(pid: str) -> None:
    p = store.load(pid)
    base.step(pid, "design", status="working")
    W, H = QUALITY["fast"]
    say = lambda m: store.say(pid, m)  # noqa: E731
    film = _film(p, W, H, say)
    sheet = F.design_sheet(p["plan"], film.A)
    b = io.BytesIO()
    sheet.save(b, "JPEG", quality=88)
    stills = []
    for i in range(len(p["plan"]["shots"])):
        base.check(pid)
        stills.append(film.still(i))
    cs = F.contact_sheet(stills, 4, 270, [f"{i + 1}. {sh['framing']}: {sh['text']}" for i, sh in enumerate(p["plan"]["shots"])])
    c = io.BytesIO()
    cs.save(c, "JPEG", quality=86)
    t = io.BytesIO()
    stills[0].save(t, "JPEG", quality=86)
    base.put(pid, design=base.write(pid, "design.jpg", b.getvalue()), stills=base.write(pid, "stills.jpg", c.getvalue()),
             thumb=base.write(pid, "thumb.jpg", t.getvalue()))
    base.step(pid, "design", status="done", note=f"{len(film.A.rigs)} characters x {len(C.EXPRESSIONS)} heads, {len(film.A.sets)} sets, {len(stills)} shot stills")


def do_film(pid: str) -> None:
    from .. import config
    p = store.load(pid)
    W, H = _size(p)
    base.step(pid, "film", status="working")
    film = _film(p, W, H)
    out = store.pdir(pid) / "final.mp4"

    def prog(i: int, n: int) -> None:
        base.put(pid, progress={"pct": round(100 * i / n, 1), "text": f"Drawing frame {i} of {n}", "t": store.now()})

    F.encode(film.frames(lambda: base.check(pid), prog), out, W, H, config.ffmpeg(), store.pdir(pid) / "voice.mp3")
    base.put(pid, video=out.name, finalSeconds=round(film.duration, 1), progress=None)
    base.step(pid, "film", status="done", model="drawn in code",
              note=f"{film.n} frames at {W}x{H}, {len(p['plan']['shots'])} shots joined with blur-whips; no picture or video model")


RUN = {"plan": do_plan, "voice": do_voice, "design": do_design, "film": do_film}
