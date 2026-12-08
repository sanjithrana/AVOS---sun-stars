#!/usr/bin/env python3
"""Narration for a film, with word timings the film can follow. Python 3 standard library only.

  voice.py <script.txt|script.json> <out dir> [--engine elevenlabs|say|none] [--voice <id or name>]
           [--model <id>] [--lang hi|en] [--speed 1.0] [--gap 0.25] [--wps 2.6]
  voice.py --list-voices [--lang hi]
  voice.py <script> <out dir> --dry-run          (same as --engine none)

Writes into <out dir>:
  voice.wav    mono 16-bit narration, lines joined with short pauses (silence for --engine none)
  voice.json   per-line and per-word start/end times in seconds, plus the total length
  voice.js     the same data as `window.VOICE = {...}` so a film page can load it with a <script> tag
               (Chrome does not let a file:// page fetch() a JSON file)

Script formats
  script.txt   one narration line per non-empty line. A line may start with "[shot-name] " to name it.
  script.json  {"lines": [{"text": "...", "shot": "hook", "pause": 0.4}, ...], "voice": "...", "lang": "hi"}
               "pause" = extra silence after that line (seconds).

Engines
  elevenlabs  (default) best quality. Needs the env var ELEVENLABS_API_KEY. Uses the text-to-speech
              "with timestamps" endpoint, so the word times are real.
  say         macOS built-in voices. Free, sounds robotic. Word times are spread over each spoken line
              by letter count (close, not exact).
  none        no sound: a silent wav and times estimated from --wps words per second. For building and
              testing the whole film before any voice exists. Same as --dry-run.

The API key is read only from the environment. It is never printed, logged or written to a file.
"""
import argparse
import base64
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import wave

API = "https://api.elevenlabs.io"
DEFAULT_MODEL = "eleven_multilingual_v2"   # stable for long narration, handles Hindi; see voice-and-sound.md
SR = 24000                                 # pcm_24000 is allowed on every plan (44.1 kHz PCM needs a higher plan)
LEAD_IN = 0.15                             # silence before the first line (s)

NO_KEY = """ELEVENLABS_API_KEY is not set.

To use ElevenLabs:
  1. Make a free account at https://elevenlabs.io and open the API keys page in your account settings
     (Developers > API keys). Create a key. You can limit it to text-to-speech and set a credit limit.
  2. In YOUR OWN terminal (never paste the key into a chat), run:
       export ELEVENLABS_API_KEY=your-key-here
     To keep it for new terminals, add that line to ~/.zshrc (macOS) or ~/.bashrc (Linux).
  3. Run this command again.

No account? Make a draft now with:  --engine say  (macOS voice, robotic)  or  --dry-run  (silent, timings only).
Note: the free ElevenLabs plan is for non-commercial use with credit to ElevenLabs; monetised videos need a
paid plan. See references/voice-and-sound.md."""


def die(msg, code=1):
    print("ERROR: " + msg, file=sys.stderr)
    sys.exit(code)


# ---------------------------------------------------------------- script reading
def read_script(path):
    if not os.path.exists(path):
        die("script not found: " + path)
    raw = open(path, encoding="utf-8").read()
    meta = {}
    if path.endswith(".json"):
        data = json.loads(raw)
        lines = data["lines"] if isinstance(data, dict) else data
        meta = {k: v for k, v in data.items() if k != "lines"} if isinstance(data, dict) else {}
        out = []
        for i, ln in enumerate(lines):
            if isinstance(ln, str):
                ln = {"text": ln}
            out.append({"text": ln["text"].strip(), "shot": ln.get("shot") or f"line{i + 1}", "pause": float(ln.get("pause", 0))})
    else:
        out = []
        for s in raw.splitlines():
            s = s.strip()
            if not s or s.startswith("#"):
                continue
            m = re.match(r"^\[([^\]]+)\]\s*(.*)$", s)
            shot, text = (m.group(1), m.group(2)) if m else (None, s)
            out.append({"text": text, "shot": shot or f"line{len(out) + 1}", "pause": 0.0})
    out = [l for l in out if l["text"]]
    if not out:
        die("the script has no lines")
    return out, meta


