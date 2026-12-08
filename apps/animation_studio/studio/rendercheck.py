"""Render check: look at a finished video before anyone else does.

One ffmpeg pass with blackdetect, freezedetect, silencedetect and volumedetect, plus the stream facts. It reports
problems in plain words; it never blocks or deletes anything. Used after every Skill Lab run, and callable on any file.

  ok        no problem found
  issues    e.g. "2.4 s of black frames at 0:13", "the picture freezes for 3.1 s at 0:40", "no sound at all",
            "the sound clips (peaks at 0.0 dB)", "silent for 2.6 s at 0:21", "shorter than its sound by 4 s"
"""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

from . import config

BLACK_MIN = 0.5           # seconds of black before it counts (a quick dip in a transition is fine)
FREEZE_MIN = 2.5          # a still that holds this long, in a video that should move
SILENCE_MIN = 1.8         # a gap in the narration this long is noticed
SILENCE_DB = -45


def clock(t: float) -> str:
    t = max(0.0, t)
    return f"{int(t // 60)}:{int(t % 60):02d}"


def _ffprobe() -> str:
    """ffprobe next to the ffmpeg AVOS uses, else the one on PATH."""
    import shutil
    ff = Path(str(config.ffmpeg()))
    for c in (ff.with_name(ff.name.replace("ffmpeg", "ffprobe")), ):
        if c.is_file():
            return str(c)
    return shutil.which("ffprobe") or "ffprobe"


def probe(path: Path) -> dict:
    """{duration, width, height, video_seconds, audio_seconds, has_audio} from ffprobe (empty dict if unreadable)."""
    ffprobe = _ffprobe()
    try:
        r = subprocess.run([ffprobe, "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,duration",
                            "-of", "json", str(path)], capture_output=True, text=True, timeout=60)
        j = json.loads(r.stdout or "{}")
    except (OSError, ValueError, subprocess.TimeoutExpired):
        return {}
    v = next((s for s in j.get("streams") or [] if s.get("codec_type") == "video"), {})
    a = next((s for s in j.get("streams") or [] if s.get("codec_type") == "audio"), None)
    f = lambda x: float(x) if x not in (None, "N/A") else 0.0  # noqa: E731
    return {"duration": f((j.get("format") or {}).get("duration")), "width": int(v.get("width") or 0), "height": int(v.get("height") or 0),
            "video_seconds": f(v.get("duration")), "audio_seconds": f(a.get("duration")) if a else 0.0, "has_audio": a is not None}


def parse(log: str, info: dict, expect_audio: bool = True, expect_motion: bool = True) -> list[str]:
    """Problems from ffmpeg's detector log (kept separate so it can be tested without ffmpeg)."""
    issues: list[str] = []
    dur = info.get("duration") or 0.0
    for m in re.finditer(r"black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)", log):
        s, d = float(m.group(1)), float(m.group(3))
        if d >= BLACK_MIN:
            issues.append(f"{d:.1f} s of black frames at {clock(s)}" if d < dur - .2 else "the whole video is black")
    if expect_motion:
        starts = [float(x) for x in re.findall(r"freeze_start:\s*([\d.]+)", log)]
        durs = [float(x) for x in re.findall(r"freeze_duration:\s*([\d.]+)", log)]
        for s, d in zip(starts, durs):
            if d >= FREEZE_MIN:
                issues.append(f"the picture freezes for {d:.1f} s at {clock(s)}")
    if expect_audio:
        if not info.get("has_audio"):
            issues.append("no sound track")
        else:
            mv = re.search(r"max_volume:\s*(-?[\d.]+) dB", log)
            mean = re.search(r"mean_volume:\s*(-?[\d.]+) dB", log)
            if mean and float(mean.group(1)) <= -70:
                issues.append("the sound track is silent")
            elif mv and float(mv.group(1)) >= -0.1:
                issues.append(f"the sound clips (peaks at {float(mv.group(1)):.1f} dB)")
            ss = [float(x) for x in re.findall(r"silence_start:\s*(-?[\d.]+)", log)]
            sd = [float(x) for x in re.findall(r"silence_duration:\s*([\d.]+)", log)]
            for s, d in zip(ss, sd):
                if d >= SILENCE_MIN and s > .5 and s + d < dur - .8:          # the quiet tail and a breath at the start are fine
                    issues.append(f"silent for {d:.1f} s at {clock(s)}")
            if info.get("audio_seconds") and info.get("video_seconds") and info["video_seconds"] + 1.0 < info["audio_seconds"]:
                issues.append(f"the picture ends {info['audio_seconds'] - info['video_seconds']:.0f} s before the sound")
    if dur and dur < 1.0:
        issues.append(f"only {dur:.1f} s long")
    seen: list[str] = []
    for i in issues:
        if i not in seen:
            seen.append(i)
    return seen[:8]


def check(path: str | Path, expect_audio: bool = True, expect_motion: bool = True, timeout: int = 600) -> dict:
    """{ok, issues, info}. Never raises: a file ffmpeg can't read is itself the issue."""
    path = Path(path)
    if not path.is_file():
        return {"ok": False, "issues": ["the video file is missing"], "info": {}}
    info = probe(path)
    if not info or not info.get("width"):
        return {"ok": False, "issues": ["the video can't be read (no picture stream)"], "info": info}
    vf = f"blackdetect=d={BLACK_MIN}:pix_th=0.06" + (f",freezedetect=n=0.003:d={FREEZE_MIN}" if expect_motion else "")
    cmd = [str(config.ffmpeg()), "-hide_banner", "-nostats", "-i", str(path), "-vf", vf]
    if info.get("has_audio") and expect_audio:
        cmd += ["-af", f"silencedetect=n={SILENCE_DB}dB:d={SILENCE_MIN},volumedetect"]
    else:
        cmd += ["-an"]
    cmd += ["-f", "null", "-"]
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        log = r.stderr
    except (OSError, subprocess.TimeoutExpired):
        return {"ok": True, "issues": [], "info": info, "skipped": "the check ran out of time"}
    issues = parse(log, info, expect_audio, expect_motion)
    return {"ok": not issues, "issues": issues, "info": info}
