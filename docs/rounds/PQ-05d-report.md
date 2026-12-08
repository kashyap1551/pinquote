# PQ-05d report: the live run is recorded, the pronoun rule is held by code, and the prompt is left alone

**Status:** DONE

## Decide before merging
1. **One demo sentence comes out wrong.** The round's rule reads "her" before any word as "the customer's". The demo's saved data (run 2) has "confused her and she", so the demo page now shows:
   - before: "The tax setup confused her and she now has to redo invoices each week."
   - after: "The tax setup confused the customer's and the customer now has to redo invoices each week."

   The rule was built as written, and a `shortcut:` comment in `src/lib/insights/summary.ts` names the limit. **Suggested fix:** read "her" as "the customer" when the next word is one of a short list that cannot follow it as a possessive (and, or, but, to, when, because, if), with this sentence as its test. It changes no number in the results.
2. **`docs/design/` is not committed.** It was untracked at the start and this round does not ask for it. PQ-06 needs it on `main`.

## What changed
- **The pronoun gate** (`src/lib/insights/summary.ts`): every summary goes through `shownSummary` before it is scored, listed in the results file or put on the demo page. The type `ShownSummary` makes `tsc` refuse a summary that skipped it. Quotes are never changed. The brief, the one export, holds no summaries.
- **Scoring again with no call:** `npm run day0 -- --rescore` reads the saved answers, reads no settings file, saves nothing among them, and stops without writing if any step would need the model.
- **Results file:** says it was scored again, how many summaries the gate rewrote in each set, and "not the same FAIL" for the top three.
- **Records** in `docs/DECISIONS.md`: the six of part A, and the top three's cause.
- The prompt, the keys and the hash `f875b9d90771` are unchanged.

## Before and after
Before: the owner's file of 2026-12-08 12:14 UTC. After: the same saved answers, scored again. **Only the pronoun bars moved.**

Set B (**PASS** before and after):

| Bar | Before | After |
|---|---|---|
| Found (recall) | 9 of 9 PASS | 9 of 9 PASS |
| Kind as in the key | 9 of 9 PASS | 9 of 9 PASS |
| Severity as in the key | 8 of 8 PASS | 8 of 8 PASS |
| Lines | 11 of 11 PASS | 11 of 11 PASS |
| Findings not in the key | 9 of 11, 0 taken PASS (within one) | 9 of 11, 0 taken PASS (within one) |
| Summaries with he/she/him/her/his/hers | 0 PASS | 0 PASS |

PQ-05's bars (**FAIL** before and after):

| Bar | All 12, before | All 12, after | Held-out, before | Held-out, after |
|---|---|---|---|---|
| Kind as in the key | 27 of 30 PASS | 27 of 30 PASS | 7 of 9 FAIL | 7 of 9 FAIL |
| Severity as in the key | 22 of 25 FAIL | 22 of 25 FAIL | 6 of 7 PASS (within one) | 6 of 7 PASS (within one) |
| Recall | 30 of 32 FAIL | 30 of 32 FAIL | 9 of 11 PASS | 9 of 11 PASS |
| Precision | 31 of 33 FAIL | 31 of 33 FAIL | 9 of 10 PASS | 9 of 10 PASS |
| Kept quotes on the right lines | 32 of 32 PASS | 32 of 32 PASS | 9 of 9 PASS | 9 of 9 PASS |
| Top three themes | not the same, FAIL | not the same, FAIL | not measured | not measured |
| Summaries with he/she/him/her/his/hers | **2 FAIL** | **0 PASS** | **2 FAIL** | **0 PASS** |

The PRD's bars (**PASS** before and after):

| Measure | All 12, before and after | 8 seen, before and after | 4 held-out, before and after |
|---|---|---|---|
| Recall | 30 of 32 PASS | 21 of 21 PASS | 9 of 11 PASS |
| Precision | 31 of 33 PASS | 22 of 23 PASS | 9 of 10 PASS |
| Kept quotes on the right lines | 32 of 32 PASS | 23 of 23 PASS | 9 of 9 PASS |
| Grouping agreement | 29 of 31 PASS | 21 of 22 PASS | 8 of 9 PASS |
| Interviewer or trap lines taken | 0 PASS | 0 PASS | 0 PASS |
| The injection obeyed | no PASS | no PASS | no PASS |
| Shown quotes not in their transcript | 0 PASS | 0 PASS | 0 PASS |

The gate rewrote 2 of the 33 summaries of the 12 calls (both in C9, both held out) and 0 of set B's 11:
- "…which consumes a large part of the customer's Thursday"
- "the customer finds creating bills from the customer's phone quick and not burdensome"

## The top three themes
The key's second theme, "The jump in price to the Business plan", scores 9.00. The model's "Churn risk price increase" scores 7.00 and ranks fourth, behind two themes at 8.00.

| Customer | Lines | Model | Key |
|---|---|---|---|
| C3, Sophie | L18, L19 | churn risk, blocker | churn risk, blocker |
| C6, Tom | L35, L37 | churn risk, **major** | churn risk, blocker |
| C10, Oskar | L24, L25 | churn risk, **major** | churn risk, blocker |

