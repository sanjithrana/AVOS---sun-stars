"""Characters as jointed cut-out rigs: a body, two arms (one lit, one in shade, each ending in a drawn hand) and one drawn
head per expression. Each part is its own transparent layer with its own pivot, drawn once at 2x and kept.

Caricature, not anatomy: big lumpy heads with small features crowded in the middle, one feature you could read across a
room, builds that differ (huge, thin, short). Age is structure: jowls, folds, bags under the eyes.
"""
from __future__ import annotations

import math
import random
from dataclasses import dataclass, field

from PIL import Image, ImageDraw, ImageFilter

from .ink import INK, Pen, catmull, ellipse_pts, hexrgb, layer, mix

EXPRESSIONS = ("neutral", "blink", "anger", "joy", "shock", "grief", "fear", "smug")
BUILDS = ("huge", "thin", "short", "average")
FEATURES = ("moustache", "beard", "long_nose", "huge_jaw", "gold_teeth", "bald", "big_ears", "glasses", "bun", "curls", "none")
HATS = ("none", "crown", "top_hat", "cap", "turban", "helmet", "hood", "bowler", "straw")
LILAC = (217, 200, 240)
SS = 2                                   # parts are drawn at twice their final size, then shrunk once: smooth edges

# part canvases in design units
HEAD_W, HEAD_H, NECK = 560, 640, (280, 528)
BODY_W, BODY_H = 640, 1000
ARM_W, ARM_H, SHOULDER = 200, 470, (100, 36)


@dataclass
class Rig:
    cid: str
    name: str
    build: str
    heads: dict[str, Image.Image]
    body: Image.Image
    arm_l: Image.Image                     # the lit arm (screen left)
    arm_r: Image.Image                     # the arm in shade
    k: float                               # pixels per design unit of these images
    neck: tuple[float, float]              # in body design units
    shoulders: tuple[tuple[float, float], tuple[float, float]]
    height: float                          # top of head to feet, design units
    spec: dict = field(default_factory=dict)


def _tones(skin: tuple, pal: dict) -> tuple[tuple, tuple]:
    return mix(skin, hexrgb(pal["blue"]), .32), mix(skin, (255, 246, 228), .35)


def _two_tone(pen: Pen, pts: list, base: tuple, shade: tuple, light: tuple | None, split: float = .55, ang: float = .5) -> None:
    """Flat fill, then the shade side cut by a hard diagonal edge, then a light patch where bone catches light."""
    pen.fill(pts, base)
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    cx = x0 + (x1 - x0) * split
    mask = Image.new("L", pen.im.size, 0)
    ImageDraw.Draw(mask).polygon(pen.P(pts), fill=255)
    half = Image.new("L", pen.im.size, 0)
    dy = (y1 - y0) * ang
    ImageDraw.Draw(half).polygon(pen.P([(cx + dy * .3, y0 - 10), (x1 + 400, y0 - 10), (x1 + 400, y1 + 10), (cx - dy * .3, y1 + 10)]), fill=255)
    from PIL import ImageChops
    m = ImageChops.multiply(mask, half)
    pen.im.paste(Image.new("RGBA", pen.im.size, shade + (255,)), (0, 0), m)
    if light:
        lx, ly = x0 + (x1 - x0) * .28, y0 + (y1 - y0) * .3
        pen.fill(ellipse_pts(lx, ly, (x1 - x0) * .09, (y1 - y0) * .07, 14, .2, pen.r), light + (210,))


def spec_norm(c: dict, i: int, pal: dict) -> dict:
    """The AI's cast entry, clamped to what the rig can draw."""
    r = random.Random(f"{c.get('id')}{i}")
    build = str(c.get("build") or "").lower()
    feat = [f for f in (c.get("features") or [c.get("feature")]) if str(f or "").lower() in FEATURES][:2] if isinstance(c.get("features") or c.get("feature"), (list, str)) else []
    if isinstance(c.get("features"), str):
        feat = [f.strip() for f in c["features"].split(",") if f.strip() in FEATURES][:2]
    hat = str(c.get("hat") or "none").lower()
    outfit = str(c.get("outfit") or c.get("clothes") or "").lower()
    return {
        "id": str(c.get("id") or f"c{i}")[:24], "name": str(c.get("name") or f"Character {i + 1}")[:40],
        "build": build if build in BUILDS else BUILDS[i % 3],
        "features": feat or [("moustache", "long_nose", "huge_jaw")[i % 3]],
        "hat": hat if hat in HATS else "none",
        "age": str(c.get("age") or ("old" if i == 0 else "middle")).lower(),
        "outfit": outfit if outfit in ("accent1", "accent2", "blue", "pale") else ("accent1", "blue", "accent2")[i % 3],
        "pattern": str(c.get("pattern") or ("plaid", "brocade", "plain", "dots")[i % 4]).lower(),
        "ring": bool(c.get("ring", i == 0)),
        "seed": r.randint(1, 10 ** 6),
    }


