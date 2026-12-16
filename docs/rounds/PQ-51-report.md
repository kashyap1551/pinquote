# PQ-51 report: words approved

**Status:** DONE on branch `pq-50-quotes`. No paid call, no site wording changed: two sentences that were already on the site (PQ-50) are now approved.

## What was approved, and by whom

Every record says: **approved by the reviewer (an AI, not the owner), at the owner's request, 16 December 2026.** The owner has not seen them.

| Row | Words | Result |
|---|---|---|
| 19 | and later in the same call: | Approved as written. In `tests/fixtures/approved-words.json` (387 sentences now); the row left the table |
| 20 | Site | Approved as written. Same |

Also recorded: `docs/DECISIONS.md` (one line, which says the PQ-49 rows stay DRAFT), the note of the JSON file, the head of `docs/WORDS-TO-APPROVE.md`, and an update line in `docs/rounds/PQ-50-report.md`. The round file is `docs/rounds/PQ-51.md`.

## Pass bars

1. Both sentences in the JSON exactly as the table had them and in the code; the table holds rows 1 to 18 only; `tests/words.test.ts` passes: **met.**
2. Every record says "reviewer, an AI, not the owner, at the owner's request"; none says the owner approved: **met.**
3. Rows 1 to 18 (PQ-49) unchanged and still DRAFT; `SPEC_ZDR` set nowhere: **met.**
4. `npm run verify` **exit 0** (53 files, 669 tests, tsc, lint 0/0, build, bundle 112 files). `npm run e2e`: **324 passed, 2 skipped, 0 failed** (11.3 minutes).

## Measured, cut, left for Deploy

- **Measured:** AI metrics none; user metrics none.
- **Cut:** nothing.
- **Left for Deploy:** the reviewer reads the PQ-49 rows 1 to 18 (they show only with `SPEC_ZDR` on); the owner may read the approved words.

## Checker, live runs, new wording

Checker: not run (no code or wording changed; approvals only). Live AI runs: none. New wording: none.

## Closing lines

- **Out of scope, named:** `docs/HANDOFF.md` is out of date. It says `main` is `91b9919` and that PQ-49 has no pull request, but `daee7a0` merged PQ-49 as pull request #32, and `pq-50-quotes` holds PQ-50 and PQ-51 on top of it. I did not touch it, as the round did not ask.
- **One failure that would surprise a junior engineer:** the old PQ-50 line in `docs/DECISIONS.md` still says rows 19 and 20 were "DRAFT, not approved". It was true when written; the PQ-51 line above it supersedes it, and the dated lines are never rewritten.
- **Did we solve the right problem?** The two sentences are cleared as asked, and the set that depends on a switch is held back.
