"""30-day clean-up (asked, never automatic) and the Library's dates."""
from __future__ import annotations

import zipfile
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient

from studio.autoclip import cleanup, postqueue, routes, store
from tests.test_ytqueue import make_job, root  # noqa: F401 - the shared fixture

UTC = timezone.utc


def age(jid, days):
    store.update(jid, lambda j: j.__setitem__("createdAt", (datetime.now(UTC) - timedelta(days=days)).isoformat(timespec="seconds")))


def client():
    app = FastAPI()
    app.include_router(routes.router)
    return TestClient(app)


def test_due_after_30_days_only_and_keep_asks_again_later():
    new, old = make_job(), make_job()
    age(new, 29)
    age(old, 31)
    assert [d["id"] for d in cleanup.due()] == [old]
    assert store.exists(old)                                   # asked, not deleted
    before = store.load(old)["updatedAt"]
    cleanup.keep(old, 30)
    assert cleanup.due() == [] and store.load(old)["updatedAt"] == before
    store.update(old, lambda j: j.__setitem__("keep_until", (datetime.now(UTC) - timedelta(hours=1)).isoformat()))
    assert [d["id"] for d in cleanup.due()] == [old]


def test_never_offered_or_deleted_while_a_post_waits():
    jid = make_job("own")
    age(jid, 40)
    postqueue.add([{"jid": jid, "n": 1}], ["UC1"], "now")
    assert cleanup.due() == []
    r = client().delete(f"/api/autoclip/jobs/{jid}")
    assert r.status_code == 409 and store.exists(jid)


def test_zip_has_every_clip_and_delete_removes():
    jid = make_job(n=3)
    c = client()
    r = c.get(f"/api/autoclip/jobs/{jid}/clips.zip")
    assert r.status_code == 200
    import io
    names = zipfile.ZipFile(io.BytesIO(r.content)).namelist()
    assert names == ["01 Clip 1.mp4", "02 Clip 2.mp4", "03 Clip 3.mp4"]
    assert c.post(f"/api/autoclip/jobs/{jid}/keep", json={"days": 10}).json()["cleanup"]["due"] is False
    assert c.delete(f"/api/autoclip/jobs/{jid}").status_code == 200 and not store.exists(jid)


def test_setting_zero_turns_the_question_off():
    jid = make_job()
    age(jid, 90)
    c = client()
    assert c.post("/api/autoclip/cleanup", json={"keep_days": 0}).json()["due"] == []
    assert c.post("/api/autoclip/cleanup", json={"keep_days": 30}).json()["due"][0]["id"] == jid


def test_library_uses_the_made_date_and_view_counts_do_not_move_it(monkeypatch):
    from studio import activity
    a, b = make_job(), make_job()
    age(a, 5)                                   # a: older video
    store.update(a, lambda j: j["clips"][0].__setitem__("stats", {"views": 3}), touch=False)
    monkeypatch.setattr(activity, "SOURCES", [activity._autoclip])
    items = activity.everything()["items"]
    assert [x["id"] for x in items] == [b, a] and items[1]["createdAt"] == store.load(a)["createdAt"]
    age(a, 31)
    hit = next(x for x in activity.everything()["items"] if x["id"] == a)
    assert hit["state"] == "waiting" and hit["needs"] == 1
