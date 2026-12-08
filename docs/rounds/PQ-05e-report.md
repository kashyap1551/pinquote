# PQ-05e report: "her" is read by the word that follows it, and the approved mockups are on the branch

**Status:** DONE

## What changed
- **"her"** (`src/lib/insights/summary.ts`) becomes "the customer" when nothing, a punctuation mark, or a listed joining word, preposition, determiner or adverb follows it. Otherwise it becomes "the customer's". The lists are the round's.
- **The demo page** now reads:
  - "The tax setup confused the customer and the customer now has to redo invoices each week."
  - "Scanning receipts with the customer's phone is slow and annoying."
- **`docs/design/`** is committed as it was, in its own commit: the six files the round names and the three PNG pictures that were with them. The mockups' words and numbers are made-up sample content; their avatar reads "CK", which looks like the owner's initials.
- **Records** in `docs/DECISIONS.md`: the three of part A.
- The prompt, the keys, the results file and the hash `f875b9d90771` are unchanged.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes | `docs/DECISIONS.md`, `docs/rounds/PQ-05e.md` | see "Questions" on the terminal lines |
| B. "her" | yes | `src/lib/insights/summary.ts`, `tests/summary.test.ts` | tests written first, 6 red before the change |
| C. The design files | yes | `docs/design/` (9 files) | no file changed |
| D. Checks | yes | none | below |
| E. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## Checks
- `npm run verify`: exit 0, 265 tests in 17 files.
- `npm run e2e`: exit 0, 12 passed, 0 skipped.
- GitHub's checks on `7925dcf`, which holds all of this round's code, tests and design files: `verify` and `e2e` both passed.
- The built demo page holds both sentences as written above.
- **Break check:** with "and" removed from the joining words, 3 tests failed, "confused her and she" among them. Restored.
- **Scored again** with `npm run day0 -- --rescore`, no call: `docs/day0/DAY0-RESULTS.md` came out unchanged, so no bar or verdict moved and there was nothing to commit.

## Screenshots
Written again by `npm run e2e` under `screenshots/` (not committed). None were reviewed: no layout changed.

## Checker
- First run: **NOT READY**, one item partly done: two statements in this report. It said one test was added beyond the round's where there are four, and "New wording (DRAFT): None" did not agree with the open question on the terminal lines. Both corrected. It repeated the checks, the break check and the rescore with the same results, found no quiet shortcut, and named the mockups' "CK" avatar.
- Second run: **READY**; nothing missed or partly done.

## Live runs
None.

## New wording (DRAFT)
No new sentence. The two demo sentences above are recorded as approved by the owner. PQ-05d's five terminal lines are still to be taken as DRAFT, as it is not known which two were approved (see "Questions", 1):
- "Scored again with no call: docs/day0/DAY0-RESULTS.md"
- "A saved answer is missing or was made for other input, so this would call the model at "<step>". Nothing was sent or written."
- "There is no finished run of prompt <hash> to score again. Nothing was written."
- "The saved run is not complete. Nothing was written."
- "Unknown argument. Use: npm run day0 -- --dry, npm run day0 -- --rescore, or PINQUOTE_LIVE_GO=yes npm run day0"

## Assumptions made
- An opening quote mark or bracket right before a word is not the "punctuation mark" of the rule: the word inside is the one that follows, so 'her "Pro" plan' stays "the customer's".
- The next word is read whole, with its hyphens and apostrophes: "her in-house tool" is not "her in".
- A number or an amount of money counts as "otherwise".
- The new comment line starts with `shortcut:` (CLAUDE.md, code rule 4), as the lists have a known limit.
- Four tests were added beyond the round's seven: "AND" in capitals, an adverb ("again"), words read whole ("in-house", "insights"), and the demo's two approved sentences.

## Questions
- For the reviewer:
  1. Part A says "the terminal's two lines", and the PQ-05d report lists five. Which two did the owner approve? The record says the question is open.
  2. For PQ-06: the three mockup pages load the Inter font from Google Fonts. Should the app do that, or ship the font itself or use a system font?
- For the owner, one step at a time: none.

## The 4D lines
- **Measured:** AI metrics: no call was made; the saved answers scored again give the same results file as before (the gate rewrote 2 of 33 summaries on the 12 calls and 0 of 11 on set B). User metrics: none, as there are no users yet.
- **Cut, and why:** longer word lists and any grammar reading beyond the round's rule. No saved summary needs them.
- **Left for Deploy** (feedback, monitoring, improvement): on real calls, read the summaries the gate rewrote for grammar, and give a user a way to report a wrong one.

## Closing lines
- **Out of scope this round:** the rule still misreads some sentences. None is in the saved data. Tried on the code:
  - "lets her see totals" becomes "lets the customer's see totals"
  - "told her what to do" becomes "told the customer's what to do"
  - "gave her two refunds" becomes "gave the customer's two refunds"
  - "her back office" becomes "the customer back office"
  - "her more recent invoices" becomes "the customer more recent invoices"
  - "her #1 request" becomes "the customer #1 request"
- **One failure that would surprise a junior engineer:** matching the listed words with a word boundary looks right, and reads "her in-house tool" as "her in", because a hyphen ends a word for the pattern.
- **Predicted against actual** (when the round file predicted a number): only the rewrite lines could change in the results; nothing changed.
- **Did we solve the right problem?** For the demo and the saved answers, yes; a word list cannot tell every "her" apart, so summaries from real calls still need reading.
