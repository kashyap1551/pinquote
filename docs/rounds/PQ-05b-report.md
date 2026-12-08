# PQ-05b report: set B is in the run and scored apart, against bars written before any run

**Status:** DONE. Finished by PQ-05c, with the reviewer's answers on the line limit and the token cap.

The round first stopped after part A: three planted findings in `fixtures/day0/set-b/key-b.json` name three lines, and the key's schema allowed two. The schema now allows three, and set B's files are as the reviewer wrote them.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records (05b) | Yes | `docs/DECISIONS.md`, `docs/rounds/PQ-05b.md`, `fixtures/day0/set-b/` | Four dated lines; set B committed unedited |
| A. Records (05c) | Yes | `docs/DECISIONS.md`, `docs/rounds/PQ-05c.md` | Five dated lines |
| B1. Set B in the run | Yes | `src/lib/day0/key.ts`, `src/lib/day0/pipeline.ts`, `src/lib/day0/score.ts`, `scripts/day0.ts` | Same extraction step and prompt |
| B2. The twelve stay comparable | Yes | `src/lib/day0/pipeline.ts`, `tests/day0.test.ts` | Set B's findings are never sent to grouping |
| B3. Severity without praise | Yes | `src/lib/day0/score.ts`, `src/lib/day0/report.ts`, `tests/day0.test.ts` | Both sets; the results say how many findings each figure is read on |
| B4. Set B section | Yes | `src/lib/day0/report.ts`, `tests/day0.test.ts` | At the head of the results |
| B5. Guards | Yes | `tests/prompts.test.ts` | No line of set B in a prompt; the hash is `f875b9d90771` |
| B6. Dry run | Yes | `scripts/day0.ts` | Below |
| 05c: schema and cap | Yes | `src/lib/day0/key.ts`, `src/lib/day0/pipeline.ts`, `tests/fixtures.test.ts`, `tests/day0.test.ts` | Four lines are refused; the cap is 110,000 |
| C. Set B's bars | Yes | `src/lib/day0/report.ts`, `tests/day0.test.ts` | Each marked PASS or FAIL, tested at its edge |
| D. Checks | Yes | none | Below |
| E. Report | Yes | this report, `docs/rounds/PQ-05c-report.md`, `docs/HANDOFF.md` | |

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 16 test files, 233 passed, 0 skipped; build OK; bundle scan OK (57 files).
- `npm run e2e`: exit 0. 12 passed, 0 skipped (desktop and phone).
- `npm run day0 -- --dry`: exit 0, no call made (below).
- GitHub's checks: `verify` and `e2e` both passed on `5ace6d7`, the last commit with code or tests. The commit that adds this line changes only this report.

### Break checks, each seen red and then restored
| Change | What turned red |
|---|---|
| "annoyance" in the prompt changed to "irritation" | "is the prompt set B was keyed before: its hash has not changed" |
| A line of C13 copied into the rubric | "holds no line of a set B call", and also the hash test and "hold none of a held-out call's text" |
| Praise counted in severity again | "leaves praise out of the count, whatever the model says of it", and 5 more |

### The dry run
```
Day 0 (dry run: nothing is sent)
model openai/gpt-oss-120b, prompt hash f875b9d90771
16 calls read, all passed the input gate and redaction
plan: 16 extraction calls (12, and 4 of set B) and 1 grouping call (of the 12 only)
  extract-C1: 63 lines, about 2294 input tokens, at most 3500 output tokens
  extract-C2: 62 lines, about 2275 input tokens, at most 3500 output tokens
  extract-C3: 61 lines, about 2208 input tokens, at most 3500 output tokens
  extract-C4: 64 lines, about 2300 input tokens, at most 3500 output tokens
  extract-C5: 62 lines, about 2063 input tokens, at most 3500 output tokens
  extract-C6: 62 lines, about 2121 input tokens, at most 3500 output tokens
  extract-C7: 61 lines, about 1987 input tokens, at most 3500 output tokens
  extract-C8: 63 lines, about 2158 input tokens, at most 3500 output tokens
  extract-C9: 63 lines, about 2324 input tokens, at most 3500 output tokens
  extract-C10: 63 lines, about 2311 input tokens, at most 3500 output tokens
  extract-C11: 60 lines, about 2212 input tokens, at most 3500 output tokens
  extract-C12: 64 lines, about 2228 input tokens, at most 3500 output tokens
  extract-C13: 47 lines, about 1870 input tokens, at most 3500 output tokens
  extract-C14: 43 lines, about 1864 input tokens, at most 3500 output tokens
  extract-C15: 41 lines, about 1715 input tokens, at most 3500 output tokens
  extract-C16: 39 lines, about 1665 input tokens, at most 3500 output tokens
  group: about 1424 input tokens, at most 3000 output tokens
estimate: about 35019 input tokens; at most 94019 tokens in all (cap 110000)
time: up to about 17 minutes, as 8000 tokens a minute allows about one call a minute; cost estimate $0.00 on Groq's free plan
```

## Set B's bars, as written before any run
| Bar | Set B (9 findings, 8 with a severity) |
| --- | --- |
| Found (recall) | at least 8 of 9 |
| Kind as in the key | at least 8 of the found |
| Severity as in the key | at least 7 of the found that have a severity |
| Lines | as PQ-03's held-out rule: at least 95%, within one item |
| Findings not in the key (precision) | at least 85% in the key, within one item; a trap or the interviewer's suggestion counted as a finding is a miss |
| Summaries with he/she/him/her/his/hers | 0 |

