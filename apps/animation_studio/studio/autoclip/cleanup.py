"""Clean-up: Auto Clip videos older than 30 days are offered for deletion, never deleted on their own.

On the day a video turns `keep_days` old it shows up in "Needs you" and on its page with four choices: download all its
clips, post them, keep it another 30 days, or delete it now. Nothing is removed until the person presses Delete.
Videos with posts still waiting in the queue are never offered (their file is needed to post).
"""
from __future__ import annotations

import re
import shutil
import tempfile
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

from . import store

DEFAULT_DAYS = 30


def keep_days() -> int:
    """How old a video gets before you are asked (0 = never ask). Settings key: cleanup_days."""
    try:
        return max(0, min(365, int(store.settings().get("cleanup_days", DEFAULT_DAYS))))
    except (TypeError, ValueError):
        return DEFAULT_DAYS


def _t(iso: str | None) -> datetime | None:
    if not iso:
        return None
    try:
        d = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def due_at(row: dict) -> datetime | None:
    """When this video is due for the question: `keep_until` if you chose to keep it, else made + keep_days."""
    days = keep_days()
    if not days:
        return None
    k = _t(row.get("keep_until"))
    if k:
        return k
    c = _t(row.get("createdAt"))
    return c + timedelta(days=days) if c else None


def _waiting_posts(jid: str) -> int:
    from . import postqueue
    try:
        return sum(1 for p in postqueue._load()["posts"] if p["src"].get("jid") == jid and p["status"] in ("queued", "posting"))
    except Exception:  # noqa: BLE001 - no queue yet
        return 0


def is_due(row: dict, now: datetime | None = None) -> bool:
    d = due_at(row)
    if d is None or row.get("status") == "working":
        return False
    return (now or datetime.now(timezone.utc)) >= d and not _waiting_posts(row["id"])


def info(job: dict) -> dict:
    """What a job's page shows: {due, due_at, days_left, keep_days}."""
    d = due_at(job)
    now = datetime.now(timezone.utc)
    return {"keep_days": keep_days(), "due": is_due(job, now), "due_at": d.isoformat() if d else None,
            "days_left": max(0, (d - now).days) if d else None}


def due() -> list[dict]:
    out = []
    for r in store.listing():
        if is_due(r):
            out.append({"id": r["id"], "title": r.get("title") or r["id"], "createdAt": r.get("createdAt"), "clips": r.get("clips", 0),
                        "posted": r.get("posted", 0), "mb": round(_size(store.jdir(r["id"])) / 1e6, 1)})
    return out


def _size(d: Path) -> int:
    return sum(p.stat().st_size for p in d.rglob("*") if p.is_file()) if d.is_dir() else 0


def keep(jid: str, days: int = DEFAULT_DAYS) -> dict:
    """Ask again in `days` days. Not a change to the video, so its date stays."""
    until = (datetime.now(timezone.utc) + timedelta(days=max(1, min(365, int(days))))).isoformat(timespec="seconds")
    return store.update(jid, lambda j: j.__setitem__("keep_until", until), touch=False)


def blocked(jid: str) -> str | None:
    """Why it cannot be deleted yet, or None."""
    n = _waiting_posts(jid)
    return f"{n} post{'s' if n != 1 else ''} of this video {'are' if n != 1 else 'is'} still waiting in the queue. Post or cancel {'them' if n != 1 else 'it'} first." if n else None


def _safe(name: str) -> str:
    return re.sub(r"[^\w .()-]+", "", name or "").strip()[:70] or "clip"


def clips_zip(jid: str) -> Path:
    """Every finished clip of the video in one zip, named by title. The caller deletes the file after sending it."""
    job = store.load(jid)
    tmp = Path(tempfile.mkstemp(suffix=".zip", prefix=f"avos-{jid}-")[1])
    used: set[str] = set()
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_STORED) as z:          # mp4 does not compress: store, don't spend CPU
        for c in job.get("clips") or []:
            f = store.jdir(jid) / str(c.get("file") or "")
            if not c.get("file") or not f.is_file():
                continue
            name = f"{c['n']:02d} {_safe(c.get('title') or '')}"
            while name in used:
                name += "_"
            used.add(name)
            z.write(f, name + ".mp4")
    return tmp


def remove(jid: str) -> None:
    from . import pipeline
    why = blocked(jid)
    if why:
        raise ValueError(why)
    pipeline.stop(jid)
    shutil.rmtree(store.jdir(jid), ignore_errors=True)
