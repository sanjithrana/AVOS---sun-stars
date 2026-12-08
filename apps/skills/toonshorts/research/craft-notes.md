# Craft and honesty: raw research notes (research part B)

All pages were read on **2 December 2026** unless a line says otherwise.
These are working notes for `references/story-formula.md`, `hooks.md`, `voice-and-sound.md`, `posting.md` and `money-and-rules.md`.
Part A's notes are in `research/topics-notes.md`. Numbers already verified there are reused, not re-read, unless listed below.

Trust labels:

- **primary** = the platform's or tool's own page.
- **vendor** = a company that sells a video, analytics or creator tool. It has a reason to make the format look good.
- **secondary** = someone else's report of a primary page or statement.
- **one source** = only one page says it.
- **summary** = read through a search tool's summary or extract, not the full page.

How pages were read: most were fetched and summarised by a tool, so wording in these notes is paraphrase unless in quotation marks. Where the tool returned the page text itself, that is noted as "full text".

---

## 1. Story structure and pacing

### 1.1 Kreelux: breakdown of one story channel (vendor, full text)

- URL: https://kreelux.com/resources/roblox-story-shorts-claude-blender . Published 21 Nov 2026.
- Headline claims: the channel started July 2026; "1.6M subscribers, 1.31B views in the last 28 days"; estimated $85K–$252K a month (their estimate, method not given).
- Formula, from the channel's 15 most-viewed Shorts (14M–42M views each): 7 beats = title as the first line; a proof gag; an escalation ladder of 3–5 situations; a deadpan roast; one huge set-piece; a twist where someone ordinary flips everything; a one-line button. "About 44 seconds, 217 words, a new shot every 1.2 seconds."
- 217 / 44 = 4.93 words per second (our arithmetic).
- Script prompt on the page: about 180 words; first line is the title and states the power in under 2 seconds; 6 or 7 familiar people; each gets 4 beats (setup, power, payoff, reaction); one where the power fails; end on a question; kid-safe.
- Voice step: a named commercial text-to-speech voice; about 180 words gives about 1:12 (= 2.5 words per second, our arithmetic); then 1.5x speed and +45% pitch gives 0:48 (= 3.75 words per second).
- Word timings: faster-whisper, word-level timestamps, saved to JSON; cuts and face changes land on words.
- Finishing: one-word captions, white, bold, all caps, 13–15% from the top, never over a face; a whoosh on every cut; a "boing" on every use of the power; voice at −14 LUFS.
- Tool cost table says the $6 a month text-to-speech plan is "cheapest plan with a commercial licence".
- Staging rules: whoever the voice talks about is on screen; every face visible; nothing passes through anything.
- Limits: one vendor's reading of one channel. The full formula file was a download we did not open.

### 1.2 BlewUp: GreenBroRants case (vendor; visible part only)

- URL: https://blewup.co/cases/greenbrorants . Report v2, data as of 24 Nov 2026, sample 169 videos, "Verified by creator".
- Visible facts: solo creator; first upload 4 May 2026; five months of facts, rants and skits "went nowhere"; switch on 13 Oct 2026 to rule-world stories; 1M subscribers by 30 Oct (17 days); 1.23M on 6 Nov; 1.5M on 24 Nov. Median of first 114 rule-world videos about 7.1M; median of 65 videos after 6 Nov about 2.9M (about 40%). Length 1–2.5 minutes. One a day while testing, five a day after. Eight audio tracks. Shorts ad revenue only; "barely monetized". "Rule world now holds 96% of the channel's views."
- Stop rule as written in the summary: "one a day, switch if the first ten do not beat the old median several times over."
- Formula as written: ideas from "in this world, doing a small thing costs you something magical"; first person; a rescue that only works because of the cost.
- "The jump did not come from better animation."
- **Paywalled, not read:** sections 02–05 and "Three steps". So NOT known from this page: subscriber count before the switch; the three failed formats' medians; any earnings estimate; step-by-step beats.

### 1.3 PolyVid (vendor, full text)

- URL: https://polyvid.space/faceless-animated-youtube-channel . Updated 29 Nov 2026.
- Format: 50–60 seconds, about 150–190 spoken words (2.5–3.8 words per second, our arithmetic); first line names the strange thing; one visual idea per line; camera always moving, new framing every 2 seconds or so, moves instead of hard cuts; captions one or two words at a time; twist or payoff ending.
- Plan: at least 3 Shorts a week for 3 months; 90-day plan gives about 36 Shorts.
- Channel table (anonymous): see `research/topics-notes.md` 1.6.
- Mistakes list: new style every video; slow first line; still frames ("feels like a slideshow"); quitting at video 15; copying a big channel's exact look.
- Says YPP needs 1,000 subscribers plus 4,000 hours or 10M Shorts views. Does not mention the 2027 change.

### 1.4 "Morrow Studio" stickman analysis: NOT FOUND

- Brief said: cuts about every 2.3 seconds, a "why" reveal near 75%.
- Two searches (one semantic, one keyword) found no such page. Nearest pages are vendor guides that say "cut every two to four seconds" with no measurement.
- Status: **unverified. Not used as a fact.** `story-formula.md` says so.

### 1.5 Our own count of one stick-figure reel (not published, one video)

- About 110 words, 11 sentences, one sentence = one shot of about 4 seconds (about 44 seconds, 2.5 words per second).
- Order: contradiction hook → show the world → put "you" inside → follow the clue → reveal → punchline. First frame = last scene (loops). Second person. One-word centre captions.
- Status: an example of a shape. Not evidence that the shape wins.

### 1.6 Returbe: length study (vendor, full text)

