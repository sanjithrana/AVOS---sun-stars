"""Free, local lip-sync (studio/lipsync.py): Rhubarb's JSON output is parsed correctly,
analyze() never raises on a bad path, the loudness fallback actually opens the mouth for a
loud stretch and closes it for silence, and shape_at()/open_amt() read cues correctly."""
from __future__ import annotations

import subprocess

from studio import lipsync

from .conftest import needs_ffmpeg


def test_parse_rhubarb_reads_the_last_json_line():
    stdout = (
        '{"type": "progress", "value": 0.2}\n'
        '{"type": "progress", "value": 0.9}\n'
        '{"metadata": {"soundFile": "line.wav"}, '
        '"mouthCues": [{"start": 0.0, "end": 0.12, "value": "X"}, '
        '{"start": 0.12, "end": 0.3, "value": "c"}]}\n'
    )
    cues = lipsync._parse_rhubarb(stdout)
    assert cues == [{"start": 0.0, "end": 0.12, "shape": "X"}, {"start": 0.12, "end": 0.3, "shape": "C"}]


def test_parse_rhubarb_with_no_cues_or_garbage_returns_none():
    assert lipsync._parse_rhubarb("not json at all") is None
    assert lipsync._parse_rhubarb('{"metadata": {}}') is None


def test_analyze_on_a_missing_file_gives_no_cues_rather_than_raising():
    assert lipsync.analyze("/no/such/file.wav") == []
    assert lipsync.analyze("") == []


def test_shape_at_and_open_amt():
    cues = [{"start": 0.0, "end": 0.5, "shape": "A"}, {"start": 0.5, "end": 1.2, "shape": "D"}]
    assert lipsync.shape_at(cues, 0.1) == "A"
    assert lipsync.shape_at(cues, 0.9) == "D"
    assert lipsync.shape_at(cues, 5.0) == "X"  # past the end: silence
    assert lipsync.open_amt("D") > lipsync.open_amt("A") > 0.0
    assert lipsync.open_amt("X") == 0.0
    assert lipsync.open_amt("?") == 0.0  # unknown shape: treated as closed, never raises


@needs_ffmpeg
def test_loudness_fallback_opens_for_the_loud_part_and_closes_for_silence(tmp_path):
    wav = tmp_path / "line.wav"
    # 0.4s silence, 0.6s loud tone, 0.4s silence.
    subprocess.run(["ffmpeg", "-v", "error", "-y",
                    "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono:d=0.4",
                    "-f", "lavfi", "-i", "sine=frequency=220:sample_rate=44100:d=0.6",
                    "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono:d=0.4",
                    "-filter_complex", "[0:a][1:a][2:a]concat=n=3:v=0:a=1[a]", "-map", "[a]",
                    str(wav)], check=True, capture_output=True)
    cues = lipsync._energy(str(wav))
    assert cues, "the fallback should produce some cues for a real wav"
    def shape_near(t):
        return lipsync.shape_at(cues, t)
    assert shape_near(0.1) == "X"       # in the first silence
    assert shape_near(0.9) in "BCD"      # in the loud tone
    assert shape_near(1.3) == "X"       # in the trailing silence
    # analyze() reaches a fallback on its own (Rhubarb or not) and never comes back empty
    # for a real recording:
    assert lipsync.analyze(str(wav))