# ---------------------------------------------------------------- wav helpers
def write_wav(path, pcm, sr=SR):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm)


def read_wav_pcm(path):
    with wave.open(path, "rb") as w:
        if w.getnchannels() != 1 or w.getsampwidth() != 2:
            die(f"unexpected wav format in {path}")
        return w.readframes(w.getnframes()), w.getframerate()


def silence(sec, sr=SR):
    return b"\x00\x00" * int(round(sec * sr))


def words_of(text):
    return [w for w in re.split(r"\s+", text.strip()) if w]


def spread_words(text, start, end):
    """Spread the words of one spoken line over [start, end] by letter count (+1 per word for the gap)."""
    ws = words_of(text)
    weights = [len(re.sub(r"[^\w]", "", w, flags=re.UNICODE)) + 1 for w in ws]
    total = sum(weights) or 1
    out, t = [], start
    for w, k in zip(ws, weights):
        d = (end - start) * k / total
        out.append({"w": w, "start": round(t, 3), "end": round(t + d * 0.92, 3)})
        t += d
    return out


# ---------------------------------------------------------------- ElevenLabs
def el_request(method, path, key, body=None, query=None):
    url = API + path + ("?" + urllib.parse.urlencode(query) if query else "")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        try:
            detail = json.loads(e.read().decode()).get("detail")
        except Exception:
            detail = None
        status = (detail or {}).get("status", "") if isinstance(detail, dict) else ""
        msg = (detail or {}).get("message", "") if isinstance(detail, dict) else str(detail or "")
        if e.code == 401 and status != "quota_exceeded":
            die("ElevenLabs said 401: the API key was refused. Check ELEVENLABS_API_KEY (no spaces, not expired, "
                "allowed to use text-to-speech). " + msg)
        if status == "quota_exceeded" or e.code == 402 or "quota" in msg.lower() or "credits" in msg.lower():
            die("ElevenLabs quota exceeded: not enough credits left this month for this script. "
                "Shorten the script, wait for the monthly reset, or change plan. " + msg)
        if e.code == 404 or status in ("voice_not_found", "invalid_uid"):
            die("ElevenLabs does not know this voice id. Run  voice.py --list-voices  and pass an id or exact name. " + msg)
        if e.code == 429:
            die("ElevenLabs is rate limiting (too many requests at once). Wait a minute and run again. " + msg)
        die(f"ElevenLabs returned HTTP {e.code}: {status} {msg}".strip())
    except urllib.error.URLError as e:
        die(f"could not reach ElevenLabs ({e.reason}). Check the internet connection.")


def el_voices(key, search=None):
    out, token = [], None
    for _ in range(20):
        q = {"page_size": 100}
        if search:
            q["search"] = search
        if token:
            q["next_page_token"] = token
        r = el_request("GET", "/v2/voices", key, query=q)
        out += r.get("voices", [])
        token = r.get("next_page_token")
        if not r.get("has_more") or not token:
            break
    return out


def el_resolve_voice(key, voice, lang=None):
    if not voice:                                    # no choice made: first voice verified for the language
        vs = el_voices(key)
        if not vs:
            die("your ElevenLabs account lists no voices. Add one in the Voice Library, then use --voice.")
        fit = [v for v in vs if lang and any(x.get("language") == lang for x in (v.get("verified_languages") or []))]
        v = (fit or vs)[0]
        print(f'note: no --voice given, using "{v.get("name")}" ({v.get("voice_id")}). Pick your own with --list-voices.', file=sys.stderr)
        return v["voice_id"], v.get("name")
    if re.fullmatch(r"[A-Za-z0-9]{20}", voice or ""):
        return voice, voice
    vs = el_voices(key, search=voice)
    exact = [v for v in vs if v.get("name", "").lower() == (voice or "").lower()]
    pick = exact or [v for v in vs if (voice or "").lower() in v.get("name", "").lower()]
    if not pick:
        die(f'no ElevenLabs voice named "{voice}" in your account. Run  voice.py --list-voices  to see the names.')
    return pick[0]["voice_id"], pick[0].get("name", voice)


