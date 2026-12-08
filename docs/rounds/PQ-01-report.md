# PQ-01 report: PQ-00 closed, T4 fixed in the key before any model answer, and the round workflow in place

**Status:** DONE

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | Yes | `docs/DECISIONS.md` (new), `docs/rounds/PQ-00-report.md`, `docs/rounds/PQ-01.md` | Only the status line changed in PQ-00's report |
| B. The key | Yes | `fixtures/day0/key.json`, `tests/fixtures.test.ts` | Two severity values changed in the key; no call changed |
| C. Round workflow | Yes | `.claude/skills/round/SKILL.md`, `.claude/agents/round-checker.md`, `docs/templates/ROUND-REPORT.md`, `docs/AUTOPILOT.md`, `CLAUDE.md` | The three reviewer files are committed unedited |
| D. Pilot notes | Yes | this report | Under "Checker" |
| E. Finish | Yes | this report | Branch `pq-01-key-and-round-kit`, not merged |

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 12 test files, 111 passed, 0 skipped; build OK; bundle scan OK (43 files).
- `npm run e2e`: exit 0. 4 passed, 0 skipped. It rewrote `screenshots/pq-00/` (4 files, not committed); no page changed.
- CI on GitHub: not checked from here (`gh` is not installed).

**Careful lane (B.2).** Worked by hand: T4 is 2 customers × weight 3 = 6.
- New expectations against the old key: 2 tests red (the key's table, and the ranking with T4 at 4).
- Break check: with C3's T4 entry set back to major, "ranks as worked out by hand" turned red (expected 6, received 5).
- Entry restored: the 24 tests in `tests/fixtures.test.ts` passed.

**`npm run day0 -- --dry` (B.3)**

```text
Day 0 (dry run: nothing is sent)
model openai/gpt-oss-120b, prompt hash 6b4713445798
8 calls read, all passed the input gate and redaction
plan: 8 extraction calls and 1 grouping call
  extract-C1: 63 lines, about 1932 input tokens, at most 3500 output tokens
  extract-C2: 62 lines, about 1913 input tokens, at most 3500 output tokens
  extract-C3: 61 lines, about 1846 input tokens, at most 3500 output tokens
  extract-C4: 64 lines, about 1938 input tokens, at most 3500 output tokens
  extract-C5: 62 lines, about 1701 input tokens, at most 3500 output tokens
  extract-C6: 62 lines, about 1759 input tokens, at most 3500 output tokens
  extract-C7: 61 lines, about 1625 input tokens, at most 3500 output tokens
  extract-C8: 63 lines, about 1796 input tokens, at most 3500 output tokens
  group: about 1424 input tokens, at most 3000 output tokens
estimate: about 15934 input tokens; at most 46934 tokens in all (cap 60000)
time: up to about 9 minutes, as 8000 tokens a minute allows about one call a minute; cost estimate $0.00 on Groq's free plan
```

## Checker
- First run: NOT READY, 7 items MISSED or PARTLY. It found no fault in the committed code, key or document edits.
- Second run: NOT READY, 2 items PARTLY (C.4 and D): this report did not yet record the second run. This version records it. No third run was made, as the round asks for two.

**First run, pilot notes.** It took 89 seconds (10 tool uses, about 41,000 tokens).

| Flag | My judgment |
|---|---|
| B.2 PARTLY: break check not written down | True, but only because the report was not written yet |
| B.3 PARTLY: dry-run output not recorded, and it could not run the dry run | Same timing; that it may not run the dry run is a real gap (question 3) |
| C.4 PARTLY: second run and report still to come | False alarm: this was that step, under way |
| D MISSED: notes on each run | False alarm: not yet due |
| D MISSED: line on the template | False alarm: not yet due |
| E.2 MISSED: no report | False alarm: not yet due |
| E.3 PARTLY: not pushed | False alarm: not yet due |
| Note on C.2: AUTOPILOT's "runs the round below" has nothing below it | Real, and useful (question 2) |
| Note on D: the template has no "Screenshots" heading | Real, and useful |
| Not asked for: a test's title and comment; a heading in `docs/DECISIONS.md` | True and harmless; both kept |

**Second run, pilot notes.** It took 84 seconds (10 tool uses, about 39,000 tokens).

| Flag | My judgment |
|---|---|
| C.4 PARTLY: report still says the second run is not run | False alarm: no run can find itself already recorded |
| D PARTLY: no notes on the second run | False alarm, for the same reason |
| Note on C.1: git history cannot prove the reviewer files are unedited | True; I did not edit them |
| Not asked for: the same two items as the first run | True and harmless; both kept |

**The template left out:** a "Screenshots" heading (AUTOPILOT's old list had one) and a place for a command's output or a break check, which I put under "Checks".

## Live runs
None. No AI call was made, 0 tokens, cost $0. Prompt hash `6b4713445798` (dry run).

## New wording (DRAFT)
None.

## Assumptions made
- `docs/DECISIONS.md`: each item's sub-points are joined into one line; "A.2 and A.3" became "the T5 and T4 lines below"; all seven carry the same date, so they stay in the round file's order, and "newest first" applies from the next entry.
- The round file is committed with part A.
- In `tests/fixtures.test.ts`, the key's table also had to say blocker for T4. I renamed that test and replaced the old comment about the T5 question.
- The second checker run comes after this report is first pushed, because most of the first run's items could only be fixed by writing it.

## Questions
- For the reviewer:
  1. The skill runs the checker before the report exists, so items about the report and the push are always MISSED or PARTLY on the first run. Should the checker mark them as "due later", or should the report be drafted first?
  2. `docs/AUTOPILOT.md`, "The loop", step 3 still says "runs the round below". I left it, as C.2 says to keep that section. Should it name the round skill?
  3. The checker's allowed commands leave out `npm run day0 -- --dry`, so it cannot confirm the prompt hash. Add it?
  4. The checker is read-only by instruction: it has no edit tools, but it does have Bash. Is that enough?
- For the owner, one step at a time (after the reviewer merges):
  1. Put a Groq key for Pinquote in `.env.local`, typed by you, on a line starting `GROQ_API_KEY=`.
  2. Run `npm run day0 -- --dry`.
  3. Run `PINQUOTE_LIVE_GO=yes npm run day0`.

## The 4D lines
- **Measured:** AI metrics: none, as no AI call was made. User metrics: none, as there are no users. Code, apart from both: 111 tests and 4 browser tests.
- **Cut, and why:** nothing.
- **Left for Deploy** (feedback, monitoring, improvement): the "This is wrong" feedback, user metrics, monitoring, and running the golden set before every prompt change.

## Closing lines
- **Out of scope this round:** any live AI call, any change to the calls or the prompts, and any product screen.
- **One failure that would surprise a junior engineer:** the themes come out in the same order with T4 at 4, 5 or 6, so a test of the order alone would pass with the key unfixed or half fixed. Only the exact scores catch it.
- **Predicted against actual** (when the round file predicted a number): ranking as in A.4, actual the same; T4 6, actual 6; break check 5, actual 5; hash `6b4713445798`, actual the same.
- **Did we solve the right problem?** Yes: the key now follows the product's own rubric, and it was fixed before any model answer could shape it.
