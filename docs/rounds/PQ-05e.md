# PQ-05e — Finish PQ-05d: "her" read right, the design files on the branch

Written by the reviewer, 2026-12-08. **Stay on `pq-05d-results`** (PQ-05d is not merged; both go in together). **No AI call.** No package installed. Never read `.env*`. Do not run `npm run day0` in any form that calls the model. Commit by named files, messages starting "PQ-05e". Push; do not merge.

**The prompt does not change.** Its hash stays `f875b9d90771`.

**Done when:** "her" becomes "the customer" or "the customer's" by the word that follows it; the demo page reads right; `docs/design/` is committed; `npm run verify` and `npm run e2e` exit 0; GitHub's checks are green; the report is written.

## A. Records (one dated line each in `docs/DECISIONS.md`)

1. **The reviewer accepts PQ-05d.** The round's rule for "her" was the reviewer's mistake, and the builder flagged it rightly: "her" before any word is not always "whose".
2. **The owner approved PQ-05d's new words** on 2026-12-08 as they read after this round:
   - the demo's two summaries, "The tax setup confused the customer and the customer now has to redo invoices each week." and "Scanning receipts with the customer's phone is slow and annoying."
   - the results file's three lines and the terminal's two lines, as listed in the PQ-05d report.
3. **The top-three explanation is accepted:** the model rated two customers' churn risk "major" where the key says "blocker". The counting code is right, and nothing changes (record 6 of PQ-05d).

## B. "her" (tests first)

1. "her" becomes **"the customer"** when what follows it is one of these:
   - nothing, or a punctuation mark
   - a joining word: and, or, but, nor, so, yet, than, that, if, when, whenever, because, since, until, while, as
   - a preposition: to, for, with, about, at, by, from, in, into, on, onto, over, through, after, before, up, out, off, back
   - a determiner, as in "gave her a refund": a, an, the, this, these, those, some, any, no, more
   - an adverb: again, too, now, then, here, there, once
2. Otherwise it becomes **"the customer's"**, as in "her accountant" or "her Thursday".
3. Tests:
   - "confused her and she now has to" becomes "confused the customer and the customer now has to"
   - "gave her a refund"; "asked her to export"; "it annoys her."; "her accountant"; "from her phone"; "her Thursday"
   - The two C9 summaries keep PQ-05d's results.
4. The comment in `src/lib/insights/summary.ts` that names the shortcut is replaced by one line that names the rule.

## C. The design files

`docs/design/` holds the reviewer's copy of the approved mockups (Pinquote's site, app light and app dark, `kit.css`, `product-family-tokens.css`, `README.md`). Commit the folder as it is, in its own commit, message "PQ-05e: the approved mockups, for PQ-06". Do not change a file in it.

## D. Checks
- Break check: remove "and" from the joining words; the "confused her and she" test fails. Restore it.
- Score the saved answers again with `npm run day0 -- --rescore` (no call). Only the rewrite lines may change. If any bar or verdict moves, stop and say so. Commit the results file if it changed.
- `npm run verify` and `npm run e2e` exit 0. Push, then wait for GitHub's checks to pass.

## E. Report (`docs/rounds/PQ-05e-report.md`) and handoff
- What changed; the demo page's two sentences as they now read.
- **The 4D lines:** Measured, Cut and why, Left for Deploy.
- **Closing:** out of scope; a failure that would surprise a junior engineer; did we solve the right problem.
- Update `docs/HANDOFF.md`. Next round after the merge: PQ-06, the new look.
