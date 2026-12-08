"""Props: every noun in the script gets a drawing in the same ink and flat colour, never a word.
Each prop is drawn in a 400x400 box (design units) around its centre."""
from __future__ import annotations

import math

from PIL import Image

from .ink import Pen, ellipse_pts, hexrgb, layer, mix

SS = 2
BOX = 400
PROPS = ("coin", "coins", "money_bag", "letter", "scroll", "book", "sword", "shield", "crown", "goblet", "bottle", "bread",
         "apple", "fish", "lamp", "candle", "key", "chest", "ring", "clock", "map", "hammer", "pot", "cake", "flower",
         "skull", "bell", "rope", "dice", "cup", "phone", "laptop", "car", "boat", "house", "tree", "cat", "dog", "bird",
         "horse", "cow", "pig", "chicken", "gem", "fire", "rock", "star", "heart", "arrow", "box")
ALIAS = {"gold": "coins", "money": "money_bag", "cash": "coins", "treasure": "chest", "note": "letter", "paper": "letter",
         "document": "scroll", "contract": "scroll", "knife": "sword", "blade": "sword", "wine": "goblet", "beer": "cup", "food": "bread",
         "computer": "laptop", "ship": "boat", "home": "house", "jewel": "gem", "diamond": "gem", "potion": "bottle", "watch": "clock"}


def norm(name: str) -> str:
    n = str(name or "").strip().lower().replace(" ", "_")
    n = ALIAS.get(n, n)
    if n in PROPS:
        return n
    for p in PROPS:
        if p in n:
            return p
    return "box" if n else ""


def draw(name: str, pal: dict, k: float = 1.0) -> Image.Image:
    im = layer(BOX * SS, BOX * SS)
    p = Pen(im, SS).seed(f"prop-{name}")
    acc, acc2 = hexrgb(pal["accent1"]), hexrgb(pal.get("accent2") or pal["accent1"])
    blue, pale, skin = hexrgb(pal["blue"]), hexrgb(pal["pale"]), hexrgb(pal["skin"])
    gold, wood, steel = (232, 186, 60), (130, 86, 52), (176, 182, 192)
    c = 200
    f = globals().get(f"_{name}")
    if f:
        f(p, c, locals())
    else:
        _box(p, c, locals())
    return im.resize((max(1, int(BOX * k)), max(1, int(BOX * k))), Image.LANCZOS)


def _coin(p, c, v, x=200, y=200, r=90):
    p.blob(ellipse_pts(x, y, r, r, 26, .02, p.r), v["gold"], 4)
    p.ink(ellipse_pts(x, y, r * .72, r * .72, 22, .03, p.r) + ellipse_pts(x, y, r * .72, r * .72, 22, .03, p.r)[:2], 2.4)
    p.fine([(x - 14, y - 30), (x + 16, y - 10), (x - 14, y + 10), (x + 16, y + 30)], 4)
    p.glint(x - r * .4, y - r * .4, r * .22)


def _coins(p, c, v):
    for i, (x, y) in enumerate(((140, 260), (250, 270), (200, 200), (120, 170), (280, 160))):
        _coin(p, c, v, x, y, 66)


def _money_bag(p, c, v):
    p.blob([(120, 340), (90, 250), (130, 170), (170, 140), (150, 100), (250, 100), (230, 140), (270, 170), (310, 250), (280, 340)], mix(v["wood"], v["pale"], .35), 4)
    p.ink([(150, 140), (250, 140)], 6)
    p.ticks([(110, 200), (300, 200), (290, 330), (120, 330)], 24, 8)
    _coin(p, c, v, 290, 330, 46)


def _letter(p, c, v):
    p.blob([(70, 110), (330, 110), (330, 300), (70, 300)], v["pale"], 4)
    p.ink([(70, 110), (200, 220), (330, 110)], 3.6)
    p.blob(ellipse_pts(200, 220, 26, 26, 14, .1, p.r), (190, 40, 40), 3)