def el_line(key, voice_id, model, text, speed, lang, prev_text, next_text):
    body = {"text": text, "model_id": model, "voice_settings": {"stability": 0.5, "similarity_boost": 0.75, "speed": speed}}
    if prev_text:
        body["previous_text"] = prev_text
    if next_text:
        body["next_text"] = next_text
    if lang and not model.startswith("eleven_multilingual_v2"):
        body["language_code"] = lang          # multilingual v2 detects the language itself
    r = el_request("POST", f"/v1/text-to-speech/{voice_id}/with-timestamps", key, body=body, query={"output_format": f"pcm_{SR}"})
    pcm = base64.b64decode(r["audio_base64"])
    al = r.get("alignment") or r.get("normalized_alignment")
    words = []
    if al:
        chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
        cur, cs, ce = "", None, None
        for c, a, b in zip(chars, st, en):
            if c.isspace():
                if cur:
                    words.append({"w": cur, "start": cs, "end": ce})
                cur, cs = "", None
                continue
            if cs is None:
                cs = a
            cur += c
            ce = b
        if cur:
            words.append({"w": cur, "start": cs, "end": ce})
    return pcm, words


# ---------------------------------------------------------------- macOS say
def say_line(text, voice, speed, tmpdir, k):
    if not shutil.which("say"):
        die("--engine say needs macOS (the `say` command). Use --dry-run instead.")
    f = os.path.join(tmpdir, f"l{k}.wav")
    cmd = ["say", "-o", f, f"--data-format=LEI16@{SR}", "-r", str(int(round(175 * speed)))]
    if voice:
        cmd += ["-v", voice]
    r = subprocess.run(cmd + [text], capture_output=True, text=True)
    if r.returncode or not os.path.exists(f):
        die(f"`say` failed: {r.stderr.strip()} (list voices with: say -v '?')")
    pcm, sr = read_wav_pcm(f)
    if sr != SR:
        die(f"`say` wrote {sr} Hz, expected {SR}")
    # trim silence at both ends so line times are tight
    import array
    a = array.array("h", pcm)
    thr = 300
    i0 = next((i for i, v in enumerate(a) if abs(v) > thr), 0)
    i1 = len(a) - next((i for i, v in enumerate(reversed(a)) if abs(v) > thr), 0)
    i0 = max(0, i0 - int(0.02 * SR))
    i1 = min(len(a), i1 + int(0.05 * SR))
    return a[i0:i1].tobytes()