- URL: https://returbe.com/blog/how-long-should-a-youtube-short-be . Published 31 Oct 2026.
- Sample: 48,804 Shorts, published 90 to 3 days before, English channels with 1,000–200,000 subscribers; no livestreams or made-for-kids.
- Table (length: Shorts / median views / 3x+ outliers / 10x+ / over 100k / over 1M count):
  - 10 s or less: 5,622 / 29.7k / 18.0% / 6.4% / 19.6% / 263
  - 11–20 s: 10,502 / 28.9k / 16.6% / 6.8% / 22.8% / 696
  - 21–30 s: 8,115 / 25.0k / 16.6% / 6.4% / 23.8% / 586
  - 31–45 s: 8,152 / 10.4k / 12.4% / 4.1% / 18.2% / 383
  - 46–60 s: 5,689 / 6.1k / 11.3% / 4.7% / 15.8% / 284
  - 61–90 s: 5,796 / 4.5k / 10.7% / 3.7% / 13.6% / 185
  - 91–180 s: 4,928 / 6.9k / 15.1% / 5.8% / 19.2% / 282
- Says 11–30 s produced 1,282 of 2,679 million-view Shorts. Calls 31–90 s "the dead zone". Long Shorts that worked had a process, a transformation or a story with a payoff.
- Limit: observational. Niche mix differs by length (gags are short, stories are long), so length is not proven to be the cause.

### 1.7 Returbe: main study, title hooks (vendor)

- URL: https://returbe.com/blog/what-youtube-shorts-get-the-most-views . 6 Nov 2026. 85,140 Shorts. Overall median 26,200.
- Title hook table (Shorts / median views / share at 3x+): Versus 2,220 / 46,800 / 19.7%; Negativity 967 / 32,200 / 16.6%; Extreme 1,889 / 30,900 / 16.8%; Superlative 3,665 / 30,800 / 16.3%; Warning 605 / 29,800 / 16.1%; First person 3,157 / 29,000 / 14.8%; ALL CAPS word 20,118 / 27,300 / 15.8%; Number 15,444 / 19,400 / 15.2%; Question 10,225 / 18,200 / 13.7%; "New"/urgency 5,343 / 13,800 / 14.0%; List 1,479 / 11,400 / 12.8%; Money 1,116 / 10,800 / 13.7%; Authority 434 / 10,700 / 11.1%.
- Page says "versus" is the only clear winner and titles matter less on Shorts.
- Stated limits: classifier tags cover about 14% of Shorts for format; observational; hand-picked examples.

### 1.8 Virlo (vendor)

- URL: https://virlo.ai/data/youtube-shorts-algorithm . Updated 20 Nov 2026.
- Sample: 10,827 Shorts of 3 minutes or less, posted 13–31 Oct 2026; most recent Shorts in their library for each of 445 hours. Metric: views divided by median views of Shorts in the same subscriber band.
- By subscriber band (share / median views / 75th percentile / count): under 1K 52% / 1,312 / 1,787 / 5,631; 1K–10K 20.5% / 5,256 / 25,123 / 2,217; 10K–100K 17% / 16,819 / 62,698 / 1,840; 100K–1M 8.3% / 20,374 / 116,573 / 902; 1M+ 2.2% / 49,931 / 281,443 / 237.
- By format (views vs similar / median / count): clip compilation 1.88x / 8,952 / 328; green screen commentary 1.08x; activity demonstration 1.07x; native gameplay 1.01x; slideshow text 1.00x / 1,568 / 198; vlog 1.00x; **animation motion graphics 0.99x / 1,374 / 789**; dance 0.99x; product closeup 0.97x; talking head 0.95x / 1,444 / 1,027; screen recording 0.94x; outfit 0.93x; event footage 0.87x.
- By length: under 15 s 1.08x (2,869); 15–30 s 1.00x (3,262); 30–60 s 0.96x (2,797); 60–90 s 0.95x (1,082); 90 s–3 min 1.04x (817).
- By spoken hook type (views vs similar / median / count): shock statement 1.05x / 2,049 / 422; POV setup 1.04x / 148; relatable scenario 1.02x / 325; story tease 1.02x / 328; negation 1.01x / 178; comparison 0.99x / 133; question 0.98x / 874; bold claim 0.97x / 834; direct address 0.97x / 148; tutorial promise 0.96x / 620; statistic 0.92x / 111.
- Face on screen 0.99x vs no face 1.01x. Best posting window 12–15 UTC 1.05x; worst 21–24 UTC 0.98x.
- Stated limit: their library leans towards Shorts already getting views; correlation only. Labels by their AI.
- **Important for the promo claim:** this sample shows no view advantage for animation.

### 1.9 ViralMint: hooks study (vendor, method published)

