# Voice and sound

This file covers the voice, the captions, the music and sound effects, the loudness, and how to add other languages on YouTube.

All sources were read on **2 December 2026** unless a line gives another date. Prices and licences change often. **Before you monetise, open the tool's own licence page and read it yourself.** This file is not legal advice. Raw notes are in `research/craft-notes.md`.

## Five-line summary

1. Your own voice is free, clearly yours, and safest under platform rules. A phone in a quiet room is enough.
2. If you use an AI voice, the licence matters more than the sound. Some free plans do not include a commercial licence.
3. Write for 2.5 words per second. Make the voice first, then time every shot to the words.
4. Use sound you made (the kit's code-made score) or sound with a licence you can show. Do not use a platform's music library if you post the same file to two platforms.
5. Export at about −14 LUFS. A silent film with good sound effects is a real option and works in every language.

## Contents

- [Recommended voice set-up: ElevenLabs](#recommended-voice-set-up-elevenlabs)
1. [Own voice or AI voice](#1-own-voice-or-ai-voice)
2. [Text-to-speech tools and what their licences allow](#2-text-to-speech-tools-and-what-their-licences-allow)
3. [Hindi and Hinglish voices](#3-hindi-and-hinglish-voices)
4. [What the platforms say about AI voices](#4-what-the-platforms-say-about-ai-voices)
5. [Speaking pace](#5-speaking-pace)
6. [Timing shots to the voice](#6-timing-shots-to-the-voice)
7. [Captions](#7-captions) (7.1 [size and position](#71-caption-size-and-position-on-a-1080x1920-frame))
8. [Music and sound effects](#8-music-and-sound-effects)
9. [Loudness](#9-loudness)
10. [The no-voice option](#10-the-no-voice-option)
11. [Other languages on YouTube: auto-dubbing and multi-language audio](#11-other-languages-on-youtube)
12. [Checklist before export](#12-checklist-before-export)

---

## Recommended voice set-up: ElevenLabs

For a narrated film the skill's recommended path is ElevenLabs through `scripts/voice.py`. Why: one request gives
the voice **and** the time of every word, so the film's shots and captions follow the voice with no manual timing;
the voices sound natural; and its newer models read Hindi. It is not free for monetised videos (see the licence
line below). Your own voice is still the safest and cheapest choice (section 1); the free fallbacks are at the end
of this section.

All facts here were read on **2 December 2026** from the ElevenLabs docs and pricing pages linked below.

**Get a key (once).**
1. Make an account at [elevenlabs.io](https://elevenlabs.io). Open your account's API keys page (Developers > API
   keys) and create a key. You can limit a key to some endpoints and give it a credit limit
   ([authentication docs](https://elevenlabs.io/docs/api-reference/authentication)). Do both.
2. In **your own terminal**, not in a chat with any AI: `export ELEVENLABS_API_KEY=your-key`. Add that line to
   `~/.zshrc` (macOS) or `~/.bashrc` (Linux) to keep it. `voice.py` reads the key only from this variable and never
   prints or saves it. `scripts/setup.sh` says only whether it is set.

**Make the voice.**
```
python3 <skill>/scripts/voice.py --list-voices --lang hi          # name, id, accent, languages
python3 <skill>/scripts/voice.py script.json . --voice "<name or id>" --lang hi
node tools/score.js cues.json out/score.wav
python3 <skill>/scripts/mix.py . out/score.wav auto out/mix.wav   # sound ducks under the voice
node tools/render.js film.html out/film.mp4 out/mix.wav
```
`voice.py` writes `voice.wav`, `voice.json` (start and end of every line and word) and `voice.js` (the same data for
the film page). In the film, `lib/timing.js` turns it into shot times and word-by-word captions; see
`examples/narrated/`. Script format: one line per sentence, each with a shot name, in `script.json`:
`{"lines": [{"shot": "hook", "text": "..."}, ...]}`.

**Model.** `voice.py` uses `eleven_multilingual_v2` by default: ElevenLabs calls it the most stable on long-form
speech, and it covers Hindi and English. `eleven_v4` is newer, covers 90+ languages including Hindi, and is also
listed for quality; try it with `--model eleven_v4` ([models page](https://elevenlabs.io/docs/models)). Not tested
for this file: which one sounds better in Hindi or Hinglish. Listen to both on your script.
The timing endpoint is `POST /v1/text-to-speech/{voice_id}/with-timestamps`; it returns the audio and the start and
end time of every character ([API reference](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps)).

**Picking a voice.**
- Hindi or Hinglish: `--list-voices --lang hi` lists voices that ElevenLabs marks as verified for Hindi. Prefer an
  Indian-accent voice for Hinglish; an English voice reading Hindi words sounds foreign.
- English: any voice; for an Indian audience an Indian-English accent often sounds closer to home. Test two or three.
- Keep one voice for the whole channel. It becomes part of the brand.

**Hinglish: Roman or Devanagari?** The ElevenLabs docs do not say which works better for mixed Hindi and English.
**Test both** on one line: Roman ("Yeh sirf 10 rupaye ka tha") and Devanagari ("यह सिर्फ़ 10 रुपये का था"), and keep
English words in English letters. Write numbers as you want them said. If a word comes out wrong, re-spell it or
split the sentence. `voice.py` sends the text exactly as written.

**Cost, in plain numbers** ([pricing page](https://elevenlabs.io/pricing), read 2 Dec 2026). About 1 credit per
character on standard models, so about 1,000 characters is about 1 minute of speech.

| Plan | Price a month | Credits a month | Rough minutes | Enough for |
| --- | --- | --- | --- | --- |
| Free | $0 | 10,000 | about 10 | tests only (see licence) |
| Starter | $6 ($1 the first month) | 30,000 | about 30 | about 60 Shorts of 30 s |
| Creator | $22 ($11 the first month) | 121,000 | about 121 | daily posting with retakes |

A 30-second Short is about 75 words, about 450 characters, so about 450 credits per take. Retakes cost credits too.

**Licence (read this before you post).** The ElevenLabs help centre says: "The free plan does not include a commercial
license and cannot be used for any commercial purpose", and on a free plan you must credit ElevenLabs by putting
"elevenlabs.io" or "11.ai" in the title of the content. "All paid plans include a commercial license", and content
made outside a paid subscription "cannot be used commercially" even if you upgrade later
([help centre](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform)).
So: **for a monetised channel, or one you plan to monetise, make every voice you post on a paid plan (Starter or
higher).** Free-plan voices are for testing.

**AI-voice disclosure.** See section 4. A cartoon narrated by a stock AI voice is not a realistic fake of a real
person, but YouTube's page does not name stock AI narrators. If unsure, tick the AI disclosure; YouTube says it does
not limit reach or earnings. Never clone a real person's voice without their written permission.

**Free fallbacks (they sound worse).**
- `--engine say` uses the voices built into macOS. Free and offline, but robotic, and the licence is reported as
  personal, non-commercial use only (section 2). Good for a draft to time the film; replace before posting.
- `--dry-run` (or `--engine none`) makes a silent track and estimated word times (`--wps 2.6` words per second),
  so the whole film, captions included, can be built and checked before any voice exists. When the real voice is
  made, run `voice.py` again: the film follows the new times by itself.
- Your own voice (section 1): record it, then get word times as in section 6, step 3, and write them in the same
  `voice.json` shape (`lines` with `start`, `end`, `words`), or use `--dry-run` times and nudge them by hand.

---

## 1. Own voice or AI voice

| | Your own voice | AI voice (text-to-speech) |
| --- | --- | --- |
| Cost | Free | Free to a few dollars a month |
| Licence risk | None. It is yours. | Depends on the tool and the plan. See section 2. |
| Sounds like | You. Nobody else has it. | The same voices are used by many channels. |
| Speed of work | Slower. You re-record mistakes. | Fast. Change one word and render again. |
| Hindi / Hinglish | Natural, with real code-switching. | Mixed. Hosted Indian-language tools do best. |
| Platform rules | Clearly "original". | Allowed, but mass-produced AI content is not paid. See section 4. |
| Good for | A page you plan to keep for years. | Testing ideas quickly, or if you cannot record. |

A fair starting plan: record your own voice for the first ten videos. If recording is what stops you from posting, switch to a properly licensed AI voice and keep writing the scripts yourself.

**Recording your own voice with no equipment.**
- Use your phone's voice recorder, 15–20 cm from your mouth, a little to the side.
- Record inside a cupboard of clothes or under a blanket. Soft things stop echo.
- Stand up. Smile slightly on the first line. Record each line three times and keep the best.
- Leave half a second of silence between lines. It makes cutting easy.
- Never clone or imitate a real person's voice.

---

## 2. Text-to-speech tools and what their licences allow

"Free" never proves you may earn money with the audio. A tool has up to three separate permissions: the service's terms, the model's licence, and the licence of the single voice you pick.

**Primary** means we read the tool's own page. **Secondary** means we read someone else's summary of it. Treat every secondary line as "check the licence".

| Tool | Cost | Monetised videos? | Source and trust |
| --- | --- | --- | --- |
| **ElevenLabs, Free plan** | $0, 10,000 credits a month (about 10 minutes) | **No commercial licence.** The help centre says the free plan "cannot be used for any commercial purpose" and needs "elevenlabs.io" or "11.ai" in the title of the content. | [ElevenLabs help centre](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform), primary. |
| **ElevenLabs, Starter** | $6 a month ($5 if paid yearly), 30,000 credits (about 30 minutes) | The pricing page lists a commercial licence on this plan. | [Pricing page](https://elevenlabs.io/pricing), primary. |
| **Sarvam AI (Bulbul v3)** | ₹100 free credits for verified users, then ₹3 per 1,000 characters | **Yes, per its own docs**, including audio made with the free credits. Rights to audio you already exported stay with you. | [Sarvam commercial licensing docs](https://docs.sarvam.ai/api/getting-started/commercial-licensing), primary. |
| **Google Cloud Text-to-Speech** | A monthly free allowance per voice type (reported as 1 million characters for Neural2 and 4 million for Standard). Needs a billing account. Use above the allowance is charged. | Reported as allowed in media such as video, under Google Cloud's terms. | [FreeInsteadOf](https://freeinsteadof.com/blog/free-text-to-speech) (22 Oct 2026) and [Oakgen](https://oakgen.ai/blog/free-text-to-speech-commercial-use), secondary. Check Google's pricing and terms pages. |
| **Microsoft Azure AI Speech, free tier** | Reported as 0.5 million neural characters a month | Reported as allowed. | [One guide](https://ai.techwaveacademy.com/guide/audio.html) (June 2026), secondary, **one source**. Check Microsoft's pages. |
| **Kokoro-82M** (runs on your computer) | Free. No limit. | Model card says Apache-2.0, which allows commercial use. | [Voice list on the model's own page](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md), primary for the voices. Licence as reported by [HuiaHub](https://huiahub.com/blog/open-source-text-to-speech-models) (4 Oct 2026), secondary. Read the licence file. |
| **Piper** (runs on your computer) | Free | **Check each voice.** The current engine is GPL-3.0 (the older, archived one was MIT). Each voice has its own licence, and some are restrictive. | [HuiaHub](https://huiahub.com/blog/open-source-text-to-speech-models), secondary. |
| **edge-tts** (the voices behind a browser's read-aloud) | Free, no sign-up | **Do not rely on it.** It is an unofficial route to an undocumented service, with no licence for you. It broke for older versions in October 2026. | [FreeAPIHub](https://freeapihub.com/blog/best-free-text-to-speech-apis), secondary. |
| **macOS "say" and other system voices** | Free | **Reported as personal, non-commercial use only** in the operating system's licence. | [Forum thread quoting the licence](https://discussions.apple.com/thread/252776923), secondary, read as a summary. Read your system's licence. |
| **Coqui XTTS-v2** | Free | **No.** Reported as a non-commercial model licence that also covers the audio. | [HuiaHub](https://huiahub.com/blog/open-source-text-to-speech-models), secondary. |

What a Short costs in characters: a 110-word script is roughly 600 to 700 characters. That is about ₹2 of Bulbul v3 at the listed rate, or a small part of any free allowance above (our arithmetic).

**Keep proof.** Save a screenshot of the plan and the licence page on the day you make the audio, with the voice name. If a claim or a review ever comes, you can show it.

---

## 3. Hindi and Hinglish voices

| Option | What to know | Source |
| --- | --- | --- |
| **Your own voice** | The only option that handles real Hinglish (switching mid-sentence) with no effort. | n/a |
| **Sarvam AI Bulbul v3** | Built for Indian languages. Clear commercial terms. Low cost. | [Sarvam docs](https://docs.sarvam.ai/api/getting-started/commercial-licensing), primary. Voice quality not tested for this file. |
| **Google Cloud / Azure Hindi voices** | Both have `hi-IN` voices. One 2026 guide says the hosted services handle code-switched text better than most open models. | [One guide](https://ai.techwaveacademy.com/guide/audio.html), secondary, one source. |
| **Kokoro-82M** | Four Hindi voices (2 female, 2 male). The model's own page grades all four **C** and says non-English support may be "absent or thin". Fine for a test, weak for a channel voice. | [Kokoro voice list](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md), primary. |
| **ElevenLabs** | `eleven_multilingual_v2`, `eleven_v3` and `eleven_v4` all list Hindi. Word timings come with the voice (see the recommended set-up above). Commercial use needs a paid plan. | [Models page](https://elevenlabs.io/docs/models), primary. Hindi quality not tested for this file. |

Tips for Hinglish with an AI voice:

- Write Hindi words in **Devanagari** if the tool reads Roman Hindi with an English accent. Test one line both ways.
- Write numbers as words the way you want them said ("solah sau saal", not "1,600").
- Keep English words that Hindi speakers really use (phone, train, science). Do not translate them.
- Listen to every line. AI voices often stress the wrong word in a Hindi sentence. Fix it by adding a comma or splitting the line.

---

## 4. What the platforms say about AI voices

**YouTube, disclosure.** You must tell YouTube when realistic content is altered or synthetic, for example making a real person appear to say something they did not. Clearly unrealistic content, such as animation, does not need the label. The page lists "cloning one's own voice" for voice-overs as not needing disclosure. **It does not say anything specific about a stock AI narrator voice.** If unsure, set "AI use" to Yes: YouTube says disclosing does not limit a video's audience or its earnings. ([YouTube Help](https://support.google.com/youtube/answer/14328491))

**YouTube, monetisation.** Automated tools are allowed if the final video shows your own creative vision. Mass-produced content made from generic templates is not paid. AI personas that present as human experts on health, legal, money or political advice are not eligible. ([YouTube Help](https://support.google.com/youtube/answer/1311392))

**Instagram.** Its head said in October 2026 that Instagram does not cut the reach of AI content only for being AI, and that such content should be labelled (reported by [ZoomSphere](https://www.zoomsphere.com/blog/instagram-algorithm-2026-what-actually-gets-reach) and [The Verge](https://www.theverge.com/ai-artificial-intelligence/1021644/adam-mosseri-instagram-ai-negativity), 28 Oct 2026; secondary).

**Plain rules for this skill.**
- An AI voice reading **your** script over **your** animation is a tool. An AI voice reading a copied script over template pictures is what the policies are aimed at.
- Never use a voice that copies a real person.
- Never let a narrator claim to be a doctor, lawyer or expert.

---

## 5. Speaking pace

| Pace | Words per second | Use for | Source |
| --- | --- | --- | --- |
| Calm | 2.5 | Explainers, true stories, anything with numbers | 180 words ≈ 1 minute 12 seconds of text-to-speech ([Kreelux](https://kreelux.com/resources/roblox-story-shorts-claude-blender)); our own count of one stick-figure reel |
| Brisk | 3.0 to 3.8 | Story Shorts | 150–190 words in 50–60 seconds ([PolyVid](https://polyvid.space/faceless-animated-youtube-channel)) |
| Very fast | about 4.9 | Comedy with a sped-up voice | About 217 words in 44 seconds ([Kreelux](https://kreelux.com/resources/roblox-story-shorts-claude-blender)) |

- **Start at 2.5.** A beginner's script is usually too long, and speed hides bad writing only for a while.
- The comedy channels' fast, high voice is made by speeding up a normal recording. One guide's recipe is 1.5 times speed and +45% pitch ([Kreelux](https://kreelux.com/resources/roblox-story-shorts-claude-blender)). It suits fiction. It makes facts hard to follow.
- **Fast speech can block auto-dubbing.** YouTube lists "speech that is too fast" as one reason a video cannot be dubbed automatically ([YouTube Help](https://support.google.com/youtube/answer/15569972)).
- Hindi often needs more syllables for the same idea. Cut words. Do not speed up.

Quick maths: seconds = words ÷ pace. A 40-second Short at 2.5 words per second holds 100 words.

---

## 6. Timing shots to the voice

Make the voice **before** the animation. The words set the clock.

1. **Lock the script.** One sentence per line. Each line has a picture (see `references/story-formula.md`).
2. **Record or generate the voice** as one file. Leave natural gaps.
3. **Get word times.** With ElevenLabs, `scripts/voice.py` gets them with the voice (see the recommended set-up). For your own recording, a free speech-to-text tool that runs on your computer can give the start and end time of every word (one published pipeline uses faster-whisper for this: [Kreelux](https://kreelux.com/resources/roblox-story-shorts-claude-blender)). Save them as a small JSON file. If you cannot, mark each sentence's start by hand in any audio editor.
4. **Build the timeline from the sentences.** Each shot starts 2 to 4 frames **before** its sentence starts, so the picture leads the voice slightly.
5. **Set the film length from the audio.** `window.DUR` = voice length + a short held end pose. With `lib/timing.js`, `Timing.create(window.VOICE, { hold: 1.2 })` does this; use a shorter hold (about 0.4 s) when the end must loop straight back to the start (see `references/build-rules.md`).
6. **Hit the key word.** The reveal picture lands on the exact word that names it. Pops, zooms and number changes land on words too.
7. **Put the same times in the sound cues.** The kit's `tools/score.js` reads cue times from `cues.json`. Keep picture times and cue times in one place so they never drift.
8. **Check with the sound off, then with the picture off.** Each should still make sense.

Working rules, not measured facts:
- Hold the hook shot at least 1.5 seconds, even if the line is short. The eye needs time.
- Give the reveal shot half a second of stillness after the word.
- Do not cut in the middle of a word.

---

## 7. Captions

Many people watch with the sound off. Captions also help when the voice is fast or accented.

What the format guides agree on:
- **One or two words at a time, synced to the voice** ([PolyVid](https://polyvid.space/faceless-animated-youtube-channel); [FacelessHype](https://facelesshype.com/blog/how-to-make-stickman-videos)). Vendor advice, not a measurement.
- One guide uses white, bold, all-capital, one-word captions that never cover a face ([Kreelux](https://kreelux.com/resources/roblox-story-shorts-claude-blender)).
- The stick-figure reel we counted used one-word captions in the centre of the frame (one video).

Rules for this skill:
- **Position follows `references/build-rules.md`**, not another channel's habit. Readable text stays inside the safe area. The top and bottom of the frame are covered by the app.
- **Large and few.** One or two words at a time in a voiced film. Thick letters with an outline or a soft shadow so they read on any background.
- **The exception: a captioned silent fact** (shape H in `references/story-formula.md`). There the captions carry the whole fact: about 6–8 words per caption, two lines at most, each on screen for words × 0.4 s and at least 1.5 s, about 25–40 words in all. Sizes are in section 7.1.
- **Never over a face or the key object.**
- **Highlight the one word that matters** in a second colour: the number, the name, the twist.
- **Draw captions in code**, at the word times from section 6. Do not rely on a platform's auto-captions for the main text.
- **One script only.** Do not mix Devanagari and Roman letters in the same caption style.
- **Think about dubbing.** Burned-in captions do not change when the audio language changes. If you plan to add other languages, keep burned-in words to numbers, names and two-word labels (`references/topics.md` section 7.2).

### 7.1 Caption size and position on a 1080x1920 frame

These numbers keep captions inside the safe box in `references/build-rules.md` section 3: all action and all readable text inside **x 90–990, y 450–1450**. The app hides about y < 250 and y > 1480, and puts buttons on the right edge.

The sizes are working rules for this skill, worked out from the frame size. They are not measured from other channels.

| Item | Rule |
| --- | --- |
| Box width | 900 px (x 90–990). Keep the text itself to about 820 px, so the outline or panel also fits. |
| Font | A bold sans-serif (a system font, drawn in code). |
| Size, one or two words (voiced films) | 96–140 px. |
| Size, 6–8 words (shape H) | 64–80 px, **two lines at most**. |
| Characters per line | About 14–18 at 72 px; up to about 20–22 at 64 px. Rule of thumb: a bold sans letter averages a little over half the font size in width (about 40 px at 72 px), so 18 characters is about 720–780 px. Measure each line with `ctx.measureText` and break it before it passes 820 px. |
| Which size | Plain English words average about 5 to 6 characters with the space. Two lines of 14–18 characters hold about 5 or 6 words, so use 72–80 px for captions of up to 6 words. For 7–8 words, or long words, drop to 64 px. If it still needs a third line, cut words. |
| Line height | 1.15 × the font size (72 px → about 83 px per line; two lines → about 166 px). |
| Contrast | White or light text with a dark outline (about 6–8 px at 72 px) or a dark panel behind it (about 80% opacity, 24 px padding). The text must read on every background it crosses. |
| Position, lower | Block centre at about y 1250–1330. A two-line block with a panel is about 215–235 px tall, so a centre above about 1330 keeps its bottom edge at or above y 1450. Do not put the centre lower, even though y 1400 looks free on a computer screen. |
| Position, upper | Block in the upper action area, about y 450–700 (top edge at or below y 450). Use it when the key object sits low in the frame. |
| Never | Above y 450 or below y 1450 for any part of the block. Never over a face or the key object. Never right of x 990. |

Check every caption on the safe-area guide (`film.html?guides=1`, see `references/build-rules.md`) and on a phone before you export.

---

## 8. Music and sound effects

### 8.1 The safe order of choices

1. **Sound you made in code.** The kit's `tools/score.js` builds a sound track from a cue list: room tone, pads, simple tunes, steps, whooshes, pops, thuds, chimes. No samples and no outside music are used, so there is nothing for anyone to claim. It is the same file on every platform. This is the default for this skill.
2. **Sound you recorded yourself.** A tap, a door, your own humming. Also yours.
3. **YouTube Audio Library**, for YouTube uploads. See 8.2.
4. **Music with a written licence you can show**, for the platform you post to.
5. **Popular songs.** Avoid them. See 8.3.

### 8.2 YouTube Audio Library

- It is in YouTube Studio. YouTube calls its music and sound effects "copyright-safe". Partner Programme channels can monetise videos that use them, and the tracks will not be claimed by Content ID. ([YouTube Help](https://support.google.com/youtube/answer/3376882))
- Some tracks carry a Creative Commons licence and **need a credit in the description**. Others are marked "Attribution not required". (Same page.)
- **The page says nothing about using these tracks outside YouTube.** Do not assume a library track is cleared for Instagram. If you post one file to both platforms, use your own sound.
- YouTube also says it is not responsible for "royalty-free" music from other channels or libraries. (Same page.)

### 8.3 Why to avoid popular music

- **Money.** In Shorts revenue sharing, a Short with one music track sends half of its revenue to cover music. With two tracks, two thirds. ([YouTube Help](https://support.google.com/youtube/answer/12504220). The page also says your own share of the creator pool is still worked out from all your engaged views, so the effect on one creator is indirect.)
- **Blocking.** A Short longer than one minute with an active copyright claim is blocked worldwide ([YouTube Help](https://support.google.com/youtube/answer/15424877)).
- **Dubbing.** Videos with a copyright claim cannot be auto-dubbed ([YouTube Help](https://support.google.com/youtube/answer/15569972)).
- **Two platforms.** A song licensed inside one app's library is not licensed in the other.
- A song changed only in pitch or speed is listed by YouTube as reused content that is not paid ([YouTube Help](https://support.google.com/youtube/answer/1311392)).

On Instagram, the help page on Reels says reels with music from Instagram's library or original audio are among those it may recommend ([Instagram Help](https://help.instagram.com/1525585517644948)). Original audio that you made counts.

### 8.4 AI music generators

YouTube lists AI-generated music among the things a creator should disclose ([YouTube Help](https://support.google.com/youtube/answer/14328491)). Sound written as code in the kit is not a generated song from an AI music tool. If you do use an AI music tool, disclose it and read that tool's licence for commercial use.

### 8.5 Sound design that helps the story

- **A bed.** Quiet room tone, wind or a soft pad under the whole film. Silence between words sounds broken.
- **One sound per visible action.** A step, a pop when a thing appears, a thud when it lands, a whoosh on a fast move. One top comedy format puts a whoosh on every cut and a "boing" on every use of the power ([Kreelux](https://kreelux.com/resources/roblox-story-shorts-claude-blender)).
- **A special sound for the reveal.** A chime, a drop to silence, or a low thud. Use it once.
- **Music under the voice, never over it.** If you cannot understand every word on a phone speaker, the music is too loud.
- **End the sound so it loops.** The last half second should sit close to the first half second in tone and level.

---

## 9. Loudness

- **Target: about −14 LUFS integrated, true peak under −1 dB.** This is the build rule for this skill (`references/build-rules.md`), and the kit's render tool normalises to it.
- YouTube does not publish an official loudness standard. Audio engineers who track its "stats for nerds" panel report that it turns loud videos **down** towards about −14 LUFS and does **not** turn quiet ones up ([Production Advice](https://productionadvice.co.uk/stats-for-nerds/); [Sweetwater](https://www.sweetwater.com/insync/how-to-master-audio-for-youtube/) suggests −13 to −15 LUFS; both secondary, read as summaries). So a quiet export stays quiet.
- One Shorts guide for story animation also mixes the voice at −14 LUFS ([Kreelux](https://kreelux.com/resources/roblox-story-shorts-claude-blender)).
- Instagram publishes no loudness target that we could find. Use the same file.

If you need to do it by hand with ffmpeg:

```bash
# measure
ffmpeg -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=summary -f null -
# apply
ffmpeg -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 mix_14.wav
```

Mix order: voice first, at full level. Then sound effects so each is heard but none makes you jump. Then the music bed, low enough that you forget it is there. Then normalise the whole mix. Listen once on a phone speaker and once on earphones.

---

## 10. The no-voice option

A film with no narrator is a real choice, not a shortcut.

- **It works in every language** with no dubbing.
- **It has evidence behind it.** 35% of 943 viral Shorts had no speech in the first 3 seconds ([ViralMint](https://viralmint.net/blog/viral-hooks-data-study/)). Shorts of 10 seconds or less had the highest breakout rate in a sample of 48,804 ([Returbe](https://returbe.com/blog/how-long-should-a-youtube-short-be)).
- **It has no voice licence to worry about.**

Where it fits: the silent ten-second gag, "numbers made visible", size comparisons, simple how-it-works loops, and maps. See shape F (silent gag) and shape H (captioned silent fact) in `references/story-formula.md`.

What it needs instead:
- A picture that explains itself in the first frame.
- For the silent gag (shape F) only: two to six on-screen words in total, or none. A captioned silent fact (shape H) is different: its captions carry the fact, about 25–40 words in all. Follow shape H in `references/story-formula.md` and the sizes in section 7.1.
- Stronger sound design. Every action gets a sound. The reveal gets silence, then one sound.
- A clean loop.

Two limits. YouTube cannot auto-dub a video with no speech, which does not matter because there is nothing to dub ([YouTube Help](https://support.google.com/youtube/answer/15569972)). And a facts page made only of text on a background is close to what YouTube calls a slideshow: keep real animation on screen ([YouTube Help](https://support.google.com/youtube/answer/1311392)).

---

## 11. Other languages on YouTube

YouTube has two different tools. `references/topics.md` section 7.2 has the numbers on reach. This section is the how-to.

### 11.1 Automatic dubbing

- **What it is.** YouTube makes translated voice tracks for your video. Viewers see "auto-dubbed" in the description. ([YouTube Help](https://support.google.com/youtube/answer/15569972))
- **Who has it.** The help page says it is on by default for eligible creators. A YouTube blog post says it is available to everyone, in 27 languages ([YouTube blog](https://blog.youtube/news-and-events/youtube-auto-dubbing-expressive-speech/), 4 Feb 2026).
- **Languages.** The help page lists 20 languages that an English video can be dubbed into, including Hindi, Bengali, Tamil, Telugu, Malayalam, Punjabi, Indonesian, Spanish and Portuguese. Many other source languages are mostly dubbed into English only. **Check the list for your source language**, especially if you record in Hindi.
- **Turn it on or off.** In the YouTube Studio app: profile picture → Settings → under Content, **Automatic dubbing**. If you want to check dubs before they go live, choose **Publish manually**. On a computer, the help page describes an **Enable** button under Advanced settings if it is off.
- **Review or remove a dub** (computer only): Content → pick the video → **Languages** → the menu in the Audio column → Review, Publish, Unpublish or Delete. A deleted dub cannot be restored.
- **When it will not work.** No speech or very little speech, speech that is too fast, a language it cannot detect, or a copyright claim on the video.
- **Limits.** You cannot edit an automatic dub. Names, idioms and jargon are often wrong. Listen to at least the Hindi and one other dub before you trust it.
- **Shorts.** The help page does not say whether auto-dubbing covers Shorts. Not verified here. Check your own Short's Languages page.

### 11.2 Multi-language audio (your own tracks)

- **What it is.** You upload extra audio tracks that you made, to the same video or Short. Viewers switch language in the player. It does not make the dubs for you. ([YouTube Help](https://support.google.com/youtube/answer/13338784))
- **Who has it.** Channels with access to "Advanced features".
- **How.** YouTube Studio on a computer → **Languages** → pick the video → **Add Language** → next to "Dub", **Add** → **Select file** → **Publish**.
- **File.** Audio only, about the same length as the video. If an automatic dub already exists for that language, delete it first.
- **Shorts.** The help page says it applies to a single video or Short.
- **Titles.** Translate the title and description too. The page says this helps viewers find the video when they search in their language.

### 11.3 Which to use

- **Start with nothing extra** for your first ten videos. Get the film right in one language.
- **Then try auto-dubbing** with manual publishing, and listen before you publish.
- **Make your own track** for the one or two languages that bring real views. One fast-growing channel runs eight audio tracks ([BlewUp case study](https://blewup.co/cases/greenbrorants)); the report does not say how they were made.
- Films with little or no speech need none of this. That is one more reason to let the picture carry the story.

Instagram: we found no verified equivalent for Reels. Treat a Reel as one language per upload.

---

## 12. Checklist before export

- [ ] The voice is yours, or you have a screenshot of the plan and licence that allows commercial use.
- [ ] No real person's voice is copied.
- [ ] Words ÷ pace matches the film length.
- [ ] The first word starts in the first half second (or the opening is silent on purpose).
- [ ] Every shot starts on, or just before, its sentence.
- [ ] The reveal picture lands on the reveal word.
- [ ] Captions are one or two words (voiced film) or at most 6–8 words in two lines (shape H), inside x 90–990 and y 450–1450, never over a face.
- [ ] All music and effects are code-made, self-recorded, or licensed for the platform you post on.
- [ ] Every word is clear on a phone speaker.
- [ ] Loudness is about −14 LUFS, true peak under −1 dB.
- [ ] The last half second of sound flows into the first.
- [ ] The film still makes sense with the sound off.