def _scroll(p, c, v):
    p.blob([(90, 80), (310, 80), (310, 320), (90, 320)], v["pale"], 4)
    for x in (90, 310):
        p.blob(ellipse_pts(x, 200, 26, 130, 16, .02, p.r), mix(v["pale"], v["wood"], .4), 3.6)
    for i in range(6):
        p.fine([(130, 120 + i * 32), (270 - (i % 2) * 40, 120 + i * 32)], 2.4)


def _book(p, c, v):
    p.blob([(80, 110), (320, 90), (330, 300), (90, 320)], v["acc2"], 4)
    p.fill([(100, 300), (325, 282), (325, 298), (100, 316)], v["pale"] + (255,))
    p.scroll(205, 200, 30, v["gold"])


def _sword(p, c, v):
    p.blob([(190, 40), (210, 40), (214, 270), (186, 270)], v["steel"], 3.6)
    p.blob([(130, 270), (270, 270), (270, 290), (130, 290)], v["gold"], 3.6)
    p.blob([(188, 290), (212, 290), (212, 360), (188, 360)], v["wood"], 3.4)
    p.glint(200, 110, 16)


def _shield(p, c, v):
    p.blob([(90, 80), (310, 80), (300, 240), (200, 340), (100, 240)], v["blue"], 4.4)
    p.blob([(150, 120), (250, 120), (245, 220), (200, 270), (155, 220)], v["gold"], 3.4)


def _crown(p, c, v):
    p.blob([(80, 300), (70, 130), (140, 210), (200, 100), (260, 210), (330, 130), (320, 300)], v["gold"], 4.2)
    for x in (130, 200, 270):
        p.blob(ellipse_pts(x, 260, 14, 14, 12, .05, p.r), v["blue"], 2.4)
    p.glint(250, 170, 18)


def _goblet(p, c, v):
    p.blob([(120, 90), (280, 90), (250, 210), (150, 210)], v["gold"], 4)
    p.blob([(185, 210), (215, 210), (215, 300), (185, 300)], v["gold"], 3.4)
    p.blob([(130, 300), (270, 300), (270, 330), (130, 330)], v["gold"], 3.4)
    p.fill([(130, 100), (270, 100), (262, 130), (138, 130)], (120, 20, 40, 255))
    p.glint(160, 150, 14)


def _bottle(p, c, v):
    p.blob([(170, 60), (230, 60), (230, 140), (280, 200), (280, 340), (120, 340), (120, 200), (170, 140)], mix(v["acc2"], (30, 80, 60), .3), 4)
    p.glint(150, 240, 14)


def _bread(p, c, v):
    p.blob(ellipse_pts(200, 230, 150, 90, 24, .08, p.r), (210, 150, 80), 4)
    for i in range(4):
        p.ink([(110 + i * 55, 190), (140 + i * 55, 250)], 4)


def _apple(p, c, v):
    p.blob(ellipse_pts(200, 230, 110, 105, 24, .06, p.r), (200, 50, 40), 4)
    p.ink([(200, 130), (215, 80)], 6)
    p.blob([(215, 95), (280, 70), (250, 120)], v["acc2"], 3)
    p.glint(160, 190, 16)


def _fish(p, c, v):
    p.blob([(60, 200), (160, 130), (280, 170), (340, 120), (330, 280), (280, 230), (160, 270)], v["steel"], 4)
    p.d.ellipse(p.P([(110, 180), (130, 200)]), fill=(23, 11, 8))
    p.ticks([(150, 150), (280, 180), (280, 230), (150, 250)], 30, 7)


def _lamp(p, c, v):
    p.blob([(140, 280), (260, 280), (240, 320), (160, 320)], v["gold"], 4)
    p.blob(ellipse_pts(200, 200, 70, 90, 20, .04, p.r), (255, 220, 140), 4)
    p.glint(200, 190, 24)


def _candle(p, c, v):
    p.blob([(160, 160), (240, 160), (240, 340), (160, 340)], v["pale"], 4)
    p.blob(ellipse_pts(200, 120, 24, 44, 14, .1, p.r), (255, 180, 60), 3)
    p.glint(200, 110, 14)


