"""Sets in depth layers (sky, back, mid, front) so the camera gets parallax. Light is always two flat tones split by a
hard diagonal edge; night is pink-lit with cobalt shadow under a haloed moon, day is warm with blue-violet shadow;
interiors get one warm shaft of light. Drawn once per set at 2x, then kept.
"""
from __future__ import annotations

import math

from PIL import Image, ImageChops, ImageDraw, ImageFilter

from .ink import Pen, ellipse_pts, hexrgb, layer, mix

SW, SH = 1620, 2300            # a set is bigger than the 1080x1920 frame, so the camera can move without showing an edge
GROUND = 1960                  # where feet stand, in set units
SS = 2
KINDS = ("throne_room", "courtroom", "tavern", "interior", "temple", "street", "village", "market", "field", "farm",
         "ship", "harbour", "battlefield", "forest", "desert", "castle", "mountain")
FAMILY = {"throne_room": "hall", "courtroom": "hall", "temple": "hall", "castle": "hall", "tavern": "room", "interior": "room",
          "street": "street", "village": "street", "market": "market", "field": "field", "farm": "field", "mountain": "field",
          "ship": "ship", "harbour": "ship", "battlefield": "battle", "forest": "forest", "desert": "desert"}
LIFE = {"hall": ("embers", "dust"), "room": ("smoke", "dust"), "street": ("birds", "smoke", "flags"), "market": ("crowd", "flags", "birds"),
        "field": ("birds", "grass"), "ship": ("water", "flags", "birds"), "battle": ("smoke", "embers", "flags"), "forest": ("birds", "leaves"),
        "desert": ("dust", "birds")}


def light_of(pal: dict, night: bool) -> dict:
    blue, skin, pale = hexrgb(pal["blue"]), hexrgb(pal["skin"]), hexrgb(pal["pale"])
    if night:
        return {"sky": mix(blue, (10, 12, 40), .45), "sky2": mix(blue, (30, 20, 60), .2), "lit": mix(skin, pale, .25), "shade": blue,
                "far": mix(blue, (20, 20, 50), .3), "warm": (255, 196, 120), "moon": True}
    return {"sky": mix(pale, (170, 205, 235), .7), "sky2": mix(pale, (200, 225, 245), .5), "lit": mix(pale, skin, .18),
            "shade": mix(blue, (120, 100, 170), .45), "far": mix(blue, pale, .55), "warm": (255, 222, 160), "moon": False}


def _diag_shade(im: Image.Image, col: tuple, k: float, frac: float = .55, ang: float = .35, alpha: int = 150) -> None:
    """The hard diagonal: everything on one side of a slanted line is in the shadow tone."""
    W, H = im.size
    m = Image.new("L", im.size, 0)
    x0 = W * frac
    ImageDraw.Draw(m).polygon([(x0, 0), (W, 0), (W, H), (x0 - H * ang, H)], fill=alpha)
    m = ImageChops.multiply(m, im.getchannel("A"))
    tint = Image.new("RGBA", im.size, col + (255,))
    mult = ImageChops.multiply(im.convert("RGB"), tint.convert("RGB")).convert("RGBA")
    mult.putalpha(im.getchannel("A"))
    im.paste(mult, (0, 0), m)


def build(kind: str, pal: dict, night: bool, k: float) -> dict:
    """{sky, back, mid, front, life, family, floor} - layers at k pixels per set unit."""
    fam = FAMILY.get(kind, "street")
    L = light_of(pal, night)
    ims = {n: layer(SW * SS, SH * SS) for n in ("sky", "back", "mid", "front")}
    pens = {n: Pen(ims[n], SS).seed(f"{kind}{n}") for n in ims}
    _sky(pens["sky"], L, fam in ("hall", "room"))
    {"hall": _hall, "room": _room, "street": _street, "market": _market, "field": _field, "ship": _ship, "battle": _battle,
     "forest": _forest, "desert": _desert}[fam](pens, pal, L, kind)
    for n in ("back", "mid"):
        _diag_shade(ims[n], L["shade"], SS, .58 if n == "back" else .62, .3)
    out = {n: ims[n].resize((max(1, int(SW * k)), max(1, int(SH * k))), Image.LANCZOS) for n in ims}
    out["life"], out["family"], out["light"] = LIFE[fam], fam, L
    return out