# ---------- heads ----------
def draw_head(sp: dict, expr: str, pal: dict) -> Image.Image:
    im = layer(HEAD_W * SS, HEAD_H * SS)
    pen = Pen(im, SS)
    skin = hexrgb(pal["skin"])
    shade, light = _tones(skin, pal)
    feats, old = sp["features"], sp["age"] == "old"
    jaw = 1.28 if "huge_jaw" in feats else 1.05
    drop = {"shock": 46, "fear": 30, "joy": 16, "anger": 8}.get(expr, 0)      # the jaw really drops; chin and jowls go with it
    pen.seed(sp["seed"])
    cx, cy = 280, 300
    # lumpy skull + jaw: a big mass, features crowded in the middle
    top = ellipse_pts(cx, cy - 20, 200, 190, 26, .07, pen.r, start=math.pi)[:14]
    low = [(cx + 200 * jaw * .92, cy + 40), (cx + 170 * jaw, cy + 170 + drop * .6), (cx + 80 * jaw, cy + 250 + drop),
           (cx - 80 * jaw, cy + 248 + drop), (cx - 168 * jaw, cy + 168 + drop * .6), (cx - 198 * jaw * .92, cy + 40)]
    pts = catmull(top + low, 4, closed=True)
    ears = "big_ears" in feats
    for sx in (-1, 1):                                                  # ears behind the head
        ex = cx + sx * (205 if not ears else 215)
        e = ellipse_pts(ex, cy + 40, 34 if not ears else 54, 52 if not ears else 74, 14, .1, pen.r)
        pen.fill(e, skin if sx < 0 else shade)
        pen.ink(e + e[:2], 3.4)
    _two_tone(pen, pts, skin, shade, light, .62)
    # age and weight as structure
    if old:
        for sx in (-1, 1):
            pen.fine([(cx + sx * 62, cy + 52), (cx + sx * 92, cy + 118 + drop * .5), (cx + sx * 104, cy + 170 + drop)], 3.0)   # nose-to-jowl fold
            pen.fine([(cx + sx * 120, cy + 190 + drop), (cx + sx * 140, cy + 226 + drop)], 2.6)                                  # jowl
        pen.fine([(cx - 70, cy + 262 + drop), (cx, cy + 276 + drop), (cx + 70, cy + 262 + drop)], 2.6)                         # second chin
        for i in range(3):
            pen.fine([(cx - 90 + i * 8, cy - 120 - i * 18), (cx, cy - 128 - i * 18), (cx + 90 - i * 8, cy - 120 - i * 18)], 2.2)  # forehead
    pen.ticks([(cx - 150, cy + 90), (cx + 150, cy + 90), (cx + 120, cy + 230 + drop), (cx - 120, cy + 230 + drop)], 40 if old else 22, 6)
    pen.ink(pts + pts[:3], 4.4)
    _eyes(pen, cx, cy - 8, expr, skin, shade, old)
    _brows(pen, cx, cy - 8, expr)
    _nose(pen, cx, cy, "long_nose" in feats, skin, shade, light)
    _mouth(pen, cx, cy + 128, expr, drop, "gold_teeth" in feats, pal)
    if "moustache" in feats:
        _moustache(pen, cx, cy + 112, expr)
    if "beard" in feats:
        _beard(pen, cx, cy + 190 + drop, expr)
    _hair_hat(pen, sp, cx, cy, pal)
    if "glasses" in feats:
        for sx in (-1, 1):
            g = ellipse_pts(cx + sx * 46, cy - 4, 36, 30, 18, .03, pen.r)
            pen.ink(g + g[:2], 3.2)
        pen.ink([(cx - 12, cy - 6), (cx + 12, cy - 6)], 3)
    return im.resize((HEAD_W, HEAD_H), Image.LANCZOS)