def _key(p, c, v):
    p.blob(ellipse_pts(130, 200, 60, 60, 20, .03, p.r), v["gold"], 4)
    p.blob([(180, 190), (340, 190), (340, 214), (180, 214)], v["gold"], 3.6)
    p.blob([(290, 214), (310, 214), (310, 260), (290, 260)], v["gold"], 3)
    p.glint(110, 180, 14)


def _chest(p, c, v):
    p.blob([(70, 180), (330, 180), (330, 330), (70, 330)], v["wood"], 4)
    p.blob([(70, 180), (100, 100), (300, 100), (330, 180)], mix(v["wood"], (255, 255, 255), .1), 4)
    p.grain(80, 190, 320, 320, 30)
    p.blob([(180, 170), (220, 170), (220, 220), (180, 220)], v["gold"], 3)
    p.glint(300, 120, 14)


def _ring(p, c, v):
    r = ellipse_pts(200, 230, 90, 70, 26, .02, p.r)
    p.ink(r + r[:2], 16, v["gold"] + (255,))
    p.blob(ellipse_pts(200, 150, 34, 30, 14, .05, p.r), v["blue"], 3)
    p.glint(210, 140, 18)


def _clock(p, c, v):
    p.blob(ellipse_pts(200, 200, 140, 140, 30, .01, p.r), v["pale"], 5)
    for i in range(12):
        a = i * math.pi / 6
        p.fine([(200 + 112 * math.cos(a), 200 + 112 * math.sin(a)), (200 + 128 * math.cos(a), 200 + 128 * math.sin(a))], 3)
    p.ink([(200, 200), (200, 110)], 6)
    p.ink([(200, 200), (260, 220)], 6)


def _map(p, c, v):
    p.blob([(60, 100), (340, 80), (330, 320), (70, 310)], v["pale"], 4)
    p.blob(ellipse_pts(170, 190, 70, 50, 16, .3, p.r), mix(v["acc2"], v["pale"], .4), 2.4)
    p.ink([(120, 280), (200, 240), (260, 250), (300, 170)], 3)
    p.ink([(285, 155), (315, 185)], 5)
    p.ink([(315, 155), (285, 185)], 5)


def _hammer(p, c, v):
    p.blob([(185, 140), (215, 140), (215, 350), (185, 350)], v["wood"], 3.6)
    p.blob([(110, 80), (290, 80), (290, 150), (110, 150)], v["steel"], 4)


def _pot(p, c, v):
    p.blob([(90, 140), (310, 140), (290, 320), (110, 320)], (70, 60, 60), 4)
    p.blob(ellipse_pts(200, 140, 110, 26, 20, .02, p.r), (40, 30, 30), 3.4)
    for x in (150, 220):
        p.blob(ellipse_pts(x, 90, 26, 40, 12, .3, p.r), (240, 240, 240, 200), 0)


def _cake(p, c, v):
    p.blob([(90, 180), (310, 180), (310, 320), (90, 320)], v["skin"], 4)
    p.blob([(90, 180), (310, 180), (310, 210), (90, 210)], v["pale"], 3)
    _candle_small = [(195, 110), (205, 110), (205, 180), (195, 180)]
    p.blob(_candle_small, v["blue"], 2)
    p.blob(ellipse_pts(200, 96, 10, 18, 10, .1, p.r), (255, 180, 60), 2)


def _flower(p, c, v):
    p.ink([(200, 360), (200, 200)], 8, v["acc2"] + (255,))
    for i in range(6):
        a = i * math.pi / 3
        p.blob(ellipse_pts(200 + 50 * math.cos(a), 160 + 50 * math.sin(a), 36, 36, 14, .1, p.r), v["skin"], 3)
    p.blob(ellipse_pts(200, 160, 28, 28, 12, .05, p.r), v["gold"], 3)


