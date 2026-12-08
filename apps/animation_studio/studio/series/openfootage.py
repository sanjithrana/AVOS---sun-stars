"""Real footage from open archives, no key needed: Wikimedia Commons and the NASA Image and Video Library.
(Pexels joins in when a key is set; see stock.py.)

Only footage you may reuse in a video goes through: on Wikimedia Commons, public domain, CC0 and CC BY (any version);
not share-alike, non-commercial or no-derivatives. NASA media is generally not under copyright; NASA asks not to imply
its endorsement. Every clip used is kept as a credit line (title, author, licence, page) for the description.

Search is by keywords; a clip matches the words, not a character or a plan, which is why this suits documentaries,
essays and mood pieces.
"""
from __future__ import annotations

import re
from urllib.parse import quote

import httpx

UA = {"User-Agent": "AVOS-Studio/1.0 (https://github.com/sanjithrana/avos---sun-stars; video documentary tool)"}
COMMONS = "https://commons.wikimedia.org/w/api.php"
NASA = "https://images-api.nasa.gov/search"
MAX_BYTES = 160_000_000
STOP = set("a an the and or of to in on at by for with from into is are was were be it its this that as over under about".split())


def words(s: str) -> list[str]:
    return [w for w in re.findall(r"[a-z0-9]+", str(s or "").lower()) if w not in STOP and len(w) > 1]


def score(query: str, text: str) -> float:
    """How well a clip's title and description match the search words (0-1)."""
    q = set(words(query))
    if not q:
        return 0.0
    t = set(words(text))
    return len(q & t) / len(q)


def _plain(html: str) -> str:
    return " ".join(re.sub(r"<[^>]+>", " ", str(html or "")).split())[:120]


def licence_ok(name: str) -> bool:
    n = str(name or "").lower().replace("-", " ")
    if any(x in n for x in (" sa", "sharealike", "share alike", " nc", "noncommercial", " nd", "noderiv", "gfdl", "fair use")):
        return False
    return "cc0" in n or "public domain" in n or n.startswith("pd") or bool(re.match(r"cc by( \d(\.\d)?)?$", n.strip()))


# ---------- Wikimedia Commons ----------
def commons_search(query: str, limit: int = 20, get=httpx.get) -> list[dict]:
    r = get(COMMONS, params={"action": "query", "format": "json", "formatversion": 2, "generator": "search", "gsrnamespace": 6,
                             "gsrsearch": f"filetype:video {query}", "gsrlimit": limit, "prop": "imageinfo",
                             "iiprop": "url|size|mime|extmetadata", "iiextmetadatafilter": "LicenseShortName|Artist|ObjectName|ImageDescription"},
            headers=UA, timeout=40)
    r.raise_for_status()
    return commons_parse(r.json(), query)


