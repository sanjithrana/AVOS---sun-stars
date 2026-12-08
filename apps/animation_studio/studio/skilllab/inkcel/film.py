"""The Ink Cel film: a plan (cast, sets, shots) + word timings -> frames -> MP4.

Per frame: pose the joints, place each layer through the camera (parallax per depth layer), add background life, then
the old-cartoon finish over the whole frame, then the caption on top so the text stays crisp. Shots are joined with
4-6 frame blur-whips, never hard cuts. Everything is a pure function of the frame number, so any frame can be drawn on
its own (stills for the contact sheet use the same code).
"""
from __future__ import annotations

import math
import random
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Callable, Iterator

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from . import cast as C, props as P, sets as S
from .ink import hexrgb

FPS = 30
FRAMES = ("close", "wide", "insert", "reaction")
CAMERAS = ("push_in", "pull_out", "drift_left", "drift_right", "orbit", "punch_in")
ACTIONS = tuple(C.POSES)
WHIP = 3                         # frames each side of a cut: 6 in all
DEFAULT_PAL = {"blue": "#3d5fb4", "skin": "#ee7d6a", "pale": "#f2e6cf", "accent1": "#e7b43a", "accent2": "#3f8f4a"}
FONT_PATHS = ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
              "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf")


# ---------- the plan ----------
def _hex_ok(v: str, fb: str) -> str:
    v = str(v or "").strip()
    return v if re.fullmatch(r"#[0-9a-fA-F]{6}", v) else fb


def clauses(script: str, max_words: int = 9) -> list[str]:
    """The script cut into actable clauses: at punctuation, and never longer than max_words."""
    out: list[str] = []
    for part in re.split(r"(?<=[,.;:!?—])\s+", " ".join(script.split())):
        w = part.split()
        while len(w) > max_words:
            cut = max_words if len(w) - max_words >= 3 else len(w) - 3
            out.append(" ".join(w[:cut]))
            w = w[cut:]
        if w:
            out.append(" ".join(w))
    return out


def _words(s: str) -> list[str]:
    return re.findall(r"[\w']+", s.lower())


