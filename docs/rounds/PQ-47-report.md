# PQ-47 report: words approved by the reviewer

**Status:** DONE. No paid call, no site wording changed, only approvals recorded.

## What was approved, and by whom

Every record says: **approved by the reviewer (an AI, not the owner), at the owner's request, 16 December 2026.** The owner has not seen the words.

| What | Result |
|---|---|
| Rows 1 to 7 of PQ-41 (the privacy card's "In short" heading and its five lines, and the fold's "Same quote as above") | Approved as written. Their words are in `tests/fixtures/approved-words.json` (382 sentences now), the table in `docs/WORDS-TO-APPROVE.md` is empty |
| README R1 to R24 (PQ-35: the diagram and the two sentences above it) | Approved as written. I compared each with the README first: all 24 are there; 7 differ only in that the diagram wraps them with a line break. They are not site words, so the words test cannot hold them; the record is in `docs/DECISIONS.md` and the head of `docs/WORDS-TO-APPROVE.md`, and their list was removed |
| `private/PQ-43-privacy-words.md` | **Not approved.** Still in `private/`. `SPEC_ZDR` stays off until the zero-retention check passes; then the reviewer reads those words |

Also recorded: `docs/DECISIONS.md` (one line), `docs/rounds/PQ-41-report.md` (an update: no longer DRAFT), `docs/MORNING.md` (step 5; 299 words, under the 300 limit), the note of the JSON file.

## Pass bars

1. Rows' words in the JSON as in the table, table empty, words test passes: **met.**
2. R1 to R24 checked against the README before approval: **met.**
3. Records say "reviewer, an AI, not the owner, at the owner's request" and none says the owner approved: **met.**
4. PQ-43 words still in `private/`, `SPEC_ZDR` still off by default: **met** (`tests/specZdr.test.ts` passes).
5. `npm run verify` **exit 0** (51 files, 652 tests, build and bundle scan OK). `npm run e2e`: **306 passed, 2 skipped, 0 failed** (8.9 minutes).

## One point for the reader of the approved words

Rows 2 to 5 of the privacy card say the spec step goes to Anthropic and may be kept 30 days. That is true while `SPEC_ZDR` is off. When it is switched on, those lines must change at the same time; that is why the PQ-43 words are held back, and why the DECISIONS line says so.

## Measured, cut, left for Deploy

- **Measured:** AI metrics none; user metrics none.
- **Cut:** nothing.
- **Left for Deploy:** the owner may read the approved words; the reviewer reads the PQ-43 words after the zero-retention check passes.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording: none; the words approved were already on the site (rows) or in the README.

## Closing lines

- **Out of scope:** the PQ-43 words; switching `SPEC_ZDR` on.
- **One failure that would surprise a junior engineer:** the README's diagram words cannot be held by the words test (they are not site words), so their approval lives only in the record; moving one would not fail a test.
- **Did we solve the right problem?** The words that were waiting are cleared as asked, and the one set whose truth depends on a switch is held back.
