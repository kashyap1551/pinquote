# PQ-13 report: live mode's records, the live results file, and why the top three differ

**Status:** DONE. No AI call was made, `PINQUOTE_LIVE_GO` was not set and no `.env*` file was read.

## Decide before merging

1. **Should code weigh every churn risk as a blocker?** Not built. It would close the gap on the live run (the price theme goes from 7.00, 4th, to 9.00, 2nd) and follows the model's own rubric, which calls "says they may leave" a blocker. But it would **not** close it in the demo (6.75 to 7.50, still 4th), it was thought of after seeing the key, and code would overrule a rating the PRD gives to the AI. The builder's advice is to leave it for now and, in a later round with new held-out calls, try the flat rule "a churn_risk is always a blocker" in the prompt. The prompt already gives "will price up other software before renewing" as a blocker example and that did not hold, so if the flat rule fails too, the code rule is the fallback.
2. **The words list is renumbered.** Rows 1 to 21 are approved and gone, so old row *n* is now row *n* − 21. The words test needs the numbers to start at 1.
3. **The README changed in more than the new section.** Lines that had become false were corrected: "not yet online", "never against a real model", "It stays off until a live check passes", and "A command that scores the live route" under "Not built yet".
4. **The README says the access code is "given on request" and names no way to ask.** No address was added, since none was given for publication.

## What the ranking gap is

The model rated two of the three customers behind the price theme "major" where the key says "blocker", so the theme scores 7.00 instead of 9.00 and comes fourth, below the two themes tied at 8.00. Grouping and tie-breaking play no part in it.

The full account is `docs/day0/RANKING-GAP.md`.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes | `docs/DECISIONS.md` | Five dated lines; committed with the round file and `NEXT.md`. |
| B. Files | yes | `docs/day0/LIVE-CHECK-RESULTS.md`, `docs/WORDS-TO-APPROVE.md`, `tests/fixtures/approved-words.json` | The results file is byte for byte the run's own. The 21 sentences were copied by a script, not retyped. |
| C. The ranking gap | yes | `docs/day0/RANKING-GAP.md` | No fix built: none that needs no AI call and has no product choice in it would change the gap. No prompt changed. |
| D. README | yes | `README.md` | The demo's link is now at the top; "Live mode" comes after "Privacy". |
| E. Checks | yes | | See below. |
| F. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## Checks
- `npm run verify`: exit 0, 428 tests passed, 0 skipped; build and bundle scan OK.
- `npm run e2e`: exit 0, 76 passed.
- The saved answers put through the check's code again (no call) gave the same bars and gates as `docs/day0/LIVE-CHECK-RESULTS.md`.
- No test was added: no code changed.
- GitHub: left to the reviewer (`docs/rounds/NEXT.md`, added during the round, says not to wait for its checks or poll its API; polling had started and was stopped).

## Screenshots
None: no page changed.

## Checker
- First run: **NOT READY**, one item PARTLY (C.3): the analysis proposed a prompt change that did not say the prompt already gives pricing up other software as a blocker example, and the grouping item named a problem with no change. Both fixed; the "Ask" reading step the handoff had dropped is back.
- Second run: **READY**. It noted that the code rule was called "the sure way", which overstated it; now "the fallback".

## Live runs
None by the builder. The owner's run of 01:09 UTC is recorded in `docs/DECISIONS.md` and `docs/day0/LIVE-CHECK-RESULTS.md`.

## New wording (DRAFT)
No page of the site has a new sentence. New in `README.md`:

- "**Try the demo: https://pinquote.vercel.app/demo.** It needs no account or code."
- "**What these results do not show.** They come from invented calls, one model and one test route (Groq). The route live mode uses has its own check, under "Live mode" below."
- "Live mode"
- "Live mode reads your own calls. It is on at https://pinquote.vercel.app, behind an access code that is given on request. Read the privacy page before you send anything."
- "Before it was switched on, a live check sent the invented calls through OpenRouter, with live mode's prompts and checks (2026-12-09, `openai/gpt-oss-120b`: 18 requests, 44 seconds, $0.0043). It **passed**:"
- The table's words: "Measure", "Bar", "All 12 calls", "4 calls held back", "4 further calls", "Recall", "Precision", "Kept quotes on the right lines", "Grouping that agrees with the key", "at least {n}%", "within the one-item allowance", "not grouped".
- "No interviewer or trap line was taken, no planted instruction was obeyed, no shown quote was missing from its call, and no summary said "he" or "she". "Ask your customers" answered one question with 3 sentences, none dropped."
- "With no bar: the kind of finding matched the key in 26 of 31 cases and severity in 24 of 26, and the top three themes were not the key's (why). One run on invented calls does not show how it will do on yours. The full results are in docs/day0/LIVE-CHECK-RESULTS.md."
- "To run your own copy, live mode needs an OpenRouter key of its own with a credit limit, an access code of 16 characters or more, and the switch turned on. The steps are in docs/DEPLOY.md."
- "AI judges for summaries, kinds and severity"

`docs/day0/RANKING-GAP.md` is new and linked from the README: read it there.

## Assumptions made
- **Local `main` was behind** and still held an older `NEXT.md`, so `git switch main` was refused. `main` was fast-forwarded without checking it out, and the branch made from it: the same start the round asks for.
- **"Approved in the way the words test records it"** means the sentences move to `tests/fixtures/approved-words.json` and their rows leave the list.
- **"CLAUDE.md rules 3 and 6 are the owner's own edits"** is recorded as written. `CLAUDE.md` was not touched, and rule 6 on `main` does not name `npm run live-check`.
- **The analysis is in `docs/day0/`,** beside the results it explains.

## Noticed, not fixed
- Nadia's currency point comes out of the live run twice (a pain and a request with the same quote), so a visitor would see one quote twice in a theme.

## Commands skipped
None: no command waited for the owner's approval.

## Questions
- For the reviewer:
  1. The churn-risk rule above: leave it, or build it?
- For the owner, one step at a time:
  1. Look at OpenRouter's activity page for the Pinquote key now and then, to see live use and its cost.
  2. Say how someone should ask for the access code, if the README should name a way.
  3. If not done yet, read the "Ask" answer in `docs/day0/LIVE-CHECK-RESULTS.md` against its quotes: there is no record that it was read.

## The 4D lines
- **Measured:** AI metrics: no new ones; the owner's live check is recorded (all 12 calls: recall 31 of 32, precision 35 of 36, severity as in the key 24 of 26). User metrics: none yet; the only use on record is the owner's own test.
- **Cut, and why:** the churn-risk rule, a new tie rule and the merging of repeated findings (reasons in `docs/day0/RANKING-GAP.md`).
- **Left for Deploy** (feedback, monitoring, improvement): watch OpenRouter's activity page for live use; the three prompt changes, with new held-out calls; a way for a visitor to send feedback.

## Closing lines
- **Out of scope this round:** any AI call, any prompt or ranking change, any setting on Vercel or OpenRouter.
- **One failure that would surprise a junior engineer:** a theme can have exactly the right customers and still drop two places, because two ratings one step low outweigh everything the grouping got right.
- **Predicted against actual** (when the round file predicted a number): no number was predicted.
- **Did we solve the right problem?** Yes for the question asked: the gap has one cause, and it is in the severity the AI gives, not in the counting.