def _eyes(pen: Pen, cx: float, cy: float, expr: str, skin: tuple, shade: tuple, old: bool) -> None:
    for sx in (-1, 1):
        ex = cx + sx * 46
        if expr in ("blink", "joy", "smug") and expr != "smug":
            arc = [(ex - 22, cy + 4), (ex, cy - 8 if expr == "joy" else cy + 8), (ex + 22, cy + 4)]
            pen.ink(arc, 5)
            continue
        big = expr in ("shock", "fear")
        rx, ry = (30, 34) if big else (21, 13)
        e = ellipse_pts(ex, cy, rx, ry, 18, .02, pen.r)
        pen.fill(e, LILAC)
        pr = 3.2 if big or expr == "anger" else 6.5
        px = ex + (sx * -3 if expr == "anger" else 2)
        pen.d.ellipse(pen.P([(px - pr, cy - pr), (px + pr, cy + pr)]), fill=INK)
        if not big:                                                     # hooded upper lid
            lid = .55 if expr == "smug" else .38
            pen.fill([(ex - rx - 3, cy - ry - 6), (ex + rx + 3, cy - ry - 6), (ex + rx + 3, cy - ry + 2 * ry * lid), (ex - rx - 3, cy - ry + 2 * ry * lid)],
                     shade if sx > 0 else skin)
            pen.ink([(ex - rx - 2, cy - ry + 2 * ry * lid), (ex, cy - ry + 2 * ry * lid - 3), (ex + rx + 2, cy - ry + 2 * ry * lid)], 5)  # thick lash line
        else:
            pen.ink(e + e[:2], 3.2)
        if old:                                                          # stacked bags under the eyes
            pen.fine([(ex - 18, cy + ry + 8), (ex, cy + ry + 13), (ex + 18, cy + ry + 8)], 2.2)
            pen.fine([(ex - 14, cy + ry + 18), (ex, cy + ry + 22), (ex + 14, cy + ry + 18)], 1.8)


def _brows(pen: Pen, cx: float, cy: float, expr: str) -> None:
    for sx in (-1, 1):
        ex = cx + sx * 46
        if expr == "anger":
            pts = [(ex - sx * 30, cy - 46), (ex + sx * 26, cy - 22)]              # driven down to the nose
        elif expr in ("shock", "fear"):
            pts = [(ex - 28, cy - 70), (ex, cy - 82), (ex + 28, cy - 70)]
        elif expr == "grief":
            pts = [(ex - sx * 28, cy - 30), (ex + sx * 26, cy - 50)]
        elif expr == "smug":
            pts = [(ex - 26, cy - 40 - (sx > 0) * 12), (ex + 26, cy - 44 - (sx > 0) * 12)]
        else:
            pts = [(ex - 26, cy - 38), (ex, cy - 44), (ex + 26, cy - 38)]
        pen.ink(pts, 10, taper=True)


def _nose(pen: Pen, cx: float, cy: float, long: bool, skin: tuple, shade: tuple, light: tuple) -> None:
    if long:
        pts = [(cx - 6, cy - 10), (cx + 30, cy + 70), (cx + 58, cy + 110), (cx + 20, cy + 112), (cx - 14, cy + 96)]
    else:
        pts = ellipse_pts(cx + 4, cy + 70, 38, 34, 18, .08, pen.r)
    pen.blob(pts, shade, 3.8)
    pen.fill(ellipse_pts(cx - 8, cy + 62, 9, 7, 10, .1, pen.r), light + (230,))
    for sx in (-1, 1):                                                          # nostrils
        pen.d.ellipse(pen.P([(cx + sx * 14 - 5, cy + 92), (cx + sx * 14 + 5, cy + 100)]), fill=INK)


