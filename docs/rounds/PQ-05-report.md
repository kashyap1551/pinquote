# PQ-05 report: a written rubric for kind and severity, summaries that say "the customer", and the bars written before the run

**Status:** DONE

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | Yes | `docs/DECISIONS.md`, `docs/rounds/PQ-05.md` | Three dated lines |
| B1. Rubric | Yes | `src/lib/ai/prompts.ts`, `tests/prompts.test.ts` | Two examples a level, all from seen calls |
| B2. "The customer" | Yes | `src/lib/ai/prompts.ts`, `src/lib/day0/score.ts`, `src/lib/day0/report.ts`, `tests/day0.test.ts` | The results count and list such summaries |
| B3. Demo tests | Yes | `tests/demo.test.ts`, `tests/resultsCoupling.test.ts` | The demo's data is unchanged |
| B4. Two lines | Yes | `src/lib/day0/score.ts`, `src/lib/day0/report.ts`, `tests/day0.test.ts` | |
| B5. Dry run | Yes | none | No code needed: it already prints the hash and the plan |
| C. Bars | Yes | `src/lib/day0/report.ts`, `tests/day0.test.ts` | Every scored run writes them at the head of the results, with PASS or FAIL; an incomplete run is not scored and does not |
| D. Checks | Yes | none | Below |
| E. Report | Yes | this report, `docs/HANDOFF.md` (new) | Branch `pq-05-severity`, not merged |

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 16 test files, 209 passed, 0 skipped; build OK; bundle scan OK (57 files).
- `npm run e2e`: exit 0. 12 passed, 0 skipped (desktop and phone).
- `npm run day0 -- --dry`: **prompt hash `f875b9d90771`** (was `7bdb6ab0055f`); 12 extraction calls and 1 grouping call; about 27,905 input tokens, at most 72,905 in all (cap 90,000); no call made.
- GitHub's checks: passed (see "GitHub" below).

### Break checks, each seen red and then restored
| Change | What turned red |
|---|---|
| A sentence of held-out call C9 put into the rubric | "hold none of a held-out call's text" |
| "her" taken out of the check | "counts a summary with "her" and lists it" and "reads he, she, him, her, his and hers as whole words only" |
| A demo test pointed back at `DAY0-RESULTS.md` | "no file of the demo names the results file or its folder" |

### Run 2's findings scored by the new code (no AI call)
Run 2's saved findings (`src/demo/data.json`), put through the new scoring by a throwaway script. This is the starting point the new prompt is compared with.

| Bar | All 12 calls | Held-out calls |
|---|---|---|
| Kind as in the key | 81% (25 of 31) FAIL | 80% (8 of 10) PASS (within one) |
| Severity as in the key | 81% (25 of 31) FAIL | 80% (8 of 10) PASS (within one) |
| Recall, precision, lines | 97%, 100%, 97% PASS | 91%, 100%, 90% PASS |
| Top three themes | no FAIL (pricing is 4th) | not measured |
| Summaries with he/she/him/her/his/hers | 2 FAIL | 2 FAIL |

## The bars, as written before any run
| Bar | All 12 calls | Held-out calls |
| --- | --- | --- |
| Kind as in the key | at least 90% | at least 90%, less one item |
| Severity as in the key | at least 90% | at least 90%, less one item |
| Recall, precision, lines | no lower than run 2 (97%, 100%, 97%) | as PQ-03's held-out bars |
| Top three themes | the key's top three, in any order | not measured |
| Summaries with he/she/him/her/his/hers | 0 | 0 |

If a bar fails, nothing is tuned on the held-out calls; the reviewer decides the next step. The PRD's own bars (grouping and the safety bars among them) still apply and are in the table below these.

## The owner's live run (the builder did not run it)
After the reviewer has merged this round:

```
git switch main && git pull --ff-only
PINQUOTE_LIVE_GO=yes npm run day0
```

Free model (`openai/gpt-oss-120b` on Groq), cost $0 as in run 2, 13 calls, up to about 13 minutes. It rewrites `docs/day0/DAY0-RESULTS.md`; run 2's version stays in git.

## The prompt's new words
In `EXTRACT_SYSTEM`; the grouping prompt is unchanged.

> kind is one of:
> - pain: something the product does today that is broken, slow or confusing, even when the customer says they may leave over it
> - request: something missing that the customer wants the product to do, even when doing without it costs them time
> - churn_risk: the price, the plan or the product as a whole may make the customer leave or stop paying
> - praise: something the customer likes or says works well
>
> summary: one plain sentence that calls the speaker "the customer". Never write their name, "he", "she", "him", "her", "his" or "hers".
>
> severity, by this rubric. Judge each finding by what the customer says about that point, and take the first level that fits, from the top:
> - blocker: the customer cannot do the job, pays for a workaround, or says they may leave. Examples: "the books are wrong, so the month cannot be closed"; "will price up other software before renewing".
> - major: it costs them time or money again and again, and a workaround exists. Examples: "converts each foreign invoice by hand every week"; "sends reminder emails by hand every Friday".
> - minor: an annoyance they live with. Examples: "waits a while for each receipt photo to be read"; "downloads reports one at a time every quarter".
> Praise has no severity: use null. Every other finding has one.

## GitHub
`verify` and `e2e` both passed on `9046970`, the last commit with code or tests. The commit that adds this line changes only this report.

## Screenshots
None new: no page changed.

