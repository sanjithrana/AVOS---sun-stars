"""The ink kit: every line in an Ink Cel film is drawn by `Pen.ink`, a filled variable-width polygon.

Catmull-Rom smoothing, pressure that swells mid-stroke, tapered ends, a slight wobble. Never a constant-width stroke.
Everything is drawn in design units (a 1080x1920 frame) and scaled by `Pen.k`, so one drawing works at any size.
Each body part reseeds its own generator (`Pen.seed`), so it redraws identically on every frame: only what changes moves.
"""
from __future__ import annotations

import math
import random
from typing import Iterable, Sequence

from PIL import Image, ImageDraw

INK = (23, 11, 8)            # #170b08 warm sepia-black, never navy or pure black
FINE = (77, 20, 10, 175)     # #4d140a, the finest strokes, a little see-through
Pt = tuple[float, float]


def hexrgb(h: str, a: int | None = None) -> tuple:
    h = str(h or "").strip().lstrip("#")
    if len(h) != 6:
        h = "808080"
    c = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    return c + (a,) if a is not None else c


def mix(a: tuple, b: tuple, t: float) -> tuple:
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def catmull(pts: Sequence[Pt], n: int = 6, closed: bool = False) -> list[Pt]:
    p = list(pts)
    if len(p) < 3:
        return p
    out: list[Pt] = []
    m = len(p)
    segs = m if closed else m - 1
    for i in range(segs):
        a = p[(i - 1) % m] if closed else p[max(0, i - 1)]
        b = p[i]
        c = p[(i + 1) % m] if closed else p[min(m - 1, i + 1)]
        d = p[(i + 2) % m] if closed else p[min(m - 1, i + 2)]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2
                                   + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3) for j in (0, 1)))
    if not closed:
        out.append(p[-1])
    return out