def commons_parse(j: dict, query: str = "") -> list[dict]:
    out = []
    for pg in (j.get("query") or {}).get("pages") or []:
        ii = (pg.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value") or ""
        if not ii.get("url") or not str(ii.get("mime") or "").startswith("video/") or not licence_ok(lic):
            continue
        if int(ii.get("size") or 0) > MAX_BYTES * 4:
            continue
        title = re.sub(r"^File:|\.\w+$", "", pg.get("title") or "")
        text = f"{title} {_plain((meta.get('ImageDescription') or {}).get('value'))}"
        out.append({"source": "Wikimedia Commons", "title": title.replace("_", " ")[:100], "url": ii["url"],
                    "small": commons_transcode(ii["url"]), "page": ii.get("descriptionurl") or "", "licence": lic,
                    "by": _plain((meta.get("Artist") or {}).get("value")) or "unknown", "seconds": float(ii.get("duration") or 0),
                    "width": int(ii.get("width") or 0), "height": int(ii.get("height") or 0), "match": score(query, text)})
    return out


def commons_transcode(url: str) -> list[str]:
    """Wikimedia keeps smaller copies of every video: try 720p, then 480p, before the (often huge) original."""
    m = re.match(r"(https://upload\.wikimedia\.org/wikipedia/commons)/(\w)/(\w\w)/(.+)$", url)
    if not m:
        return []
    base, a, ab, name = m.groups()
    t = f"{base}/transcoded/{a}/{ab}/{name}/{name}"
    return [f"{t}.720p.vp9.webm", f"{t}.480p.vp9.webm", f"{t}.720p.webm", f"{t}.480p.webm"]


# ---------- NASA ----------
def nasa_search(query: str, limit: int = 15, get=httpx.get) -> list[dict]:
    r = get(NASA, params={"q": query, "media_type": "video"}, headers=UA, timeout=40)
    r.raise_for_status()
    return nasa_parse(r.json(), query)[:limit]


def nasa_parse(j: dict, query: str = "") -> list[dict]:
    out = []
    for it in (j.get("collection") or {}).get("items") or []:
        d = (it.get("data") or [{}])[0]
        if not it.get("href") or d.get("media_type") not in (None, "video"):
            continue
        text = f"{d.get('title')} {d.get('description') or ''}"
        out.append({"source": "NASA", "title": str(d.get("title") or d.get("nasa_id"))[:100], "manifest": it["href"],
                    "page": f"https://images.nasa.gov/details/{quote(str(d.get('nasa_id') or ''))}", "licence": "NASA media (not under copyright)",
                    "by": f"NASA{' ' + d['center'] if d.get('center') else ''}", "seconds": 0.0, "width": 0, "height": 0,
                    "match": score(query, text)})
    return out


def nasa_file(manifest: list[str]) -> str | None:
    """The smallest usable mp4 in a NASA asset list: mobile, small, medium, then original."""
    mp4 = [u for u in manifest if str(u).lower().endswith(".mp4")]
    for tag in ("~mobile.mp4", "~small.mp4", "~medium.mp4", "~large.mp4", "~orig.mp4"):
        for u in mp4:
            if u.endswith(tag):
                return u.replace("http://", "https://").replace(" ", "%20")
    return mp4[0].replace("http://", "https://").replace(" ", "%20") if mp4 else None


# ---------- one search across every source ----------
def search(query: str, get=httpx.get, log=None) -> list[dict]:
    from . import stock
    found: list[dict] = []
    for name, fn in (("Wikimedia Commons", commons_search), ("NASA", nasa_search)):
        try:
            found += fn(query, get=get)
        except Exception as e:  # noqa: BLE001 - one archive down never stops the other
            if log:
                log(f"{name} search failed for '{query}': {str(e)[:100]}")
    if stock.ready():
        try:
            import os
            r = get(stock.API, params={"query": query, "per_page": 10}, headers={"Authorization": os.environ["PEXELS_API_KEY"]}, timeout=40)
            for v in (r.json().get("videos") or []) if r.status_code == 200 else []:
                files = sorted([f for f in v.get("video_files") or [] if f.get("file_type") == "video/mp4" and f.get("link")], key=lambda f: abs(int(f.get("width") or 0) - 1080))
                if files:
                    found.append({"source": "Pexels", "title": query, "url": files[0]["link"], "page": v.get("url") or "", "licence": "Pexels licence",
                                  "by": (v.get("user") or {}).get("name") or "a Pexels film-maker", "seconds": float(v.get("duration") or 0),
                                  "width": int(files[0].get("width") or 0), "height": int(files[0].get("height") or 0), "match": .6})
        except Exception as e:  # noqa: BLE001
            if log:
                log(f"Pexels search failed: {str(e)[:100]}")
    return sorted(found, key=lambda c: -c["match"])


def download(c: dict, get=httpx.get) -> bytes:
    """The clip's bytes: the smallest copy that works."""
    urls = list(c.get("small") or []) + ([c["url"]] if c.get("url") else [])
    if c.get("manifest"):
        r = get(c["manifest"], headers=UA, timeout=40)
        r.raise_for_status()
        u = nasa_file(r.json())
        urls = [u] if u else []
    last = None
    for u in urls:
        try:
            r = get(u, headers=UA, timeout=300, follow_redirects=True)
            if r.status_code == 200 and 10_000 < len(r.content) <= MAX_BYTES:
                return r.content
            last = f"HTTP {r.status_code}, {len(r.content)} bytes"
        except Exception as e:  # noqa: BLE001
            last = str(e)[:120]
    raise RuntimeError(f"could not download '{c.get('title')}' ({last})")


def credit(c: dict) -> str:
    return f"{c['title']} by {c['by']} ({c['licence']}, {c['source']}): {c['page']}"
