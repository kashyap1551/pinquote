# PQ-12 report: one command for the live check, and the words to approve in one list

**Status:** DONE. No AI call and no network call was made by the builder, apart from git's. GitHub's checks are recorded under "Checks".

## Decide before merging

1. **What PASS means** (`src/lib/day0/liveCheck.ts`, `judge`):
   - Day 0's bars on all 12 calls, and on the 4 held-out calls within one item.
   - The same bars on set B, within one item, without grouping (set B is never grouped).
   - The zero-tolerance gates on each, the pronoun gate among them.
   - "Ask" answers with at least one sentence that survives its gate.
   - PQ-05's stricter bars are **not** part of it. Kind, severity and the top three are shown with no bar.
2. **The check is not the whole live route.** It sends exactly the extraction requests live mode sends (a test compares them), the same grouping prompt, and asks through the real "Ask" handler. It does **not** go through `/api/live` over HTTP, and it reads one call at a time where live mode reads four at once. So a rate limit on four at once, or the host's 300 seconds, would first show in the checks of `docs/DEPLOY.md` after live mode is on.
3. **The cost estimate uses a price written from memory,** set high on purpose ($1 and $2 for a million input and output tokens), since the round allows no network call. It gives at most $0.19. OpenRouter reports the real cost with each answer.
4. **A FAIL on precision may be wrong.** The bar is read before the reviewer judges the findings the key does not hold; the results list them.
5. **CLAUDE.md rule 6 says live calls happen only in `npm run day0` and `npm run eval`.** `npm run live-check` is now a third, as this round asks. The builder did not change the rule.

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
| A. Records | yes | `docs/DECISIONS.md` | Two dated lines; committed with the round file and `NEXT.md`. |
| B. The live check | yes | `src/lib/day0/liveCheck.ts`, `scripts/liveCheck.ts`, `package.json`, `src/lib/ai/models.ts`, `src/lib/day0/report.ts` (four helpers exported), `tests/liveCheck.test.ts`, `tests/fixtures/dryRun.ts`, `tests/ciConfig.test.ts`, `docs/DEPLOY.md` | `docs/DEPLOY.md` said no command existed; its stage 2 now makes the key first, then runs the check. |
| C. Words to approve | yes | `docs/WORDS-TO-APPROVE.md`, `tests/words.test.ts`, `tests/fixtures/approved-words.json` | 130 rows. |
| D. Checks | yes | | See below. |
| E. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## Checks
- `npm run verify`: exit 0, 427 tests passed, 0 skipped; build and bundle scan OK.
- `npm run e2e`: exit 0, 76 passed, 0 skipped.
- **Break checks,** each seen red and restored:
  1. No `PINQUOTE_LIVE_GO`: the command printed "Nothing was sent" and exited 1. With that guard removed from the code, its test failed.
  2. `zdr` taken out of the provider options: the dry run stopped before any call and exited 1, and the tests failed.
  3. `--max-usd=0.10`, below the estimate: the command stopped and exited 1. With that guard removed from the code, its test failed.
- The words test was seen red twice: with a sentence changed in the code, and with words typed straight into a page. Restored.

## Screenshots
None: no page changed.

## Checker
Not run yet.

## Live runs
None.

## New wording (DRAFT)
No page has a new sentence. These are new in the live check's terminal and results file, which the owner and the reviewer read, and in `docs/DEPLOY.md`:
- "Live check: PASS" and "Live check: FAIL"
- "**A dry run: every answer below is made up. It says nothing about the AI.**"
- "Stopped before any call: a request would not ask for zero data retention (zdr: true) and no data collection (data_collection: "deny")."
- "Every request asks for zero data retention (zdr: true) and no data collection (data_collection: "deny")."
- "Stopped before any call: the estimated cost, at most $0.19, is above the cap of $0.10."
- "Nothing was sent. A real run needs PINQUOTE_LIVE_GO=yes, typed by the owner. To try the command with no key: npm run live-check -- --dry"
- "Nothing was sent: the live check never runs in CI."
- "Unknown argument or cap. Nothing was sent. Use: npm run live-check -- [--dry] [--publish] [--max-usd=0.50]"
- "A dry run's answers are made up, so they are not published. Nothing was done."
- "Read each sentence against its quotes: code cannot tell whether a quote bears its sentence out."
- "Every count shown is made by code and the AI is asked for none. The tests hold that; this run does not measure it."
- The results file's headings and table labels: run `npm run live-check -- --dry` to read it whole.

## Assumptions made
- **The question** is "What goes wrong with the bank feed?", one of the demo's examples: the invented calls plainly answer it.
- **The cap is named `--max-usd=`.** A token cap of 115,000 also holds the run, so that the estimate stays true.
- **The check refuses to run for real when `CI` is set,** beyond needing the go.
- **A dry run cannot be published,** so made-up results never stand in `docs/day0/`.
- **No going on where a run stopped,** unlike `npm run day0`: each run has its own folder.
- **The words list covers the site.** `README.md` is named in it, not copied. The AI's theme names and summaries and the invented calls are not our sentences. The demo's example answers are listed.
- **"Still DRAFT"** is everything not recorded as approved: PQ-04's, PQ-05d's and PQ-06's words are approved, so the list holds PQ-09's to PQ-11's, and the older ones a visitor first saw in PQ-09.
- **The words test also fails on text typed straight into a page,** which it could not otherwise see.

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
- **One failure that would surprise a junior engineer:** a safety check that reads the `PROVIDER` constant proves nothing about what is sent; the check reads the body the client builds, with a fetch that answers on this computer.
- **Predicted against actual** (when the round file predicted a number): no number was predicted.
- **Did we solve the right problem?** For the owner's first real check, yes: it is one command. Whether live mode works on OpenRouter is still unknown until it is typed.