# ---------- pieces ----------
def _sky(p: Pen, L: dict, indoor: bool) -> None:
    p.fill([(0, 0), (SW, 0), (SW, SH), (0, SH)], L["sky"] + (255,))
    for i in range(6):                                                       # flat bands, no gradient
        y = 200 + i * 170
        p.fill([(0, y), (SW, y - 40), (SW, y + 60), (0, y + 100)], mix(L["sky"], L["sky2"], i / 6) + (255,))
    if indoor:
        return
    if L["moon"]:
        for r, a in ((240, 40), (170, 70), (120, 110)):                       # soft halo
            p.d.ellipse(p.P([(1150 - r, 380 - r), (1150 + r, 380 + r)]), fill=(255, 240, 220, a))
        p.blob(ellipse_pts(1150, 380, 90, 90, 24, .02, p.r), (250, 240, 220), 3)
        for _ in range(40):
            x, y = p.r.random() * SW, p.r.random() * 900
            p.d.ellipse(p.P([(x - 2, y - 2), (x + 2, y + 2)]), fill=(255, 245, 220, 200))
    else:
        for cx, cy in ((300, 360), (1200, 260)):
            c = ellipse_pts(cx, cy, 190, 70, 22, .22, p.r)
            p.blob(c, (252, 248, 236), 2.6)


def _floor(p: Pen, col: tuple, y: float = GROUND - 60, wood: bool = False) -> None:
    p.blob([(-40, y), (SW + 40, y - 20), (SW + 40, SH + 40), (-40, SH + 40)], col, 4)
    if wood:
        for i in range(10):
            x = i * 180
            p.ink([(x, y), (x - 240, SH)], 2, (77, 20, 10, 160))
        p.grain(0, y, SW, SH, 120)
    else:
        p.ticks([(0, y), (SW, y - 20), (SW, SH), (0, SH)], 160, 10, 0.05)


def _window_shaft(p: Pen, x: float, y: float, w: float, h: float, L: dict) -> None:
    p.blob([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], L["sky2"] if not L["moon"] else mix(L["sky"], (255, 255, 255), .2), 4)
    p.ink([(x + w / 2, y), (x + w / 2, y + h)], 3)
    p.ink([(x, y + h / 2), (x + w, y + h / 2)], 3)
    p.fill([(x, y + h), (x + w, y + h), (x + w + 520, GROUND + 160), (x + 80, GROUND + 220)], L["warm"] + (70,))   # the one shaft of light


def _hall(pens: dict, pal: dict, L: dict, kind: str) -> None:
    b, m, f = pens["back"], pens["mid"], pens["front"]
    wall = L["lit"]
    b.blob([(-20, 0), (SW + 20, 0), (SW + 20, GROUND), (-20, GROUND)], wall, 4)
    b.masonry(0, 0, SW, GROUND - 60)
    _window_shaft(b, 240, 520, 220, 420, L)
    for x in (120, 700, 1300):                                                # columns
        col = [(x, 120), (x + 150, 120), (x + 140, GROUND - 60), (x + 10, GROUND - 60)]
        b.blob(col, mix(wall, (255, 255, 255), .2), 4)
        b.crack(x + 60, 700, 120, 1.4)
    acc = hexrgb(pal["accent1"])
    for x in (480, 1060):                                                     # banners with a pattern
        ban = [(x, 140), (x + 120, 140), (x + 120, 640), (x + 60, 590), (x, 640)]
        b.blob(ban, hexrgb(pal.get("accent2") or pal["accent1"]), 4)
        for i in range(3):
            b.scroll(x + 60, 260 + i * 110, 22, acc)
    _floor(m, mix(wall, (80, 60, 50), .35))
    if kind in ("throne_room", "castle"):
        m.blob([(640, 1100), (980, 1100), (1010, GROUND - 60), (610, GROUND - 60)], hexrgb(pal["accent2"] if pal.get("accent2") else pal["blue"]), 4)
        m.blob([(600, 980), (1020, 980), (980, 1120), (640, 1120)], acc, 4)
        m.glint(830, 1010, 18)
        m.fill([(700, GROUND - 60), (920, GROUND - 60), (1050, SH), (570, SH)], mix(hexrgb(pal["blue"]), (120, 20, 30), .5) + (255,))  # carpet
    elif kind == "courtroom":
        m.blob([(500, 1300), (1120, 1300), (1120, GROUND - 60), (500, GROUND - 60)], (120, 76, 48), 4)
        m.grain(500, 1300, 1120, GROUND - 60, 60)
    for x in (60, 1500):                                                      # torches with a glint
        f.blob([(x, 900), (x + 40, 900), (x + 30, 1100), (x + 10, 1100)], (90, 60, 40), 3)
        f.blob(ellipse_pts(x + 20, 870, 30, 50, 14, .2, f.r), (255, 170, 60), 2.4)
        f.glint(x + 20, 860, 12)


