---
name: openmontage-companion
description: When to use OpenMontage (an open-source, agent-run video production system) next to AVOS, how to install it in its own folder, and how to bring its finished videos into AVOS for posting. Use when the user asks for something AVOS does not make (talking-head edits, screen demos, dubbing, Blender or 3D-world pieces, paid-model trailers) or mentions OpenMontage.
---

# Using OpenMontage alongside AVOS

OpenMontage (github.com/openmontageinc/openmontage) is a video production framework your AI coding assistant drives:
the assistant reads its pipeline files and instruction files and calls its Python tools, stage by stage
(research, proposal, script, scene plan, assets, edit, compose), pausing for your approval at creative decisions.
AVOS is an app with its own pipelines. They work well side by side.

## Keep it in its own folder (licence)
OpenMontage is licensed AGPL-3.0; AVOS is Apache-2.0. Do not copy OpenMontage code, pipeline files or skill files into
the AVOS repo: that would put AVOS under the AGPL. Install it as a separate checkout and pass finished videos between them.

```bash
cd /d
git clone https://github.com/openmontageinc/openmontage
cd openmontage
make setup          # Python, Node (Remotion), ffmpeg; see its README for Windows notes
```
Open that folder in Claude Code and ask for a video in plain words. Outputs land in its `projects/<name>/renders/`.

## Which one to use
| You want | Use |
|---|---|
| Clips from a long video, captions, posting queue, channels | AVOS (Auto Clip, Channels) |
| Code-drawn styles: Ink Cel Film, kit animation styles, stickman, explainers | AVOS |
| A narrated documentary from real open-archive footage | AVOS: Real-Footage Documentary (OpenMontage's documentary montage goes further: CLIP-ranked corpus, music, longer form) |
| Edit your own talking-head footage, screen demos, podcast-to-video | OpenMontage |
| Dub or translate an existing video | OpenMontage (localization-dub) |
| Blender / 3D-world pieces, avatar spokesperson, paid-model cinematic trailers with cost estimates | OpenMontage |
| "Make something like this video" from a reference link | Either: OpenMontage's reference analysis is deeper |

## Bring an OpenMontage video into AVOS
1. Find the render in `openmontage/projects/<name>/renders/final.mp4`.
2. In AVOS: Channels -> Add clips -> upload it, then edit the caption, hashtags and tags in the queue and post.

## Ideas AVOS took from it (written fresh for AVOS)
- A render check after every Skill Lab run: black frames, freezes, silence, clipping, picture shorter than the sound.
- Real footage instead of animated stills: Real-Footage Documentary (Wikimedia Commons, NASA, Pexels), credited per clip.
