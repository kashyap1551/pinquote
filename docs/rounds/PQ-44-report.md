# PQ-44 report: every number true

**Status:** DONE. 3 files read, 52 rows in the tables below (some rows hold several numbers). **One difference fixed** (README), **no difference in the PRD**, **none in the case study that is a wrong figure**, and 3 points for the owner about the case study (it is in `private/`, not edited). No paid call, no network call by code (one `curl` of the public demo page to see that it answers: 200).

Honesty about order: the round file's bars and the one README fix went into the same commit. The bars were written before I read any source, but the commit does not show that.

## What was wrong

| Where | Said | Truth | Fix |
|---|---|---|---|
| README, "What I'm proud of", line 87 | "the one live check cost $0.0043 (2026-12-09)" | It was the **first** of four paid runs. Three more followed (2026-12-11 $0.0706, 2026-12-13 $0.0011 and $0.0725); sum of the three $0.1442 | README now says "the first live check cost $0.0043 (2026-12-09), and the three paid runs since cost $0.14 in all" |

## For the owner: the case study (`private/CASE-STUDY-SITE.md`, not edited)

1. Every figure in it is true (rows below). "Three paid runs, US$0.14 in all" is true **for the new version**; the README now also names the earlier live check ($0.0043, before the new version). If the case study is read next to the README, one more sentence may help: "the first version had one paid check, $0.0043".
2. The "Next" line, "zero data retention for spec drafts before real customers' calls", is now half done: PQ-43 built a switch (off) and a check for you to run. If you publish after running it, the line changes.
3. "Spec drafting does not have zero data retention. The privacy page says so." is true today **only while the switch stays off**.

## The table

Sources are repository paths. "Dated" means true on the date it carries. "Target" means a bar, traced to the code that enforces it.

### README.md

| Line | Number | Source | Verdict |
|---|---|---|---|
| 17 | up to 25 MB | `src/lib/live/limits.ts` `MAX_AUDIO_FILE_BYTES = 25 * 1024 * 1024` | true |
| 17 | 60 minutes | `limits.ts` `MAX_AUDIO_MINUTES = 60` | true |
| 17 | mp3, m4a, wav, webm (4 types) | `limits.ts` `AUDIO_EXTENSIONS` | true |
| 23 | up to 12 calls | `limits.ts` `MAX_CALLS = 12` | true |
| 27 | 12 invented calls in the demo | `src/demo/data.json`: 12 calls (counted) | true |
| 16, 43, 54, 92 | Claude Haiku 5.5 for the spec draft | `src/lib/ai/models.ts` `claude-haiku-5-5` | true |
| 71 | Voxtral Small `…-24b-2507` | `models.ts` | true |
| 87 | $0.0043, 2026-12-09 | `docs/day0/LIVE-CHECK-RESULTS.md` line 96 (18 requests, $0.0043); `docs/EVALUATION.md` line 51 | true as dated; the word "one" was wrong: **fixed** |
| 87 (new) | $0.14 for three runs | 0.0706 + 0.0011 + 0.0725 = 0.1442 (`PQ-27-REMATCH.md`, `PQ-28-report.md` line 78, `PQ-29-AUDIO.md`) | true |
| 88 | 1,600 px | `docs/DECISIONS.md` 2026-12-09 ("about 1,600 px"); `PQ-15-report.md` line 101 measured 1,611 to 2,005 | true ("about" in the source) |
| 88 | 793 of 921, 2026-12-09 | `docs/rounds/PQ-16-report.md` line 37: 921 found (611 + 310), 793 clicked, 128 skipped (793 + 128 = 921) | true as dated. Today's sweep has other totals; the claim is dated, so it stays. "none with no visible result" holds with one nuance in the source: 2 of the clicks show only the browser's own "choose one" message |
| 100 | Node 24 | `package.json` `"node": "24.x"` | true |
| 113 | demo needs no code, checked 2026-12-09 | the demo page answers 200 today (2026-12-16); live mode behind a code: not checkable without it | true as dated (the date is old; re-checked the demo only) |
| 114 | 2026-12-08, 30 of 32 planted findings | `docs/EVALUATION.md` line 27 (94%, 30 of 32; third run) | true |
| 114 | "every kept quote was on its right line" | `EVALUATION.md` line 28: 100% (32 of 32) | true |
| 114 | "one browser test fails now and then; I have not found why" | not a number; **PQ-46 looks into it** (port clash on this computer is one cause found) | open |
| 115 | "met the real service once, for one draft" | `docs/LIMITS.md` line 15; `PQ-28-report.md` (smoke test) | true |
| 115 | recordings tested on computer voices | `docs/day0/PQ-29-AUDIO.md`; PQ-42 prepared harder ones, not run | true |

### docs/PRD.md

