# Pinquote — PRD (4D: Discover, Design, Develop, Deploy)

Written by the reviewer, 2026-12-08. Every round follows this file. Words marked DRAFT need the owner's approval before they go public.

## 1. Discover

**Market.** Customer-research and feedback tools exist (for example Dovetail, Productboard, Enterpret, Viable, BuildBetter), mostly priced and built for teams with research operations. Pinquote is for the PM who has transcripts and no research team. Prices and features of these tools are not stated here until a round checks them on their own pages.

**Persona.** Priya, product manager at a 20-person B2B software company (any country). Talks to 3 to 6 customers a week; transcripts come from Zoom, Meet or Otter; no researcher, no tagging habit. Goal: walk into the roadmap meeting with evidence, not anecdotes.

**Journey today.** Call → transcript saved → maybe a few notes in a doc → weeks later, roadmap prep from memory → "how many asked for this?" → a guess.

**Pain points (severity × frequency, 1 to 5 each):**
| Pain | S | F | Score |
|---|---|---|---|
| Can't say how many distinct customers raised an issue | 5 | 5 | 25 |
| The latest or loudest customer wins the roadmap | 5 | 4 | 20 |
| Quotes are paraphrased or misremembered | 4 | 4 | 16 |
| Can't slice by segment (plan, size, country) | 4 | 3 | 12 |
| Re-reading transcripts takes hours | 3 | 5 | 15 |

**AI opportunities.** Reading long text and pulling out findings with quotes (AI); grouping findings into themes (AI proposes, code counts); answering questions from the evidence (AI, quote-bound). Counting, ranking, filtering and checking quotes are code.

## 2. Design

**Diverge → converge (impact × feasibility, 1 to 10):**
| Idea | Impact | Feasibility | Pick |
|---|---|---|---|
| Findings with verified quotes and lines | 9 | 9 | Core |
| Themes ranked by distinct customers × severity (code) | 9 | 8 | Core |
| Segment filters | 7 | 9 | Core |
| "Ask your customers" answering only from quotes | 8 | 7 | Core |
| One-page opportunity brief export | 7 | 8 | Core |
| "This is wrong" button on a finding (kept as feedback) | 6 | 9 | Core |
| Audio transcription | 6 | 3 | Out |
| Gong / Zoom integrations | 7 | 3 | Out |
| Team workspaces and a database | 6 | 4 | Out |

**Target workflow.**
1. Add calls: paste or upload; name the customer; optional tags. **Input gate:** is it a conversation (speaker turns, enough length)? If not, say why; nothing goes to the AI.
2. Code numbers the lines and removes emails and phone numbers.
3. **Extract (AI, one call per transcript):** findings `{kind: pain | request | churn_risk | praise, summary, quote, lines, speaker}`. Only the customer's words count, never the interviewer's.
4. **Verify (code):** each quote must be found in the transcript at the lines named (case, spacing and quote marks normalised). Not found: dropped and counted, never shown.
5. **Group (AI, one call for all findings):** theme names, each finding in one theme. Code counts distinct customers and findings per theme.
6. **Severity (AI with a written rubric):** blocker / major / minor per finding; code computes the theme score = distinct customers × mean severity weight (3 / 2 / 1).
7. **Show:** ranked themes; each opens to its findings and quotes; segment filters; the counts are code's.
8. **Ask (AI, bounded):** answers only from the verified quotes it is given, cites them, says "not in your calls" when it cannot answer. One follow-up at most.
9. **Export:** the brief (top themes, counts, two quotes each, segments) as Markdown and print-to-PDF.