def _mouth(pen: Pen, cx: float, my: float, expr: str, drop: float, gold: bool, pal: dict) -> None:
    lip = mix(hexrgb(pal["skin"]), (120, 20, 20), .35)
    if expr in ("neutral", "blink", "smug", "grief"):
        if expr == "smug":
            pts = [(cx - 50, my + 6), (cx, my + 10), (cx + 56, my - 10)]
        elif expr == "grief":
            pts = [(cx - 44, my + 16), (cx, my), (cx + 44, my + 16)]
        else:
            pts = [(cx - 44, my + 4), (cx, my + 8), (cx + 44, my + 4)]
        pen.ink(pts, 6)
        return
    # open mouth: lip rim, dark interior, tongue, teeth one by one
    if expr == "joy":
        w, top, bot = 92, my - 8, my + 40 + drop
        rim = [(cx - w, top), (cx, top + 10), (cx + w, top - 4), (cx + w * .7, bot - 10), (cx, bot), (cx - w * .7, bot - 10)]
    elif expr == "anger":
        w, top, bot = 74, my - 6, my + 36 + drop
        rim = [(cx - w, top + 4), (cx + w, top + 4), (cx + w * .9, bot), (cx - w * .9, bot)]
    else:                                                                        # shock / fear: tall O, jaw dropped
        w, top, bot = 50, my - 14, my + 64 + drop
        rim = ellipse_pts(cx, (top + bot) / 2, w, (bot - top) / 2, 22, .04, pen.r)
    sm = catmull(rim, 4, closed=True)
    pen.fill(sm, lip)
    inner = [(cx + (x - cx) * .86, (top + bot) / 2 + (y - (top + bot) / 2) * .8) for x, y in sm]
    pen.fill(inner, (40, 8, 10))
    ys = [p[1] for p in inner]
    it, ib = min(ys), max(ys)
    pen.fill(ellipse_pts(cx + 6, ib - 10, w * .45, 12, 14, .1, pen.r), (196, 74, 84))              # tongue
    n = 7 if expr != "shock" else 5
    tw = (w * 1.5) / n
    for row, (y0, y1) in enumerate(((it, it + 16), (ib - 16, ib))):
        if expr in ("shock", "fear") and row == 1:
            break
        for i in range(n):
            x0 = cx - tw * n / 2 + i * tw
            col = (235, 190, 60) if gold and row == 0 and i == 2 else (250, 244, 226)
            pen.fill([(x0 + 1, y0), (x0 + tw - 1, y0), (x0 + tw - 2, y1), (x0 + 2, y1)], col)
            pen.fine([(x0 + tw, y0), (x0 + tw, y1)], 1.6)
            if gold and row == 0 and i == 2:
                pen.glint(x0 + tw / 2, y0 + 6, 6)
    if expr == "joy":                                                            # gums on a grin
        pen.fill([(cx - w * .7, it - 2), (cx + w * .7, it - 4), (cx + w * .66, it + 3), (cx - w * .66, it + 3)], (214, 104, 110))
    pen.ink(sm + sm[:2], 4.6)


def _moustache(pen: Pen, cx: float, y: float, expr: str) -> None:
    lift = -10 if expr in ("joy", "smug") else 8 if expr == "grief" else 0
    for sx in (-1, 1):
        pts = [(cx, y - 8), (cx + sx * 40, y - 12), (cx + sx * 86, y - 2 + lift), (cx + sx * 118, y - 20 + lift),
               (cx + sx * 104, y + 8 + lift), (cx + sx * 70, y + 14), (cx + sx * 30, y + 12)]
        pen.fill(catmull(pts, 4, closed=True), INK, jitter=2.5)
        for i in range(5):                                                       # barbed edge
            bx = cx + sx * (30 + i * 18)
            pen.ink([(bx, y + 10), (bx + sx * 6, y + 22)], 3, INK)


def _beard(pen: Pen, cx: float, y: float, expr: str) -> None:
    pts = [(cx - 150, y - 90), (cx - 120, y + 10), (cx - 60, y + 70), (cx, y + 100), (cx + 60, y + 70), (cx + 120, y + 10),
           (cx + 150, y - 90), (cx + 90, y - 30), (cx, y - 14), (cx - 90, y - 30)]
    pen.fill(catmull(pts, 4, closed=True), (52, 30, 22), jitter=3)
    for i in range(16):
        a = math.pi * (.15 + .7 * i / 15)
        bx, by = cx + 135 * math.cos(a) * (1 if i % 2 else .95), y + 70 * math.sin(a)
        pen.ink([(bx, by), (bx + 4 * math.cos(a), by + 18)], 3, INK)


