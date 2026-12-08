"""Real-Footage Documentary: a narrated short cut from real motion footage out of open archives, with no paid video model.

  plan      the script as lines, each with 2-3 footage searches (and facts to check)
  voice     edge-tts narration with a time for every word
  footage   for each line, a real clip from Wikimedia Commons or NASA (and Pexels if you have a key): searched, ranked by
            how well its title matches, downloaded at the smallest size that works, every clip credited
  cut       each clip trimmed to its line's spoken time, framed to the shape with a slow drift, joined, narrated,
            captioned word by word; the credits go with the video

Idea from OpenMontage's documentary-montage pipeline (real footage instead of animated stills); written for AVOS, none
of its code is used.
"""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

from .. import config
from ..series import openfootage as OF, stock, writers
from . import base, store

ID = "real-footage-doc"
ADDED = "2026-12-08"
SIZES = {"9:16": (720, 1280), "16:9": (1280, 720), "1:1": (1080, 1080)}
WPS = 2.6
INFO = {
    "id": ID, "name": "Real-Footage Documentary", "group": "Story films", "kind": "documentary", "added": ADDED, "free": True,
    "made_for": "A narrated mini-documentary cut from real motion footage out of open archives: history, science, places, space",
    "about": "The writer writes the narration line by line, each with footage searches. AVOS finds real clips on Wikimedia Commons and in "
             "the NASA library (and Pexels if you added a key), keeps only footage you may reuse (public domain, CC0, CC BY), cuts each clip "
             "to its line's spoken time, and adds the voice and word-by-word captions. Every clip is credited for your description.",
    "input": "A topic, place, event or idea (e.g. 'The first Moon landing'), or paste your own narration (45+ words)",
    "outputs": ["The narration and footage searches", "The footage credits", "The documentary"],
    "aspect": "9:16", "aspects": ["9:16", "16:9", "1:1"], "seconds": [30, 60, 90], "default_seconds": 60, "native_audio": True,
    "examples": ["The first Moon landing", "How the Panama Canal was built", "A day on the International Space Station", "Volcanoes of Iceland"],
    "credit": "Real-footage idea from OpenMontage's documentary-montage pipeline (AGPL; no code used). Footage: Wikimedia Commons, NASA, Pexels.",
    "make": [["media", "Narration, footage and the cut"], ["prompts", "Narration and searches only"]],
    "cta": ["Write the narration", "Make the documentary"],
    "note": "Needs internet (the archives and the voice). Wikimedia and NASA need no key; a Pexels key adds more modern footage. "
            "Clips match the words, not a plan, so this suits real places, events and science more than made-up stories. "
            "Paste the credits into your description.",
    "slow_label": "real footage", "slow": "Searches and downloads a clip per line: a few minutes",
}
INFO["lengths"] = [{"seconds": n, "scenes": max(3, round(n / 5)), "each": 5} for n in INFO["seconds"]]
STAGES = ("plan", "voice", "footage", "cut")
LABELS = {"plan": "Narration and footage searches", "voice": "The voice", "footage": "Real footage", "cut": "The documentary"}

PLAN = f"""You write narration for a short documentary cut from REAL archive footage (Wikimedia Commons, NASA, stock). Answer with ONE JSON object.
- About {WPS} words a second. Open on the most striking fact or image, then tell it plainly, end on one line that lands the point.
- Split the narration into lines of one sentence each (6-16 words). For every line give 2-3 SHORT footage searches (2-4 words each)
  for real footage that could exist in a public archive: concrete things, places, machines, nature, events, eras
  ("Saturn V launch", "Apollo astronaut moon", "lava flow night"). No people's names unless famous historical events; nothing that needs acting.
- True facts only; list each factual claim in "facts" with "sure": true only if you are confident. Never invent quotes or numbers.
- If the person gave their own narration, keep it word for word and only split it into lines and add searches.
JSON: {{"title":"..","titles":["..","..",".."],"lines":[{{"text":"..","search":["..",".."]}}],"facts":[{{"claim":"..","sure":true}}]}}"""


