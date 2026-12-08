"""Documentary (host-less) and Documentary (Host): the pure logic a run doesn't need a network, an AI crew or ffmpeg for - number
grounding on cards and narration, script normalisation, the beat list, and the scene-visual fallback order (stock footage, then a
generated still, then a drawn backdrop, never a hard stop)."""
from __future__ import annotations

import types

from studio.narration import HOOK_GUIDE
from studio.skilllab import company_story as CS
from studio.skilllab import documentary as DOC
from studio.skilllab import documentary_host as DOCH
from studio.skilllab import pipeline


RESEARCH = {
    "name": "Ada Example", "kind": "person", "origin": "Born in a small town.", "sources": [{"title": "Ada Example", "url": "https://x/ada"}],
    "moments": [{"year": "1850", "title": "The first spark", "what": "She built the first version in 1850 with 3 helpers.", "kind": "hook", "source": 1}],
    "numbers": [{"value": "3", "label": "helpers", "year": "1850", "source": 1}],
    "unknowns": [],
}
RESEARCH["allowed"] = sorted(DOC._num_tokens(DOC.facts_text(RESEARCH)) | {"1850", "3"})


def test_ids_are_wired_into_the_pipeline_catalog():
    assert pipeline.SPEC["documentary"]["run"] is DOC.RUN
    assert pipeline.SPEC["documentary-host"]["run"] is DOCH.RUN
    assert pipeline.SKILLS["documentary"].INFO["seconds"] == [60, 180, 300, 600]
    assert pipeline.SKILLS["documentary-host"].INFO["seconds"] == [60, 180, 300, 600]


def test_documentary_durations_are_exactly_one_three_five_ten_minutes():
    assert DOC.INFO["seconds"] == [60, 180, 300, 600]
    assert [x["seconds"] for x in DOC.INFO["lengths"]] == [60, 180, 300, 600]


def test_script_prompt_carries_the_hook_framework():
    assert HOOK_GUIDE in DOC.SCRIPT
    assert HOOK_GUIDE in DOCH.SCRIPT


def test_norm_script_keeps_a_grounded_card_and_drops_an_ungrounded_one():
    data = {"title": "Ada Example: The True Story", "scenes": [
        {"purpose": "hook", "narration": "In 1850 she built it with 3 helpers.",
         "cards": [{"type": "stat", "value": "3", "unit": "helpers in 1850"}, {"type": "stat", "value": "9999", "unit": "fabricated"}]},
    ]}
    out = DOC.norm_script(data, RESEARCH, 1)
    cards = out["scenes"][0]["cards"]
    assert any(c["type"] == "stat" and c["value"] == "3" for c in cards)
    assert not any(c.get("value") == "9999" for c in cards)
    assert out["scenes"][0]["dropped"] == 1


def test_norm_script_adds_a_title_card_on_scene_one_only():
    data = {"title": "T", "scenes": [{"narration": "x", "cards": []}, {"narration": "y", "cards": []}]}
    out = DOC.norm_script(data, RESEARCH, 2)
    assert out["scenes"][0]["cards"][0]["type"] == "title"
    assert not any(c["type"] == "title" for c in out["scenes"][1]["cards"])


def test_norm_script_flags_narration_with_an_unresearched_number():
    data = {"title": "T", "scenes": [{"narration": "It cost 50 million dollars.", "cards": []}]}
    out = DOC.norm_script(data, RESEARCH, 1)
    assert out["scenes"][0]["warning"]


def test_norm_script_requires_the_asked_scene_count():
    import pytest
    with pytest.raises(Exception):
        DOC.norm_script({"title": "T", "scenes": [{"narration": "x", "cards": []}]}, RESEARCH, 3)


def test_beats_doc_covers_any_scene_count_without_repeating_the_last_beat_early():
    assert len(DOC._beats_doc(3).split(";")) == 3
    long = DOC._beats_doc(12)
    assert long.count("TAKEAWAY") == 1          # the closing beat is never duplicated mid-video


def test_fix_narration_cuts_an_unresearched_sentence_with_no_ai_crew():
    sc = {"scenes": [{"n": 1, "narration": "She built it in 1850 with 3 helpers. It made 50000 dollars that year.", "warning": ""}]}
    out = DOC.fix_narration({"crew": "builtin"}, RESEARCH, sc)
    assert "50000" not in out["scenes"][0]["narration"]
    assert "1850" in out["scenes"][0]["narration"]


def test_scene_visual_prefers_stock_footage_when_a_pexels_key_is_set(monkeypatch):
    monkeypatch.setattr(DOC.stock, "ready", lambda: True)
    monkeypatch.setattr(DOC.stock, "clip", lambda *a, **k: b"FAKEMP4")
    monkeypatch.setattr(DOC.store, "pdir", lambda pid: __import__("pathlib").Path("/tmp"))
    src, engine = DOC._backdrop("pid1", {"aspect": "16:9"}, {"n": 1, "visual": "an old pocket watch"}, {}, 1280, 720, 10.0)
    assert engine == "stock footage (Pexels)"
    assert str(src).endswith("S01_stock.mp4")


def test_scene_visual_falls_back_to_a_generated_picture_without_a_pexels_key(monkeypatch):
    monkeypatch.setattr(DOC.stock, "ready", lambda: False)
    monkeypatch.setattr(DOC.media, "picture", lambda *a, **k: (b"PNGDATA", {"model": "test-picture-model"}))
    src, engine = DOC._backdrop("pid2", {"aspect": "16:9"}, {"n": 2, "visual": "a workshop"}, {}, 1280, 720, 10.0)
    assert engine == "test-picture-model"
    assert src == [b"PNGDATA"]


def test_scene_visual_falls_back_to_a_drawn_backdrop_when_nothing_else_works(monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("no model configured")
    monkeypatch.setattr(DOC.stock, "ready", lambda: False)
    monkeypatch.setattr(DOC.media, "picture", boom)
    monkeypatch.setattr(DOC, "store", types.SimpleNamespace(say=lambda *a, **k: None))
    src, engine = DOC._backdrop("pid3", {"aspect": "16:9"}, {"n": 3, "visual": "x"}, {}, 640, 360, 10.0)
    assert engine == "drawn in code"
    assert isinstance(src, list) and len(src) == 1


def test_documentary_host_reuses_company_story_render_stages_unmodified():
    assert DOCH.RUN["cast"] is CS.do_cast
    assert DOCH.RUN["scenes"] is CS.do_scenes
    assert DOCH.RUN["animate"] is CS.do_animate
    assert DOCH.RUN["voice"] is CS.do_voice
    assert DOCH.RUN["finish"] is CS.do_finish


def test_documentary_host_extends_settings_without_clobbering_company_story_ones():
    assert "palace" in CS.SETTINGS and "workshop" in CS.SETTINGS
    assert CS.SETTINGS["city"]        # the original business settings are all still there


def test_documentary_host_reshapes_general_research_for_company_story_helpers():
    shaped = DOCH._cs_shaped(RESEARCH)
    assert shaped["story_moments"] == RESEARCH["moments"]
    assert shaped["founded"] == "" and shaped["rivals"] == []
    CS.facts_text(shaped)              # must not raise on a research dict with no founder/rivals/etc.
