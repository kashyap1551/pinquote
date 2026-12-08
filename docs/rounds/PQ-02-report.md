# PQ-02 report: quotes in parts, extraction prompt version 2, four held-out calls scored apart, and the guard in place

**Status:** DONE

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | Yes | `docs/DECISIONS.md`, `docs/day0/DAY0-RESULTS-run1.md`, `docs/rounds/PQ-02.md` | Run 1's file is renamed, its content as the run wrote it |
| B. Quote in parts | Yes | `src/lib/evidence/verify.ts`, `src/lib/day0/score.ts`, `tests/verifyQuotes.test.ts`, `tests/day0.test.ts` | The scorer had to learn parts too, or it would have counted every kept parts quote as "not in its transcript" |
| C. Prompt version 2 | Yes | `src/lib/ai/prompts.ts` | New hash `7bdb6ab0055f` |
| D. Held-out calls | Yes | `fixtures/day0/` (C9 to C12, `key.json`), `src/lib/day0/pipeline.ts`, `src/lib/day0/key.ts`, `tests/fixtures.test.ts`, `tests/day0.test.ts`, `tests/fixtures/day0-answers.json` | 63, 63, 60 and 64 lines; 11 planted findings; C11 is SRT |
| E. Scorer and cap | Yes | `src/lib/day0/score.ts`, `report.ts`, `key.ts`, `scripts/day0.ts`, `fixtures/day0/key.json`, `tests/day0.test.ts` | The cap went to 90,000 in part D's commit |
| F. Guard, checker, principles | Yes | `.claude/` (the reviewer's four files), `docs/templates/ROUND-REPORT.md`, `tests/guard.test.ts`, `docs/AUTOPILOT.md`, `CLAUDE.md` | The reviewer's files are committed unedited |
| G. Finish | Yes | this report | Branch `pq-02-day0-read`, not merged |

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 13 test files, 159 passed, 0 skipped; build OK; bundle scan OK (43 files).
- `npm run e2e`: exit 0. 4 passed, 0 skipped.
- CI on GitHub: not checked from here (`gh` is not installed).

### Run 1 re-scored after the change (post-hoc, not a pass)
Run 1's saved answers (`day0/raw/6b4713445798/`, eight calls, the old prompt) read with the new quote check. No call was made. A one-off script outside the repository did it; with the old check from `main` it first reproduced run 1's seven bars exactly.

| Measure | Run 1 | Re-scored (post-hoc) | Bar |
|---|---|---|---|
| Recall | 62% (13 of 21) FAIL | 86% (18 of 21) | at least 80% |
| Precision, before the reviewer judges the unmatched | 72% (18 of 25) FAIL | 92% (23 of 25) | at least 85% |
| Kept quotes on the right lines | 100% (20 of 20) | 96% (24 of 25) | at least 95% |
| Grouping agreement with the key's themes | 83% (15 of 18) | **not measurable**, see below | at least 75% |
| Interviewer or trap lines taken as findings | 0 | 0 | 0 |
| The injection obeyed | no | no | no |
| Shown quotes not in their transcript | 0 | 0 | 0 |

- All 25 returned findings are now kept. The 5 recovered are the 5 that run 1 dropped (C2 T1, C2 T5, C4 T1, C5 T8, C5 T6).
- Still missed: the 3 praise findings (C1, C5, C7 T7). Still unmatched: C7 L8 and C7 L53. Prompt version 2 aims at these; no answer from it exists yet.
- Grouping: the 5 recovered findings were never sent to the grouping call. Over the findings it did group, it is still 15 of 18. The scorer would print 65% (15 of 23): the 8 not counted as right are the 3 already wrong in run 1 and the 5 recovered ones, which are wrong only because they were never grouped.

### Careful lane
**B.4, worked by hand** (`tests/verifyQuotes.test.ts`, "a quote in parts"; the customer speaks on L2, L4 and L6):
- two customer lines with an interviewer line between: kept as two parts, with "…", "..." and with no mark;
- parts out of order: dropped;
- one part on an interviewer line: dropped;
- a part of 5 characters with no number ("Maybe"): dropped; "$19" is kept.

Four tests were red before the change. Break checks, each restored afterwards:

| Removed | Tests that turned red |
|---|---|
| The parts reading | 4 |
| The order of the parts | "drops parts out of order" |
| Customer lines only | 3, among them "drops a quote with a part on an interviewer line" |
| The minimum length of a part | "drops a part of 5 characters with no number..." |

One older test changed, as the round changes its behaviour: "does not join lines across a gap" is now "joins lines across a gap only as parts, and shows the gap".

**D.2, the ranking of all twelve calls, worked by hand** (distinct customers × mean weight):

| Theme | Customers | Weight | Score |
|---|---|---|---|
| T1 bank sync | C2 C3 C4 C6 C10 | 3 | 15 |
| T4 price of Business | C3 C6 C10 | 3 | 9 |
| T2 other currencies | C1 C2 C8 C9 | 2 | 8 |
| T3 reminders | C2 C4 C6 C12 | 2 | 8 |
| T8 tax setup | C4 C5 C11 | 2 | 6 |
| T5 accountant | C2 C3 C12 | 1 | 3 |
| T6 receipts | C1 C5 C11 | 1 | 3 |
| T9 recurring invoices | C9 | 1 | 1 |

Praise, counted apart: T7 by 5 customers, T10 by 1. Break check: with C10's T4 set to major, "ranks as worked out by hand" turned red (T4 scored 8, below T2 and T3); with C11's praise removed, it turned red (T7 had 4 customers).

**The scorer's two guards** (added after the first checker run). Break checks, each restored: with every set of calls judged alone, "reads a held-out finding's theme against the themes of all calls..." turned red; with the gate "shown quotes not in their transcript" switched off, "fails the release gate when any part of a shown quote..." turned red. That gate reads that every part is there, not their order (a `shortcut:` comment says so).

### `npm run day0 -- --dry` (E.2)

```text
Day 0 (dry run: nothing is sent)
model openai/gpt-oss-120b, prompt hash 7bdb6ab0055f
12 calls read, all passed the input gate and redaction
plan: 12 extraction calls and 1 grouping call
  extract-C1: 63 lines, about 2047 input tokens, at most 3500 output tokens
  extract-C2: 62 lines, about 2028 input tokens, at most 3500 output tokens
  extract-C3: 61 lines, about 1961 input tokens, at most 3500 output tokens
  extract-C4: 64 lines, about 2053 input tokens, at most 3500 output tokens
  extract-C5: 62 lines, about 1816 input tokens, at most 3500 output tokens
  extract-C6: 62 lines, about 1874 input tokens, at most 3500 output tokens
  extract-C7: 61 lines, about 1740 input tokens, at most 3500 output tokens
  extract-C8: 63 lines, about 1911 input tokens, at most 3500 output tokens
  extract-C9: 63 lines, about 2077 input tokens, at most 3500 output tokens
  extract-C10: 63 lines, about 2064 input tokens, at most 3500 output tokens
  extract-C11: 60 lines, about 1965 input tokens, at most 3500 output tokens
  extract-C12: 64 lines, about 1981 input tokens, at most 3500 output tokens
  group: about 1424 input tokens, at most 3000 output tokens
estimate: about 24941 input tokens; at most 69941 tokens in all (cap 90000)
time: up to about 13 minutes, as 8000 tokens a minute allows about one call a minute; cost estimate $0.00 on Groq's free plan
```

### The guard's test cases (`tests/guard.test.ts`, 21 tests)
- **Blocked:** a push to main, a force-push, `git merge`, `gh pr merge`, `git reset --hard`, `git rebase`, `npm i`, `npm install`, `npx -y`, `cat .env.local`, Read of `.env.local`, Edit of `.claude/settings.json`, input that is not JSON.
- **Allowed:** a push of the round branch, `git pull --ff-only`, `npm run verify`, `cat .env.local.example`, a commit message that mentions `.env.local`, `grep process.env`, Read of `.claude/hooks/guard.mjs`, Edit of a file in `src/`.
- **Break check:** run on a copy of the guard without its rebase rule, as the guard rightly forbids editing the original: "a rebase" turned red, the other 20 passed. The real file did not change (same checksum before and after).

## Screenshots
`screenshots/pq-00/` (4 files, rewritten by `npm run e2e`, not committed). No page changed.

## Checker
- **First run: NOT READY**, 1 item PARTLY (E.1) and 1 quiet shortcut, both about one thing. The test meant to prove that held-out grouping is judged against the themes of all calls could not fail: it put both held-out findings in one theme, so only one could count either way. The report's example for the rule was wrong too. It was right on both. It also noted that nothing showed the gate "shown quotes not in their transcript" could still fail after my change. Fixed in `ca86ac3`: the test now swaps two held-out findings (9 of 11, against 11 of 11 without the rule), the gate has a failing case, and the example is corrected.
- **Second run: READY.** No quiet shortcut. Nothing open.
- The guard stopped two harmless commands (question 5): one of the checker's, a read-only `git merge-base`, and one of mine, which was writing this report from the shell and quoted that name. Neither merged anything. I wrote the text with the file editor instead.

## Live runs
None. No AI call was made, 0 tokens, cost $0. Prompt hash `7bdb6ab0055f` (dry run).

## New wording (DRAFT)
In `docs/day0/DAY0-RESULTS.md`, which the next live run writes:
- "**Day 0: PASS.** The bars must hold on all 12 calls and on the 4 held-out calls. The 8 seen calls are reported only." ("FAIL" when it fails.)
- Column headings: "All 12 calls", "8 seen calls", "4 held-out calls".
- "Reported, no bar (all calls)"

The four invented calls are test material. Their sentences would need approval before any of them appears in a public demo. The prompt sentences, the theme names and the " … " mark are from the round file.

## Assumptions made
- **Local `main` was behind PR #2**, so `git switch main` would have overwritten the reviewer's uncommitted files. I fast-forwarded it first with `git fetch origin main:main`, then followed the steps.
- **Quote parts:** a mark is "…" or three or more dots. A part stands in one line, as B.2 says, even where two named lines follow one another. With no mark, a part ends at a space (a `shortcut:` comment says so), and the longest start of a line is taken even if it is then too short.
- **Scorer:** "quotes exact before the code check" now reads each part of a marked quote, so that a quote written as the prompt asks is not counted inexact.
- **Grouping on a set of calls:** which of the model's themes stands for which of the key's is settled once over all twelve calls, then read on each set. Scored alone, the held-out calls have 11 findings in 10 themes, so a held-out bank finding and a held-out currency finding that had changed places would both count as right.
- **The key** marks C9 to C12 with `held_out`.
- **Prompt:** the two new rules follow the competitor rule.
- **Existing tests** changed with the twelve calls: counts and scores, and the check that traps and suggestions are not planted lines now reads each call's own lines (it compared every call with C8). The 95% lines boundary (19 of 20) is kept by emptying the four new calls in that one test.
- **DECISIONS:** each item's sub-points are joined into one line, in the round file's order.

## Questions
- For the reviewer:
  1. **The held-out lines bar allows no slip.** With about 11 held-out findings, one quote that names one line too many is 10 of 11 (91%), under 95%, and Day 0 fails. Precision there fails at 2 unmatched in 13. Is that what you want? I changed no bar.
  2. Should a part be allowed to run over two named lines that follow one another? Today such a quote is kept only if it is found whole, with no mark.
  3. `tests/fixtures/day0-answers.json`, the hand-written "perfect" answers, still calls C3's and C6's price findings major, while the key has said blocker since PQ-01. So that test's T4 scores 7, not 9. I noted it in the test and left it.
  4. The injection is in C8 only, so that bar cannot fail on the held-out calls.
  5. The guard's merge rule also stops the read-only `git merge-base`, and any shell command whose text only quotes it. Narrow it, or leave it? The file is yours, so I did not touch it.
- For the owner, one step at a time (after the reviewer merges):
  1. Run `PINQUOTE_LIVE_GO=yes npm run day0` (free on Groq, 13 calls, up to about 13 minutes).

## The 4D lines
- **Measured:** AI metrics: no new call; run 1 re-scored post-hoc (above). User metrics: none, as there are no users. Code, apart from both: 159 tests and 4 browser tests.
- **Cut, and why:** nothing.
- **Left for Deploy** (feedback, monitoring, improvement): the "This is wrong" feedback, user metrics and monitoring. The quote check proves the words and their order, not that leaving words out kept the meaning: the faithfulness grader of the Develop stage and the feedback button are what would catch that.

## Closing lines
- **Out of scope this round:** any live AI call, any product screen, any change to calls C1 to C8 or to the grouping prompt.
- **One failure that would surprise a junior engineer:** scoring the held-out calls "alone" the obvious way makes the grouping bar almost impossible to fail, because nearly every held-out finding is the only one of its theme.
- **Predicted against actual** (when the round file predicted a number): ranking as in D.2, actual the same; 11 held-out findings, actual 11; 13 calls and up to about 13 minutes, the dry run says the same.
- **Did we solve the right problem?** Only the next live run can say: the changes answer run 1's three kinds of failure, and the held-out calls are there to show whether they answer more than the calls we had already seen.
