"""The hook-framework: one shared piece of writing craft that any script-writing prompt in AVOS can pull in, so a
documentary about a king or a chai-seller-turned-PM-meeting opens like one instead of like a Wikipedia summary.

Four moves, borrowed from how creators who are good at retention actually structure a short:

    1. Stakes     a character to root for, something at risk, urgency
    2. Big question   enough context that a question forms in the viewer's mind before you answer it
    3. Head fake      lead them to expect A, then snap the story to B
    4. Re-hook        open the next loop the instant the last one closes

And one pacing rule: don't start at zero. The first few seconds should feel like the viewer dropped into a story
already in motion (a fact, a contrast, a number - never "Today we're going to talk about..."); climb to a peak
early, let it breathe, then climb again - no single climax buried in the middle, a staircase of small peaks that
keeps re-hooking all the way to the end.

This module holds that guidance as one string (HOOK_GUIDE) to paste into any writer system prompt, plus a couple
of pure checks a pipeline can run on a draft before it ships, with no AI call needed.
"""
from __future__ import annotations

import re

HOOK_GUIDE = """Open like a short that's built to be watched to the end, not like a summary:
- Don't start at zero. The first line should feel like the viewer dropped into a story already moving: a sharp fact,
  a contrast, or a number - never "Today we'll look at..." or "In this video...". ("Do you know this king was once
  the poorest man in his own village?" / "A chai seller once stood face to face with the Prime Minister.")
- Stakes: name a person to root for, what they stand to lose or gain, and why now.
- The big question: give just enough context that a question forms in the viewer's mind before you answer it -
  don't answer it in the same breath you raise it.
- The head fake: where the facts allow it, let the story lead one way, then turn it - the true turn, never an
  invented one.
- Re-hook: the instant one beat resolves, the next line opens a new question. Never let two beats in a row both
  feel finished.
- Climb in small peaks, not one climax in the middle: a strong beat early, breathe, a stronger one later, and the
  strongest right before the close.
Every hook still has to be TRUE: never invent a fact, a quote or a number to make the opening land. If the sources
don't give you a striking enough fact, open on the strongest true one you have rather than dressing up a weak one."""


_FLAT_OPENERS = re.compile(
    r"^(today|in this (video|film|short)|this (video|film|short) (is about|will|shows)|let('?s| us)|welcome to|"
    r"here('?s| is)|we('re| are) going to|join us)\b", re.IGNORECASE)


def opens_flat(first_line: str) -> str:
    """A quick, free check for the one mistake the hook framework exists to catch: a script that starts by
    announcing itself instead of dropping the viewer into something already moving. Returns why, or "" if it's fine.
    This is a cheap guard before a human or an AI editor looks at it, not a substitute for either."""
    line = (first_line or "").strip()
    if not line:
        return "the opening line is empty"
    if _FLAT_OPENERS.match(line):
        return "opens by announcing the video instead of dropping into a fact, a contrast or a question"
    if len(line.split()) > 2 and line.split(".")[0].strip() and len(line.split(".")[0].split()) > 28:
        return "the opening sentence runs on instead of landing a single sharp line"
    return ""


def pacing_note(beats: int) -> str:
    """One line to append to a writer prompt when you know roughly how many beats the script will have, so "start
    at 70, breathe, climb again" has something concrete to apply to instead of being abstract advice."""
    if beats <= 1:
        return ""
    early = max(1, round(beats * 0.15))
    return (f"With about {beats} beats: make beat {early} (not beat 1) the first real spike - beat 1 only needs to "
            f"drop the viewer in. Save the strongest beat for last or second-to-last, not the middle.")
