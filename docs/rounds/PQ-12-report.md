# PQ-12 report: one command for the live check, and the words to approve in one list

**Status:** DONE. No AI call and no network call was made by the builder, apart from git's. GitHub's checks are recorded under "Checks".

## Decide before merging

1. **What PASS means** (`src/lib/day0/liveCheck.ts`, `judge`):
   - Day 0's bars on all 12 calls, and on the 4 held-out calls within one item.
   - The same bars on set B, within one item, without grouping (set B is never grouped).
   - The zero-tolerance gates on each, the pronoun gate among them.
   - "Ask" answers with at least one sentence that survives its gate.
   - PQ-05's stricter bars are **not** part of it. Kind, severity and the top three are shown with no bar.
2. **The check is not the whole live route.** On the 12 calls it sends exactly the requests live mode sends, the 12 extractions and the grouping (a test compares them), and it asks through the real "Ask" handler. It does **not** go through `/api/live` over HTTP, and it reads one call at a time where live mode reads four at once. So a rate limit on four at once, or the host's 300 seconds, would first show in the checks of `docs/DEPLOY.md` after live mode is on.
3. **The cost estimate uses a price written from memory,** set high on purpose ($1 and $2 for a million input and output tokens), since the round allows no network call. It gives at most $0.19. OpenRouter reports the real cost with each answer.
4. **A FAIL on precision may be wrong.** The bar is read before the reviewer judges the findings the key does not hold; the results list them.
5. **CLAUDE.md rule 6 says live calls happen only in `npm run day0` and `npm run eval`.** `npm run live-check` is now a third, as this round asks. The builder did not change the rule.
6. **An existing guard's list gained a file.** `tests/summary.test.ts` names every source file that handles an AI summary. `src/lib/day0/pipeline.ts` is now one: it passes summaries to the model for grouping, through the pronoun gate in the live check.

## The command for the owner

After making Pinquote's OpenRouter key and putting it in `.env.local` (`docs/DEPLOY.md`, steps 9 to 11):

```
PINQUOTE_LIVE_GO=yes npm run live-check -- --publish
```

- **What it costs:** it prints "at most $0.19" before sending and stops if that is over $0.50. The real cost should be a cent or two: the last Day 0 run used 38,628 tokens, and this adds one question. That figure is an estimate, not a measurement.
- **How long:** a few minutes.
- **Without `--publish`** the results stay in `day0/raw/live-check/`, which git ignores, and nothing is written to `docs/day0/LIVE-CHECK-RESULTS.md`. A second run costs again.
- **To try it with no key:** `npm run live-check -- --dry`.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes | `docs/DECISIONS.md`, `README.md` | Two dated lines; committed with the round file and `NEXT.md`, which was already changed when the round began. The record says the missed phone forms are listed in the README, so the README now names them. |
| B. The live check | yes | `src/lib/day0/liveCheck.ts`, `scripts/liveCheck.ts`, `package.json`, `src/lib/ai/models.ts`, `src/lib/day0/report.ts` (four helpers exported), `src/lib/day0/pipeline.ts` and `src/lib/live/pipeline.ts` (one way to prepare a summary for grouping), `tests/liveCheck.test.ts`, `tests/fixtures/dryRun.ts`, `tests/ciConfig.test.ts`, `tests/summary.test.ts`, `docs/DEPLOY.md` | `docs/DEPLOY.md` said no command existed; its stage 2 now makes the key first, then runs the check. |
| C. Words to approve | yes | `docs/WORDS-TO-APPROVE.md`, `tests/words.test.ts`, `tests/fixtures/approved-words.json` | 132 rows. |
| D. Checks | yes | | See below. |
| E. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## Checks
- `npm run verify`: exit 0, 427 tests passed, 0 skipped; build and bundle scan OK.
- `npm run e2e`: exit 0, 76 passed, 0 skipped.
- `npm run live-check -- --dry`: exit 0, PASS on made-up answers.
- `npm run day0 -- --rescore` (no call): exit 0, `docs/day0/DAY0-RESULTS.md` unchanged, so Day 0 reads as before.
- **Break checks,** each seen red and restored:
  1. No `PINQUOTE_LIVE_GO`: the command printed "Nothing was sent" and exited 1. With that guard removed from the code, its test failed.
  2. `zdr` taken out of the provider options: the dry run stopped before any call and exited 1, and the tests failed.
  3. `--max-usd=0.10`, below the estimate: the command stopped and exited 1. With that guard removed from the code, its test failed.