- URL: https://viralmint.net/blog/viral-hooks-data-study/ . 25 Oct 2026.
- Sample: 943 viral Shorts from 20 niches (top of each niche's hashtag Shorts page on 25 Oct 2026), median 2.9M views. Opening = caption text spoken in the first 3 seconds (5 seconds for pattern matching).
- Pairs: 180 hit/typical pairs from the same channel; 102 where both open with English speech. Median hit = 70x its channel's usual.
- Hit vs typical: question 21% / 21%; "you" 36% / 39%; warning 16% / 17%; story start 8% / 10%; bold claim 14% / 10%; number 6% / 14%; POV/imagine/watch 14% / 24%; words in first 3 s 13 / 13 (median).
- 327 of 943 (35%) had no speech in the first 3 seconds. By niche: history 30%, science explained 28%, DIY 71%, language learning 8%.
- Among 616 that spoke: median first word at 0.1 s; 76% spoke within half a second. Median length of the viral Shorts 21 seconds.
- Stated limits: spoken words only; visuals not measured; English only for patterns; 102 pairs is small; one day's snapshot.

### 1.10 Ribeiro preprint (not peer reviewed)

- URL: https://doi.org/10.31235/osf.io/c2evy_v1 . 26 Oct 2026. Read as the abstract.
- 2,597 Shorts from 11 channels and three creators, including the author's own channel.
- On "promise" channels, a bigger share of early drop-off between 10–20% of runtime went with fewer views per day: one standard deviation ≈ 39% fewer (partial r = −0.28, N = 1,734; −0.17 with strictest controls). Drop-off at the very start was associated with more views; after 20% mostly unrelated. On "format" channels the link nearly disappeared (−0.05).
- Author's limits: much of the result comes from two channels; observational.

### 1.11 ShortLens: retention over 100% (vendor, method published)

- URL: https://shortlens.app/research/over-100-percent-retention . Published 29 Sep 2026; measured 15 and 25 Sep 2026.
- 737 Shorts across 24 channels: 264 (35.8%) above 100% average percentage viewed. Earlier base of 575: 223 (39%).
- Of the 575: above 100% were 200 of 325 under 20 s; 13 of 92 at 20–40 s; 6 of 53 at 40–60 s; 4 of 105 over a minute. Median length of a Short above 100%: 10 s. Median Short under 20 s read 109.7%.
- Band table, 325 Shorts under 20 s (band: Shorts / median views / reached 1,000 / reached 4,000): 0–70% 43 / 14 / 2.3% / 0.0%; 70–90% 51 / 127 / 25.5% / 0.0%; 90–100% 31 / 107 / 29.0% / 3.2%; 100–120% 70 / 1,090 / 54.3% / 2.9%; 120–150% 49 / 320 / 40.8% / 8.2%; 150–200% 29 / 59 / 27.6% / 6.9%; 200%+ 52 / 65 / 7.7% / 0.0%.
- Loopers vs non-loopers inside the same channel and length band: loopers higher in 2 of 5 groups.
- Their limits: very small channels (median 131 views for under-20 s); the 200%+ fall may be noise; distribution raises measured retention (confound).
- They do not have "viewed vs swiped away" data.

### 1.12 Aditya Vora: Indian channels (one source, method stated)

- URL: https://www.adityavora.in/short-form-video-statistics . Updated 26 Nov 2026; data read 10 Nov 2026.
- 869 public Shorts from 45 large Indian channels in seven niches (auto, comedy, education, finance, fitness, food, tech), published 13 Jul–27 Oct 2026.
- Length: median 61 s; 53% a minute or longer; 16% under 30 s.
- Views vs the channel's usual Short by length: under 15 s +10% (33 Shorts); 15–29 s −3%; 30–44 s −17%; 45–59 s +1%; 60–89 s 0%; 90 s+ +5%. On 28 channels with enough Shorts each side of a minute, a minute or more had a median 27% more views; 16 of 28 channels went that way.
- Title hooks vs channel's usual: story or case +18% (few hits); relatable POV +13%; question +3%; news tie-in 0%; list/how-to −1%; number or price −2%; warning or contrarian −15%; no hook (tags or label only) −18%.
- Self-reported Studio retention: one finance channel 85.1% across 1,313 Shorts; one channel 86% average over thirty Shorts in Aug 2025 (75% in Aug 2023); another 47% then 61%.
- Limits: big channels; no animation niche; one day's snapshot; author works with some channels (excluded from the 869).

### 1.13 Other pacing sources

- Hype Studio (vendor), https://hypestudio.ai/en/blog/most-watched-short-video-formats , 22 Nov 2026: winners share one question or promise at the start; something changes on screen with every sentence; reward saved for the end. One video per format. (From Part A notes.)
- FacelessHype (vendor), https://facelesshype.com/blog/how-to-make-stickman-videos , 14 Nov 2026: scene holds two to four seconds; a 45 second script is usually 8 to 12 short lines; captions one or two words. Advice, no data. Read as an extract.
- Stickman Director skill listing, https://www.skillsdirectory.com/skills/dsauce-stickman-director : budget about 2.4 words per second; an open voice model at speed 1.0 runs about 2.5 words per second; a visible change every 2–3 s. One source, an extract.
- Metricool (vendor), https://metricool.com/youtube-trends/ , 29 Jul 2026, 799,718 videos from 71,177 accounts: Shorts average view duration fell about 67% to roughly 16 seconds; per post, Shorts do best at 2 to 4 uploads a week; monthly totals rise with more uploads; channels posting about 5 Shorts a month averaged 8,789 views per long video vs 4,364 for none (35+ Shorts a month fell back); Shorts with hashtags about 10% fewer views and nearly 9% higher engagement, suggests 1–5 tags; over 61% of organic views from the Shorts feed; most Shorts go up 2–6 p.m.; accounts under 10,000 subscribers gained most. (The view-duration fall probably reflects the March 2025 change in view counting. That is our reading, not the page's.)
- HypeNest (vendor), https://hypenest.ai/blogs/why-are-viewers-watching-my-youtube-short-on-loop , 20 Nov 2026: one six-second Short, 71.0% stayed to watch, average view duration 0:09. Extract only.
- EchoEtch runtime finding: from Part A notes (0–20 s 31.8% passed 10K; 21–40 s 20.5%; 41–60 s 22.1%).

### 1.14 Facts used in the worked example scripts

Checked against Wikipedia page text on 2 Dec 2026 (downloaded through the public API and searched for the key words):

- Iron pillar of Delhi (https://en.wikipedia.org/wiki/Iron_pillar_of_Delhi): 7.21 m high; built under a king who reigned c. 375–415 CE; "passive protective film at the iron-rust interface"; three factors include "alternate wetting and drying"; high phosphorus content. The script's "sixteen hundred years" follows from the reign dates. Script does not name the king.
- Trap (plumbing) (https://en.wikipedia.org/wiki/Trap_%28plumbing%29): U-shaped pipe; retains water after use; the water makes a seal that prevents sewer gas from passing back into the building; evaporation of trap water must be considered where a fixture is rarely used.
- Elisha Otis (https://en.wikipedia.org/wiki/Elisha_Otis): invented in 1853 a safety device that stops the lift if the rope fails; public demonstration at the New York Crystal Palace in 1854; demand rose after; first passenger safety lift 1857. **The page text read does NOT include "stood on the platform and had the rope cut"**. Part A's idea line states it. The script says "the story goes" and the file tells the user to find a second source. "A hand's width" and the "empty order book" picture are ours and are flagged in the file.
- Paper folding: twelve-fold record from Part A's check of https://en.wikipedia.org/wiki/Britney_Gallivan (the API returned no text for that title today, so not re-read). Arithmetic: 0.1 mm × 2^10 = 102.4 mm; × 2^20 = 104.86 m; × 2^27 = 13.42 km; × 2^30 = 107.4 km; × 2^42 = 439,805 km.
- Kármán line (https://en.wikipedia.org/wiki/K%C3%A1rm%C3%A1n_line): 100 km as defined by the air sports federation.
- Lunar distance (https://en.wikipedia.org/wiki/Lunar_distance): about 384,400 km (page gives 384,399 km and a time-averaged 385,000.6 km).
- Mount Everest about 8.8 km: general knowledge, not re-read today.
- Hook examples in `hooks.md` reuse Part A's idea-bank lines and false-facts table. Not re-read.
- Word counts of the example scripts were counted by a script: A 116, B 149, C 85, D 113, E 126, G 133.

---

## 2. Voice, sound, languages

### 2.1 ElevenLabs pricing (primary)

- URL: https://elevenlabs.io/pricing .
- Free $0, 10k credits a month (about 10 minutes). Starter $6 a month ($5 billed yearly; $1 first month), 30k credits (about 30 minutes), lists "Commercial License" under "Everything in free, plus". Creator $22 a month, 121k credits. Pro $99, 600k.
- The pricing page does not state attribution or non-commercial terms for Free in so many words. Secondary pages (Oakgen 13 Aug 2026; FreeAPIHub Nov 2026; AskAIForIt 9 Nov 2026) say Free is non-commercial and needs attribution. **We did not read the terms of service.**

### 2.2 Sarvam AI (primary)

- URL: https://docs.sarvam.ai/api/getting-started/commercial-licensing .
- Exported audio may be used in sold products and commercial media when generated on your account with credits consumed, "including from the ₹100 free credits for verified users". No separate commercial tier. Bulbul v3 at ₹3 per 1,000 characters pay-as-you-go. Rights to already-exported output are kept after you stop. Voice-cloning needs consent.
- Voice quality for Hindi/Hinglish not tested by us.

### 2.3 Kokoro-82M (primary for voices)

- URL: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md (full text).
- Voices: American English 11F 9M; British English 4F 4M; Hindi 2F 2M (hf_alpha, hf_beta, hm_omega, hm_psi, each overall grade C, "MM minutes" of training data); also Japanese, Mandarin, Spanish, French, Italian, Brazilian Portuguese.
- Page: "Support for non-English languages may be absent or thin".
- Licence Apache-2.0: from secondary pages (HuiaHub 4 Oct 2026; Oakgen; FreeInsteadOf 22 Oct 2026). Model card itself not read today.

### 2.4 Other text-to-speech notes (all secondary)

- Google Cloud TTS: first 1M characters of Neural2 and first 4M of Standard free each month, billing account required (FreeInsteadOf, https://freeinsteadof.com/blog/free-text-to-speech , checked by them 22 Oct 2026). Output usable in media per Google docs (Oakgen, https://oakgen.ai/blog/free-text-to-speech-commercial-use , 13 Aug 2026). Google's own pages not read.
- Azure Speech free tier: 0.5M neural characters a month, Hindi voices, commercial use allowed (https://ai.techwaveacademy.com/guide/audio.html , "verified June 2026"). One source. Microsoft's pages not read.
- Piper: original repository MIT, archived October 2025; current engine GPL-3.0; each voice has its own licence in its model card (HuiaHub, https://huiahub.com/blog/open-source-text-to-speech-models ).
- edge-tts: unofficial, undocumented service; a token change in October 2026 broke versions 7.2.x and below; not for commercial products (FreeAPIHub, https://freeapihub.com/blog/best-free-text-to-speech-apis ).
- Coqui XTTS-v2: non-commercial model licence covering output (HuiaHub).
- macOS system voices: forum posts quote the operating-system licence as allowing use to create original content "for your personal, non-commercial use". Apple's licence text itself not read. Summary only.

### 2.5 Loudness

- No official YouTube page found. Secondary: Production Advice (https://productionadvice.co.uk/stats-for-nerds/) and Sweetwater (https://www.sweetwater.com/insync/how-to-master-audio-for-youtube/): YouTube turns loud audio down towards about −14 LUFS and does not turn quiet audio up; suggested target −13 to −15 LUFS. Read as summaries.
- Kreelux also uses −14 LUFS for voice.
- The kit's `tools/score.js` header says the render tool normalises to −14 LUFS; `references/build-rules.md` sets −14 LUFS, true peak under −1 dB.

### 2.6 YouTube: automatic dubbing (primary)

- URL: https://support.google.com/youtube/answer/15569972 .
- On by default for eligible creators; if off, enable in Advanced settings. Marked "auto-dubbed" in the description.
- Not eligible if: over 120 minutes; no speech, only music or very little speech; unsupported or undetectable language; speech too fast; a copyright claim.
- English can be dubbed into 20 languages: Arabic, Bengali, Dutch, French, German, Hebrew, Hindi, Indonesian, Italian, Japanese, Korean, Malayalam, Polish, Portuguese, Punjabi, Russian, Spanish, Tamil, Telugu, Ukrainian. Many other originals are mostly dubbed into English only.
- Studio app: profile picture → Settings → Content → Automatic dubbing → on/off; "Publish manually" to review first. Review, publish, unpublish, delete on a computer: Content → video → Languages → Audio column menu. Deleted dubs cannot be restored. Automatic dubs cannot be edited.
- **The page does not say whether Shorts are covered.**
- The "available to everyone, 27 languages, expressive speech in 8" figures are from the YouTube blog posts in Part A's notes.

### 2.7 YouTube: multi-language audio (primary)

- URL: https://support.google.com/youtube/answer/13338784 .
- Upload your own extra audio tracks to a single video or Short. Needs Advanced features. Does not create dubs. If an automatic dub exists for that language, delete it first.
- Steps: Studio (computer) → Languages → video → Add Language → next to "Dub", Add → Select file → Publish. File: audio only, about the same length as the video.
- Translated titles and descriptions help search in that language.

### 2.8 YouTube Audio Library (primary)

- URL: https://support.google.com/youtube/answer/3376882 .
- Royalty-free music and sound effects in YouTube Studio; described as copyright-safe; Partner Programme channels can monetise videos using them; not claimed by Content ID. Creative Commons tracks need a credit in the description; others marked "Attribution not required". YouTube is not responsible for other "royalty-free" libraries. **Says nothing about use outside YouTube.**

---

## 3. Posting

### 3.1 Instagram for Creators FAQ (primary, full text)

- URL: https://creators.instagram.com/faq?locale=en_US .
- Creators with the greatest net follower growth post, on average, 10 or more reels a month.
- Best time: when your audience is awake and most active.
- Tips: authentic (not clickbait) engagement; high resolution; "Make sure the first 3 seconds of your reel are engaging"; trending audio can affect distribution; relatable content; like or reply to comments within the first 7 days.
- Limits on distribution: content against Recommendation Guidelines (clickbait, engagement bait, contests or giveaways); third-party watermarks; unoriginal content; reels over 3 minutes are not recommended to unconnected audiences.
- Most important for distribution: engagement per viewer (watch time, sharing, following, liking, commenting, profile visits) and how likely the viewer is to watch and engage.
- Hashtags: relevant trending hashtags can help reach people interested in those topics; irrelevant ones can hurt.

### 3.2 Other Instagram pages

- Help Center, "What kind of reels you may see" (primary, extract): https://help.instagram.com/1525585517644948 . May recommend reels that are entertaining, inspire creation, have music from the Instagram library or original audio, are vertical. Seen less often: muted, blurry or low resolution; borders, logos or watermarks.
- About Instagram, Reels (primary, extract): https://about.instagram.com/features/reels . Record clips adding up to 20 minutes; "Reels over 3 minutes won't be recommended to new audiences."
- Instagram for Creators, 21 Jan 2025 (primary, extract): https://creators.instagram.com/blog/the-latest-with-instagram?locale=en_US . 3-minute reels announced (US first).
- Instagram for Creators, 26 Feb 2025 (primary, extract): https://creators.instagram.com/blog/helping-creators-of-all-sizes-break-through?locale=en_US . Reels ranking update fully launched; signals include watch time, retention, shares, likes, comments; audience matching.
- Original content guidelines (primary, extract): https://creators.instagram.com/original-content-guidelines/ . Original = wholly created by you or reflecting your perspective; includes content you designed; materially edited third-party content can count.
- Statements by Instagram's head (all secondary): top three signals watch time, likes, sends, with sends more important for unconnected reach (Jan 2025; via ZoomSphere https://www.zoomsphere.com/blog/instagram-algorithm-2026-what-actually-gets-reach , 26 Oct 2026); hashtags help search, not reach (May 2025); AI content not throttled, should be labelled (16 and 23 Oct 2026); trial reels fine to use often, but not the same reel repeatedly (16 and 30 Oct 2026); post as much as you can sustain (Social Media Today, 24 Sep 2026, https://www.socialmediatoday.com/news/instagram-chief-shares-algorithm-insights-and-posting-tips/831326/ ). The Verge, 28 Oct 2026: https://www.theverge.com/ai-artificial-intelligence/1021644/adam-mosseri-instagram-ai-negativity .
- Five-hashtag limit from 18–19 Dec 2025; trial reels from Dec 2024, open to public professional accounts with 200+ followers; views replaced impressions in April 2025; AI-generated profile label from 31 Aug 2026: all secondary (https://iimagined.ai/blog/instagram-algorithm-2026-complete-guide , https://www.virallized.com/how-does-the-instagram-algorithm-work ). Instagram's own announcements not read.
- Skip rate metric in Insights: secondary (ZoomSphere; https://www.pepperagency.com/blog/every-instagram-update-adam-mosseri-has-shared-in-2026---updated-october-2026 ).

### 3.3 YouTube pages

- Shorts upload tips (primary): https://support.google.com/youtube/answer/12921536 . Vertical, up to 3 minutes; choose a schedule you can keep; no number given. No tips on titles, hashtags or thumbnails on this page.
- Analytics (primary): https://support.google.com/youtube/answer/12220281 . Views count when a video starts to play. Engaged views = times viewers stayed past the initial seconds, excluding loops. "Stayed to watch" = percentage of times viewers continued past a Short's initial seconds. Path: Studio → Analytics → Content → Shorts.
- Hashtags (up to three shown by the title) and choosing a Shorts thumbnail frame in the app: search summaries of https://support.google.com/youtube/answer/6390658 and https://support.google.com/youtube/answer/10343433 . Not read in full.
- "Viewed vs swiped away": no official benchmark found. A search summary quoted creator blogs giving 70–79% as fair and 80%+ as strong, and one channel example at 26.6% viewed. Anecdotal; the blog URLs were not opened.
- No official statement on how many Shorts to post per day was found.

---

## 4. Money

### 4.1 YouTube Partner Programme (primary)

- Eligibility: https://support.google.com/youtube/answer/72851 . 1,000 subscribers with 4,000 qualified watch hours in the last 12 months, or 1,000 subscribers with 10 million qualified Shorts views in the last 90 days. Watch hours from the Shorts feed do not count. Monetisation may be turned off after 6 months with no uploads or posts. Other requirements: eligible country, follow policies, no active Community Guidelines strikes, 2-step verification, advanced features, one linked AdSense for YouTube account. Review about 1 month. Page notes updated terms from 1 Feb 2027, to be accepted by 31 Jan 2027.
- YouTube blog, 10 Aug 2026: https://blog.youtube/news-and-events/youtube-partner-program-updates-2027-new-opportunities-earn/ . From 1 Feb 2027 new creators need 8,000 qualified watch hours in 365 days or 20 million qualified Shorts views in 90 days for ads and Premium revenue sharing. Fan funding and shopping thresholds unchanged. Existing members not affected. From 1 Feb 2027, 10 million qualified Shorts views in the last 90 days needed to share Shorts ad and subscription revenue; below it, channels stay in the programme and Shorts sharing resumes automatically later. Premium Lite expansion; creators get 55% for long videos and 45% for Shorts from subscription pools. New milestone incentives for channels under the 10M line, details to come.
- Help page on the changes: https://support.google.com/youtube/answer/12843009 . Confirms the above. Fan funding level: 500 subscribers plus 3,000 qualified watch hours in the last year or 3M qualified Shorts views in 90 days. Activity requirement from 1 Feb 2027: any one of 1,000 qualified watch hours in 365 days, 1 million qualified Shorts views in 90 days, or 2 long videos or 5 Shorts uploaded every 90 days; an extended 90-day window to restore. Targeted Shorts ads: 45% share when an advertiser targets five or fewer channels.
- Shorts monetisation: https://support.google.com/youtube/answer/12504220 . Four steps (pool; Creator Pool by music use: no music all, one track half, two tracks one third; allocate by share of engaged views per country; creator keeps 45%). Example: 1M of 100M engaged views, $90,000 pool, $900 allocated, $405 earned. Not counted: non-original Shorts (unedited clips of films or TV, re-uploads, compilations with nothing added), artificial views, views of Shorts against advertiser-friendly guidelines.
- vidIQ's summary adds "3 public uploads in the last 90 days" for the 500-subscriber level (secondary).

### 4.2 Earnings estimates (all vendor)

- vidIQ: https://vidiq.com/blog/post/youtube-shorts-monetization/ . Updated 28 May 2026, reviewed 14 Aug 2026. $0.03–$0.10 per 1,000 Shorts views; most channels $0.03–$0.06; its own channel about $0.10; one Short 468,500 views earned $16.61; long videos $1–$30 per 1,000.
- AIR Media-Tech: https://air.io/en/monetization/what-rpm-can-you-expect-from-shorts-in-2026 . Updated 11 Nov 2026. Shorts per 1,000 views: US $0.328; UK $0.166; Brazil $0.045; Indonesia $0.012; India $0.008. "Thousands of channels", no count. 274-channel study: median $0.07–$0.20 in most niches, music $0.97–$1.48.
- Search summary of other 2026 blogs: India $0.003–$0.10; US $0.01–$0.33. Conflicting; not opened one by one.
- NicheLens: Shorts about 4% of the long-video ad rate (Part A notes; one source).
- Kreelux estimate for one story channel: $85K–$252K a month on 1.31B views in 28 days = $0.065–$0.19 per 1,000 (our arithmetic).

### 4.3 Instagram payments

- Bonuses (primary, extract): https://creators.instagram.com/bonuses?locale=en_US . Two invite-only bonuses being tested, limited time; reels bonus needs a minimum of 5 million views within the previous 3 consecutive calendar months; up to 150 pieces of content counted.
- Gifts (primary, extract): https://help.instagram.com/738469380549477 . $0.01 per star; professional account; 18+.
- Subscriptions (primary, extract): https://help.instagram.com/856296695055001 .
- Abondy (secondary), https://abondy.app/guides/instagram-monetization-countries , 22 Nov 2026: Gifts and Subscriptions in the same 49 countries, India included; Gifts 500 followers; Subscriptions 10,000 followers; reels bonus "only available in the US and South Korea"; invitees located in Japan, South Korea or the US.
- InfluTalk (secondary), https://influtalk.com/blog/how-to-monetize-instagram-in-india , 18 Nov 2026: same thresholds; accounts mainly posting child-focused content not eligible for Gifts; payouts around the 21st; minimum balance $25 outside the US.

---

## 5. Rules

### 5.1 YouTube channel monetisation policies (primary)

- URL: https://support.google.com/youtube/answer/1311392 .
- Update note: 15 July 2025, "repetitious content" renamed "inauthentic content", clarified to include repetitive or mass-produced content; reused content policy unchanged. (The page body still uses an older heading for the section, per the read.)
- Not allowed examples: repetitive content with low educational or narrative value; characters repeatedly in the same situation with the same outcome; image slideshows, templated storylines, scrolling text with little narrative; AI-generated content made with generic or unoriginal templates that looks mass-produced.
- Allowed examples: same intro and outro with different main content; series with recurring characters where each video has a distinct focus or storyline.
- "Unsatisfying or off-putting content": tools and templates allowed if the final product shows creative vision and value; using AI to visualise an original character or edit scripts allowed; stitching unrelated AI clips to shock, or realistic fake imagery of events, not allowed. (Section name as reported by the read and by iShook Daily's quotation; exact heading not checked by eye.)
- AI personas presenting as human experts on health, legal, financial or political advice: not eligible.
- Reused content: repurposing existing content without significant original commentary or substantive changes. Not allowed examples include compilations from other social sites, content uploaded many times by others, downloaded content without changes, content that only reads others' materials, songs changed only in pitch or speed. Applies even with the original creator's permission; separate from copyright.
- Kids and family quality principles: heavily promotional; encouraging negative behaviours; deceptively educational; hard to follow; sensational or misleading; strange use of children's characters. A channel focused on low-quality made-for-kids content may be suspended from the programme.
- **Anything newer than July 2025 on inauthentic content:** none found on the page's update list (latest entries: 15 Jul 2025 and 10 Mar 2025). The newer programme changes are the 2027 thresholds (section 4.1).

### 5.2 Other YouTube policies (primary)

- Altered or synthetic content: https://support.google.com/youtube/answer/14328491 . Disclose realistic AI-made or altered content (real person saying or doing something they did not; altered footage of a real event or place; realistic scene that did not occur; AI-generated music). No disclosure for clearly unrealistic content (examples include an AI-generated missile in a fully animated video), minor edits, AI help with outline, script, thumbnail, title; cloning one's own voice for voice-overs. Studio → Attributes → "AI use". Disclosing alone does not limit audience or monetisation. Consistent non-disclosure can mean a label applied by YouTube, removal, or suspension from the programme. YouTube may auto-label.
- Made for kids: https://support.google.com/youtube/answer/9528076 . Factors; no single factor decides; "animated content that appeals to everyone" is a general-audience example; under 13 in the US; wrong setting can have platform and legal consequences. **Disabled features not listed on this page.**
- Spam and deceptive practices: https://support.google.com/youtube/answer/2801973 . Misleading titles, thumbnails, descriptions; using automated tools or AI to "churn out" high volumes of similar content with minimal changes; scraped content. Removal, warning or strike; monetisation may be suspended.
- Misinformation: https://support.google.com/youtube/answer/10834785 . Manipulated, misattributed content with serious risk of egregious harm; disclosing AI does not exempt. Warning → strike → three strikes in 90 days may terminate.
- Medical misinformation: https://support.google.com/youtube/answer/13813322 . Prevention, treatment, denial; harmful substances as cures; discouraging approved cancer treatment.
- Harmful or dangerous content: https://support.google.com/youtube/answer/2801964 . Dangerous challenges; acts a viewer could imitate; educational context may be allowed or age-restricted; "Don't try this at home" is not sufficient context.
- Copyright: https://support.google.com/youtube/answer/2797466 . Ideas, facts and processes are not protected. (Characters not mentioned on this page.)
- Fair use: https://support.google.com/youtube/answer/9783148 . Four factors; courts decide; credit, disclaimers, "non-profit" or "entertainment" labels, or adding your own material are not automatic defences; Content ID cannot decide fair use.
- Trademark: https://support.google.com/youtube/answer/6154218 . Confusing use; videos may be blocked, channels suspended.
- Shorts length and the one-minute copyright-claim block: https://support.google.com/youtube/answer/15424877 (Part A notes).

### 5.3 onca

- TalkEsport, 28 Nov 2026 (read as a long extract through a search tool; a direct visit to the site returned an error): https://www.talkesport.com/streaming/onca-youtube-demonetised-every-channel-1-million-subscribers/ .
  - Studio's statement of 25 Nov: two older channels (named in the article) demonetised months ago for reused content; video appeals approved; uploads to them stopped; demonetised again months later for the same reason; then monetisation removed from its other channels, including the main one, under related-channel rules.
  - Studio's post of 28 Nov: offered to trade its Gold Play Button for a five-minute talk with a person; says it pays 15 animators; three weeks dealing with a chatbot.
  - Channel on 28 Nov: 1.01M subscribers, more than 1.58B views, 236 videos; studio says more than 400M monthly views.
  - TeamYouTube replied publicly on 25 Nov that it was sending a direct message.
  - Article's reading of YouTube's page: action may apply to all of a creator's existing, new and frequently featured channels; reviewers regularly re-check; appeal asks for an unlisted video under five minutes within 21 days; reply within 14 days; 90-day wait after rejection. (We did not check these sentences on YouTube's page.)
- Cut.Pro write-up (extract): https://cut.pro/en/blog/onca-says-youtube-demonetized-all-channels-2026 . Notes that as of 28 Nov evening it found no YouTube statement and no independent confirmation.
- Other pages repeating TalkEsport: The Course Times, iShook Daily, Wisevoter (28 Nov 2026). Two of them say the specific policy cited for the main channels "has not been stated".
- Trari tracker: https://trari.com/en/c/onca-yt/ . 2 Dec 2026: 1,020,000 subscribers, 1,578,457,382 views; video "YouTube DEMONETIZED Us at 1 Million Subscribers", 30 Nov 2026, 5:43, 28,249 views. Describes the channel as retelling real events with blocky game characters. Notes total views fell from 1,625,577,023 to 1,578,457,382 on 2 Dec (not explained).
- **We did not watch the 30 November video and did not read the studio's posts directly.** Reason for the action on the main channel: not verified. YouTube's side: unknown.

### 5.4 The block-character game's policy

- One search for a public policy on monetised videos using the game's characters found only pages about using other people's intellectual property inside the game and a licensing platform for in-game experiences. Nothing on videos. **Unverified either way.** The files advise drawing your own cast.

---

## 6. The promo reel's claims against the data

- "Animation Shorts get 9 times the views": 237,800 / 26,200 = 9.08 (Returbe). True as one vendor's ratio of medians. Based on 655 Shorts (0.77% of the sample), classifier covers about 14% of Shorts, channels 1K–1M subscribers, "AI story farms" excluded. Virlo's sample shows animation and motion graphics at 0.99x similar Shorts (789 Shorts, median 1,374). One source, contradicted by a second.
- "A channel made 2 million subscribers in 5 months": the story channel joined 7 Jul 2026 (vidIQ, Part A) and showed 2.05M on 2 Dec 2026. Just under five months. True. Context: a team animates; 242 videos in 28 days; game characters.
- "One person got 1 million subscribers in 17 days": true as "17 days from the format switch to the 1M mark" (BlewUp). The channel was five months old; subscriber count before the switch not stated on the visible page; five videos a day; later decline to about 40%.
- "No AI video tool, no editor, every frame made in code": consistent with `references/build-rules.md` (no network, no image generators, everything drawn in code) and the kit (ffmpeg only encodes). If a user adds an AI voice, that is an AI tool for audio. The script is written with an AI assistant.
- "If you want a side hustle, nothing is better right now": an opinion. The money data does not support it (sections 4.1–4.3; Part A's small-channel medians).

---

## 7. Things I could not verify

- The "Morrow Studio" figures (2.3-second cuts, reveal near 75%).
- BlewUp sections behind the paywall: subscribers before the switch, failed formats' medians, earnings.
- What YouTube pays per 1,000 Shorts views (no primary figure exists).
- AIR Media-Tech's sample size and method for country figures.
- ElevenLabs' free-plan terms in the terms of service (pricing page read only).
- Google Cloud, Azure, Piper, edge-tts, XTTS and macOS voice licences on their own pages (secondary only).
- Hindi voice quality of any tool (nothing was listened to).
- Whether automatic dubbing covers Shorts (help page silent).
- YouTube's official loudness target (none published).
- An official YouTube view on posting frequency; any effect of deleting and re-uploading.
- A benchmark for "stayed to watch" / "viewed vs swiped away".
- Instagram's own announcements for the hashtag cap, trial-reel limits, skip-rate metric and AI profile label (secondary only). Instagram was not opened signed in.
- YouTube's exact sentence on related channels and the appeal steps (via TalkEsport).
- Features disabled on made-for-kids videos.
- The game company's policy on monetised videos with its characters.
- The onca reason and current status; the 30 Nov video was not watched.
- YouTube's advertiser-friendly guidelines page was not read.
- Sponsor, client or UGC rates for small animated pages: no trustworthy source found, so none are given.
- The "had the rope cut" detail in the 1854 lift story (not on the page text read today).

---

## Integrations: ElevenLabs voice and Exa research (read 2 December 2026)

ElevenLabs (all primary, elevenlabs.io):
- Text to speech with timestamps: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps`, JSON body `text`, `model_id` (default `eleven_multilingual_v2`), `voice_settings` (`stability`, `similarity_boost`, `style`, `use_speaker_boost`, `speed`), `previous_text`, `next_text`, `language_code` (not supported by multilingual v2); query `output_format` (e.g. `mp3_44100_128`, `pcm_24000`, `wav_24000`; 44.1 kHz PCM/WAV need the Pro tier, 192 kbps MP3 needs Creator). Response: `audio_base64`, `alignment` and `normalized_alignment` with `characters`, `character_start_times_seconds`, `character_end_times_seconds`. https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps
- Auth header `xi-api-key`; keys can be limited by endpoint scope, credit quota and IP allowlist. https://elevenlabs.io/docs/api-reference/authentication
- Voices list: `GET https://api.elevenlabs.io/v2/voices` with `search`, `page_size` (max 100), `next_page_token`, `language`, `accent`, etc.; voices carry `labels` and `verified_languages`. https://elevenlabs.io/docs/api-reference/voices/search
- Models: `eleven_v4` (90+ languages incl. Hindi, 100,000 chars/request), `eleven_v4_turbo`, `eleven_v3` (70+ incl. Hindi, 5,000 chars), `eleven_multilingual_v2` (29 incl. Hindi, 10,000 chars; "most stable on long-form"), `eleven_flash_v2_5` (32 incl. Hindi), `eleven_flash_v2` (English only). https://elevenlabs.io/docs/models
- Pricing page: Free $0 / 10k credits; Starter $6 ($1 first month) / 30k, "Commercial License"; Creator $22 ($11 first month) / 121k; Pro $99 / 600k; Scale $299 / 1.8M; Business $990 / 6M. About 1 credit per character on standard models. https://elevenlabs.io/pricing
- Licence: "The free plan does not include a commercial license and cannot be used for any commercial purpose." Free-plan content must credit "elevenlabs.io" or "11.ai" in the title. "All paid plans include a commercial license, provided you're not using Beta Services." Content made outside a paid subscription "cannot be used commercially". https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform
- Hinglish Roman vs Devanagari: no ElevenLabs guidance found. Other vendors differ (Cartesia accepts mixed scripts; Sarvam recommends English words in Latin and Hindi in Devanagari). Advice in the skill: test both. https://docs.cartesia.ai/build-with-cartesia/capability-guides/advanced-capabilities , https://docs.sarvam.ai/api-reference-docs/api-guides-tutorials/text-to-speech/best-practices
- Not tested against the real API while building the skill (no key in the build environment). The request/response handling in scripts/voice.py follows the documentation above.

Exa:
- Remote MCP server `https://mcp.exa.ai/mcp`; tools `web_search_exa`, `web_fetch_exa` on by default, `web_search_advanced_exa` opt-in, `agent_run`/`agent_run_status` with a key or OAuth. Keyless mode gives search and fetch at a free rate limit (429 when used up; needs a direct IPv4 connection). Key passed as header `x-api-key`. Claude Code: the docs give `claude plugin install exa@claude-plugins-official`; the HTTP form `claude mcp add --transport http exa https://mcp.exa.ai/mcp` appears in Exa's docs index and directories. https://docs.exa.ai/reference/exa-mcp
- Pricing: Starter includes $10 of credit at sign-up with no card, resetting to $10 on the 1st of each month (about 2,500 lite searches); search $4 per 1,000 (lite/instant) or $7 (auto/fast); contents $1 per 1,000 pages. Keys at https://dashboard.exa.ai/api-keys . https://exa.ai/pricing
