"""Real-Footage Documentary: the archives' answers are read right, only reusable licences pass, and a run cuts real
clips to the narration (network, writer and voice faked)."""
from __future__ import annotations

import json
import subprocess

from studio.series import openfootage as OF, writers
from studio.skilllab import pipeline, real_footage_doc as RF, store

from .conftest import needs_ffmpeg

COMMONS = {"query": {"pages": [
    {"title": "File:Saturn V launch Apollo 11.webm", "imageinfo": [{"url": "https://upload.wikimedia.org/wikipedia/commons/a/ab/Saturn_V_launch.webm",
     "descriptionurl": "https://commons.wikimedia.org/wiki/File:Saturn_V_launch.webm", "mime": "video/webm", "size": 9_000_000, "width": 1280, "height": 720,
     "duration": 21.5, "extmetadata": {"LicenseShortName": {"value": "Public domain"}, "Artist": {"value": "<a href='x'>NASA</a>"}}}]},
    {"title": "File:Moon walk.ogv", "imageinfo": [{"url": "https://upload.wikimedia.org/wikipedia/commons/c/cd/Moon_walk.ogv", "mime": "video/ogg",
     "size": 5_000_000, "extmetadata": {"LicenseShortName": {"value": "CC BY-SA 4.0"}}}]},
    {"title": "File:Rocket.jpg", "imageinfo": [{"url": "https://upload.wikimedia.org/x.jpg", "mime": "image/jpeg", "extmetadata": {"LicenseShortName": {"value": "CC0"}}}]},
]}}
NASA = {"collection": {"items": [{"href": "https://images-assets.nasa.gov/video/as11/collection.json",
                                  "data": [{"title": "Apollo 11 Moon landing", "nasa_id": "as11-landing", "media_type": "video", "center": "JSC"}]}]}}
MANIFEST = ["http://images-assets.nasa.gov/video/as11/as11~orig.mp4", "http://images-assets.nasa.gov/video/as11/as11~mobile.mp4",
            "http://images-assets.nasa.gov/video/as11/metadata.json"]


def test_licences_and_parsers():
    assert OF.licence_ok("Public domain") and OF.licence_ok("CC0") and OF.licence_ok("CC BY 4.0") and OF.licence_ok("CC BY")
    assert not any(OF.licence_ok(x) for x in ("CC BY-SA 4.0", "CC BY-NC 2.0", "CC BY-ND 3.0", "GFDL", ""))
    got = OF.commons_parse(COMMONS, "Saturn V launch")
    assert len(got) == 1 and got[0]["by"] == "NASA" and got[0]["match"] == 1.0 and got[0]["seconds"] == 21.5
    assert got[0]["small"][0].endswith("/transcoded/a/ab/Saturn_V_launch.webm/Saturn_V_launch.webm.720p.vp9.webm")
    n = OF.nasa_parse(NASA, "moon landing")
    assert n[0]["page"] == "https://images.nasa.gov/details/as11-landing" and n[0]["match"] == 1.0
    assert OF.nasa_file(MANIFEST) == "https://images-assets.nasa.gov/video/as11/as11~mobile.mp4"


def test_spans_follow_the_words():
    lines = [{"text": "one two three"}, {"text": "four five"}]
    words = [{"text": w, "start": i * .5, "end": i * .5 + .4} for i, w in enumerate("one two three four five".split())]
    assert RF.spans(lines, words) == [(0.0, 1.5), (1.5, 3.4)]          # the last line runs to the last word + 1 s


class _R:
    def __init__(self, status=200, j=None, content=b""):
        self.status_code, self._j, self.content = status, j, content

    def json(self):
        return self._j

    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(self.status_code)


@needs_ffmpeg
def test_a_run_cuts_real_clips_to_the_narration(monkeypatch, tmp_path):
    from studio.kits import voice as V
    clip = tmp_path / "c.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=640x360:r=30:d=3", "-c:v", "libx264", "-pix_fmt", "yuv420p", str(clip)], check=True)
    data = clip.read_bytes()

    def get(url, params=None, headers=None, timeout=None, follow_redirects=False):
        if url == OF.COMMONS:
            return _R(j=COMMONS)
        if url == OF.NASA:
            return _R(j=NASA)
        if url.endswith("collection.json"):
            return _R(j=MANIFEST)
        if "720p" in url:
            return _R(404)                                     # the 720p copy is missing: falls back to 480p
        return _R(content=data)
    monkeypatch.setattr(OF.httpx, "get", get)
    monkeypatch.setattr(writers, "uses_ai", lambda s: True)
    monkeypatch.setattr(writers, "ask", lambda *a, **k: {"title": "Apollo 11", "titles": ["How they got there"], "facts": [],
        "lines": [{"text": "A rocket the height of a building leaves the ground.", "search": ["Saturn V launch"]},
                  {"text": "Four days later, two men walk on the Moon.", "search": ["moon landing"]},
                  {"text": "They leave a flag and come home.", "search": ["nothing matches this at all"]}]})

    def narrate(script, who, out_dir, kit_dir=None):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=f=300:d=5", str(out_dir / "voice.mp3")], check=True)
        ws = script.split()
        (out_dir / "words.json").write_text(json.dumps([{"text": w, "start": i * 4.6 / len(ws), "end": i * 4.6 / len(ws) + .1} for i, w in enumerate(ws)]))
        return {"file": "voice.mp3", "words": len(ws), "seconds": 5}
    monkeypatch.setattr(V, "narrate", narrate)
    pid = store.new_id()
    store.save({"id": pid, "skill": RF.ID, "subject": "Apollo 11", "aspect": "9:16", "seconds": 30, "media": "media", "crew": "builtin",
                "steps": {}, "log": [], "createdAt": store.now(), "updatedAt": store.now()})
    pipeline._run(pid, "plan")
    p = store.load(pid)
    assert p["status"] == "done", p.get("error")
    assert [c["source"] for c in p["clips"][:2]] == ["Wikimedia Commons", "NASA"]
    assert "Public domain" in p["prompts"]["credits"] and "NASA" in p["prompts"]["credits"]
    probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height", "-of", "csv=p=0", str(store.pdir(pid) / "final.mp4")],
                           capture_output=True, text=True).stdout
    assert "video,720,1280" in probe and "audio" in probe
    assert "check" in p                                             # the render check ran on the finished video