def _skull(p, c, v):
    p.blob(ellipse_pts(200, 180, 120, 110, 24, .05, p.r) , v["pale"], 4)
    p.blob([(140, 260), (260, 260), (250, 330), (150, 330)], v["pale"], 4)
    for x in (155, 245):
        p.blob(ellipse_pts(x, 190, 30, 34, 14, .1, p.r), (23, 11, 8), 0)


def _bell(p, c, v):
    p.blob([(140, 120), (260, 120), (300, 300), (100, 300)], v["gold"], 4)
    p.blob(ellipse_pts(200, 320, 26, 26, 12, .05, p.r), v["gold"], 3)
    p.glint(170, 180, 16)


def _rope(p, c, v):
    pts = [(80 + i * 16, 200 + 60 * math.sin(i * .7)) for i in range(16)]
    p.ink(pts, 22, v["wood"] + (255,))
    for x, y in pts[::2]:
        p.ink([(x - 6, y - 8), (x + 6, y + 8)], 3)


def _dice(p, c, v):
    p.blob([(110, 110), (290, 110), (290, 290), (110, 290)], v["pale"], 4)
    for x, y in ((150, 150), (250, 250), (200, 200), (150, 250), (250, 150)):
        p.d.ellipse(p.P([(x - 14, y - 14), (x + 14, y + 14)]), fill=(23, 11, 8))


def _cup(p, c, v):
    p.blob([(110, 130), (270, 130), (250, 320), (130, 320)], v["pale"], 4)
    r = ellipse_pts(290, 220, 40, 50, 16, .05, p.r)
    p.ink(r[6:20], 10)


def _phone(p, c, v):
    p.blob([(130, 60), (270, 60), (270, 340), (130, 340)], (40, 40, 50), 4)
    p.fill([(145, 85), (255, 85), (255, 310), (145, 310)], v["blue"] + (255,))
    p.glint(170, 110, 12)


def _laptop(p, c, v):
    p.blob([(90, 100), (310, 100), (310, 250), (90, 250)], (60, 60, 70), 4)
    p.fill([(105, 115), (295, 115), (295, 235), (105, 235)], v["blue"] + (255,))
    p.blob([(60, 250), (340, 250), (360, 290), (40, 290)], v["steel"], 4)


def _car(p, c, v):
    p.blob([(40, 260), (60, 190), (130, 180), (170, 120), (280, 120), (320, 180), (360, 200), (360, 260)], v["skin"], 4)
    for x in (110, 290):
        p.blob(ellipse_pts(x, 270, 40, 40, 16, .02, p.r), (40, 30, 30), 3.6)
    p.fill([(180, 135), (270, 135), (300, 180), (180, 180)], v["pale"] + (255,))


def _boat(p, c, v):
    p.blob([(50, 240), (350, 240), (300, 320), (100, 320)], v["wood"], 4)
    p.ink([(200, 240), (200, 70)], 6)
    p.blob([(210, 80), (320, 220), (210, 220)], v["pale"], 3.6)


def _house(p, c, v):
    p.blob([(90, 180), (310, 180), (310, 340), (90, 340)], v["pale"], 4)
    p.blob([(70, 190), (200, 70), (330, 190)], v["acc2"], 4)
    p.blob([(180, 260), (220, 260), (220, 340), (180, 340)], v["wood"], 3)


def _tree(p, c, v):
    p.blob([(180, 360), (220, 360), (215, 220), (185, 220)], v["wood"], 3.6)
    cr = ellipse_pts(200, 160, 130, 120, 24, .2, p.r)
    p.blob(cr, v["acc2"], 4)
    p.ticks(cr, 30, 8)