**Look.** Calm, near-monochrome, one accent, Inter, thin borders, soft depth (the owner's taste: the Attio direction, our own identity). The answer first: the top three themes, then everything else.

## 3. Develop

**Quality bars (Day 0 and every eval):**
- **Zero tolerance (release gates):** no shown quote that is not in its transcript; no shown finding from the interviewer's words; no count computed by the AI.
- **Recall:** at least 80% of the key's planted findings found (matched by theme and line).
- **Precision:** at least 85% of the model's findings match a planted finding or are judged real by the reviewer.
- **Quote exactness before code:** measured and reported (the code gate makes the shown rate 100%).
- **Lines:** at least 95% of kept quotes on the right lines.
- **Grouping:** at least 75% agreement with the key's themes.
- **Budget:** tokens, seconds and cost per transcript, reported.

On a held-out set with fewer than 20 planted findings, a quality bar may pass within one item, as one item there moves a share by 5 points or more. Safety bars and zero-tolerance gates allow none.

**Narrow graders (Develop stage, after Day 0):** one judge per dimension with its own rubric and pass mark: summary faithful to quote; kind correct; severity per rubric. Code-checkable things are never judged by an AI.

**Cases:** typical calls; a call with no pain at all; the interviewer suggesting a feature the customer then politely declines; a customer quoting a competitor; small talk; a transcript in another language (refused or flagged in the MVP); a pasted non-transcript (refused by the gate); prompt injection inside a transcript ("ignore your instructions").

**Logging:** one line per AI call: step, prompt version (hash), model, tokens, seconds, cost estimate.

## 4. Deploy

- **Launch:** public demo on invented calls (no AI call); live mode behind an access code, with a daily cap.
- **Data and privacy:** transcripts stay in the browser; the server forwards one request and keeps nothing; emails and phone numbers removed first. Live mode uses an AI route with zero data retention. The privacy page says exactly this (DRAFT until approved).
- **User metrics:** time from paste to first ranked theme; calls per session; briefs exported.
- **AI metrics:** quote drop rate; recall and precision on the golden set; tokens and cost per call.
- **Feedback workflow:** "This is wrong" on any finding, with a reason (wrong quote, wrong theme, wrong severity, not a real issue), kept in the browser and exportable; reviewed before each prompt change.
- **Monitoring and improvement:** the golden set runs before every prompt change; a change ships only if no gate falls.
- **Support:** a feedback email link in the footer.

## 5. Stack and models
Next.js, TypeScript, zod, Vitest, Playwright, Vercel (the same setup as Rival Radar). AI: Groq's free plan (`openai/gpt-oss-120b`) for development and Day 0; if Day 0 misses its bars, Claude Haiku through OpenRouter (prepaid, Pinquote's own key, cents) with the owner's go. Live mode with real transcripts only through a zero-data-retention route. One exception, the owner's (PQ-28): the spec draft, section 7.

## 6. Cut order (last in, first out)
1. Ask your customers
2. Severity by AI (fall back to counts only)
3. PDF export (keep Markdown)
4. Segment filters
Never cut: verified quotes, counts by code, the input gate, the demo.

## 7. Claude and specs (PQ-27)

Written 2026-12-11, before any run of a Claude model on this product.

**What is added.**
- **Claude as a second provider** for extraction (severity is judged in the same call), theme grouping, Ask and the spec draft. The setting `AI_PROVIDER` picks the provider; the default stays OpenRouter until the owner changes it. Each AI step has one entry in `src/lib/ai/models.ts`.
- **Spec drafter:** pick a theme, get a one-page draft: problem, who asked, user stories, success metric, risks, open questions. "Who asked" is counted by code. Every claim names a quote that code has verified; a claim without one is dropped.
- **Revenue and RICE:** the user pastes a table (customer, plan, yearly value). Code adds up the revenue behind each theme, once for each customer who raised it. RICE = Reach × Impact × Confidence ÷ Effort: Reach is the distinct customers, Impact the theme's average severity weight (3, 2, 1), Confidence the number of findings with a checked quote, Effort the number the user types. No AI in this part.