def normalize(plan: dict, script: str) -> dict:
    """Clamp an AI plan (or none) to what the engine can draw. The script's words are never changed."""
    plan = plan if isinstance(plan, dict) else {}
    pal = {k: _hex_ok((plan.get("palette") or {}).get(k), v) for k, v in DEFAULT_PAL.items()}
    cast_in = [c for c in (plan.get("cast") or []) if isinstance(c, dict)][:3] or [{"id": "lead"}, {"id": "other"}]
    cast = [C.spec_norm(c, i, pal) for i, c in enumerate(cast_in)]
    ids = [c["id"] for c in cast]
    sets_in = [s for s in (plan.get("sets") or []) if isinstance(s, dict)][:4] or [{"id": "main", "kind": "street"}]
    sets = [{"id": str(s.get("id") or f"set{i}")[:24], "kind": s.get("kind") if s.get("kind") in S.KINDS else "street"} for i, s in enumerate(sets_in)]
    set_ids = [s["id"] for s in sets]
    night = str(plan.get("time") or "").lower() == "night"
    shots_in = [s for s in (plan.get("shots") or []) if isinstance(s, dict)]
    texts = [str(s.get("text") or "") for s in shots_in]
    if not shots_in or _words(" ".join(texts)) != _words(script):     # the AI changed or dropped words: cut the script ourselves
        cl = clauses(script)
        shots_in = [dict(shots_in[i % len(shots_in)]) if shots_in else {} for i in range(len(cl))]
        for s, t in zip(shots_in, cl):
            s["text"] = t
    shots, last = [], ""
    for i, s in enumerate(shots_in):
        fr = s.get("framing") if s.get("framing") in FRAMES else FRAMES[i % 4]
        prop = P.norm(s.get("prop") or "")
        if fr == "insert" and not prop:
            fr = "close"
        j = FRAMES.index(fr)
        while fr == last or (fr == "insert" and not prop):                 # never the same framing twice in a row
            j = (j + 1) % 4
            fr = FRAMES[j]
        last = fr
        who = [w for w in (s.get("who") or []) if w in ids] or [ids[i % len(ids)]]
        focus = s.get("focus") if s.get("focus") in ids else who[0]
        react = s.get("react") if isinstance(s.get("react"), dict) else {}
        rw = react.get("who") if react.get("who") in ids and react.get("who") != focus else None
        if not rw and len(ids) > 1 and (i % 3 == 1 or fr == "reaction"):    # a second character reacts in at least a quarter of shots
            rw = next(x for x in ids if x != focus)
        if rw and rw not in who:
            who = who + [rw]
        expr = s.get("expr") if s.get("expr") in C.EXPRESSIONS else ("neutral", "smug", "anger", "shock")[i % 4]
        shots.append({
            "text": s["text"], "set": s.get("set") if s.get("set") in set_ids else set_ids[min(i * len(set_ids) // max(1, len(shots_in)), len(set_ids) - 1)],
            "who": who[:3], "focus": focus, "expr": expr,
            "expr2": s.get("expr2") if s.get("expr2") in C.EXPRESSIONS else None,
            "action": s.get("action") if s.get("action") in ACTIONS else ("calm", "point", "fist_up", "smug", "hands_up")[i % 5],
            "react": {"who": rw, "expr": react.get("expr") if react.get("expr") in C.EXPRESSIONS else "shock"} if rw else None,
            "prop": prop, "framing": fr,
            "camera": s.get("camera") if s.get("camera") in CAMERAS else CAMERAS[i % len(CAMERAS)],
        })
    titles = [str(t)[:80] for t in (plan.get("titles") or []) if str(t).strip()][:3]
    return {"title": str(plan.get("title") or (titles[0] if titles else "Ink Cel short"))[:80], "titles": titles, "palette": pal,
            "time": "night" if night else "day", "cast": cast, "sets": sets, "shots": shots, "facts": plan.get("facts") or []}


def timeline(shots: list[dict], words: list[dict], tail: float = .8) -> list[tuple[float, float]]:
    """Each shot's (start, end) from the voice's word times: shot i owns the next len(text) words."""
    n_w = len(words)
    counts = [max(1, len(s["text"].split())) for s in shots]
    total = sum(counts)
    out, acc = [], 0
    end_all = (words[-1]["end"] if words else total / 3.5) + tail
    for i, c in enumerate(counts):
        a = round(acc * n_w / total)
        acc += c
        out.append(words[a]["start"] if words and a < n_w else acc / 3.5)
    out[0] = 0.0
    return [(out[i], out[i + 1] if i + 1 < len(out) else end_all) for i in range(len(out))]


def caption_chunks(words: list[dict]) -> list[tuple[float, float, str]]:
    """1-3 words at a time, timed to the spoken words; a chunk ends early at punctuation."""
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        if len(cur) == 3 or re.search(r"[,.;:!?]$", w["text"]) or i == len(words) - 1:
            out.append([cur[0]["start"], cur[-1]["end"], " ".join(x["text"] for x in cur)])
            cur = []
    for i in range(len(out) - 1):
        out[i][1] = max(out[i][1], min(out[i + 1][0], out[i][1] + .4))
    return [tuple(x) for x in out]


# ---------- the renderer ----------
@dataclass
class Assets:
    rigs: dict
    sets: dict
    blur: dict
    props: dict
    pal: dict


def build_assets(plan: dict, W: int, log: Callable[[str], None] | None = None) -> Assets:
    s = W / 1080
    pal = plan["palette"]
    night = plan["time"] == "night"
    rigs = {c["id"]: C.build_rig(c, pal, s) for c in plan["cast"]}
    sets = {st["id"]: S.build(st["kind"], pal, night, s) for st in plan["sets"]}
    blur = {k: S.blurred(v, 14 * s) for k, v in sets.items()}
    props = {}
    for sh in plan["shots"]:
        if sh["prop"] and sh["prop"] not in props:
            props[sh["prop"]] = P.draw(sh["prop"], pal, s * 2.4)
    if log:
        log(f"Drew {len(rigs)} characters ({len(C.EXPRESSIONS)} heads each), {len(sets)} sets and {len(props)} props.")
    return Assets(rigs, sets, blur, props, pal)


def _ease(u: float) -> float:
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)


class Film:
    def __init__(self, plan: dict, words: list[dict], W: int, H: int, assets: Assets | None = None, captions: bool = True):
        self.plan, self.words, self.W, self.H = plan, words, W, H
        self.s = W / 1080
        self.A = assets or build_assets(plan, W)
        self.times = timeline(plan["shots"], words)
        self.duration = self.times[-1][1]
        self.n = max(1, int(round(self.duration * FPS)))
        self.caps = caption_chunks(words) if captions else []
        self.font = _font(int(92 * self.s))
        self._fin = _Finish(W, H, self.s)
        # the pose each character held at the end of every shot, so the next shot springs from it
        self.prev_pose: list[dict] = []
        held: dict = {}
        for sh in plan["shots"]:
            self.prev_pose.append(dict(held))
            for cid in sh["who"]:
                held[cid] = C.POSES[self._action(sh, cid)]

    # --- which shot, where in it
    def shot_at(self, t: float) -> int:
        for i, (a, b) in enumerate(self.times):
            if t < b:
                return i
        return len(self.times) - 1

    def _action(self, sh: dict, cid: str) -> str:
        if cid == sh["focus"]:
            return sh["action"]
        if sh["react"] and cid == sh["react"]["who"]:
            return {"shock": "recoil", "fear": "recoil", "anger": "fist_up", "joy": "smug", "smug": "smug", "grief": "grief"}.get(sh["react"]["expr"], "calm")
        return "calm"

    def _expr(self, sh: dict, cid: str, u: float, t: float, dur: float) -> str:
        if cid == sh["focus"]:
            e = sh["expr2"] if sh["expr2"] and u > .55 else sh["expr"]
        elif sh["react"] and cid == sh["react"]["who"]:
            e = sh["react"]["expr"] if u > .3 else "neutral"
        else:
            e = "neutral"
        # faces change every 0.3-0.8 s: blinks, and the main face flicking to a lighter version and back
        r = random.Random(hash((cid, int(t / .55))) & 0xFFFF)
        ph = (t % .55) / .55
        if ph > .82 and r.random() < .55 and e not in ("shock", "blink"):
            return "blink"
        if e == "neutral" and r.random() < .3:
            return "smug" if r.random() < .5 else "neutral"
        return e

    # --- camera: (centre x, centre y, zoom) in set units
    def camera(self, i: int, u: float, places: dict) -> tuple[float, float, float]:
        sh = self.plan["shots"][i]
        fr, cam = sh["framing"], sh["camera"]
        if fr in ("close", "reaction"):
            who = sh["react"]["who"] if fr == "reaction" and sh["react"] else sh["focus"]
            x, y, h = places[who]
            acting = (sh["react"]["expr"] in ("shock", "fear", "anger")) if fr == "reaction" and sh["react"] else sh["action"] in ("fist_up", "hands_up", "recoil", "point", "reach", "shrug")
            cx, cy, z = (x, y - h * .62, 1.42) if acting else (x, y - h * .78, 1.95)     # pull wider when the body is acting
        elif fr == "insert":
            cx, cy, z = S.SW / 2, S.GROUND - 700, 1.5
        else:
            cx, cy, z = S.SW / 2, S.GROUND - 820, 1.0
        e = _ease(u)
        if cam == "push_in":
            z *= 1 + .1 * e
        elif cam == "pull_out":
            z *= 1.1 - .1 * e
        elif cam == "drift_left":
            cx += 90 - 180 * e
        elif cam == "drift_right":
            cx -= 90 - 180 * e
        elif cam == "orbit":
            cx += 140 * math.sin(e * math.pi - math.pi / 2)
            z *= 1 + .04 * math.sin(e * math.pi)
        elif cam == "punch_in":
            z *= 1 + .22 * C.spring(max(0.0, u - .35) * 2.2, 18, 6)
        vw, vh = 1080 / z, 1920 / z                                          # clamp: never show past the edge of a set
        cx = min(max(cx, vw / 2), S.SW - vw / 2)
        cy = min(max(cy, vh / 2), S.SH - vh / 2)
        return cx, cy, z

    def places(self, sh: dict) -> dict:
        """Each character's feet x, feet y and on-screen height in set units."""
        who = sh["who"]
        n = len(who)
        xs = {1: [S.SW / 2], 2: [S.SW / 2 - 250, S.SW / 2 + 250], 3: [S.SW / 2 - 380, S.SW / 2, S.SW / 2 + 380]}[n]
        out = {}
        for cid, x in zip(who, xs):
            rig = self.A.rigs[cid]
            sc = .78 * (1.0 if rig.build != "short" else .86)
            out[cid] = (x, S.GROUND, rig.height * sc)
        return out

    # --- one frame
    def frame(self, f: int, finish: bool = True) -> Image.Image:
        t = f / FPS
        i = self.shot_at(t)
        a, b = self.times[i]
        dur = max(.05, b - a)
        u = (t - a) / dur
        sh = self.plan["shots"][i]
        im = self._compose(i, sh, t - a, u, t)
        # blur-whip across the cut: the last and first WHIP frames of every shot
        fa, fb = int(round(a * FPS)), int(round(b * FPS))
        if f - fa < WHIP and i > 0:
            im = _whip(im, (WHIP - (f - fa)) / WHIP, -1)
        elif fb - f <= WHIP and i < len(self.times) - 1:
            im = _whip(im, (WHIP - (fb - f) + 1) / WHIP, 1)
        if finish:
            im = self._fin(im, f)
        if self.caps:
            self._caption(im, t)
        return im

    def _compose(self, i: int, sh: dict, ts: float, u: float, t: float) -> Image.Image:
        W, H, s = self.W, self.H, self.s
        st = self.A.sets[sh["set"]]
        pl = self.places(sh)
        cx, cy, z = self.camera(i, u, pl)
        out = Image.new("RGBA", (W, H), (0, 0, 0, 255))
        close = sh["framing"] in ("close", "reaction", "insert")

        def view(img: Image.Image, f: float) -> None:
            lcx = S.SW / 2 + (cx - S.SW / 2) * f
            lcy = S.SH / 2 + (cy - S.SH / 2) * f
            lz = 1 + (z - 1) * min(1.0, f)
            vw, vh = 1080 / lz, 1920 / lz
            lcx = min(max(lcx, vw / 2), S.SW - vw / 2)
            lcy = min(max(lcy, vh / 2), S.SH - vh / 2)
            box = ((lcx - vw / 2) * s, (lcy - vh / 2) * s, (lcx + vw / 2) * s, (lcy + vh / 2) * s)
            out.alpha_composite(img.transform((W, H), Image.EXTENT, box, Image.BILINEAR))

        if close:
            view(self.A.blur[sh["set"]], .9)                                  # behind a close-up the set is out of focus
        else:
            view(st["sky"], .25)
            view(st["back"], .6)
            _life(out, st["life"], t, s, "back", st["light"])
            view(st["mid"], 1.0)

        def to_screen(x: float, y: float) -> tuple[float, float]:
            vw, vh = 1080 / z, 1920 / z
            return (x - (cx - vw / 2)) * z * s, (y - (cy - vh / 2)) * z * s

        if sh["framing"] != "insert":
            prev = self.prev_pose[i]
            for cid in sorted(sh["who"], key=lambda c: c == sh["focus"]):        # the focus character in front
                rig = self.A.rigs[cid]
                act = self._action(sh, cid)
                pose = C.POSES[act]
                start = .3 * dur_of(self, i) if sh["react"] and cid == sh["react"]["who"] else 0.0
                since = ts - start
                p0 = prev.get(cid, C.POSES["calm"]) if since >= 0 else prev.get(cid, C.POSES["calm"])
                if since < 0:
                    pose, since = p0, 9.0
                img, feet = C.compose(rig, self._expr(sh, cid, u, t, dur_of(self, i)), pose, p0, since, t)
                x, y, h = pl[cid]
                if act == "walk":
                    x += (u - .5) * 220
                if act in ("smug",):
                    y -= abs(math.sin(t * 9)) * 6                                  # a silent chuckle
                if act == "fist_up":
                    y -= abs(math.sin(t * 5)) * 5                                  # chest heaving
                scale = h / rig.height * z * s / rig.k
                sx, sy = to_screen(x, y)
                cw, ch = max(1, int(img.width * scale)), max(1, int(img.height * scale))
                img = img.resize((cw, ch), Image.BILINEAR)
                out.alpha_composite(img, (int(sx - feet[0] * scale), int(sy - feet[1] * scale)))
            if sh["prop"]:
                pr = self.A.props[sh["prop"]]
                x, y, h = pl[sh["focus"]]
                px, py = to_screen(x + 300, y - h * .42)
                k = .42 * z
                im2 = pr.resize((max(1, int(pr.width * k)), max(1, int(pr.height * k))), Image.BILINEAR)
                out.alpha_composite(im2, (int(px - im2.width / 2), int(py - im2.height / 2 + math.sin(t * 3) * 6 * s)))
        else:
            pr = self.A.props[sh["prop"]]
            k = 1 + .08 * _ease(u)
            im2 = pr.resize((int(pr.width * k), int(pr.height * k)), Image.BILINEAR).rotate(math.sin(t * 2) * 4, Image.BICUBIC, expand=True)
            out.alpha_composite(im2, (int(W / 2 - im2.width / 2), int(H * .42 - im2.height / 2)))
        if not close:
            view(st["front"], 1.25)
            _life(out, st["life"], t, s, "front", st["light"])
        else:
            _life(out, ("dust",), t, s, "front", st["light"])
        return out.convert("RGB")

    def _caption(self, im: Image.Image, t: float) -> None:
        cur = next(((a, b, txt) for a, b, txt in self.caps if a <= t < b), None)
        if not cur:
            return
        a, _b, txt = cur
        dim = (t - a) * FPS < 3                                               # arrives dim for 3 frames, then full
        d = ImageDraw.Draw(im, "RGBA")
        txt = txt.upper()
        w = d.textlength(txt, font=self.font)
        f = self.font
        if w > self.W * .86:
            f = _font(int(self.font.size * self.W * .86 / w))
            w = d.textlength(txt, font=f)
        y = int(self.H * .735)
        d.text(((self.W - w) / 2, y), txt, font=f, fill=(255, 226, 26, 120 if dim else 255),
               stroke_width=max(2, int(f.size * .11)), stroke_fill=(23, 11, 8, 140 if dim else 255))

    def frames(self, check: Callable[[], None] | None = None, progress: Callable[[int, int], None] | None = None) -> Iterator[Image.Image]:
        for f in range(self.n):
            if check and f % 15 == 0:
                check()
            if progress and f % 30 == 0:
                progress(f, self.n)
            yield self.frame(f)

    def still(self, i: int) -> Image.Image:
        a, b = self.times[i]
        return self.frame(int((a + (b - a) * .55) * FPS))


def dur_of(film: Film, i: int) -> float:
    a, b = film.times[i]
    return max(.05, b - a)


# ---------- life in the background ----------
def _life(im: Image.Image, kinds: tuple, t: float, s: float, depth: str, L: dict) -> None:
    W, H = im.size
    d = ImageDraw.Draw(im, "RGBA")
    ink = (23, 11, 8, 220)
    for kind in kinds:
        r = random.Random(kind)
        if kind == "birds" and depth == "back":
            for j in range(4):
                x = ((r.random() * W + t * (40 + 30 * j) * s) % (W + 200 * s)) - 100 * s
                y = H * (.12 + .1 * r.random()) + math.sin(t * 3 + j) * 10 * s
                fl = math.sin(t * 11 + j * 2) * 8 * s
                d.line([(x - 14 * s, y - fl), (x, y), (x + 14 * s, y - fl)], fill=ink, width=max(1, int(3 * s)))
        elif kind == "smoke" and depth == "back":
            for j in range(7):
                ph = (t * .25 + j / 7) % 1
                x = W * (.78 + .02 * math.sin(t + j)) + ph * 60 * s
                y = H * .33 - ph * H * .25
                rr = (18 + 60 * ph) * s
                d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(235, 228, 220, int(110 * (1 - ph))))
        elif kind == "embers":
            for j in range(18 if depth == "front" else 10):
                ph = (t * (.18 + r.random() * .2) + r.random()) % 1
                x = r.random() * W + math.sin(t * 2 + j) * 20 * s
                y = H * (1 - ph)
                rr = (2 + 3 * r.random()) * s
                d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(255, 160, 60, int(220 * (1 - ph))))
        elif kind == "dust":
            for j in range(26):
                x = (r.random() * W + t * 12 * s * (1 + r.random())) % W
                y = (r.random() * H + math.sin(t * .7 + j) * 30 * s) % H
                rr = (1.2 + 2 * r.random()) * s
                d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=L["warm"] + (90,))
        elif kind in ("leaves", "grass") and depth == "front":
            for j in range(8):
                ph = (t * (.12 + .05 * j / 8) + r.random()) % 1
                x = r.random() * W + math.sin(t * 2 + j) * 60 * s
                y = ph * H
                a = t * 3 + j
                pts = [(x + math.cos(a) * 12 * s, y + math.sin(a) * 6 * s), (x - math.cos(a) * 12 * s, y - math.sin(a) * 6 * s), (x, y + 8 * s)]
                d.polygon(pts, fill=(140, 110, 40, 220))
        elif kind == "water" and depth == "back":
            for j in range(10):
                y = H * (.5 + .03 * j)
                x0 = (t * 30 * s + j * 90 * s) % (W * .4)
                d.line([(x0 + k * W * .4, y + math.sin(t * 2 + j) * 3 * s) for k in range(3)], fill=(240, 245, 255, 120), width=max(1, int(2 * s)))
        elif kind == "flags" and depth == "front":
            x, y = W * .06, H * .18
            pts = [(x, y)] + [(x + k * 18 * s, y + math.sin(t * 6 - k * .8) * 8 * s) for k in range(1, 7)]
            low = [(px, py + 50 * s) for px, py in pts[::-1]]
            d.polygon(pts + low, fill=(200, 50, 40, 230))
            d.line([(x, y - 10 * s), (x, y + 240 * s)], fill=ink, width=max(2, int(5 * s)))