def _room(pens: dict, pal: dict, L: dict, kind: str) -> None:
    b, m, f = pens["back"], pens["mid"], pens["front"]
    wall = mix(L["lit"], hexrgb(pal["pale"]), .3)
    b.blob([(-20, 0), (SW + 20, 0), (SW + 20, GROUND), (-20, GROUND)], wall, 4)
    for x in range(0, SW, 120):                                               # wallpaper medallions
        for y in range(160, GROUND - 200, 200):
            b.scroll(x + 60, y + (x // 120 % 2) * 100, 14, mix(wall, (120, 60, 50), .4))
    _window_shaft(b, 980, 460, 300, 440, L)
    b.blob([(160, 600), (520, 600), (520, 1500), (160, 1500)], (128, 84, 52), 4)                # a door with wood grain
    b.grain(160, 600, 520, 1500, 60)
    b.d.ellipse(b.P([(470, 1040), (494, 1064)]), fill=hexrgb(pal["accent1"]))
    _floor(m, (150, 100, 66), wood=True)
    m.blob([(620, 1560), (1260, 1560), (1240, 1620), (640, 1620)], (120, 76, 48), 4)             # a table
    for x in (680, 1180):
        m.blob([(x, 1620), (x + 30, 1620), (x + 26, GROUND - 40), (x + 4, GROUND - 40)], (100, 64, 40), 3)
    m.blob(ellipse_pts(780, 1530, 40, 30, 14, .1, m.r), hexrgb(pal["accent1"]), 3)              # a lamp
    m.glint(790, 1500, 14)
    if kind == "tavern":
        for x in (240, 1380):
            f.blob(ellipse_pts(x, 1880, 110, 140, 18, .05, f.r), (120, 80, 48), 4)
            f.dash_rows(x - 90, 1790, x + 90, 1980, 40, 16)


def _houses(p: Pen, pal: dict, L: dict, y: float, scale: float, n: int, start: float = -60) -> None:
    x = start
    for i in range(n):
        w = (220 + p.r.random() * 120) * scale
        h = (300 + p.r.random() * 260) * scale
        col = mix(L["lit"], hexrgb(pal["skin"] if i % 3 == 0 else pal["pale"]), .35)
        p.blob([(x, y), (x + w, y), (x + w, y - h), (x, y - h)], col, 4 * scale)
        roof = hexrgb(pal["accent2"] if pal.get("accent2") and i % 2 else pal["accent1"])
        p.blob([(x - 20 * scale, y - h), (x + w / 2, y - h - 160 * scale), (x + w + 20 * scale, y - h)], mix(roof, (90, 40, 30), .3), 4 * scale)
        for wx in range(2):
            ww = [(x + w * (.2 + .4 * wx), y - h * .7), (x + w * (.4 + .4 * wx), y - h * .7), (x + w * (.4 + .4 * wx), y - h * .45), (x + w * (.2 + .4 * wx), y - h * .45)]
            p.blob(ww, L["warm"] if L["moon"] else mix(L["sky"], (40, 50, 80), .3), 3 * scale)
        p.ink([(x + w * .8, y - h - 40 * scale), (x + w * .8, y - h - 150 * scale)], 6 * scale)             # chimney
        x += w + 20 * scale


def _street(pens: dict, pal: dict, L: dict, kind: str) -> None:
    _houses(pens["back"], pal, L, GROUND - 260, .6, 9)
    _houses(pens["mid"], pal, L, GROUND - 40, 1.0, 6, -120)
    m = pens["mid"]
    m.blob([(-40, GROUND - 40), (SW + 40, GROUND - 40), (SW + 40, SH + 40), (-40, SH + 40)], mix(L["lit"], (130, 110, 100), .4), 4)
    for x in range(0, SW, 140):                                               # cobbles
        for y in range(int(GROUND), SH, 70):
            m.fine(ellipse_pts(x + (y // 70 % 2) * 70, y, 50, 22, 12, .2, m.r)[:7], 2)
    f = pens["front"]
    f.blob([(60, 1300), (90, 1300), (84, GROUND + 80), (66, GROUND + 80)], (50, 40, 40), 3)           # a lamp post
    f.blob(ellipse_pts(75, 1270, 46, 50, 14, .05, f.r), L["warm"], 3)
    f.glint(75, 1270, 14)


def _market(pens: dict, pal: dict, L: dict, kind: str) -> None:
    _houses(pens["back"], pal, L, GROUND - 240, .7, 8)
    m = pens["mid"]
    _floor(m, mix(L["lit"], (170, 140, 100), .4), GROUND - 40)
    for i, x in enumerate((60, 560, 1080)):
        stripe = hexrgb(pal["accent1"] if i % 2 else pal["skin"])
        m.blob([(x, 1350), (x + 440, 1350), (x + 470, 1460), (x - 30, 1460)], stripe, 4)
        for j in range(5):
            m.fill([(x + j * 90, 1350), (x + j * 90 + 44, 1350), (x + j * 90 + 50, 1460), (x + j * 90 + 4, 1460)], (250, 244, 226, 255))
        m.blob([(x, 1700), (x + 440, 1700), (x + 440, 1820), (x, 1820)], (130, 86, 54), 4)
        m.grain(x, 1700, x + 440, 1820, 20)
        for k in range(6):                                                    # produce on the counter
            m.blob(ellipse_pts(x + 50 + k * 66, 1680, 30, 26, 12, .15, m.r), hexrgb(pal["accent2"] if k % 2 and pal.get("accent2") else pal["skin"]), 2.6)
        m.ink([(x + 10, 1460), (x + 10, 1700)], 5)
        m.ink([(x + 430, 1460), (x + 430, 1700)], 5)


def _hills(p: Pen, L: dict, base: float, amp: float, col: tuple, n: int = 5) -> None:
    pts = [(-60, SH)]
    for i in range(n + 1):
        x = -60 + i * (SW + 120) / n
        pts.append((x, base - amp * (.5 + .5 * math.sin(i * 1.7 + p.r.random()))))
    pts.append((SW + 60, SH))
    p.blob(pts, col, 4)


def _field(pens: dict, pal: dict, L: dict, kind: str) -> None:
    green = mix(hexrgb(pal.get("accent2") or "#5a8f3a"), L["lit"], .25)
    _hills(pens["back"], L, GROUND - 500, 220, mix(L["far"], green, .4))
    _hills(pens["mid"], L, GROUND - 140, 100, green)
    m = pens["mid"]
    for i in range(10):                                                       # furrows / field rows
        y = GROUND - 80 + i * 30
        m.fine([(0, y), (SW / 2, y + 8), (SW, y)], 2)
    if kind == "farm":
        b = pens["back"]
        b.blob([(1100, GROUND - 600), (1400, GROUND - 600), (1400, GROUND - 380), (1100, GROUND - 380)], hexrgb(pal["skin"]), 4)
        b.blob([(1080, GROUND - 600), (1250, GROUND - 720), (1420, GROUND - 600)], mix(hexrgb(pal["skin"]), (60, 20, 20), .4), 4)
        b.grain(1100, GROUND - 600, 1400, GROUND - 380, 40)
    _trees(pens["front"], pal, L, 2, GROUND + 60)


def _trees(p: Pen, pal: dict, L: dict, n: int, y: float) -> None:
    green = mix(hexrgb(pal.get("accent2") or "#5a8f3a"), (20, 40, 20), .2)
    for i in range(n):
        x = 80 + i * (SW - 160) / max(1, n - 1)
        p.blob([(x - 26, y), (x + 26, y), (x + 20, y - 420), (x - 20, y - 420)], (98, 66, 44), 4)
        p.grain(x - 20, y - 420, x + 20, y, 14)
        crown = ellipse_pts(x, y - 560, 210, 190, 30, .2, p.r)
        p.blob(crown, green, 4)
        p.ticks(crown, 50, 9, -.6)


def _ship(pens: dict, pal: dict, L: dict, kind: str) -> None:
    b, m = pens["back"], pens["mid"]
    sea = mix(hexrgb(pal["blue"]), L["sky"], .3)
    b.blob([(-40, 1100), (SW + 40, 1080), (SW + 40, SH), (-40, SH)], sea, 4)
    for i in range(30):
        x, y = b.r.random() * SW, 1120 + b.r.random() * 500
        b.fine([(x, y), (x + 30, y - 6), (x + 60, y)], 2)
    m.blob([(-40, GROUND - 120), (SW + 40, GROUND - 120), (SW + 40, SH + 40), (-40, SH + 40)], (140, 96, 60), 4)      # deck
    for i in range(12):
        m.ink([(i * 150, GROUND - 120), (i * 150 - 100, SH)], 2, (77, 20, 10, 160))
    m.grain(0, GROUND - 120, SW, SH, 120)
    m.blob([(-40, GROUND - 260), (SW + 40, GROUND - 260), (SW + 40, GROUND - 220), (-40, GROUND - 220)], (110, 74, 46), 4)    # rail
    for x in range(0, SW, 120):
        m.ink([(x, GROUND - 220), (x, GROUND - 120)], 6)
    m.blob([(1280, 0), (1320, 0), (1320, GROUND - 120), (1280, GROUND - 120)], (100, 66, 40), 4)                      # mast
    m.blob([(1330, 200), (1600, 300), (1600, 1000), (1330, 1100)], hexrgb(pal["pale"]), 4)


def _battle(pens: dict, pal: dict, L: dict, kind: str) -> None:
    _hills(pens["back"], L, GROUND - 520, 160, mix(L["far"], (120, 100, 80), .4))
    m = pens["mid"]
    _hills(m, L, GROUND - 120, 60, mix(L["lit"], (110, 90, 60), .5))
    for i in range(7):                                                        # broken spears and a banner
        x = 120 + i * 220
        a = -1.2 + m.r.random() * .4
        m.ink([(x, GROUND - 60), (x + 260 * math.cos(a), GROUND - 60 + 260 * math.sin(a))], 7)
    m.blob([(1200, 900), (1220, 900), (1220, GROUND - 80), (1200, GROUND - 80)], (90, 60, 40), 3)
    m.blob([(1220, 920), (1480, 960), (1440, 1100), (1220, 1080)], hexrgb(pal["accent1"]), 4)


def _forest(pens: dict, pal: dict, L: dict, kind: str) -> None:
    _trees(pens["back"], pal, L, 6, GROUND - 300)
    _floor(pens["mid"], mix(hexrgb(pal.get("accent2") or "#5a8f3a"), (80, 60, 30), .45), GROUND - 60)
    _trees(pens["front"], pal, L, 2, GROUND + 140)


def _desert(pens: dict, pal: dict, L: dict, kind: str) -> None:
    sand = mix(hexrgb(pal["accent1"]), L["lit"], .4)
    _hills(pens["back"], L, GROUND - 480, 260, mix(sand, L["far"], .35), 4)
    _hills(pens["mid"], L, GROUND - 120, 90, sand, 3)
    pens["mid"].dots([(0, GROUND - 100), (SW, GROUND - 100), (SW, SH), (0, SH)], 300, 2)
    b = pens["back"]
    b.blob([(1100, GROUND - 480), (1400, GROUND - 480), (1250, GROUND - 900)], mix(sand, (255, 255, 255), .15), 4)       # a pyramid / dune peak
    b.crack(1250, GROUND - 800, 200, 1.6)


def blurred(set_layers: dict, radius: float) -> Image.Image:
    """sky+back+mid flattened and thrown out of focus, for behind a close-up."""
    base = set_layers["sky"].copy()
    base.alpha_composite(set_layers["back"])
    base.alpha_composite(set_layers["mid"])
    return base.filter(ImageFilter.GaussianBlur(radius))
