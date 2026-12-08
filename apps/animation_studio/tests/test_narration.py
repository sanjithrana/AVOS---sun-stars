"""The shared hook-framework: the guide text every script-writing prompt can pull in, and the two free, no-AI
checks (a flat-opener catch, and a pacing note) a pipeline can run on a draft before it ships."""
from __future__ import annotations

from studio import narration as N
from studio.series import writers
from studio.explainer import prompts as EP
from studio.skilllab import company_story as CS


def test_opens_flat_catches_the_announcing_opener():
    assert N.opens_flat("Today we're going to talk about the French Revolution.")
    assert N.opens_flat("In this video, we'll explore how rockets work.")
    assert N.opens_flat("Welcome to our channel!")
    assert not N.opens_flat("Do you know this king was once the poorest man in his own village?")
    assert not N.opens_flat("A chai seller once stood face to face with the Prime Minister.")
    assert N.opens_flat("")


def test_opens_flat_catches_a_run_on_opening_sentence():
    long_line = "This is a very long rambling opening sentence that just keeps going and going without landing on any single sharp idea at all and that is exactly the problem."
    assert N.opens_flat(long_line)
    assert not N.opens_flat("Short and sharp.")


def test_pacing_note_names_an_early_but_not_first_spike():
    assert N.pacing_note(0) == "" and N.pacing_note(1) == ""
    note = N.pacing_note(20)
    assert "beat 3" in note and "beat 1" in note and "last" in note


def test_hook_guide_is_wired_into_the_shared_writers_room():
    """The Series writers' outline and part-script prompts (used by every Series-based skill) carry the guide."""
    assert N.HOOK_GUIDE in writers.OUTLINE_SYS and N.HOOK_GUIDE in writers.PART_SYS
    assert "re-hook" in N.HOOK_GUIDE.lower() and "start at zero" in N.HOOK_GUIDE.lower()


def test_hook_guide_principles_reach_company_story_and_explainer():
    """Company Story and the Explainer's story prompt each got the re-hook / staircase-of-peaks refinement,
    in their own established voice rather than a pasted-in generic block (so as not to regress a tuned prompt)."""
    assert "RE-HOOK" in CS.SCRIPT and "unresolved" in CS.SCRIPT
    assert "staircase of small peaks" in EP.STORY and "dropped into something already moving" in EP.STORY