# ---------- whips and the old-cartoon finish ----------
def _whip(im: Image.Image, amt: float, direction: int) -> Image.Image:
    if amt <= 0:
        return im
    W, H = im.size
    z = 1 + .07 * amt
    cw, ch = int(W / z), int(H / z)
    im = im.crop(((W - cw) // 2, (H - ch) // 2, (W + cw) // 2, (H + ch) // 2)).resize((W, H), Image.BILINEAR)
    a = np.asarray(im).astype(np.float32)
    acc = np.zeros_like(a)
    taps = 6
    sh = int(W * .05 * amt)
    for k in range(taps):
        acc += np.roll(a, direction * int(sh * k / (taps - 1)), axis=1)
    return Image.fromarray((acc / taps).astype(np.uint8))


class _Finish:
    """Soften the ink ~1 px, unsharp (radius 5, 60%) for a pale rim, slow mottling on fills, colour blurred more than
    brightness and shifted 2 px off-register, gentle bloom, warm tone, blacks lifted to deep brown, light vignette, fine
    grain in brightness only."""

    def __init__(self, W: int, H: int, s: float):
        self.s = s
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        rr = np.sqrt(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .62)) ** 2)
        self.vig = (1 - .26 * np.clip(rr - .55, 0, 1) ** 1.4)[..., None]
        g = np.random.default_rng(7)
        self.grain = [g.normal(0, 4.2, (H, W)).astype(np.float32)[..., None] for _ in range(6)]
        self.mott = [np.asarray(Image.fromarray((g.random((14, 8)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32)[..., None] / 255
                     for _ in range(4)]
        self.lift = np.array([38, 20, 14], np.float32)
        self.warm = np.array([1.03, 1.0, .94], np.float32)

    def __call__(self, im: Image.Image, f: int) -> Image.Image:
        s = self.s
        im = im.filter(ImageFilter.GaussianBlur(.7 * s)).filter(ImageFilter.UnsharpMask(radius=5 * s, percent=60, threshold=0))
        y, cb, cr = im.convert("YCbCr").split()
        off = max(1, int(round(2 * s)))
        cb = ImageChops.offset(cb.filter(ImageFilter.GaussianBlur(2.2 * s)), off, 0)
        cr = ImageChops.offset(cr.filter(ImageFilter.GaussianBlur(2.2 * s)), -off, off // 2)
        im = Image.merge("YCbCr", (y, cb, cr)).convert("RGB")
        bloom = np.asarray(im.point(lambda v: max(0, v - 200) * 4).filter(ImageFilter.GaussianBlur(16 * s))).astype(np.float32)
        a = np.asarray(im).astype(np.float32)
        a += bloom * .22
        k = (f / 45.0) % len(self.mott)                                       # slow, slight mottling
        m0, m1 = self.mott[int(k)], self.mott[(int(k) + 1) % len(self.mott)]
        a *= 1 + .035 * ((m0 + (m1 - m0) * (k - int(k))) - .5)
        a = a * self.warm
        a = self.lift + a * (1 - self.lift / 255)
        a *= self.vig
        a += self.grain[f % len(self.grain)]
        return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def _font(size: int) -> ImageFont.FreeTypeFont:
    for p in FONT_PATHS:
        try:
            return ImageFont.truetype(p, max(8, size))
        except OSError:
            continue
    return ImageFont.load_default()


# ---------- output ----------
def encode(frames: Iterator[Image.Image], out: Path, W: int, H: int, ffmpeg: str = "ffmpeg", audio: Path | None = None) -> Path:
    cmd = [ffmpeg, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
    if audio and audio.is_file():
        cmd += ["-i", str(audio), "-c:a", "aac", "-b:a", "160k"]
    cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert p.stdin
    try:
        for im in frames:
            p.stdin.write(im.convert("RGB").tobytes())
    finally:
        p.stdin.close()
    if p.wait() != 0 or not out.is_file():
        raise RuntimeError("ffmpeg could not write the video")
    return out


def contact_sheet(ims: list[Image.Image], cols: int = 4, w: int = 270, labels: list[str] | None = None) -> Image.Image:
    if not ims:
        return Image.new("RGB", (w, w), (242, 230, 207))
    h = int(w * ims[0].height / ims[0].width)
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w + (cols + 1) * 8, rows * (h + 34) + 8), (242, 230, 207))
    d = ImageDraw.Draw(sheet)
    f = _font(15)
    for i, im in enumerate(ims):
        x, y = 8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 34)
        sheet.paste(im.convert("RGB").resize((w, h), Image.LANCZOS), (x, y))
        if labels:
            d.text((x, y + h + 4), labels[i][:38], font=f, fill=(23, 11, 8))
    return sheet


def design_sheet(plan: dict, A: Assets) -> Image.Image:
    """The cast (figure and every head), the sets, and the locked palette, on one sheet."""
    rows = [C.sheet(r) for r in A.rigs.values()]
    set_thumbs = []
    for sid, st in A.sets.items():
        im = st["sky"].copy()
        im.alpha_composite(st["back"])
        im.alpha_composite(st["mid"])
        im.alpha_composite(st["front"])
        set_thumbs.append(im.convert("RGB"))
    W = max([r.width for r in rows] + [900])
    th = int(W / max(1, len(set_thumbs)) * S.SH / S.SW) if set_thumbs else 0
    H = sum(r.height for r in rows) + th + 120
    out = Image.new("RGB", (W, H), (242, 230, 207))
    y = 0
    for r in rows:
        out.paste(r, (0, y), r)
        y += r.height
    for i, im in enumerate(set_thumbs):
        tw = W // len(set_thumbs)
        out.paste(im.resize((tw - 8, th - 8), Image.LANCZOS), (i * tw + 4, y + 4))
    y += th
    for i, (k, v) in enumerate(plan["palette"].items()):
        ImageDraw.Draw(out).rectangle([20 + i * 110, y + 20, 110 + i * 110, y + 100], fill=hexrgb(v), outline=(23, 11, 8), width=3)
    return out