def subject_of(text: str) -> str:
    return str(text or "").strip()[:6000]


def own_script(subject: str) -> str | None:
    return " ".join(subject.split()) if len(subject.split()) >= 45 else None


def sentences(text: str) -> list[str]:
    out = [s.strip() for s in re.split(r"(?<=[.!?])\s+", " ".join(text.split())) if s.strip()]
    return out or [text]


def outputs_of(p: dict) -> list[dict]:
    return [{"key": "plan", "step": "plan", "title": "Narration and footage searches", "kind": "text", "file": None, "prompt": "script"},
            {"key": "credits", "step": "footage", "title": "Footage credits (paste into your description)", "kind": "text", "file": p.get("creditsFile"), "prompt": "credits"},
            {"key": "final", "step": "cut", "title": "The documentary", "kind": "video", "file": p.get("video"), "prompt": None}]


def last_stage(p: dict) -> str:
    return "plan" if p.get("media") == "prompts" else "cut"


def reset(p: dict, step: str, n: int | None = None) -> None:
    order = STAGES[STAGES.index(step):]
    for st in order:
        p.setdefault("steps", {}).pop(st, None)
    if "plan" in order:
        p.pop("lines", None)
    if "voice" in order:
        p.pop("words", None)
    if "footage" in order:
        p.pop("clips", None)
        (p.get("prompts") or {}).pop("credits", None)
    if "cut" in order:
        p.pop("video", None)


# ---------- stages ----------
def normalize(lines_in: list, script: str | None) -> list[dict]:
    lines = []
    for ln in lines_in if isinstance(lines_in, list) else []:
        if isinstance(ln, dict) and str(ln.get("text") or "").strip():
            se = [str(q)[:60] for q in (ln.get("search") or []) if str(q).strip()][:3]
            lines.append({"text": " ".join(str(ln["text"]).split()), "search": se})
    if script and re.findall(r"\w+", " ".join(x["text"] for x in lines).lower()) != re.findall(r"\w+", script.lower()):
        searches = [ln["search"] for ln in lines]
        lines = [{"text": s, "search": searches[i] if i < len(searches) else []} for i, s in enumerate(sentences(script))]
    for ln in lines:
        if not ln["search"]:
            ln["search"] = [stock.query_of(ln["text"], 3) or "nature landscape"]
    return lines


def do_plan(pid: str) -> None:
    p = store.load(pid)
    base.step(pid, "plan", status="working")
    s = base.sdict(p)
    script = own_script(p["subject"])
    seconds = int(p.get("seconds") or INFO["default_seconds"])
    facts, titles = [], []
    if writers.uses_ai(s):
        ask = (f"The person's own narration (keep it word for word):\n{script}" if script
               else f"Topic: {p['subject']}\nLength: about {int(seconds * WPS)} words ({seconds} seconds).")
        out = writers.ask(s, "story", writers.system("avos-real-footage", PLAN), ask, base.logger(pid), max_tokens=4000, temperature=.6)
        if not isinstance(out, dict):
            raise writers.WriterError("The AI writer didn't return the narration. Try again, or pick another AI crew (Models).")
        lines = normalize(out.get("lines"), script)
        facts, titles = out.get("facts") or [], [str(t) for t in out.get("titles") or []][:3]
        title = str(out.get("title") or (titles[0] if titles else p["subject"]))[:80]
    elif script:
        lines, title = normalize([{"text": x} for x in sentences(script)], script), p["subject"][:60]
    else:
        raise RuntimeError("This skill needs an AI writer for the narration. Pick one in Models, or paste your own narration (45+ words).")
    if not lines:
        raise RuntimeError("No narration lines came back.")
    text = "\n".join(f"{i + 1}. {ln['text']}\n   footage: {' | '.join(ln['search'])}" for i, ln in enumerate(lines))
    base.put(pid, lines=lines, title=title, facts=facts, prompts={"script": text})
    unsure = [f.get("claim") for f in facts if isinstance(f, dict) and not f.get("sure")]
    note = f"{len(lines)} lines, {sum(len(x['text'].split()) for x in lines)} words" + (f". Titles: {' / '.join(titles)}" if titles else "")
    if unsure:
        note += f". Could not confirm: {'; '.join(map(str, unsure[:3]))}"
    base.step(pid, "plan", status="done", note=note[:600])