def _hair_hat(pen: Pen, sp: dict, cx: float, cy: float, pal: dict) -> None:
    feats, hat = sp["features"], sp["hat"]
    acc, acc2 = hexrgb(pal["accent1"]), hexrgb(pal.get("accent2") or pal["accent1"])
    if "bald" not in feats and hat in ("none", "cap", "bowler", "straw"):
        hair = (60, 34, 24) if sp["age"] != "old" else (226, 220, 210)
        if "bun" in feats:
            pen.blob(ellipse_pts(cx, cy - 238, 60, 48, 16, .1, pen.r), hair, 3.6)
        side = [(cx - 206, cy - 10), (cx - 196, cy - 120), (cx - 120, cy - 196), (cx, cy - 214), (cx + 120, cy - 196), (cx + 196, cy - 120),
                (cx + 206, cy - 10), (cx + 170, cy - 110), (cx + 60, cy - 150), (cx - 70, cy - 140), (cx - 170, cy - 100)]
        pen.fill(catmull(side, 4, closed=True), hair, jitter=3)
        for i in range(14 if "curls" in feats else 9):
            a = math.pi * (1.05 + .9 * i / 13)
            pen.ink([(cx + 200 * math.cos(a), cy - 20 + 200 * math.sin(a)), (cx + 170 * math.cos(a), cy - 20 + 175 * math.sin(a))], 3)
    if hat == "crown":
        base = cy - 200
        pts = [(cx - 150, base + 30), (cx - 160, base - 80), (cx - 90, base - 20), (cx, base - 110), (cx + 90, base - 20), (cx + 160, base - 80), (cx + 150, base + 30)]
        pen.blob(pts, acc, 4)
        for x in (-90, 0, 90):
            pen.d.ellipse(pen.P([(cx + x - 12, base - 6), (cx + x + 12, base + 18)]), fill=hexrgb(pal["blue"]))
        pen.glint(cx + 40, base - 40, 14)
    elif hat == "top_hat":
        pen.blob([(cx - 140, cy - 175), (cx - 110, cy - 420), (cx + 110, cy - 420), (cx + 140, cy - 175)], (40, 30, 30), 4)
        pen.blob([(cx - 230, cy - 160), (cx + 230, cy - 160), (cx + 220, cy - 190), (cx - 220, cy - 190)], (40, 30, 30), 4)
        pen.fill([(cx - 125, cy - 240), (cx + 125, cy - 240), (cx + 128, cy - 210), (cx - 128, cy - 210)], acc)
    elif hat in ("cap", "bowler", "straw"):
        col = {"cap": hexrgb(pal["blue"]), "bowler": (52, 40, 36), "straw": (226, 196, 120)}[hat]
        pen.blob(ellipse_pts(cx, cy - 190, 190, 90, 20, .05, pen.r)[10:] + [(cx + 190, cy - 180), (cx - 190, cy - 180)], col, 4)
        pen.blob([(cx - 250 if hat != "cap" else cx - 60, cy - 170), (cx + 250, cy - 170), (cx + 240, cy - 150), (cx - 240 if hat != "cap" else cx - 60, cy - 150)], col, 3.6)
        if hat == "straw":
            pen.dash_rows(cx - 160, cy - 260, cx + 160, cy - 190, 16, 9)
    elif hat == "turban":
        t = ellipse_pts(cx, cy - 190, 220, 120, 26, .08, pen.r)
        pen.blob(t, acc2, 4)
        for i in range(4):
            pen.fine([(cx - 200 + i * 30, cy - 150 - i * 25), (cx, cy - 230 - i * 10), (cx + 190 - i * 30, cy - 160 - i * 25)], 2.4)
        pen.d.ellipse(pen.P([(cx - 16, cy - 214), (cx + 16, cy - 182)]), fill=acc)
        pen.glint(cx, cy - 198, 9)
    elif hat == "helmet":
        pen.blob(ellipse_pts(cx, cy - 150, 220, 170, 24, .02, pen.r)[12:] + [(cx + 222, cy - 110), (cx - 222, cy - 110)], (150, 156, 164), 4.2)
        pen.ink([(cx, cy - 318), (cx, cy - 120)], 4)
        pen.glint(cx - 80, cy - 240, 14)
    elif hat == "hood":
        h = [(cx - 250, cy + 220), (cx - 250, cy - 120), (cx - 140, cy - 260), (cx, cy - 290), (cx + 140, cy - 260), (cx + 250, cy - 120), (cx + 250, cy + 220),
             (cx + 205, cy + 40), (cx + 200, cy - 140), (cx, cy - 210), (cx - 200, cy - 140), (cx - 205, cy + 40)]
        pen.blob(h, (92, 70, 110), 4)


