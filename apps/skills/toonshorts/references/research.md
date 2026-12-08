# Research for one Short

How the model finds what is working now, finds the story inside a topic, and checks every fact before any
animation is made. Read it at the topic stage, after [topics.md](topics.md) (niches) and before
[story-formula.md](story-formula.md) (script).

Tool details were read on **2 December 2026** from the Exa docs:
[Exa MCP](https://docs.exa.ai/reference/exa-mcp) and [Exa pricing](https://exa.ai/pricing).

## Contents

1. [Which search tools to use](#1-which-search-tools-to-use)
2. [What is working this week](#2-what-is-working-this-week)
3. [Find the story: from a topic to three surprising points](#3-find-the-story-from-a-topic-to-three-surprising-points)
4. [Fact check](#4-fact-check)
5. [The research note: RESEARCH.md](#5-the-research-note-researchmd)
6. [Honest limits](#6-honest-limits)

---

## 1. Which search tools to use

**Order.**
1. **Exa**, if its MCP tools are in the session (`web_search_exa` to search, `web_fetch_exa` to read a page).
   Exa is a search engine built for AI tools; it is good at "find pages like this" and at recent pages.
2. **The built-in web search and web fetch** of Claude Code, if Exa is not there or is rate limited.
3. Never answer a fact from memory. Memory is where wrong dates and made-up numbers come from.

**Setting up Exa (the user does this, once).** `scripts/setup.sh` says whether Exa is configured. If not:
```
claude mcp add --transport http exa https://mcp.exa.ai/mcp
```
(Exa's docs also offer a plugin: `claude plugin install exa@claude-plugins-official`.)
This works **without a key** at a free rate limit (search and fetch only). For more requests, the user makes a
key at [dashboard.exa.ai/api-keys](https://dashboard.exa.ai/api-keys) (new accounts get free credits; the
pricing page lists $10 of free credit a month on the Starter plan, about 2,500 light searches) and adds it in
**their own terminal**:
```
claude mcp add --transport http exa https://mcp.exa.ai/mcp --header "x-api-key: $EXA_API_KEY"
```
Never ask for a key in the chat, and never add the server for the user.

**When Exa says 429 (rate limit).** Keyless use has a free limit; a 429 error means it is used up for now.
Do not retry in a loop. Switch to the built-in web search for the rest of the session, and tell the user
they can add a key (above) if it happens often.

**Cost-aware habits.** One search returns up to 10 results. Read the titles first, then fetch only the 2 to 4
pages worth opening. A full topic usually needs 6 to 12 searches and 6 to 10 page reads.

---

## 2. What is working this week

Goal: see which titles, questions and story shapes are getting views **now** in the chosen niche, so the
topic and hook are fresh. This is about patterns, never about copying.

**How to read the results.**
- Look for **small channels with big views**: a channel under about 50,000 subscribers with a Short far above
  its own normal views. That shows the topic or the hook did the work, not the channel's size.
- Look for **repeated title shapes**: if three different channels used "Why does X ...?" for the same kind of
  topic this month, the shape works; the topic may be used up.
- Write down the **question** people ask (in titles and comments), not the answer someone gave.
- **Never copy a script, a drawing or a title word for word.** Take the pattern (question, surprise, shape) and
  make your own film with your own facts and sources.
- Dates matter: prefer results from the last 30 days; mark anything older.

**Search queries by niche family.** Replace `<topic>` with the user's subject. Run 6 to 10, not all.
The niche numbers are the rows of the table in [topics.md](topics.md#2-the-20-niches-on-one-screen).

*History and true stories (niches 1, 4, 7, 11, 19, 20)*
1. `animated history shorts <topic> this month`
2. `"true story" shorts went viral <month year>`
3. `strange historical fact that sounds fake <topic>`
4. `<topic> forgotten history story site:reddit.com/r/todayilearned`
5. `origin of <everyday object> surprising history`
6. `underdog story <topic> nobody believed`
7. `<topic> history myth debunked historian`
8. `small youtube channel animated history shorts growth`

*Science and how it works (niches 2, 3, 6, 12, 15)*
1. `how does <thing> actually work explained simply`
2. `"what if" <topic> scientist answer`
3. `<topic> scale comparison visualised`
4. `new study <topic> <month year>`
5. `space news this week <topic>`
6. `simple science experiment <topic> why it works`
7. `common misconception about <topic> physics`
8. `animated science shorts <topic> views`

*Nature and places (niches 8, 9)*
1. `animal behaviour that seems impossible <animal>`
2. `<animal> new research <month year>`
3. `why does <place> look like this geology`
4. `strange place on earth explained <region>`
5. `<animal> myth vs fact zoologist`
6. `india geography fact <state or river> why`

*Body, mind and survival (niches 13, 14, 17)* - high risk of myths; health and safety claims need official
sources (WHO, government health sites, peer-reviewed reviews).
1. `<topic> myth or fact doctor explains`
2. `<topic> systematic review`
3. `survival myth debunked <situation>`
4. `psychology fact <topic> replication`
5. `<topic> what the research really says`
6. `site:who.int <topic>`

*Stories and fiction (niches 10, 16, 18)*
1. `rule world story shorts animated`
2. `<folk tale or myth> original version`
3. `<region> folk tale lesser known`
4. `unsolved mystery <topic> what is known`
5. `creepy true story <topic> sources`
6. `<myth> different versions across india`

*Sounds fake, but true (niche 5)*
1. `fact that sounds fake but is true <topic>`
2. `"turns out" <topic> surprising fact`
3. `<topic> unbelievable but verified`
4. `today I learned <topic>`
5. `<topic> fact check snopes`
6. `<topic> record guinness verified`

**What to bring back to the user:** 3 to 5 patterns (question, surprise, title shape) with one link each and
the date, and 2 or 3 topic ideas that fit the user's niche and style. Then pick one with the user.

---

## 3. Find the story: from a topic to three surprising points

A topic ("the Taj Mahal") is not a story. A story is one surprising point with a cause, a turn and an end.

1. **Search wide first.** 3 or 4 searches on the topic itself: history, numbers, "little-known", "myth".
2. **List candidate points.** Write 5 to 8 facts that made you stop. A good point is *specific* (a number, a
   date, a named place), *surprising* (it breaks what most people think), and *drawable* (you can picture it).
3. **Keep three.** For each, find **two independent sources**: two different organisations that did not copy
   each other (an encyclopedia and a museum; a news report and the original study). Open both pages.
4. **Write each point as one line**: claim, why it is surprising, what the picture is, two sources.
5. **Pick one with the user.** Then go to the story shape in [story-formula.md](story-formula.md#11-from-one-fact-to-a-script-step-by-step)
   and the hook in [hooks.md](hooks.md).

If a point has only one source, or the sources disagree, keep it only if you say so in the script ("about",
"sources differ") or drop it. Ideas already checked are in [idea-bank.md](idea-bank.md); still re-open their
sources before use.

---

## 4. Fact check

Use the five-step check in [topics.md section 6](topics.md#6-how-to-check-a-fact-before-you-animate-it) for
every claim that will be said, shown or written in the film. In short:

1. Find the claim in a **primary or expert source** (the study, the museum, the official record), not only in
   a list article.
2. Find a **second independent source**.
3. Check **numbers, dates and names** letter by letter. If sources differ, use a range or "about" and write
   *(numbers differ between sources)* in the note.
4. Watch the stop words in [topics.md 6.2](topics.md#62-words-that-should-make-you-stop) ("scientists say",
   "studies show", "always", "never").
5. For health, safety, money and law: use official sources only, and say "this is not advice" where needed.

A myth or legend can be told as a story, but the film must say it is a legend
([topics.md 6.3](topics.md#63-what-to-do-with-myths-and-legends)).

---

## 5. The research note: RESEARCH.md

Save this file in the project folder before writing the script. The user and any helper model can then see
where every fact came from.

```markdown
# Research: <film title>

Niche: <niche>   Date of research: <date>   Search tools used: <Exa | built-in web search>

## What is working now (section 2)
- <pattern>: <link> (<date>, <views / channel size if shown>)

## The story point
<one line>

## Claims in the film
| # | Claim exactly as said or shown | Source 1 (link, date read) | Source 2 (link, date read) | Status |
| --- | --- | --- | --- | --- |
| 1 | | | | checked / numbers differ / one source only |

## Left out, and why
- <fact>: <why it was dropped: one source only, sources disagree, could not open the page, too complex>

## Open questions for the user
- <anything the user should decide or check>
```

---

## 6. Honest limits

- **A search summary is not a source.** Search tools show snippets and AI summaries that can be wrong or out of
  date. Open the page and read the sentence yourself before using a fact.
- **View counts in search results are snapshots** and may be old. Trends move in days.
- **Popular is not true.** Many viral facts are false (see [topics.md 6.4](topics.md#64-widely-repeated-but-false)).
- **Small samples.** "Three channels did this" is a hint, not proof that it will work for you.
- **Paywalls and blocked pages.** If a page cannot be opened, it cannot be used as a source; find another.
- The research cannot promise views. It lowers the chance of a wrong fact and a stale topic; the film still
  has to be good.
