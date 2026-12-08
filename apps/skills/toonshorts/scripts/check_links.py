#!/usr/bin/env python3
"""Checks every relative link in the skill's Markdown files: the file must exist, and a #anchor must match
a heading in that file (GitHub's heading-slug rules). Web links (http, https, mailto) are not fetched.

  python3 scripts/check_links.py [skill dir]

Exit code 1 when any link is broken.
"""
import os
import re
import sys
import unicodedata

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
LINK = re.compile(r"(?<!\!)\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)|!\[[^\]]*\]\(([^)\s]+)\)")


def slug(text):
    t = re.sub(r"`|\*\*|__|\[([^\]]*)\]\([^)]*\)", r"\1", text).strip().lower()
    out = []
    for ch in t:
        cat = unicodedata.category(ch)
        if ch in " -":
            out.append("-" if ch == " " else ch)
        elif ch == "_" or cat[0] in "LN" or cat == "Mn":
            out.append(ch)
    return "".join(out)


def anchors(path, cache={}):
    if path not in cache:
        seen, found, fence = {}, set(), False
        for line in open(path, encoding="utf-8"):
            if line.lstrip().startswith("```"):
                fence = not fence
            if fence:
                continue
            m = re.match(r"^(#{1,6})\s+(.*?)\s*#*\s*$", line)
            if m:
                s = slug(m.group(2))
                n = seen.get(s, 0)
                found.add(s if n == 0 else f"{s}-{n}")
                seen[s] = n + 1
            for a in re.findall(r'<a\s+(?:name|id)="([^"]+)"', line):
                found.add(a)
        cache[path] = found
    return cache[path]


def main():
    bad, count = [], 0
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in ("node_modules", ".git", "out")]
        for f in files:
            if not f.endswith(".md"):
                continue
            src = os.path.join(d, f)
            fence = False
            for no, line in enumerate(open(src, encoding="utf-8"), 1):
                if line.lstrip().startswith("```"):
                    fence = not fence
                if fence:
                    continue
                for m in LINK.finditer(line):
                    url = m.group(1) or m.group(2)
                    if re.match(r"^[a-z]+:", url) or url.startswith("<"):
                        continue
                    count += 1
                    file, _, anchor = url.partition("#")
                    target = os.path.normpath(os.path.join(d, file)) if file else src
                    rel = os.path.relpath(src, ROOT)
                    if not os.path.exists(target):
                        bad.append(f"{rel}:{no}: missing file {url}")
                    elif anchor and target.endswith(".md") and anchor not in anchors(target):
                        bad.append(f"{rel}:{no}: missing anchor {url}")
    for b in bad:
        print("BROKEN  " + b)
    print(f"{count} relative links checked, {len(bad)} broken")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
