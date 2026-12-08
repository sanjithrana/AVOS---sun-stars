"""Free, local lip-sync: turns a narration .wav into mouth-shape cues, for the Blender
mannequin's jaw (apps/blender_service) and for any 2D skill that wants a talking mouth.

    cues = analyze("line.wav", dialog="what was said")
    # [{"start": 0.0, "end": 0.18, "shape": "X"}, {"start": 0.18, "end": 0.34, "shape": "C"}, ...]
    shape_at(cues, 1.2)   # -> "C"
    open_amt("C")         # -> 0.0..1.0, how open the mouth is for that shape

Shapes follow Rhubarb Lip Sync's nine-letter alphabet (A-H, X), the de-facto standard for
free 2D/3D lip-sync (used by Moho, OpenToonz, Blender add-ons, game engines...). Rhubarb
itself (https://github.com/DanielSWolf/rhubarb-lip-sync, MIT licence - a separate binary,
nothing of its code is vendored here) is used when it's installed; see
RHUBARB_BIN/_bin() below and apps/animation_studio/Dockerfile for how to add it. Without
it, a free fallback reads the narration's loudness envelope with ffmpeg (already a
dependency) and buckets it into the same nine shapes - cruder (it can't tell an "oo" from
an "ah"), but the mouth still opens and closes with the voice, offline, for nothing.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from . import config

SHAPES = "ABCDEFGHX"  # Rhubarb's mouth-shape alphabet

# How open each shape's mouth is, 0 (closed) .. 1 (wide open). Used directly by the
# Blender jaw, and by any 2D renderer that only wants an open amount rather than the
# full nine-shape set.
OPEN_AMT = {
    "A": 0.05,  # rest / closed (M, B, P)
    "B": 0.22,  # slightly open (most consonants)
    "C": 0.55,  # open (EH, AE)
    "D": 0.85,  # wide open (AA)
    "E": 0.45,  # open, rounded (ER, AO)
    "F": 0.35,  # puckered (OO, W, OW)
    "G": 0.30,  # teeth on lower lip (F, V)
    "H": 0.40,  # tongue raised (L)
    "X": 0.0,   # silence / idle
}


def _bin() -> str | None:
    """Where the Rhubarb binary is, if it's installed (RHUBARB_BIN, then PATH)."""
    p = os.environ.get("RHUBARB_BIN")
    if p and Path(p).is_file():
        return p
    return shutil.which("rhubarb")


def _rhubarb(wav: str, dialog: str | None) -> list[dict] | None:
    """Runs the real Rhubarb binary, if present. None (not []) means "not available /
    didn't work" - the caller falls back to the loudness-based cues instead of going silent."""
    exe = _bin()
    if not exe:
        return None
    with tempfile.TemporaryDirectory(prefix="avos-lip-") as tmp:
        args = [exe, "-f", "json", "--machineReadable"]
        if dialog and dialog.strip():
            dlg = Path(tmp) / "dialog.txt"
            dlg.write_text(dialog.strip(), encoding="utf-8")
            args += ["-d", str(dlg)]
        args.append(wav)
        try:
            r = subprocess.run(args, capture_output=True, text=True, timeout=120)
        except Exception:  # noqa: BLE001 - binary present but broken: fall back
            return None
    if r.returncode != 0:
        return None
    return _parse_rhubarb(r.stdout)


def _parse_rhubarb(stdout: str) -> list[dict] | None:
    """--machineReadable prints one JSON progress object per line; the last complete
    object on stdout is the final result, holding mouthCues."""
    out = None
    for line in stdout.splitlines():
        line = line.strip()
        if line.startswith("{"):
            try:
                out = json.loads(line)
            except json.JSONDecodeError:
                continue
    if out is None:
        return None
    cues = out.get("mouthCues") or (out.get("result") or {}).get("mouthCues")
    if not cues:
        return None
    return [{"start": float(c["start"]), "end": float(c["end"]), "shape": str(c.get("value") or "X").upper()}
            for c in cues]


def _energy(wav: str, step: float = 0.08) -> list[dict]:
    """No Rhubarb: a loudness-based fallback so lip-sync always works somehow. ffmpeg's
    astats reports RMS level per analysis window; three loudness bands become three
    open-mouth shapes, silence becomes a closed one."""
    try:
        r = subprocess.run(
            [config.ffmpeg(), "-v", "error", "-i", wav, "-af",
             f"asetnsamples=n={max(1, int(44100 * step))},astats=metadata=1:reset=1,"
             "ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-",
             "-f", "null", "-"],
            capture_output=True, text=True, timeout=120)
    except Exception:  # noqa: BLE001
        return []
    levels = []
    for line in r.stdout.splitlines():
        line = line.strip()
        if line.startswith("lavfi.astats.Overall.RMS_level="):
            try:
                levels.append(float(line.split("=", 1)[1]))
            except ValueError:
                levels.append(-100.0)
    if not levels:
        return []
    loud = [v for v in levels if v > -90]
    if not loud:
        return [{"start": 0.0, "end": round(len(levels) * step, 3), "shape": "X"}]
    lo, hi = min(loud), max(loud)
    span = max(hi - lo, 1.0)
    cues = []
    for i, v in enumerate(levels):
        if v <= -90:
            shape = "X"
        else:
            k = (v - lo) / span  # 0 quiet .. 1 loud
            shape = "B" if k < 0.35 else ("C" if k < 0.7 else "D")
        cues.append({"start": round(i * step, 3), "end": round((i + 1) * step, 3), "shape": shape})
    return cues


def analyze(wav: str, dialog: str | None = None) -> list[dict]:
    """Mouth-shape cues for a narration .wav: Rhubarb if it's installed (more accurate,
    and it reads `dialog` - the line's own script text - to do better), else the free
    loudness fallback. Never raises: a missing/unreadable file just gets no cues (a
    closed, still mouth) rather than breaking the shot."""
    if not wav or not Path(wav).is_file():
        return []
    return _rhubarb(wav, dialog) or _energy(wav)


def shape_at(cues: list[dict], t: float) -> str:
    for c in cues:
        if c["start"] <= t < c["end"]:
            return c["shape"]
    return "X"


def open_amt(shape: str) -> float:
    return OPEN_AMT.get(str(shape or "X").upper(), 0.0)