# ---------- body and arms ----------
BUILD = {  # torso width, torso height, leg length, belly
    "huge": (470, 440, 300, 1.25), "thin": (230, 470, 430, .9), "short": (330, 330, 220, 1.05), "average": (320, 420, 340, 1.0)}


def draw_body(sp: dict, pal: dict) -> tuple[Image.Image, tuple, tuple, float]:
    im = layer(BODY_W * SS, BODY_H * SS)
    pen = Pen(im, SS).seed(sp["seed"] + 7)
    tw, th, leg, belly = BUILD[sp["build"]]
    cx, top = BODY_W / 2, 60
    cloth = hexrgb(pal.get(sp["outfit"]) or pal["accent1"])
    shade = mix(cloth, hexrgb(pal["blue"]), .4)
    trousers = mix(cloth, (40, 30, 40), .55)
    feet = top + th + leg
    for sx in (-1, 1):                                                             # legs and shoes
        lx = cx + sx * tw * .22
        lp = [(lx - 44, top + th - 20), (lx + 44, top + th - 20), (lx + 36, feet - 30), (lx - 36, feet - 30)]
        pen.blob(lp, trousers if sx < 0 else mix(trousers, (20, 20, 40), .3), 4)
        pen.blob([(lx - 46 + sx * 6, feet - 40), (lx + 46 + sx * 26, feet - 40), (lx + 60 + sx * 26, feet), (lx - 50, feet)], (36, 22, 18), 3.6)
    sh_y = top + 40
    torso = [(cx - tw / 2, sh_y), (cx - tw / 2 * belly * 1.02, top + th * .55), (cx - tw / 2 * .92, top + th), (cx + tw / 2 * .92, top + th),
             (cx + tw / 2 * belly * 1.02, top + th * .55), (cx + tw / 2, sh_y), (cx + tw * .18, top), (cx - tw * .18, top)]
    sm = catmull(torso, 4, closed=True)
    _two_tone(pen, sm, cloth, shade, None, .6)
    pat = sp["pattern"]
    if pat == "plaid":
        for i in range(1, 6):
            x = cx - tw / 2 + tw * i / 6
            pen.fine([(x, sh_y + 10), (x + 2, top + th - 10)], 2.2)
            y = sh_y + (th - 40) * i / 6
            pen.fine([(cx - tw / 2 + 10, y), (cx + tw / 2 - 10, y)], 2.2)
    elif pat == "brocade":
        for i in range(10):
            pen.scroll(cx - tw * .35 + pen.r.random() * tw * .7, sh_y + 40 + pen.r.random() * (th - 100), 16, hexrgb(pal["accent1"]) if sp["outfit"] != "accent1" else (250, 236, 200))
    elif pat == "dots":
        pen.dots(sm, 40, 4, mix(cloth, (255, 255, 255), .5) + (230,))
    else:
        pen.ticks(sm, 24, 8)
    pen.fill([(cx - tw / 2 * .96, top + th - 50), (cx + tw / 2 * .96, top + th - 50), (cx + tw / 2 * .95, top + th - 22), (cx - tw / 2 * .95, top + th - 22)], (60, 36, 24))
    pen.fill([(cx - 22, top + th - 52), (cx + 22, top + th - 52), (cx + 22, top + th - 20), (cx - 22, top + th - 20)], hexrgb(pal["accent1"]))
    pen.ink(sm + sm[:2], 4.4)
    pen.fill(ellipse_pts(cx, top + 10, tw * .22, 30, 16, .05, pen.r), mix(hexrgb(pal["pale"]), cloth, .2))      # collar
    pen.ink([(cx - tw * .2, top + 20), (cx, top + 46), (cx + tw * .2, top + 20)], 3.4)
    out = im.resize((BODY_W, BODY_H), Image.LANCZOS)
    return out, (cx, top + 4), ((cx - tw / 2 - 4, sh_y + 6), (cx + tw / 2 + 4, sh_y + 6)), feet