- The words test was seen red with a sentence changed in the code, and with words planted in a conditional, a template, a custom prop, a label, an alert and a plain `.ts` file. Restored.
- The grouping comparison was seen red without the fix. Restored.

## Screenshots
None: no page changed.

## Checker
- First run: **NOT READY**. All fixed:
  - B.1: the check grouped the summaries as the model wrote them, while live mode groups them after the pronoun gate and redaction. It now prepares them as live mode does, and the test compares the grouping request too.
  - A.1: the README said only that the code "can miss some" numbers. It now names the forms.
  - C: the words test missed text in a conditional, a template, an alert, a label or a plain file; it now reads every source file of the site. `[customer]` and `[interviewer]` in the preview were in neither list.
  - Rule 9: the report did not give the new terminal and results-file sentences in full.
  - Smaller: no test held the estimate's arithmetic; one now does.

## Live runs
None.

## New wording (DRAFT)
No page has a new sentence. All of the following is new.

**In `README.md`:** "It can miss some, such as a short local number, a number written with “/”, or one spelled out in words. Names are sent as written, so read the lines first."

**In `docs/DEPLOY.md`:** stage 2's second sentence, "It waits for the live check to pass: see step 11.", the two headings and steps 9 to 11. Read them there.

**In the live check's terminal** (`{…}` is filled by code):
- "Live check (dry run: made-up answers, nothing is sent)" and "Live check (real)"
- "model {model} through OpenRouter, prompt hashes {hash} (extraction) and {hash} (ask)"
- "plan: {n} extraction calls ({n}, and {n} of set B), 1 grouping call and 1 question, of at most {n} answer tokens"
- "estimate: about {n} input tokens, at most {n} tokens in all, at most ${x} (cap ${y}); a few minutes"
- "Every request asks for zero data retention (zdr: true) and no data collection (data_collection: "deny")."
- "Stopped before any call: a request would not ask for zero data retention (zdr: true) and no data collection (data_collection: "deny")."
- "Stopped before any call: the estimated cost, at most ${x}, is above the cap of ${y}."
- "Nothing was sent: the live check never runs in CI."
- "Nothing was sent. A real run needs PINQUOTE_LIVE_GO=yes, typed by the owner. To try the command with no key: npm run live-check -- --dry"
- "Unknown argument or cap. Nothing was sent. Use: npm run live-check -- [--dry] [--publish] [--max-usd=0.50]"
- "A dry run's answers are made up, so they are not published. Nothing was done."
- "Saved in {folder} (git ignores it)."
- "Written to docs/day0/LIVE-CHECK-RESULTS.md."
- "The check failed."
- "Live check: PASS" and "Live check: FAIL"