def ellipse_pts(cx: float, cy: float, rx: float, ry: float, n: int = 28, lumps: float = 0.0, rnd: random.Random | None = None,
                start: float = 0.0) -> list[Pt]:
    """A lumpy ellipse: heads, rocks, clouds. `lumps` is the fraction the radius may wander."""
    r = rnd or random.Random(1)
    wob = [1 + (r.random() - .5) * 2 * lumps for _ in range(max(3, n // 4))]
    out = []
    for i in range(n):
        a = start + 2 * math.pi * i / n
        f = i / n * len(wob)
        j = int(f)
        w = wob[j % len(wob)] + (wob[(j + 1) % len(wob)] - wob[j % len(wob)]) * (f - j)
        out.append((cx + rx * w * math.cos(a), cy + ry * w * math.sin(a)))
    return out


class Pen:
    """Draws in design units onto a Pillow image. k = pixels per design unit."""

    def __init__(self, im: Image.Image, k: float, ox: float = 0.0, oy: float = 0.0):
        self.im, self.k, self.ox, self.oy = im, k, ox, oy
        self.d = ImageDraw.Draw(im, "RGBA")
        self.r = random.Random(1)

    def seed(self, s: int | str) -> "Pen":
        self.r = random.Random(hash(str(s)) & 0xFFFFFFFF if isinstance(s, str) else s)
        return self

    def P(self, pts: Iterable[Pt]) -> list[Pt]:
        return [((x + self.ox) * self.k, (y + self.oy) * self.k) for x, y in pts]

    # ---- fills
    def fill(self, pts: Sequence[Pt], col: tuple, jitter: float = 0.0) -> None:
        if jitter:
            pts = [(x + (self.r.random() - .5) * jitter, y + (self.r.random() - .5) * jitter) for x, y in pts]
        if len(pts) >= 3:
            self.d.polygon(self.P(pts), fill=col)

    def blob(self, pts: Sequence[Pt], col: tuple, ink_w: float = 4.0, jitter: float = 1.2, outline: bool = True) -> list[Pt]:
        """Flat fill + hand-cut edge + ink outline around it. Returns the smoothed outline."""
        sm = catmull(pts, 4, closed=True)
        self.fill(sm, col, jitter)
        if outline and ink_w > 0:
            self.ink(sm + sm[:2], ink_w, closed=True)
        return sm

    # ---- the one ink function
    def ink(self, pts: Sequence[Pt], w: float = 4.0, col: tuple = INK, taper: bool = True, wobble: float = .9,
            closed: bool = False, smooth: int = 5) -> None:
        if len(pts) < 2:
            return
        sm = catmull(pts, smooth, closed=False) if len(pts) >= 3 else list(pts)
        n = len(sm)
        L: list[Pt] = []
        R: list[Pt] = []
        ph = self.r.random() * 6.28
        for i in range(n):
            a, b = sm[max(0, i - 1)], sm[min(n - 1, i + 1)]
            u = i / max(1, n - 1)
            press = (math.sin(math.pi * u) ** .6 if taper and not closed else 1.0) * (.82 + .3 * (.5 + .5 * math.sin(ph + u * 7.1)))
            ww = max(.25, w * press / 2)
            nx, ny = -(b[1] - a[1]), b[0] - a[0]
            dl = math.hypot(nx, ny) or 1
            wob = (self.r.random() - .5) * wobble
            L.append((sm[i][0] + nx / dl * ww + wob, sm[i][1] + ny / dl * ww + wob))
            R.append((sm[i][0] - nx / dl * ww + wob, sm[i][1] - ny / dl * ww + wob))
        self.d.polygon(self.P(L + R[::-1]), fill=col)

    def fine(self, pts: Sequence[Pt], w: float = 2.0) -> None:
        self.ink(pts, w, FINE)

    # ---- texture: short ticks and dots, never long hatching
    def ticks(self, region: Sequence[Pt], n: int, length: float = 7, angle: float = .6, col: tuple = FINE, w: float = 1.6) -> None:
        xs, ys = [p[0] for p in region], [p[1] for p in region]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        for _ in range(n):
            for _try in range(6):
                x, y = x0 + self.r.random() * (x1 - x0), y0 + self.r.random() * (y1 - y0)
                if inside(region, x, y):
                    break
            else:
                continue
            a = angle + (self.r.random() - .5) * .6
            self.ink([(x, y), (x + math.cos(a) * length, y + math.sin(a) * length)], w, col, wobble=.3)

    def dots(self, region: Sequence[Pt], n: int, r: float = 1.6, col: tuple = FINE) -> None:
        xs, ys = [p[0] for p in region], [p[1] for p in region]
        for _ in range(n):
            x, y = min(xs) + self.r.random() * (max(xs) - min(xs)), min(ys) + self.r.random() * (max(ys) - min(ys))
            if inside(region, x, y):
                rr = r * (.6 + self.r.random() * .8)
                self.d.ellipse(self.P([(x - rr, y - rr), (x + rr, y + rr)]), fill=col)

    def dash_rows(self, x0: float, y0: float, x1: float, y1: float, gap: float = 14, dash: float = 8, col: tuple = FINE, w: float = 1.8) -> None:
        """Rows of small dashes: fur, wool, knit."""
        y, row = y0, 0
        while y < y1:
            x = x0 + (row % 2) * dash * .7
            while x < x1:
                self.ink([(x, y), (x + dash, y + 2 * (self.r.random() - .5))], w, col, wobble=.4)
                x += dash * 1.8
            y += gap
            row += 1

    def crack(self, x: float, y: float, length: float, angle: float, depth: int = 2, w: float = 2.2) -> None:
        """A branching crack in stone."""
        pts = [(x, y)]
        for i in range(5):
            a = angle + (self.r.random() - .5) * .9
            x, y = x + math.cos(a) * length / 5, y + math.sin(a) * length / 5
            pts.append((x, y))
            if depth and self.r.random() < .35:
                self.crack(x, y, length * .45, a + (self.r.random() - .5) * 1.6, depth - 1, w * .7)
        self.ink(pts, w)

    def masonry(self, x0: float, y0: float, x1: float, y1: float, course: float = 46, brick: float = 90, w: float = 2.0) -> None:
        """Broken course lines and staggered joints: drawn, not every one complete."""
        y, row = y0 + course, 0
        while y < y1:
            if self.r.random() < .85:
                xa = x0 + self.r.random() * 40
                xb = x1 - self.r.random() * 40
                self.ink([(xa, y), ((xa + xb) / 2, y + (self.r.random() - .5) * 3), (xb, y)], w, FINE, taper=True)
            x = x0 + (brick / 2 if row % 2 else 0) + self.r.random() * 10
            while x < x1:
                if self.r.random() < .7:
                    self.ink([(x, y - course + 4), (x + 1, y - 4)], w * .9, FINE)
                x += brick
            y += course
            row += 1
        for _ in range(int((x1 - x0) * (y1 - y0) / 90000)):
            self.crack(x0 + self.r.random() * (x1 - x0), y0 + self.r.random() * (y1 - y0), 40 + self.r.random() * 40, self.r.random() * 6.28, 1, 1.6)

    def grain(self, x0: float, y0: float, x1: float, y1: float, n: int = 60) -> None:
        """Wood: grain ticks along the planks."""
        for _ in range(n):
            x, y = x0 + self.r.random() * (x1 - x0), y0 + self.r.random() * (y1 - y0)
            ln = 10 + self.r.random() * 26
            self.ink([(x, y), (x + ln, y + (self.r.random() - .5) * 2)], 1.4, FINE, wobble=.3)

    def scroll(self, cx: float, cy: float, r: float, col: tuple, w: float = 2.0) -> None:
        """A brocade scroll: a little spiral."""
        pts = [(cx + r * (1 - t / 18) * math.cos(t * .5), cy + r * (1 - t / 18) * math.sin(t * .5)) for t in range(16)]
        self.ink(pts, w, col + (220,) if len(col) == 3 else col, wobble=.2)

    def glint(self, x: float, y: float, s: float = 10) -> None:
        """One sparkle on a lamp, a coin or a blade."""
        c = (255, 250, 225, 245)
        self.fill([(x, y - s), (x + s * .22, y - s * .22), (x + s, y), (x + s * .22, y + s * .22), (x, y + s),
                   (x - s * .22, y + s * .22), (x - s, y), (x - s * .22, y - s * .22)], c)


def inside(poly: Sequence[Pt], x: float, y: float) -> bool:
    c = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / ((y2 - y1) or 1e-9) + x1:
            c = not c
    return c


def layer(w: int, h: int) -> Image.Image:
    return Image.new("RGBA", (max(1, int(w)), max(1, int(h))), (0, 0, 0, 0))