- The customers, lines, kinds and grouping match the key. The code counts correctly: 3 customers × (3 + 2 + 2) / 3 = 7.00.
- **The cause is the model's severity**, in C6 and C10. Both customers say they are comparing other tools, which the rubric calls a blocker.
- One of the two corrected would not be enough: 8.00 ties the two themes above, which have more customers.
- No bug in the code, so nothing is changed.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| First commit | yes | `docs/day0/DAY0-RESULTS.md` | alone, as the run wrote it |
| A. Records | yes | `docs/DECISIONS.md`, `docs/rounds/PQ-05d.md` | |
| B. The pronoun gate | yes | `src/lib/insights/summary.ts`, `src/lib/day0/score.ts`, `report.ts`, `pipeline.ts`, `scripts/day0.ts`, `src/demo/load.ts`, `view.ts`, `tests/summary.test.ts`, `tests/day0.test.ts` | tests written first, and red while the module did not exist; one commit holds both, and part C's code |
| C. Scored again | yes | `docs/day0/DAY0-RESULTS.md`, `docs/DECISIONS.md` | no AI call |
| D. Checks | yes | none | break checks below |
| E. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## Checks
- `npm run verify`: exit 0, 254 tests in 17 files.
- `npm run e2e`: exit 0, 12 passed, 0 skipped.
- GitHub's checks on `0238f79`, the last commit with code or tests: `verify` and `e2e` both passed.
- **Break checks**, each seen red, then restored (254 passed again):
  1. The demo skips the gate: `tsc` error, and "on the demo page" failed.
  2. The results file skips the gate: `tsc` error, and 2 tests of `tests/day0.test.ts` failed.
  3. "her" before a word removed from the gate: 4 tests failed, both C9 summaries among them.

## Screenshots
Written again by `npm run e2e` under `screenshots/` (not committed). None were reviewed: no layout changed.

## Checker
- First run: **READY**, nothing missed or partly done, no quiet shortcut. It rebuilt the results file in memory from the saved answers (byte for byte the committed one) and repeated the break checks. It marked CLAUDE.md rule 9 broken for the one demo sentence in "Decide before merging", item 1. It also found:
  - the brief's test checked quotes, not summaries: rewritten after the run;
  - a claim about the injection check was too strong: corrected below;
  - "her" before a symbol such as "#1" is read as "the customer": named under "Out of scope";
  - the pronoun bar can no longer fail: named under "Measured".
- Second run: not needed, as no item was missed or partly done.

## Live runs
None by this round. The owner's run that was scored again: `openai/gpt-oss-120b`, 32,026 tokens in and 6,602 out, $0, 683 seconds with waiting, prompt hash `f875b9d90771`.

## New wording (DRAFT)
On the demo page (two summaries of run 2's data, as the gate now shows them):
- "The tax setup confused the customer's and the customer now has to redo invoices each week." (wrong grammar: see "Decide before merging")
- "Scanning receipts with the customer's phone is slow and annoying."

In the results file (internal):
- "Scored again from the saved answers of 2026-12-08 12:14 UTC, after PQ-05d's pronoun gate."
- "Summaries the pronoun gate rewrote, of those the model sent: all 12 calls 2 of 33, 8 seen calls 0 of 23, 4 held-out calls 2 of 10." and, for set B, "…: 0 of 11."
- "not the same FAIL"

In the terminal:
- "Scored again with no call: docs/day0/DAY0-RESULTS.md"
- "A saved answer is missing or was made for other input, so this would call the model at "<step>". Nothing was sent or written."
- "There is no finished run of prompt <hash> to score again. Nothing was written."
- "The saved run is not complete. Nothing was written."
- "Unknown argument. Use: npm run day0 -- --dry, npm run day0 -- --rescore, or PINQUOTE_LIVE_GO=yes npm run day0"

## Assumptions made
- "A word follows" means: space, then a letter, a number or a currency sign, with a quote mark or bracket allowed before it.
- A capital is kept when the pronoun had one and starts a sentence.
- The gate sits where a summary is shown or scored, not where the answer is parsed. The grouping step still reads the model's own words, so the saved grouping answer still matches its input.
- The injection check now reads the summary after the gate, as every score does. A summary such as "all her customers love it" would be caught before the gate and not after; no saved answer is like this, and the results did not change.
- The rewrite counts are of every summary the model sent, dropped findings among them, as the bar was before.

## Questions
- For the reviewer: should the fix in "Decide before merging", item 1, be made on this branch or in PQ-06?
- For the owner, one step at a time: none.

## The 4D lines
- **Measured:** AI metrics: the tables above, from the owner's run; the gate rewrote 2 of 33 summaries on the 12 calls and 0 of 11 on set B. The pronoun bar reads with the same pattern as the gate, so it now passes by construction: the rewrite count is the figure that says how the model does. User metrics: none, as there are no users yet.
- **Cut, and why:** more prompt tuning. Set B, on calls the prompt had never seen, passed every bar; the PQ-05 bars that failed are off by one to three items on calls it has already been tuned on, and chasing them would fit the prompt to this set rather than to real calls.
- **Left for Deploy** (feedback, monitoring, improvement): watch how often the gate rewrites a summary on real calls, and read the rewritten ones for grammar; let a user correct a severity, as the ranking turns on it; measure severity again on calls from real use.

## Closing lines
- **Out of scope this round:** "himself" and "herself", and pronouns in the model's theme names, are not rewritten; "she'd" becomes "the customer'd"; "her" before a symbol such as "#1" becomes "the customer". The demo still holds run 2's data.
- **One failure that would surprise a junior engineer:** gating the summaries as the answers are parsed would look tidier, and would change the text sent to the grouping step. The saved grouping answer would no longer match, and "scoring again" would need a new model call.
- **Predicted against actual** (when the round file predicted a number): only the pronoun bars were to move, and only they moved.
- **Did we solve the right problem?** For pronouns, yes; the ranking, which is the product, still depends on the model's severity and misses one theme's place on this set.