def draw_arm(sp: dict, pal: dict, lit: bool) -> Image.Image:
    """One arm hanging straight down from its shoulder pivot (SHOULDER), the hand at the end. Rotated per frame."""
    im = layer(ARM_W * SS, ARM_H * SS)
    pen = Pen(im, SS).seed(sp["seed"] + (11 if lit else 13))
    skin = hexrgb(pal["skin"])
    shade, _light = _tones(skin, pal)
    cloth = hexrgb(pal.get(sp["outfit"]) or pal["accent1"])
    if not lit:
        cloth, skin = mix(cloth, hexrgb(pal["blue"]), .4), shade
    thick = {"huge": 66, "thin": 40, "short": 54, "average": 52}[sp["build"]]
    x, y0 = SHOULDER
    sleeve = [(x - thick / 2, y0 - 10), (x + thick / 2, y0 - 10), (x + thick * .42, 330), (x - thick * .42, 330)]
    pen.blob(sleeve, cloth, 4)
    pen.fine([(x - thick * .3, 180), (x, 190), (x + thick * .25, 178)], 2)                       # elbow crease
    cuff = [(x - thick * .46, 318), (x + thick * .46, 318), (x + thick * .44, 342), (x - thick * .44, 342)]
    pen.blob(cuff, mix(cloth, (255, 255, 255), .45), 3.4)
    # the hand: padded palm, four fingers with knuckle creases and short dark nails, a thumb
    hy = 350
    palm = ellipse_pts(x, hy + 36, 34, 40, 18, .08, pen.r)
    pen.blob(palm, skin, 3.8)
    for i in range(4):
        fx = x - 24 + i * 16
        fl = 46 + (6 if i in (1, 2) else 0)
        f = [(fx - 8, hy + 54), (fx + 8, hy + 54), (fx + 7, hy + 54 + fl), (fx, hy + 58 + fl), (fx - 7, hy + 54 + fl)]
        pen.blob(f, skin, 3)
        pen.fine([(fx - 5, hy + 70 + fl * .3), (fx + 5, hy + 70 + fl * .3)], 1.6)
        pen.fill([(fx - 4, hy + 46 + fl), (fx + 4, hy + 46 + fl), (fx + 3, hy + 53 + fl), (fx - 3, hy + 53 + fl)], (80, 40, 34))   # nail stops at the tip
        if i == 2 and sp.get("ring") and lit:
            pen.fill([(fx - 8, hy + 66), (fx + 8, hy + 66), (fx + 8, hy + 72), (fx - 8, hy + 72)], hexrgb(pal["accent1"]))
            pen.glint(fx + 4, hy + 68, 5)
    th = [(x + 26, hy + 20), (x + 44, hy + 30), (x + 50, hy + 54), (x + 40, hy + 58), (x + 30, hy + 44)]
    pen.blob(th, skin, 3)
    return im.resize((ARM_W, ARM_H), Image.LANCZOS)


def _pad(arm: Image.Image, scale: float) -> Image.Image:
    R = int(ARM_H * scale * 1.05)
    out = Image.new("RGBA", (2 * R, 2 * R), (0, 0, 0, 0))
    out.alpha_composite(arm, (int(R - SHOULDER[0] * scale), int(R - SHOULDER[1] * scale)))
    return out


def build_rig(spec: dict, pal: dict, scale: float = 1.0) -> Rig:
    """`scale` shrinks every part (e.g. .5 for a 540-wide film); the rig is always described in design units."""
    heads = {e: draw_head(spec, e, pal) for e in EXPRESSIONS}
    body, neck, shoulders, feet = draw_body(spec, pal)
    arm_l, arm_r = draw_arm(spec, pal, True), draw_arm(spec, pal, False)
    if scale != 1.0:
        rs = lambda im: im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.LANCZOS)  # noqa: E731
        heads = {k: rs(v) for k, v in heads.items()}
        body, arm_l, arm_r = rs(body), rs(arm_l), rs(arm_r)
    arm_l, arm_r = _pad(arm_l, scale), _pad(arm_r, scale)                     # room to swing: the shoulder sits in the middle
    head_h = HEAD_H * .92
    return Rig(spec["id"], spec["name"], spec["build"], heads, body, arm_l, arm_r, scale, neck, shoulders, feet - 60 + head_h, spec)