def _animal(p, v, body_col, ears="up", snout=False, legs=4, tail=True):
    p.blob(ellipse_pts(200, 230, 130, 70, 24, .08, p.r), body_col, 4)
    p.blob(ellipse_pts(310, 170, 56, 50, 18, .08, p.r), body_col, 4)
    if snout:
        p.blob(ellipse_pts(355, 185, 28, 22, 12, .05, p.r), mix(body_col, (255, 200, 200), .4), 3)
    for i in range(legs):
        x = 110 + i * 55
        p.blob([(x, 270), (x + 22, 270), (x + 20, 340), (x + 2, 340)], body_col, 3)
    if ears == "up":
        p.blob([(290, 130), (300, 90), (320, 128)], body_col, 3)
    p.d.ellipse(p.P([(318, 158), (330, 170)]), fill=(23, 11, 8))
    p.dash_rows(110, 200, 290, 270, 18, 9)
    if tail:
        p.ink([(70, 220), (40, 180), (50, 150)], 6)


def _cat(p, c, v):
    _animal(p, v, (90, 80, 76))


def _dog(p, c, v):
    _animal(p, v, (170, 120, 70), "down", True)


def _horse(p, c, v):
    _animal(p, v, (120, 76, 50), "up", True)


def _cow(p, c, v):
    _animal(p, v, (240, 236, 226), "up", True)


def _pig(p, c, v):
    _animal(p, v, (236, 150, 160), "up", True, tail=False)


def _bird(p, c, v):
    p.blob(ellipse_pts(200, 210, 90, 60, 20, .08, p.r), v["blue"], 4)
    p.blob(ellipse_pts(280, 160, 40, 38, 14, .05, p.r), v["blue"], 3.6)
    p.blob([(315, 160), (360, 170), (315, 180)], v["gold"], 3)
    p.blob([(150, 200), (230, 140), (250, 220)], mix(v["blue"], (255, 255, 255), .3), 3)


def _chicken(p, c, v):
    p.blob(ellipse_pts(200, 230, 100, 80, 20, .08, p.r), v["pale"], 4)
    p.blob(ellipse_pts(270, 150, 40, 40, 14, .05, p.r), v["pale"], 3.6)
    p.blob([(260, 105), (275, 90), (290, 110)], (200, 40, 40), 3)
    p.blob([(305, 150), (335, 160), (305, 170)], v["gold"], 3)


def _gem(p, c, v):
    p.blob([(120, 160), (160, 100), (240, 100), (280, 160), (200, 320)], v["blue"], 4)
    p.ink([(120, 160), (280, 160)], 3)
    p.ink([(160, 100), (200, 160), (240, 100)], 3)
    p.glint(170, 130, 22)


def _fire(p, c, v):
    p.blob([(110, 330), (130, 200), (180, 230), (200, 80), (240, 200), (270, 170), (290, 330)], (240, 120, 40), 4)
    p.blob([(160, 330), (180, 250), (210, 270), (230, 220), (250, 330)], (255, 210, 90), 3)


def _rock(p, c, v):
    r = ellipse_pts(200, 230, 150, 100, 20, .25, p.r)
    p.blob(r, (140, 136, 130), 4)
    p.crack(160, 200, 120, .4)


def _star(p, c, v):
    pts = [(200 + (140 if i % 2 == 0 else 60) * math.cos(-math.pi / 2 + i * math.pi / 5), 210 + (140 if i % 2 == 0 else 60) * math.sin(-math.pi / 2 + i * math.pi / 5)) for i in range(10)]
    p.blob(pts, v["gold"], 4)


def _heart(p, c, v):
    pts = [(200 + 9 * 16 * math.sin(t) ** 3, 200 - 9 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [i * math.pi / 18 for i in range(36)]]
    p.blob(pts, (210, 50, 60), 4)


def _arrow(p, c, v):
    p.ink([(60, 300), (320, 100)], 9, v["wood"] + (255,))
    p.blob([(300, 80), (350, 70), (330, 130)], v["steel"], 3)


def _box(p, c, v):
    p.blob([(100, 160), (300, 160), (300, 330), (100, 330)], mix(v["wood"], v["pale"], .3), 4)
    p.blob([(100, 160), (150, 110), (340, 110), (300, 160)], mix(v["wood"], v["pale"], .5), 4)
    p.ink([(200, 160), (200, 330)], 4)
