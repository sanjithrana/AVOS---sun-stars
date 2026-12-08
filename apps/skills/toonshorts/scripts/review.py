#!/usr/bin/env python3
"""Machine checks on a finished film, before anyone looks at it. ffmpeg and ffprobe only.

  review.py <film.mp4> [--seconds 10] [--fps 30] [--size 1080x1920] [--frames 8] [--allow 5.0,6.2]

Checks: picture size, frame rate, frame count against duration (and against --seconds/--fps),
H.264 + yuv420p, audio present and near -14 LUFS (true peak above -1 dBTP is a FIX), dark frames, and
single-frame brightness jumps (a frame brighter or darker than both neighbours: a glitch, a missing
light, a NaN black patch). A cut between shots changes brightness for good, so it is not flagged.
Writes two contact sheets of the same evenly spaced frames (the first frame, which is the thumbnail,
and the last frame, the held end pose, are always in):
  <name>.sheet360.jpg   cells 360 px wide = feed/thumbnail size. Can a stranger read the character here?
  <name>.sheetfull.jpg  full-size cells, for detail (broken shapes, seams, NaN patches, clipped edges).
Also <name>.safe.jpg (the same frames at 360 px with the safe area drawn on every cell) and <name>.jumps.jpg (the frames
around each brightness jump, if any). The checks find broken files; only looking finds a bad film.
"""
import argparse
import json
import os
import re
import subprocess
import sys

DARK = 25.0    # mean luma (0-255) below this = a dark frame
JUMP = 28.0    # luma change against BOTH neighbours above this = a single-frame jump


def run(args, **kw):
    return subprocess.run(args, capture_output=True, text=True, **kw)


def probe(path):
    r = run(["ffprobe", "-v", "error", "-count_frames", "-show_entries",
             "stream=codec_type,codec_name,pix_fmt,width,height,r_frame_rate,nb_read_frames,duration:format=duration",
             "-of", "json", path])
    if r.returncode:
        sys.exit("ffprobe failed: " + r.stderr)
    return json.loads(r.stdout)