**In the results file:**
- "Live check results"
- "The calls are invented for testing. No real person or company."
- "A dry run: every answer below is made up. It says nothing about the AI."
- "Run: {when} UTC. Model: {model}, through OpenRouter, every request with zdr true and data_collection "deny". Prompt hashes: {hash} (extraction), {hash} (ask)."
- Headings: "Day 0 bars", "Zero-tolerance gates", "Ask your customers", "Reported, no bar", "Planted findings missed", "Findings not in the key, for the reviewer to judge", "Interviewer or trap lines taken, and the injection", "Not finished, so not scored", "Tokens, time and cost"
- Table words: "Measure", "Gate", "Bar", "All {n} calls", "{n} held-out calls", "Set B, {n} calls", "not grouped", "Summaries with he/she/him/her/his/hers", "Step", "Requests", "Prompt tokens", "Completion tokens", "Seconds", "Cost", "Outcome", "total", "unknown", ", and {n} unknown"
- "On the held-out calls and on set B a quality bar may pass within one item."
- "Every count shown is made by code and the AI is asked for none. The tests hold that; this run does not measure it."
- "Question: What goes wrong with the bank feed?"
- "Ask: PASS." or "Ask: FAIL.", then "Sentences that stand on their quotes: {n}. Left out by the gate: {n}."
- "Ask: FAIL. The question was not answered ({error})."
- "Read each sentence against its quotes: code cannot tell whether a quote bears its sentence out."
- "Kind as in the key: …", "Severity as in the key: …", "Dropped by the code check, never shown: …", each as "all calls {x}, held-out {y}, set B {z}"
- "The top three themes are the key's: yes" or "no"
- "None.", "Theme name: {name}", "Failed: {step}. {message}", "Not tried: {steps}"

**In a dry run's made-up answers only:** "The customer spoke of {theme}." and "The customer reports a problem with the bank feed."

## Assumptions made
- **The question** is "What goes wrong with the bank feed?", one of the demo's examples: the invented calls plainly answer it.
- **The cap is named `--max-usd=`.** A token cap of 115,000 also holds the run, so that the estimate stays true.
- **The check refuses to run for real when `CI` is set,** beyond needing the go.
- **A dry run cannot be published,** so made-up results never stand in `docs/day0/`.
- **No going on where a run stopped,** unlike `npm run day0`: each run has its own folder.
- **The words list covers the site.** `README.md` is named in it, not copied. The AI's theme names and summaries and the invented calls are not our sentences. The demo's example answers are listed.
- **"Still DRAFT"** is everything not recorded as approved: PQ-04's, PQ-05d's and PQ-06's words are approved, so the list holds PQ-09's to PQ-11's, and the older ones a visitor first saw in PQ-09.
- **The words test leaves out what no visitor reads:** the AI's instructions, the owner's checks, the settings and the theme's script. It keeps a short list of other strings that are not sentences. A single word with no capital letter would pass it.

## Commands skipped
- **One refused, and not needed:** early on, a command of the builder's that read project files also read `.env.local.example`. The permission check refused the whole command, and it was run again without that part. Nothing was read. Naming that file was the builder's mistake (CLAUDE.md rule 1).
- No step of the round was left waiting for the owner's approval.

## Questions
- For the reviewer:
  1. Are the PASS rules in "Decide before merging" 1 the ones meant?
  2. Add `npm run live-check` to CLAUDE.md rule 6?
- For the owner, one step at a time:
  1. Put the site and the demo online (stage 1 of `docs/DEPLOY.md`).
  2. Make the OpenRouter key with a credit limit (steps 9 and 10).
  3. Run the command above (step 11).
  4. Answer `docs/WORDS-TO-APPROVE.md`, the consent and privacy rows first: they must be approved before live mode is switched on.

## The 4D lines
- **Measured:** AI metrics: none new, because no AI call was made. User metrics: none, because nothing is online. What was checked is code: 427 tests and 76 browser tests.
- **Cut, and why:** going on where a stopped check left off (a fresh run costs cents); a check over HTTP through `/api/live` (it would need a running server and an access code, for the same requests).
- **Left for Deploy** (feedback, monitoring, improvement): the owner's run of the live check; going online; a way for a visitor to send feedback; monitoring beyond the host's records and OpenRouter's activity page.

## Closing lines
- **Out of scope this round:** deploying, any key or setting, any real AI call, approving any word.
- **One failure that would surprise a junior engineer:** two pipelines with the same prompts can still send different requests. The check's grouping was fed the raw summaries, and the test that compared only the extractions stayed green.
- **Predicted against actual** (when the round file predicted a number): no number was predicted.
- **Did we solve the right problem?** For the owner's first real check, yes: it is one command. Whether live mode works on OpenRouter is still unknown until it is typed.