# ---------------------------------------------------------------- main
def list_voices(lang):
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not key:
        print(NO_KEY, file=sys.stderr)
        sys.exit(2)
    vs = el_voices(key)
    rows = []
    for v in vs:
        lab = v.get("labels") or {}
        langs = sorted({x.get("language", "") for x in (v.get("verified_languages") or []) if x.get("language")})
        if lang and lang not in langs and lab.get("language") != lang:
            continue
        rows.append((v.get("name", ""), v.get("voice_id", ""), lab.get("accent", ""), lab.get("gender", ""), ",".join(langs) or lab.get("language", "")))
    print(f"{'name':28} {'voice id':22} {'accent':14} {'gender':8} languages")
    for r in sorted(rows):
        print(f"{r[0][:28]:28} {r[1]:22} {r[2][:14]:14} {r[3][:8]:8} {r[4]}")
    print(f"{len(rows)} voice(s){' with ' + lang if lang else ''}. Pass a name or id with --voice.")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("script", nargs="?")
    ap.add_argument("out", nargs="?")
    ap.add_argument("--engine", choices=["elevenlabs", "say", "none"], default="elevenlabs")
    ap.add_argument("--dry-run", action="store_true", help="same as --engine none")
    ap.add_argument("--voice")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--lang", help="hi or en (ISO 639-1); helps pick defaults")
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--gap", type=float, default=0.25, help="silence between lines (s)")
    ap.add_argument("--wps", type=float, default=2.6, help="words per second for --dry-run timings")
    ap.add_argument("--list-voices", action="store_true")
    a = ap.parse_args()
    if a.list_voices:
        return list_voices(a.lang)
    if not a.script or not a.out:
        ap.error("need <script> and <out dir>")
    engine = "none" if a.dry_run else a.engine
    lines, meta = read_script(a.script)
    lang = a.lang or meta.get("lang")
    voice = a.voice or meta.get("voice")
    speed = a.speed
    os.makedirs(a.out, exist_ok=True)

    key = None
    if engine == "elevenlabs":
        key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
        if not key:
            print(NO_KEY, file=sys.stderr)
            sys.exit(2)
        if not 0.7 <= speed <= 1.2:
            print(f"note: ElevenLabs speed works from 0.7 to 1.2; using {min(1.2, max(0.7, speed))}", file=sys.stderr)
            speed = min(1.2, max(0.7, speed))
        voice_id, voice_name = el_resolve_voice(key, voice, lang)
    elif engine == "say":
        voice_name = voice or ("Lekha" if lang == "hi" else None)
        voice_id = voice_name
    else:
        voice_id = voice_name = None

    pcm_all = bytearray(silence(LEAD_IN))
    t = LEAD_IN
    out_lines = []
    tmpdir = tempfile.mkdtemp(prefix="voice-")
    try:
        for k, ln in enumerate(lines):
            text = ln["text"]
            if engine == "elevenlabs":
                prev_t = lines[k - 1]["text"] if k else None
                next_t = lines[k + 1]["text"] if k + 1 < len(lines) else None
                print(f"line {k + 1}/{len(lines)}: ElevenLabs ...", file=sys.stderr)
                pcm, words = el_line(key, voice_id, a.model, text, speed, lang, prev_t, next_t)
                dur = len(pcm) / 2 / SR
                words = [{"w": w["w"], "start": round(t + w["start"], 3), "end": round(t + w["end"], 3)} for w in words] \
                    or spread_words(text, t, t + dur)
            elif engine == "say":
                pcm = say_line(text, voice_name, speed, tmpdir, k)
                dur = len(pcm) / 2 / SR
                words = spread_words(text, t, t + dur)
            else:
                n = len(words_of(text))
                dur = max(0.6, n / (a.wps * speed))
                pcm = silence(dur)
                words = spread_words(text, t, t + dur)
            out_lines.append({"i": k, "shot": ln["shot"], "text": text, "start": round(t, 3), "end": round(t + dur, 3), "words": words})
            pcm_all += pcm
            t += dur
            if k + 1 < len(lines):
                gap = a.gap + ln["pause"]
                pcm_all += silence(gap)
                t += gap
        tail = 0.3
        pcm_all += silence(tail)
        t += tail
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)

    wav = os.path.join(a.out, "voice.wav")
    write_wav(wav, bytes(pcm_all))
    total = len(pcm_all) / 2 / SR
    data = {
        "engine": engine, "model": a.model if engine == "elevenlabs" else None, "voice": voice_name,
        "lang": lang, "speed": speed, "sample_rate": SR, "duration": round(total, 3),
        "estimated_timings": engine != "elevenlabs",
        "lines": out_lines,
        "words": [w for l in out_lines for w in l["words"]],
    }
    with open(os.path.join(a.out, "voice.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    with open(os.path.join(a.out, "voice.js"), "w", encoding="utf-8") as f:
        f.write("// made by voice.py from the script; do not edit by hand, run voice.py again\n")
        f.write("window.VOICE = " + json.dumps(data, ensure_ascii=False) + ";\n")
    nwords = len(data["words"])
    print(f"wrote {wav}, voice.json, voice.js in {a.out}: {len(out_lines)} lines, {nwords} words, {total:.2f} s "
          f"({engine}{', ' + str(voice_name) if voice_name else ''}; {nwords / max(total, 0.1):.1f} words/s)")
    if engine != "elevenlabs":
        print("note: word times are estimates" + (" and the sound is silent" if engine == "none" else " (macOS voice)"))


if __name__ == "__main__":
    main()