def font():
    for f in [os.environ.get("FONT"), "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
              "/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if f and os.path.exists(f):
            return f
    return None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--seconds", type=float)
    ap.add_argument("--fps", type=float)
    ap.add_argument("--size", default="1080x1920")
    ap.add_argument("--frames", type=int, default=8, help="frames in each contact sheet")
    ap.add_argument("--cols", type=int, default=4)
    ap.add_argument("--allow", default="", help="times (s) of deliberate flashes, e.g. 1.25,4.62: jumps within 0.2 s are expected")
    a = ap.parse_args()
    v = a.film
    if not os.path.exists(v):
        sys.exit("not found: " + v)
    bad, warn = [], []
    info = probe(v)
    vs = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    au = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    if not vs:
        sys.exit("no video stream")
    num, den = vs["r_frame_rate"].split("/")
    fps = float(num) / float(den)
    dur = float(info["format"]["duration"])
    n = int(vs.get("nb_read_frames", 0))
    print(f"file      {v}")
    print(f"picture   {vs['width']}x{vs['height']}  {vs['codec_name']} {vs.get('pix_fmt')}  {fps:.3f} fps")
    print(f"length    {dur:.3f} s, {n} frames (duration x fps = {dur * fps:.1f})")

    W, H = (int(x) for x in a.size.lower().split("x"))
    if (vs["width"], vs["height"]) != (W, H):
        warn.append(f"size {vs['width']}x{vs['height']} is not {W}x{H}")
    if vs["codec_name"] != "h264" or vs.get("pix_fmt") != "yuv420p":
        bad.append("video should be H.264 yuv420p (plays everywhere, phones included)")
    if abs(n - dur * fps) > 1.5:
        bad.append(f"frame count {n} does not match {dur:.2f} s x {fps:g} fps (dropped or doubled frames?)")
    if a.fps and abs(fps - a.fps) > 0.01:
        bad.append(f"frame rate {fps:g}, expected {a.fps:g}")
    if a.seconds:
        exp_n = int(round(a.seconds * (a.fps or fps)))
        if abs(n - exp_n) > 1:
            bad.append(f"{n} frames, expected {exp_n} ({a.seconds:g} s x {a.fps or fps:g} fps)")

    # --- audio
    if not au:
        warn.append("no audio track")
        print("audio     none")
    else:
        r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", v, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"])
        s = r.stderr[r.stderr.rfind("Summary:"):]
        I = re.search(r"I:\s+(-?[\d.]+) LUFS", s)
        P = re.search(r"Peak:\s+(-?[\d.]+) dBFS", s)
        I = float(I.group(1)) if I else None
        P = float(P.group(1)) if P else None
        print(f"audio     {au['codec_name']}, {I} LUFS integrated, true peak {P} dBFS")
        if I is None or abs(I + 14) > 1.5:
            warn.append(f"loudness {I} LUFS is not near -14")
        if P is not None and P > -1.0:
            bad.append(f"true peak {P} dBTP is above -1 (re-render with tools/render.js, which limits to -1.5 dBTP)")
        elif P is not None and P > -1.5:
            warn.append(f"true peak {P} dBTP is above the -1.5 target")

    # --- brightness per frame
    r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", v, "-an", "-vf",
             "signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-", "-f", "null", "-"])
    y = [float(m) for m in re.findall(r"YAVG=([\d.]+)", r.stdout)]
    dark = [i for i, x in enumerate(y) if x < DARK]
    jumps = [i for i in range(1, len(y) - 1)
             if abs(y[i] - y[i - 1]) > JUMP and abs(y[i] - y[i + 1]) > JUMP]
    fmt = lambda L: ", ".join(f"{i} ({i / fps:.2f}s Y={y[i]:.0f})" for i in L[:12])  # noqa: E731
    if y:
        print(f"bright    {len(y)} frames scanned, mean Y {sum(y) / len(y):.1f}, min {min(y):.1f}, max {max(y):.1f}")
    if len(y) != n:
        warn.append(f"scanned {len(y)} frames but the stream has {n}")
    if dark:
        warn.append(f"{len(dark)} dark frame(s) (Y<{DARK:g}): {fmt(dark)}")
    allowed = [float(x) for x in a.allow.split(",") if x.strip()]
    expected = [i for i in jumps if any(abs(i / fps - t) <= 0.2 for t in allowed)]
    check = [i for i in jumps if i not in expected]
    if expected:
        print(f"flashes   {len(expected)} jump frame(s) at the allowed times (deliberate): {fmt(expected)}")
    big = sorted(range(1, len(y)), key=lambda i: -abs(y[i] - y[i - 1]))[:3]
    if y:
        print("cuts      biggest frame-to-frame changes: " + ", ".join(f"{i} ({i / fps:.2f}s, {y[i] - y[i - 1]:+.0f})" for i in big))

    # --- contact sheets: the same frames at feed size (360 px) and at full size
    base = os.path.splitext(v)[0]
    F = font()
    k = max(2, a.frames)
    idx = sorted({int(round(i * (n - 1) / (k - 1))) for i in range(k)}) if n > 1 else [0]
    sel = "+".join(f"eq(n\\,{i})" for i in idx)
    rows = (len(idx) + a.cols - 1) // a.cols
    for w, name, fsz in ((360, "sheet360", 26), (W, "sheetfull", 54)):
        lab = (f",drawtext=fontfile='{F}':text='%{{pts\\:hms}}':x=10:y=10:fontsize={fsz}:fontcolor=white:box=1:boxcolor=black@0.6"
               if F else "")
        out = f"{base}.{name}.jpg"
        r = run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", v, "-vf",
                 f"select='{sel}',scale={w}:-2{lab},tile={a.cols}x{rows}:padding=4:color=0x101018",
                 "-frames:v", "1", "-q:v", "3", out])
        print(f"sheet     {out}" if not r.returncode else f"sheet     FAILED: {r.stderr[-300:]}")
    # --- safe area on every cell: action and captions inside the green box, nothing to read in the red bands
    sx, sy = W / 1080.0, H / 1920.0
    safe = base + ".safe.jpg"
    box = (f"drawbox=x=0:y=0:w=iw:h={int(250*sy)}:color=red@0.22:t=fill,"
           f"drawbox=x=0:y={int(1480*sy)}:w=iw:h=ih-{int(1480*sy)}:color=red@0.22:t=fill,"
           f"drawbox=x={int(90*sx)}:y={int(450*sy)}:w={int(900*sx)}:h={int(1000*sy)}:color=0x00ff66@0.7:t={max(2, int(5*sx))}")
    lab = (f",drawtext=fontfile='{F}':text='%{{pts\\:hms}}':x=10:y=10:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.6"
           if F else "")
    r = run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", v, "-vf",
             f"select='{sel}',{box},scale=360:-2{lab},tile={a.cols}x{rows}:padding=4:color=0x101018",
             "-frames:v", "1", "-q:v", "3", safe])
    print(f"safe      {safe} (green box = action and captions go here, red bands = hidden by app buttons and captions)"
          if not r.returncode else f"safe      FAILED: {r.stderr[-300:]}")
    if check:
        js = base + ".jumps.jpg"
        sel = "+".join(f"between(n\\,{i - 1}\\,{i + 1})" for i in check[:6])
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", v, "-vf",
             f"select='{sel}',scale=240:-2,tile=3x{(len({k for i in check[:6] for k in (i - 1, i, i + 1)}) + 2) // 3}:padding=3", "-frames:v", "1", js])
        print(f"jumps     {js} (the frames around each jump, in order)")

    for w in warn:
        print("WARN      " + w)
    if bad:
        print("RESULT    FIX: " + "; ".join(bad))
        sys.exit(1)
    if check:
        print(f"RESULT    CHECK: {len(check)} single-frame brightness jump(s): {fmt(check)}. Look at the jumps sheet: "
              "a deliberate flash is fine (pass its time with --allow), anything else is a glitch to fix")
        sys.exit(2)
    print("RESULT    PASS (now look at the sheet and go through the review gate in references/build-rules.md)")


if __name__ == "__main__":
    main()
