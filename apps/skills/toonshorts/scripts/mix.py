#!/usr/bin/env python3
"""Mix the narration over the code-made sound, with the sound pulled down while the voice speaks.
ffmpeg only (no Python packages).

  mix.py <voice dir or voice.json> <score.wav|none> <seconds> [out/mix.wav] [--duck 10] [--voice-at 0]
         [--music -6]

  <voice dir>   the folder voice.py wrote (voice.wav + voice.json)
  <score.wav>   the film's code-made sound (from score.js or tools/score.js); "none" for voice only
  <seconds>     the film length (window.DUR). The mix is padded with silence or cut to exactly this.
                "auto" = voice length + 1.2 s, which is what lib/timing.js uses by default (hold: 1.2).
  --duck dB     how far the sound goes down under speech (default 10 dB). It starts 0.15 s before each
                line and comes back over 0.35 s after it, so the change is smooth.
  --voice-at s  start the voice later than the film (default 0: voice.json times are film times)
  --music dB    overall level of the sound against the voice (default -6 dB)

Writes a 48 kHz stereo wav. Pass it to tools/render.js as the audio; render.js sets the final loudness
(-14 LUFS, true peak at or below -1.5 dBTP), so the levels here are only the balance between voice and sound.
"""
import argparse
import json
import os
import re
import subprocess
import sys

FFMPEG = os.environ.get("FFMPEG", "ffmpeg")


def run(args):
    r = subprocess.run([FFMPEG, "-hide_banner", "-nostdin", "-y"] + args, capture_output=True, text=True)
    if r.returncode:
        sys.exit("ffmpeg failed: " + r.stderr[-600:])
    return r


def loud(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-nostdin", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    s = r.stderr[r.stderr.rfind("Summary:"):]
    i = re.search(r"I:\s+(-?[\d.]+) LUFS", s)
    p = re.search(r"Peak:\s+(-?[\d.]+) dBFS", s)
    return (float(i.group(1)) if i else None, float(p.group(1)) if p else None)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("voice")
    ap.add_argument("score")
    ap.add_argument("seconds")
    ap.add_argument("out", nargs="?", default="out/mix.wav")
    ap.add_argument("--duck", type=float, default=10.0)
    ap.add_argument("--voice-at", type=float, default=0.0)
    ap.add_argument("--music", type=float, default=-6.0)
    a = ap.parse_args()

    vj = a.voice if a.voice.endswith(".json") else os.path.join(a.voice, "voice.json")
    if not os.path.exists(vj):
        sys.exit("voice.json not found: " + vj + " (run scripts/voice.py first)")
    data = json.load(open(vj, encoding="utf-8"))
    vw = os.path.join(os.path.dirname(vj), "voice.wav")
    if not os.path.exists(vw):
        sys.exit("voice.wav not found next to " + vj)
    D = round(data["duration"] + 1.2, 3) if a.seconds == "auto" else float(a.seconds)
    if data["duration"] + a.voice_at > D + 0.05:
        print(f"WARNING: the voice ({data['duration']:.2f} s from {a.voice_at:.2f} s) is longer than the film ({D:.2f} s); "
              "it will be cut. Make window.DUR longer or the script shorter.", file=sys.stderr)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)

    off = a.voice_at
    voice_chain = (f"[0:a]aresample=48000,aformat=channel_layouts=stereo,adelay={int(off * 1000)}:all=1,"
                   f"apad,atrim=end={D:.4f},asetpts=PTS-STARTPTS[v]")
    if a.score.lower() == "none":
        graph = voice_chain
        inputs = ["-i", vw]
        last = "[v]"
    else:
        if not os.path.exists(a.score):
            sys.exit("score not found: " + a.score)
        # ducking envelope from the line times: 1 = sound at full level, lower while a line is spoken
        depth = 1 - 10 ** (-a.duck / 20)
        terms = [f"clip((t-{l['start'] + off - 0.15:.3f})/0.15,0,1)*clip(({l['end'] + off + 0.35:.3f}-t)/0.35,0,1)"
                 for l in data["lines"]]
        env = "0"
        for term in terms:
            env = f"max({env},{term})"
        gain = 10 ** (a.music / 20)
        graph = (voice_chain + ";"
                 f"[1:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=end={D:.4f},asetpts=PTS-STARTPTS,"
                 f"volume='{gain:.4f}*(1-{depth:.4f}*{env})':eval=frame[s];"
                 "[v][s]amix=inputs=2:normalize=0:duration=first[m]")
        inputs = ["-i", vw, "-i", a.score]
        last = "[m]"
    run(inputs + ["-filter_complex", graph, "-map", last, "-ar", "48000", "-c:a", "pcm_s16le", "-t", f"{D:.4f}", a.out])
    I, P = loud(a.out)
    vI, _ = loud(vw)
    print(f"wrote {a.out}: {D:.2f} s, {I} LUFS, peak {P} dBTP (voice alone {vI} LUFS). "
          f"render.js sets the final loudness; listen to the balance on a phone speaker.")


if __name__ == "__main__":
    main()