def do_voice(pid: str) -> None:
    from ..kits import voice as V
    from .ink_cel_film import _need_edge_tts
    p = store.load(pid)
    base.step(pid, "voice", status="working")
    _need_edge_tts()
    info = V.narrate(" ".join(x["text"] for x in p["lines"]), p.get("voice") or "male", store.pdir(pid))
    words = json.loads((store.pdir(pid) / "words.json").read_text("utf-8"))
    base.put(pid, words=words)
    base.step(pid, "voice", status="done", model="edge-tts", note=f"{info['seconds']:.0f} s, {info['words']} words timed")


def spans(lines: list[dict], words: list[dict], tail: float = 1.0) -> list[tuple[float, float]]:
    """Each line's (start, end) from the word times: line i owns the next len(text) words."""
    counts = [max(1, len(x["text"].split())) for x in lines]
    total, n = sum(counts), len(words)
    starts, acc = [], 0
    for c in counts:
        a = round(acc * n / total)
        starts.append(words[a]["start"] if a < n else acc / WPS)
        acc += c
    starts[0] = 0.0
    end = (words[-1]["end"] if words else total / WPS) + tail
    return [(starts[i], starts[i + 1] if i + 1 < len(starts) else end) for i in range(len(starts))]


def do_footage(pid: str, get=None) -> None:
    from .. import rendercheck
    p = store.load(pid)
    base.step(pid, "footage", status="working")
    get = get or OF.httpx.get
    log = lambda m: store.say(pid, m, "warn")  # noqa: E731 - plain messages (base.logger takes the writer's events)
    seen: set[str] = set()
    cache: dict[str, list[dict]] = {}
    clips: list[dict | None] = []
    (store.pdir(pid) / "clips").mkdir(exist_ok=True)
    for i, ln in enumerate(p["lines"]):
        base.check(pid)
        got = None
        for q in ln["search"]:
            if q not in cache:
                cache[q] = OF.search(q, get=get, log=log)
            for c in cache[q]:
                key = c.get("page") or c.get("url") or c.get("manifest")
                if key in seen:
                    continue
                try:
                    data = OF.download(c, get=get)
                except Exception as e:  # noqa: BLE001 - try the next clip
                    log(f"Line {i + 1}: skipped '{c['title']}' ({str(e)[:80]})")
                    seen.add(key)
                    continue
                f = store.pdir(pid) / "clips" / f"{i + 1:02d}.media"
                f.write_bytes(data)
                info = rendercheck.probe(f)
                if not info.get("width"):
                    seen.add(key)
                    continue
                seen.add(key)
                got = {**c, "file": f"clips/{f.name}", "seconds": info.get("duration") or c.get("seconds") or 0, "query": q}
                break
            if got:
                break
        if got:
            store.say(pid, f"Line {i + 1}: {got['source']} '{got['title']}'")
        else:
            log(f"Line {i + 1}: nothing usable for {', '.join(ln['search'])}; it reuses another clip")
        clips.append(got)
    have = [c for c in clips if c]
    if not have:
        raise RuntimeError("No usable open footage was found for any line. Try a topic with real places, events, nature or space, or add a Pexels key.")
    filled = [c or have[i % len(have)] for i, c in enumerate(clips)]
    lines = []
    for c in have:
        line = OF.credit(c)
        if line not in lines:
            lines.append(line)
    credits = "Footage:\n" + "\n".join(lines) + ("\n" + stock.ATTRIBUTION if any(c["source"] == "Pexels" for c in have) else "")
    base.put(pid, clips=filled, creditsFile=base.write(pid, "credits.txt", credits.encode("utf-8")),
             prompts={**(p.get("prompts") or {}), "credits": credits})
    base.step(pid, "footage", status="done", note=f"{len(have)} real clips for {len(clips)} lines ({', '.join(sorted({c['source'] for c in have}))})")