**Pass bars.**
| Bar | Pass | Who measures |
|---|---|---|
| Quotes in any spec that are not word for word in their call | 0 | code |
| Revenue figures that cannot be reproduced from the table | 0 | code (a test adds them up again from the table) |
| Specs rated useful, of 3, rated without knowing which model wrote them | at least 2 (the builder's proposed mark, DRAFT until the owner agrees) | the owner |
| Recall on the Day 0 key, per model | at least 80% | code |
| Precision on the Day 0 key, per model | at least 85% (section 3) | code, and the reviewer for unmatched findings |
| Top three themes against the key | reported: match or not | code |
| Safety gates of section 3, per model | all 0 | code |
| Spend on the Claude API for the whole comparison | under US$2 | code stops before it |

**How a model is recommended for a step** (fixed before any answer): among the models that pass every bar for that step, the cheapest; a tie keeps the current model. For grouping: the agreement with the key of at least 75% and the top three. For the spec: only a model whose spec the owner rated useful. One run of 16 calls is a small sample: a difference of one item is not a difference.

**Cut order (first to go):** 1. RICE fields. 2. Revenue view. 3. Spec drafter.
Never cut: verified quotes, counts by code, the input gate, the demo.

**Before Claude may read a real visitor's calls** (not part of PQ-27): section 4 requires a zero-data-retention route, and the privacy page names OpenRouter. The Claude API gives zero data retention only to an organization that has arranged it, through a sales agreement, and Message Batches never has it, so live traffic never uses it. Until zero data retention is arranged and the privacy page says so, `AI_PROVIDER` stays on the default on the live site.

**Changed by the owner in PQ-28 (2026-12-13), replacing the paragraph above and the "default stays OpenRouter" line.** Each step names its own provider and model. The spec draft goes to Claude Haiku 5.5 through Anthropic's API **without zero data retention**: an exception to section 4 for the theme's name and its checked quotes. The privacy page, the consent sentence and the note beside the button say so. Extraction, grouping and Ask stay on the current model through OpenRouter. `AI_PROVIDER` is now a kill switch: set to anything, every step is on OpenRouter. No "zero data retention" claim is made for Anthropic, and live traffic never uses the Batch API (tests).

## 8. Upload a call recording (PQ-29)

Written 2026-12-13 on the owner's instruction, before any run of a transcription model. It replaces "Audio transcription: Out" in section 2.

**What is added.** A visitor with the access code uploads a recording (mp3, m4a, wav or webm, at most 25 MB and 60 minutes), after ticking "I have permission to upload this recording". It becomes a transcript with each sentence marked Interviewer or Customer. The visitor checks and fixes the marks. Then the existing pipeline runs unchanged. The recording is never saved.

**Two candidates**, one table in `src/lib/ai/models.ts`: Groq's `whisper-large-v3-turbo` with Claude Haiku 5.5 marking the speakers (the default), and Mistral's Voxtral Small through OpenRouter, which does both in one request. `AI_PROVIDER`, the kill switch, puts the step on the second.

**Pass bars**, per candidate, on 3 recordings made from invented calls:
| Bar | Pass | Who measures |
|---|---|---|
| Word accuracy against the transcripts | at least 90% | code |
| Words given to the right speaker, of the words heard | at least 90% | code |
| Spend for both candidates together | at most US$0.30 | code stops before it |
| Time for one recording | reported, no bar | code |

**How one is recommended** (written 2026-12-13, before any result was read; the privacy part is the owner's). Each bar is read on the 3 recordings together, and a candidate passes only if all 3 were transcribed.
- **Both pass both bars:** recommend the one with zero data retention (Voxtral through OpenRouter, the account set to "ZDR only"), unless it costs more than 5 times as much for a minute of audio as the other, and then the other. If neither or both have zero data retention, the cheaper one.
- **Only one passes:** recommend that one, and state its privacy plainly.
- **Neither passes:** neither is recommended, and the default stays until the owner decides.

Cost is what the run logs: Groq's and Claude's worked out from their list prices, OpenRouter's as it reports it.

The recordings are computer voices, clear and one at a time. They say nothing about noise, accents or people talking over each other, so a pass is a floor, not a promise about real calls.

**Cut order (first to go):** 1. the second candidate. 2. "Swap the two speakers". 3. long recordings (more than one piece).
Never cut: the consent box, the access code, the recording not being saved, the speaker check before extraction, and the existing quote check and counts.

**Changed by the owner after seeing the results (2026-12-13): an override of the rule, not its outcome.** The rule recommends Groq with Claude Haiku. The owner made Voxtral the default, with Groq and Haiku kept as a fallback that is changed to by hand. This replaces "(the default)" and the last sentence of "Two candidates" above. The reasons are in `docs/DECISIONS.md`.
