"""Ink Cel Film: the plan is clamped to what the engine draws, and a run goes script -> voice -> design -> film with the
writer and the voice faked (no network)."""
from __future__ import annotations

import json
import subprocess

from studio.series import writers
from studio.skilllab import ink_cel_film as IC
from studio.skilllab import pipeline, store
from studio.skilllab.inkcel import cast as C, film as F

from .conftest import needs_ffmpeg

SCRIPT = ("The king is screaming at a single gold coin. He wanted the richest treasury in Europe. So he melted every coin in the "
          "kingdom, and stamped his own face on them. Then the merchants laughed. His face had made the gold worth less than copper. "
          "Nobody would take it. By spring, the king was paying his cooks in bread.")


def test_plan_keeps_every_word_and_the_rhythm_rules():
    plan = F.normalize({"shots": [{"text": "something else entirely", "framing": "wide"}] * 3,
                        "cast": [{"id": "king", "build": "giant", "hat": "crown"}, {"id": "cook"}], "palette": {"blue": "not a colour"}}, SCRIPT)
    assert F._words(" ".join(s["text"] for s in plan["shots"])) == F._words(SCRIPT)          # the AI's words were wrong: the script wins
    fr = [s["framing"] for s in plan["shots"]]
    assert all(a != b for a, b in zip(fr, fr[1:]))                                          # never the same framing twice in a row
    assert sum(1 for s in plan["shots"] if s["react"]) >= len(plan["shots"]) / 4             # a second character reacts in a quarter
    assert plan["cast"][0]["build"] in C.BUILDS and plan["palette"]["blue"] == F.DEFAULT_PAL["blue"]
    words = [{"text": w, "start": i * .3, "end": i * .3 + .25} for i, w in enumerate(SCRIPT.split())]
    tl = F.timeline(plan["shots"], words)
    assert tl[0][0] == 0 and all(a < b for a, b in tl) and abs(tl[-1][1] - (words[-1]["end"] + .8)) < 1e-6
    caps = F.caption_chunks(words)
    assert all(1 <= len(t.split()) <= 3 for _, _, t in caps)


def test_listed_first_as_new_with_the_kit_styles():
    assert IC.INFO["added"] and IC.INFO["free"] and pipeline.spec_of({"skill": IC.ID})["stages"] == IC.STAGES


@needs_ffmpeg
def test_a_run_makes_the_design_the_stills_and_the_film(monkeypatch):
    from studio.kits import voice as V
    plan = {"titles": ["He melted a kingdom for his face", "How a king's face broke the gold", "He paid his cooks in bread"],
            "facts": [{"claim": "a made-up king", "sure": False}], "time": "night",
            "cast": [{"id": "king", "build": "huge", "features": ["moustache"], "hat": "crown", "age": "old"},
                     {"id": "cook", "build": "short", "features": ["beard"], "hat": "none"}],
            "sets": [{"id": "hall", "kind": "throne_room"}, {"id": "kitchen", "kind": "tavern"}],
            "shots": [{"text": SCRIPT, "framing": "insert", "prop": "coins"}]}
    monkeypatch.setattr(writers, "uses_ai", lambda s: True)
    monkeypatch.setattr(writers, "ask", lambda *a, **k: plan)

    def narrate(script, who, out_dir, kit_dir=None):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "4", str(out_dir / "voice.mp3")], check=True)
        words = [{"text": w, "start": round(i * 4 / 70, 3), "end": round(i * 4 / 70 + .05, 3)} for i, w in enumerate(script.split())]
        (out_dir / "words.json").write_text(json.dumps(words))
        return {"file": "voice.mp3", "words": len(words), "seconds": 4}
    monkeypatch.setattr(V, "narrate", narrate)
    monkeypatch.setattr(IC, "QUALITY", {"fast": (180, 320), "hd": (180, 320)})
    pid = store.new_id()
    store.save({"id": pid, "skill": IC.ID, "subject": SCRIPT, "aspect": "9:16", "seconds": 30, "media": "media", "crew": "builtin",
                "motion": "fast", "steps": {}, "log": [], "createdAt": store.now(), "updatedAt": store.now()})
    pipeline._run(pid, "plan")
    p = store.load(pid)
    assert p["status"] == "done", p.get("error")
    assert p["prompts"]["script"] == " ".join(SCRIPT.split())                   # own script: kept word for word
    assert "Could not confirm" in p["steps"]["plan"]["note"]
    for k in ("design", "stills", "video", "thumb"):
        assert store.file_path(pid, p[k]), k
    probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height", "-of", "csv=p=0",
                            str(store.pdir(pid) / "final.mp4")], capture_output=True, text=True).stdout
    assert "video,180,320" in probe and "audio" in probe
