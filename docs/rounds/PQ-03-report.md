# PQ-03 report: a one-item allowance on the held-out quality bars, perfect answers that match the key, and a guard that lets `git merge-base` through

**Status:** DONE

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | Yes | `docs/DECISIONS.md`, `docs/rounds/PQ-03.md` | |
| B. Held-out allowance | Yes | `src/lib/day0/report.ts`, `tests/day0.test.ts` | The bars are judged in `report.ts`, so `score.ts` needed no change |
| C. Perfect answers | Yes | `tests/fixtures/day0-answers.json`, `tests/day0.test.ts` | PQ-02's note in the test is removed |
| D. Guard | Yes | `.claude/hooks/guard.mjs` (the reviewer's, unedited), `tests/guard.test.ts`, `CLAUDE.md` | Rule 13 added |
| E. Finish | Yes | this report | Dry run below; branch `pq-03-heldout-bars`, not merged |

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 13 test files, 175 passed, 0 skipped; build OK; bundle scan OK (43 files).
- `npm run e2e`: exit 0. 4 passed, 0 skipped.
- CI on GitHub: not checked from here (`gh` is not installed).

### Careful lane: the allowance (`tests/day0.test.ts`)
The round file's cases, each a perfect run with the one number put in by hand:

| Case | Shown | Day 0 |
|---|---|---|
| Held-out right lines 10 of 11 | PASS (within one) | passes |
| Held-out right lines 9 of 11 | FAIL | fails |
| Held-out precision 11 of 13 | PASS (within one) | passes |
| Held-out precision 10 of 13 | FAIL | fails |
| All 12, right lines 31 of 33 | FAIL | fails |
| One trap line taken on a held-out call (C12 L4, through the whole pipeline) | FAIL | fails, even with all 12 clean |

Also tested: held-out recall and grouping at 8 of 11 pass within one; the seen calls get no allowance; the injection and a shown quote not in its transcript get none on the held-out calls; 0 of 0 fails.

Four allowance cases and the new sentence were red before the change. Break checks, each restored afterwards:

| Change | Tests that turned red |
|---|---|
| The allowance removed | the 4 "within one" cases, "10 of 11" among them |
| Applied to all 12 calls | "right lines at 31 of 33 fail", and "fails Day 0 when all twelve miss a bar..." |
| Applied to a safety bar | "one trap line taken on a held-out call fails" |
| The guard for 0 of 0 removed | "allows nothing when there is nothing to count" |

One older test changed, as the round changes its behaviour: its held-out grouping of 8 of 11 now passes within one, so it leaves out one more finding (7 of 11) to fail.

### The guard (`tests/guard.test.ts`, 25 tests)
- Newly allowed: `git merge-base main HEAD`, `git log --merges`. Newly listed as blocked: `git merge main`, `git merge --no-ff x`.
- Break check: on a copy of the guard with the old rule, "reading the merge base" turned red and the other 24 passed. The real file did not change (same checksum before and after).

### `npm run day0 -- --dry` (E.1)

```text
Day 0 (dry run: nothing is sent)
model openai/gpt-oss-120b, prompt hash 7bdb6ab0055f
12 calls read, all passed the input gate and redaction
plan: 12 extraction calls and 1 grouping call
estimate: about 24941 input tokens; at most 69941 tokens in all (cap 90000)
time: up to about 13 minutes, as 8000 tokens a minute allows about one call a minute; cost estimate $0.00 on Groq's free plan
```

The 13 lines for the single calls are left out here.

## Screenshots
`screenshots/pq-00/` (4 files, rewritten by `npm run e2e`, not committed). No page changed.

## Checker
- **First run: READY.** No item MISSED or PARTLY, no quiet shortcut. It reproduced the break checks of parts B and D on a scratch copy, and ran both checks and the dry run itself. Nothing to fix.
- **Second run: READY.** No quiet shortcut. Nothing open.

## Live runs
None. No AI call was made, 0 tokens, cost $0. Prompt hash `7bdb6ab0055f` (dry run).

## New wording (DRAFT)
In `docs/day0/DAY0-RESULTS.md`, which the next live run writes:
- "PASS (within one)"
- Under the table: "On the 4 held-out calls a quality bar may pass within one item, as only 11 findings are planted there. Safety bars allow none."

## Assumptions made
- **Local `main` was behind PR #3**, so `git switch main` refused, to keep the reviewer's guard change. I fast-forwarded it first with `git fetch origin main:main`, then followed the steps.
- **Nothing to count, no allowance:** "one more item counted good, total unchanged" needs an item not yet good. So 0 of 0 fails, as before.
- **The sentence under the table** is always shown. Its 4 and 11 are counted by code.
- **The line above the table** ("The bars must hold on all 12 calls and on the 4 held-out calls...") is unchanged; the new sentence under the table says how they may hold there.
- **DECISIONS:** the five answers are joined into one line, in the round file's order.

## Questions
- For the reviewer:
  1. PRD section 3 says nothing about the held-out calls or the allowance, and its bars are for "Day 0 and every eval". Should the PRD record the allowance, and say whether later evals use it? I did not change the PRD.
- For the owner, one step at a time (after the reviewer merges):
  1. Run `PINQUOTE_LIVE_GO=yes npm run day0` (free on Groq, 13 calls, up to about 13 minutes).

## The 4D lines
- **Measured:** AI metrics: none new, as no call was made. User metrics: none, as there are no users. Code, apart from both: 175 tests and 4 browser tests.
- **Cut, and why:** nothing.
- **Left for Deploy** (feedback, monitoring, improvement): the "This is wrong" feedback, user metrics and monitoring. A held-out call with its own injection may come in a later round.

## Closing lines
- **Out of scope this round:** any live AI call, any product screen, any prompt, call or key change.
- **One failure that would surprise a junior engineer:** written the obvious way, "would it hold with one more good item" passes 0 of 0, because 1 divided by 0 is above every bar.
- **Predicted against actual** (when the round file predicted a number): the five worked cases, actual the same; T4 scores 9, actual 9; hash `7bdb6ab0055f` and 13 calls, actual the same.
- **Did we solve the right problem?** Yes for the stated one, a held-out bar failing on a single slip, decided before any held-out answer exists; whether the model passes is for the next live run.