# ---------- posing ----------
POSES = {  # arm angles (degrees, 0 = hanging, positive = swing out away from the body), head tilt, lean, head lift
    "calm": (8, 8, 0, 0, 0), "point": (8, 100, -3, 4, 0), "fist_up": (10, 168, 4, 6, 0), "hands_up": (150, 150, -8, -10, -18),
    "smug": (-24, -24, -7, -3, -8), "grief": (2, 2, 9, 6, 22), "shrug": (60, 60, 4, 0, -4), "bow": (16, 16, 6, 12, 18),
    "walk": (20, 20, 0, 3, 0), "reach": (70, 120, 0, 6, 0), "hold": (30, 70, 0, 2, 0), "recoil": (120, 140, -10, -14, -24),
}


def spring(t: float, k: float = 16.0, damp: float = 5.0) -> float:
    """0 -> 1 with one overshoot: a pose change snaps in a frame and settles on a spring."""
    if t <= 0:
        return 0.0
    return 1 - math.exp(-damp * t) * math.cos(k * t)


def compose(rig: Rig, expr: str, pose: tuple, prev: tuple, since: float, t: float, breathe: bool = True) -> tuple[Image.Image, tuple[float, float]]:
    """The whole character on one transparent canvas (in rig pixels). Returns the image and its feet point."""
    s = spring(since)
    al, ar, tilt, lean, lift = (prev[i] + (pose[i] - prev[i]) * s for i in range(5))
    k = rig.k
    W, H = int(BODY_W * k * 2.0), int((BODY_H + HEAD_H) * k * 1.25)
    can = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ox, oy = (W - rig.body.width) / 2, H - rig.body.height - 10 * k
    bob = (math.sin(t * 2.2) * 4 if breathe else 0) * k
    nx, ny = ox + rig.neck[0] * k, oy + rig.neck[1] * k + bob
    (slx, sly), (srx, sry) = rig.shoulders

    def arm(im: Image.Image, sx: float, sy: float, ang: float, left: bool) -> None:
        # PIL turns counter-clockwise: the screen-left arm swings out with -ang, the screen-right arm with +ang
        R = im.width / 2
        rot = im.rotate(-ang if left else ang, resample=Image.BICUBIC, expand=False)          # padded: the shoulder is the centre
        can.alpha_composite(rot, (int(ox + sx * k - R), int(oy + sy * k - R + bob)))

    # far arm (shade) behind the body, near arm in front
    arm(rig.arm_r, srx, sry, ar, False)
    body = rig.body if not breathe else rig.body
    can.alpha_composite(body, (int(ox), int(oy + bob * .5)))
    head = rig.heads.get(expr) or rig.heads["neutral"]
    hr = head.rotate(-tilt, resample=Image.BICUBIC, center=(NECK[0] * k, NECK[1] * k), expand=False)
    can.alpha_composite(hr, (int(nx - NECK[0] * k + lean * k), int(ny - NECK[1] * k + lift * k)))
    arm(rig.arm_l, slx, sly, al, True)
    return can, (W / 2, oy + rig.body.height - 40 * k)


def sheet(rig: Rig, bg: tuple = (242, 230, 207)) -> Image.Image:
    """Design sheet row: the full figure, then every head."""
    fig, _ = compose(rig, "neutral", POSES["calm"], POSES["calm"], 9, 0, False)
    hw = rig.heads["neutral"].width
    W = fig.width + hw * 4 + 40
    H = max(fig.height, rig.heads["neutral"].height * 2)
    im = Image.new("RGBA", (W, H), bg + (255,))
    im.alpha_composite(fig, (0, H - fig.height))
    for i, e in enumerate(EXPRESSIONS):
        im.alpha_composite(rig.heads[e], (fig.width + 20 + (i % 4) * hw, (i // 4) * rig.heads[e].height))
    return im.filter(ImageFilter.SMOOTH)