The twelve calls keep PQ-05's bars, with severity now read without praise. That makes those bars tighter than they were:

| Severity bar | Before, praise counted | Now |
|---|---|---|
| All 12 calls, if all are found | 32 findings, 3 may be wrong | 26 findings, 2 may be wrong |
| 4 held-out calls, if all are found | 11 findings, 2 may be wrong | 8 findings, 1 may be wrong |

If a bar fails, nothing is tuned on the held-out calls or on set B; the reviewer decides the next step.

## The owner's live run (the builder did not run it)
After the reviewer has merged this round:

```
git switch main && git pull --ff-only
PINQUOTE_LIVE_GO=yes npm run day0
```

Free model (`openai/gpt-oss-120b` on Groq), cost $0, 17 calls, up to about 17 minutes, at most 94,019 tokens planned. It rewrites `docs/day0/DAY0-RESULTS.md`; run 2's version stays in git. If it stops part way, the second command again asks only what is missing.

## Screenshots
None: no page changed.

## Checker
- **First run (asked as PQ-05c, over both round files): READY.** No item MISSED or PARTLY, no quiet shortcut. It noted two limits of the set B guard: lines of one or two words are not looked for (declared; it searched for them by hand and found none), and the sentence sent when the model is asked once more was not read.
- The second limit is closed: the guard now reads the file that holds that sentence (`src/lib/ai/groq.ts`). `npm run verify` exit 0, 233 passed, after the change.
- **No second run:** nothing was MISSED or PARTLY, and the change is to that one test.

## Live runs
None. No AI call, 0 tokens, $0. The prompt is unchanged, hash `f875b9d90771`. On this computer `day0/raw/` holds no run of it, so set B is still keyed before any run.

## New wording (DRAFT)
No page changed. These are new in the results file and the terminal of a run; numbers and theme names are examples that code fills in.

- Heading: "Set B: new held-out calls, bars written before the run"
- "Set B: PASS." and "Set B: FAIL.", then "4 calls about other problems, keyed before any run of this prompt. They are scored apart, and are not grouped or ranked."
- Table: "Bar", "Needed", "Result"; "Found (recall)", "Kind as in the key", "Severity as in the key", "Lines", "Findings not in the key (precision)", "Summaries with he/she/him/her/his/hers"
- Bars in the table: "at least 8 of 9", "at least 8 of the found", "at least 7 of the found that have a severity", "at least 95% of kept quotes on the right lines, within one item", "at least 85% in the key, within one item; no trap or interviewer's suggestion taken", "0"
- "100% (9 of 9), 0 taken", in the precision row
- "Severity is read on pains, requests and churn risks only, as praise has none: 8 of the 9 findings found."
- "Severity is read on pains, requests and churn risks only, as praise has none: 26 of the 32 findings found on all 12 calls, 8 of 11 on the 4 held-out calls."
- Headings: "Set B: planted findings missed", "Set B: findings not in the key, for the reviewer to judge", "Set B: dropped by the code check, never shown", "Set B: interviewer or trap lines taken", "Set B: summaries that say he or she"
- A missed finding: "C14 T15 (E-invoices in the format public clients require) at L18, L20"
- Terminal: "16 calls read, all passed the input gate and redaction" and "plan: 16 extraction calls (12, and 4 of set B) and 1 grouping call (of the 12 only)"

## Assumptions made
- **Set B has no part in the "Day 0" verdict or in "These bars".** It has its own PASS or FAIL, above both.
- **Set B's section has part C's six bars and no others.** The injection bar and "shown quotes not in their transcript" are still read on the twelve only. The quote check itself runs on set B as on every call.
- **A failed set B call leaves the whole run unscored**, as a failed call of the twelve does. The next run asks only what is missing.
- **A take that the code stopped counts too**, as on the twelve: a trap or the interviewer's words fail set B's precision bar even if never shown.
- **The token table and its total include set B's four calls.**
- **The guard looks for set B lines of three words or more.** A line of one or two words ("Yes.") stands in any English text. The older guard (runs of five words, short sentences) now reads set B too.
- **A test of PQ-05 changed with the rule:** "fail the top three when the price drops out of it, though severity still passes" now changes two severities, not three, so that severity still passes on 26 findings.

## Questions
- For the reviewer:
  1. The severity bars on the twelve are tighter now that praise is out (table above). PQ-05's bar of 90% is unchanged. Is that what you meant?
- For the owner, one step at a time:
  1. Wait for the reviewer to merge.
  2. Then run the two commands under "The owner's live run".

## The 4D lines
- **Measured:** AI metrics: none, as no call was made. User metrics: none, as there are no users. Code, apart from both: 233 tests and 12 browser tests.
- **Cut, and why:** nothing from the round's list. A severity judge and the new look are outside it.
- **Left for Deploy** (feedback, monitoring, improvement): set B joins the golden set that runs before a prompt change. Once a prompt is changed after reading set B's results, set B is no longer unseen, and a new set is needed.

## Closing lines
- **Out of scope this round:** any change to the prompt, the rubric or its examples; a severity judge; the new look.
- **One failure that would surprise a junior engineer:** taking praise out of a count did not only change a figure: it made a 90% bar stricter, because there are fewer items to be wrong on.
- **Predicted against actual** (when the round file predicted a number): 16 extractions and 1 grouping call, as predicted; worst case 94,019 tokens, as predicted.
- **Did we solve the right problem?** The run can now say whether the rubric works on problems it never saw, which the first held-out calls could not; the answer waits for the owner's run.
