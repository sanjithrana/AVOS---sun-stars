"""The render check finds black frames, freezes, silence and clipping in a real file, and says nothing about a good one."""
from __future__ import annotations

import subprocess

from studio import rendercheck as RC

from .conftest import needs_ffmpeg


def _make(path, vf_black: bool, silent_gap: bool):
    v = "testsrc2=s=320x240:r=30:d=6"
    vf = "drawbox=c=black:t=fill:enable='between(t,2,3.5)'" if vf_black else "null"
    a = "sine=f=440:d=6" + (",volume=enable='between(t,2,4.5)':volume=0" if silent_gap else "")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", v, "-f", "lavfi", "-i", a, "-vf", vf, "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-shortest", str(path)], check=True)


@needs_ffmpeg
def test_finds_black_and_silence(tmp_path):
    f = tmp_path / "bad.mp4"
    _make(f, True, True)
    r = RC.check(f)
    assert not r["ok"]
    assert any("black frames at 0:02" in i for i in r["issues"]), r
    assert any(i.startswith("silent for") for i in r["issues"]), r


@needs_ffmpeg
def test_a_good_video_passes(tmp_path):
    f = tmp_path / "good.mp4"
    _make(f, False, False)
    assert RC.check(f) == {"ok": True, "issues": [], "info": RC.probe(f)}


def test_parse_rules():
    info = {"duration": 30.0, "has_audio": True, "video_seconds": 30.0, "audio_seconds": 30.0}
    log = ("black_start:0 black_end:0.3 black_duration:0.3\nfreeze_start: 10.0\nfreeze_duration: 4.0\n"
           "silence_start: 0.0\nsilence_duration: 0.4\nsilence_start: 29.0\nsilence_duration: 1.0\nmax_volume: 0.0 dB\nmean_volume: -20.0 dB\n")
    assert RC.parse(log, info) == ["the picture freezes for 4.0 s at 0:10", "the sound clips (peaks at 0.0 dB)"]
    assert RC.parse("", {**info, "has_audio": False}) == ["no sound track"]
    assert RC.parse("", {**info, "has_audio": False}, expect_audio=False) == []