## Checker
- **First run: READY.** No item MISSED or PARTLY, no quiet shortcut. It found that the rubric's examples also fit held-out findings (now in Questions 1), one overstated sentence in this report, one DRAFT string not listed, a shortcut not written in the project's form, and no test telling the held-out precision row from the lines row. All fixed or reported.
- **Second run, on those fixes: READY.** Open: the new test does not tie the held-out recall row to a value of its own.

## Live runs
None. No AI call was made, 0 tokens, cost $0. Prompt hash `f875b9d90771` (dry run).

## New wording (DRAFT)
No page changed. These are new in the results file of a live run; numbers and theme names are examples that code fills in.

- Heading: "Bars for kind, severity and order, written before the run"
- "These bars: PASS." and "These bars: FAIL."
- Table: "Bar", "All 12 calls", "Result", "Held-out calls"; "Kind as in the key", "Severity as in the key", "Recall", "Precision", "Kept quotes on the right lines", "Top three themes", "Summaries with he/she/him/her/his/hers"
- Bars in the table: "at least 90%", "at least 90%, less one item", "no lower than run 2: 97% (31 of 32)", "no lower than run 2: 100% (35 of 35)", "no lower than run 2: 97% (34 of 35)", "at least 80%, within one item", "at least 85%, within one item", "at least 95%, within one item", "the key's top three, in any order", "not measured", "yes", "no"
- "Kind as in the key: all 12 calls 81% (25 of 31), 4 held-out calls 80% (8 of 10). Severity as in the key: all 12 calls 81% (25 of 31), 4 held-out calls 80% (8 of 10)."
- "Top three themes: Bank feed reliability issues (the key's: Bank sync misses or duplicates transactions); … The key's top three: Bank sync misses or duplicates transactions; The jump in price to the Business plan; 1 of these, tied: Invoices in other currencies or Automatic late-payment reminders."
- "(the key's: none)", when a theme of the model's stands for none of the key's
- "Top three themes: none.", when the model has no problem theme
- Heading: "Summaries that say he or she"; the reason on each: "he, she, him, her, his or hers"

## Assumptions made
- **The key's third place is a tie.** "Invoices in other currencies" and "Automatic late-payment reminders" have the same score (8), customers (4) and findings (4); only their names order them. Either one counts as third.
- **A model theme stands for one theme of the key's**, by the same one-to-one matching as the grouping measure. A theme split in two cannot count twice.
- **Run 2's floors are its exact figures** (31 of 32, 35 of 35, 34 of 35), not the rounded 97%: 32 of 33 right lines also prints as 97% and fails.
- **Every summary the model sends is checked**, a dropped finding's too. Theme names are not: the round names summaries only.
- **"Take the first level that fits, from the top"** was added, because paying for a workaround (blocker) and losing money again and again (major) can both fit.
- **The kind definitions say which wins** (a broken thing stays a pain; a missing thing is a request), written after reading run 2's mistakes on the seen calls only.
- **"Every other finding has one"** was added: run 2 sent one request with no severity.
- **The prompt also asks for no name** in a summary. The check does not look for names.
- **The bars go into the results through the code that writes it.** Run 2's file is left as the run wrote it.
- **The old line "Kind as in the key … Severity as in the key …"** under "Reported, no bar" is gone: the new line replaces it.
- **`docs/HANDOFF.md` did not exist** and was made.

## Questions
- For the reviewer:
  1. **The held-out kind and severity bars can say little about the new prompt.** Run 2 already passes both at 8 of 10. And the rubric's examples, though taken from seen calls only, describe problems the held-out calls also raise: the checker counted about 6 of the 8 held-out findings that carry a severity as mirrored by an example. So the held-out figures are flattered as well as the seen ones. Is that acceptable, or should the examples go, the held-out bar be stricter, or new held-out calls with other problems be keyed, before the run? I did not reword the examples after learning this, as that would be tuning on the held-out calls.
  2. **Severity agreement counts praise as right**, as neither side gives it a severity (6 of the 32 planted findings). Should severity be read on problems and requests only?
  3. Is "either of the tied two" right for the key's third place?
- For the owner, one step at a time:
  1. After the merge, run the two commands under "The owner's live run".

## The 4D lines
- **Measured:** AI metrics: none new, as no call was made; run 2 re-read by the new code is above. User metrics: none, as there are no users. Code, apart from both: 209 tests and 12 browser tests.
- **Cut, and why:** nothing from this round's list. The separate severity judge waits for a failed bar, as the round says.
- **Left for Deploy** (feedback, monitoring, improvement): "This is wrong" with the reason "wrong severity" is how a user would test this rubric; the golden set runs before every prompt change, and a change ships only if no gate falls.

## Closing lines
- **Out of scope this round:** the live run, a severity judge, the new look, any change to the demo's data (its summaries still say "her" twice).
- **One failure that would surprise a junior engineer:** a bar written as "90%, less one item" is passed by 80% when there are 10 items.
- **Predicted against actual** (when the round file predicted a number): none predicted.
- **Did we solve the right problem?** The order is the right thing to fix, but whether the rubric fixes it is unknown until the owner's run, and the held-out calls can say less about it than the bars suggest.

The rubric was written from the eight seen calls. I did not open the four held-out transcripts while writing it; I had seen their entries in the key and their quotes in the tests' hand-written answers. The calls share their problems, so an example from a seen call can still fit a held-out one (Questions, 1).