| Line | Number | Source | Verdict |
|---|---|---|---|
| 9 | persona: 20-person company, 3 to 6 customers a week | the reviewer's assumption (section 1); no source exists | **assumption**, as the file says |
| 13 to 20 | pain scores (5×5=25, 5×4=20, 4×4=16, 4×3=12, 3×5=15) | arithmetic checked: each product is right; the scores are the reviewer's judgments | true (sums) / judgment |
| 26 to 37 | impact and feasibility scores 1 to 10 | the reviewer's judgments | judgment |
| 45, 98 | severity weights 3 / 2 / 1 | `src/lib/insights/rank.ts` `WEIGHTS = { blocker: 3, major: 2, minor: 1 }` | true |
| 56 | recall at least 80% | `src/lib/day0/score.ts` `BARS.recall = 0.8` | target, enforced |
| 57 | precision at least 85% | `score.ts` `BARS.precision = 0.85` | target, enforced |
| 59 | lines at least 95% | `score.ts` `BARS.linesRight = 0.95` | target, enforced |
| 60 | grouping at least 75% | `score.ts` `BARS.grouping = 0.75`; `rematch.ts` | target, enforced |
| 63 | fewer than 20 findings: one item is 5 points or more | 1 ÷ 20 = 5% | true |
| 98 | Confidence = findings with a checked quote | `src/lib/insights/revenue.ts` `rice()` comment and code | true |
| 103, 104 | 0 quotes not found; 0 revenue figures unreproducible | `tests/revenue.test.ts`, `tests/spec.test.ts` (I did not re-read their assertions tonight) | target, enforced |
| 105 | at least 2 of 3 specs useful | `PQ-27-report.md` line 30 (A useful, B not, C useful: 2 of 3, met) | target, met |
| 106, 107 | recall 80%, precision 85% per model | `rematch.ts` line 218 (0.8, 0.85) | target, enforced |
| 110 | spend under US$2 | `rematch.ts` `REMATCH_CAP_USD = 2` | target, enforced |
| 112 | 75% grouping | `rematch.ts` `groupingPasses` 0.75 | target, enforced |
| 112 | "one run of 16 calls" | `fixtures/day0`: 12 calls + `set-b`: 4 calls | true |
| 125 | at most 25 MB and 60 minutes | `limits.ts` | true |
| 129 | 3 recordings | `PQ-29-report.md` (3 recordings) | true |
| 132, 133 | word accuracy and speakers at least 90% | `src/lib/day0/audioEval.ts` `BARS = { words: 0.9, speakers: 0.9 }` | target, enforced |
| 134 | spend at most US$0.30 | `audioEval.ts` `AUDIO_MAX_USD = 0.3` | target, enforced |
| 138 | "more than 5 times as much" | applied in `PQ-29-report.md` (Voxtral 6.0 times): a rule applied by hand, not code | rule (not in code) |

### private/CASE-STUDY-SITE.md (not edited)

| Line | Number | Source | Verdict |
|---|---|---|---|
| title of table | US$0.14 in all, three runs | 0.0706 + 0.0011 + 0.0725 = 0.1442 | true |
| table | 12 calls; $0.0706 | `PQ-27-REMATCH.md` line 46; `PQ-27-report.md` line 53 ("over 12 calls") | true |
| table | $0.0017 more for Haiku 5.5 | `PQ-27-report.md` line 53 | true |
| table | "none passed the grouping bar, partly because of how the test was set up" | `PQ-27-report.md` lines 52 to 53 | true |
| table | $0.0011, smoke test | `PQ-28-report.md` line 78 | true (the earlier PQ-36 note said it was not saved; it is, in PQ-28-report) |
| table | 10.2 minutes; $0.0725 | `PQ-29-report.md` line 7; `PQ-29-AUDIO.md` line 16 | true |
| override | 100% against 94.2% | `PQ-29-AUDIO.md` lines 14 to 15 | true |
| override | six times as much a minute; limit of five | `PQ-29-report.md` line 18 (6.0 times); PRD line 138 | true |
| ratings | Haiku useful, Sonnet useful, gpt-oss not useful; one draft each | `PQ-27-report.md` lines 26 to 28 | true |
| ratings | "rated by an AI reviewer, blind" | `PQ-27-report.md` line 22 | true |
| mistake | Apache-2.0, history rewritten | `PQ-32-report.md` | not a figure; taken as told |
| word count | 595 words | `wc -w` today: 596 | **differs by one** (the limit of 600 holds) |

## What I cannot tell you

- **The sources are our own reports for most rows.** A report is only as true as its author. I re-derived every sum and ratio and read every code constant; I did not rerun the paid runs, and cannot.
- The PRD's persona figures and scores have no source other than the reviewer's judgment.
- The sweep totals in the README are dated 2026-12-09; the sweep has changed since, and I did not rewrite them.

## Measured

- **AI metrics:** none (no AI call).
- **User metrics:** none.
- **Of the round:** 52 table rows; 1 difference found and fixed in public files; 1 trivial difference in the private file (596 words against 595).

## Cut, and why

- No change to the case study (private, the owner's voice); points listed above.
- The docs other than these three (HOW-IT-WORKS, LIMITS, EVALUATION) were used as sources, not audited.

## Left for Deploy

- **Feedback:** the owner reads the three points.
- **Monitoring:** the numbers drift each round; a test that fails when the README's limits differ from `limits.ts` would catch the cheapest of them. Not built (not asked).
- **Improvement:** the same trace before each publication.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording on the site: none (README only).

## Closing lines

- **Out of scope:** auditing the other documents; changing the case study.
- **One failure that would surprise a junior engineer:** "the one live check" was true when written and false three days later; a number can be right and the sentence around it still go stale.
- **Did we solve the right problem?** Partly: the figures are true; whether the sentences around them stay true needs the trace repeated.