def _segment(src: str, out: str, start: float, dur: float, W: int, H: int, flip: bool, src_len: float) -> None:
    """One line's piece: a part of the clip framed to W x H with a slow sideways drift; looped if the clip is short."""
    loop = src_len and src_len < dur + .2
    off = 0.0 if loop or not src_len else max(0.0, min(src_len - dur - .1, (src_len - dur) * .35))
    sw, sh = int(W * 1.12) // 2 * 2, int(H * 1.12) // 2 * 2
    x = f"(in_w-{W})*(t/{dur:.3f})" if not flip else f"(in_w-{W})*(1-t/{dur:.3f})"
    vf = (f"scale={sw}:{sh}:force_original_aspect_ratio=increase,crop={sw}:{sh},crop={W}:{H}:x='{x}':y='(in_h-{H})/2',"
          f"fps=30,format=yuv420p,setsar=1")
    cmd = [config.ffmpeg(), "-v", "error", "-y"] + (["-stream_loop", "-1"] if loop else ["-ss", f"{off:.2f}"]) + \
          ["-i", src, "-t", f"{dur:.3f}", "-vf", vf, "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", out]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg could not cut a clip: {r.stderr[-300:]}")


def do_cut(pid: str) -> None:
    from ..autoclip import captions
    p = store.load(pid)
    base.step(pid, "cut", status="working")
    W, H = SIZES.get(p.get("aspect") or "9:16", SIZES["9:16"])
    d = store.pdir(pid)
    sp = spans(p["lines"], p.get("words") or [])
    segs = []
    for i, ((a, b), c) in enumerate(zip(sp, p["clips"])):
        base.check(pid)
        out = d / f"seg{i + 1:02d}.mp4"
        _segment(str(d / c["file"]), str(out), a, max(.4, b - a), W, H, i % 2 == 1, float(c.get("seconds") or 0))
        segs.append(out)
    lst = d / "segments.txt"
    lst.write_text("".join(f"file '{s.name}'\n" for s in segs), "utf-8")
    joined = d / "joined.mp4"
    r = subprocess.run([config.ffmpeg(), "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(joined)],
                       capture_output=True, text=True, timeout=600, cwd=str(d))
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg could not join the clips: {r.stderr[-300:]}")
    words = [{"w": w["text"], "s": w["start"], "e": w["end"]} for w in p.get("words") or []]
    end = sp[-1][1]
    ass = captions.build(words, 0, end, "bounce", W, H) if words else None
    vf = "null"
    if ass:
        (d / "captions.ass").write_text(ass, "utf-8")
        vf = "subtitles=captions.ass"
        fonts = getattr(config, "FONTS_DIR", None)
        if fonts and Path(str(fonts)).is_dir():                       # the same fonts Auto Clip burns its captions with
            vf += f":fontsdir='{str(fonts).replace(chr(92), '/').replace(':', chr(92) + ':')}'"
    out = d / "final.mp4"
    cmd = [config.ffmpeg(), "-v", "error", "-y", "-i", "joined.mp4"]
    voice = d / "voice.mp3"
    if voice.is_file():
        cmd += ["-i", "voice.mp3", "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "160k"]
    cmd += ["-vf", vf, "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "final.mp4"]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=1200, cwd=str(d))
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg could not finish the video: {r.stderr[-300:]}")
    for s in segs:
        s.unlink(missing_ok=True)
    base.put(pid, video=out.name, finalSeconds=round(end, 1))
    srcs = sorted({c["source"] for c in p["clips"]})
    base.step(pid, "cut", status="done", model="real footage", note=f"{len(segs)} shots of real footage ({', '.join(srcs)}), {end:.0f} s, captions word by word")


RUN = {"plan": do_plan, "voice": do_voice, "footage": do_footage, "cut": do_cut}
