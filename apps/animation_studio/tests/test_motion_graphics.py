"""Motion Graphics: the two new code-drawn scenes, stat and quote - which of the six a line is asking for, the
spec you get with no AI writer, what norm() keeps from an AI writer's answer, and that each actually renders."""
from __future__ import annotations

from PIL import ImageDraw, Image

from studio.skilllab import motion_graphics as MG
from studio.skilllab import mgscenes as MS
from studio.skilllab.mgfx import FPS, frames_of

from .conftest import needs_ffmpeg


def test_guess_kind_picks_stat_and_quote():
    assert MG.guess_kind("we hit 2.3M downloads this year") == "stat"
    assert MG.guess_kind('"the obstacle is the way" - Marcus Aurelius') == "quote"
    assert MG.guess_kind("as Marcus Aurelius once said, the obstacle is the way") == "quote"
    # the four original kinds still win where they used to
    assert MG.guess_kind("0 to 100K followers in 9 months: 1.2K, 2.1K, 5K, 24K, 100K") == "graph"
    assert MG.guess_kind("home to the gym, 2.8 km, 9 minutes") == "route"
    assert MG.guess_kind("my phone, every part labelled") == "breakdown"
    assert MG.guess_kind("every step feels small until you look back") == "lineart"


def test_fallback_stat_reads_the_number_and_drops_it_from_the_label():
    spec = MG.fallback("stat", "we hit 2.3M downloads this year")
    assert spec["kind"] == "stat" and spec["value"] == 2.3e6
    assert "2.3" not in spec["label"] and "downloads" in spec["label"]
    assert spec["dark"] is True and spec["caption"] == ""


def test_fallback_quote_splits_the_words_from_the_attribution():
    spec = MG.fallback("quote", '"the obstacle is the way" - Marcus Aurelius')
    assert spec["kind"] == "quote"
    assert spec["quote"] == "the obstacle is the way"
    assert spec["attribution"] == "Marcus Aurelius"
    # no attribution given: the words are kept and nothing is invented
    spec2 = MG.fallback("quote", "every step feels small until you look back")
    assert spec2["attribution"] == "" and "every step feels small" in spec2["quote"]


def test_norm_keeps_only_what_the_writer_actually_gave():
    out = MG.norm({"value": "not a number", "label": "DAILY ACTIVE USERS", "caption": "up from nothing"},
                  "stat", "we hit 2.3M downloads this year")
    assert out["value"] == 2.3e6                     # bad value from the writer: the fallback's own number survives
    assert out["label"] == "DAILY ACTIVE USERS" and out["caption"] == "up from nothing"

    out = MG.norm({"quote": '"Stay hungry, stay foolish."', "attribution": "Steve Jobs"}, "quote", "stay hungry stay foolish")
    assert out["quote"] == "Stay hungry, stay foolish." and out["attribution"] == "Steve Jobs"

    # not a dict at all: falls all the way back
    assert MG.norm(None, "stat", "we hit 2.3M downloads this year")["value"] == 2.3e6


def test_kinds_and_examples_mention_both_new_scenes():
    assert "stat" in MG.KINDS and "quote" in MG.KINDS
    assert set(MS.SCENES) == {"graph", "lineart", "route", "breakdown", "stat", "quote"}


@needs_ffmpeg
def test_stat_and_quote_scenes_actually_render():
    stat_spec = MG.fallback("stat", "we hit 2.3M downloads this year")
    quote_spec = MG.fallback("quote", '"the obstacle is the way" - Marcus Aurelius')
    for kind, spec in (("stat", stat_spec), ("quote", quote_spec)):
        seconds, draw, (bg, (w, h)) = MS.SCENES[kind](spec, 1080, 1920)
        assert seconds > 1.0
        frames = list(frames_of(seconds, draw, w, h, bg))
        assert len(frames) == round(seconds * FPS) and all(im.size == (w, h) for im in frames)
        # something was actually drawn: the frame isn't just the flat background colour
        mid = frames[len(frames) // 2]
        assert len(mid.convert("RGB").getcolors(maxcolors=2) or []) != 1 or mid.getpixel((0, 0)) != mid.getpixel((w // 2, h // 2))
