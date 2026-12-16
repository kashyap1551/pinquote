# PQ-41 report: the rest of the walk

**Status:** DONE. Branch `pq-41-walk2` from `origin/main` (after pull request 30), pushed after every step. Nothing merged, no pull request opened by this round. No paid call; the access code was never typed or seen.

**How I read the round** (also in `docs/rounds/PQ-41.md` and `docs/DECISIONS.md`): "the medium issues left" are 6, 7 and 8 (medium), then 9 and 10 (low to medium), in that order. Issues 11 to 21 (low) stay listed.

## What was fixed, with pictures before (from `main`) and after

Pictures are in `docs/walk/pq-41/` (800 px wide; `*-before.jpg` is `main`, `*-after.jpg` is this branch). Retake with `WALK_PHASE=before|after npx playwright test -c playwright.pictures.config.ts e2e/walk2.shot.ts`.

| # | Issue | Fix | Test (light and dark, computer and phone) | Pictures | DRAFT rows |
|---|---|---|---|---|---|
| 6 | Add calls and Privacy had no way on but the logo | A row of the demo menu's own names (Themes, Quotes, Brief, Revenue, Spec, Add calls, Privacy) under the logo, the page you are on marked. It is in the shared page frame, so the not-found and error pages have it too. | `walkfixes2`: seven links in the menu's order, the right one marked, nothing pushed off a phone's width, accessibility scan, and a click from Privacy to Revenue works | add-calls and privacy, computer and phone | none (the names are the menu's) |
| 7 | Privacy: nine cards of small print, no short version | A card "In short" at the top: five lines, each restating a section below | `walkfixes2` (the card is first, its lines are the wording's, all nine sections still follow) and `tests/privacySummary.test.ts` (each line holds to phrases the sections already say, so a changed section that no longer matches shows red) | privacy, computer, phone, dark | 1 to 6 |
| 8 | The same quote five times in one spec draft | The first time a quote comes, in reading order, it is shown in full; later times it is folded behind "Same quote as above", with its customer, lines and "Show in the call" in view | `walkfixes2`: a folded quote always stood in full earlier, no quote stands twice in full, its words are hidden until pressed, the links stay; `spec.e2e.ts` still counts one blockquote per citation | spec, computer | 7 |
| 9 | Number cards look like labels | An arrow on a card that opens something; none on a card that cannot | `walkfixes2`: arrow count matches the cards that have a button, and the press still opens the dialog | themes, computer and phone, light and dark | none |

**Not fixed:** 10 (filters only on Themes) needs the filters on every view, which is a feature. It stays listed with that reason. 11 to 21 stay listed as the round said. The status column of `docs/rounds/PQ-40-issues.md` is updated.

**Things to know about the fixes**
- **Issue 8 is a design choice,** not a bug fix. The product's rule holds (every claim cites its quotes and every quote is found by code; none is removed, only folded), but a reader now presses once to see a repeated quote. The other choice was to leave it. Say so if you prefer that.
- **Issue 9's arrows** do not line up from card to card: on a phone the top card's arrow drops under its label, the others sit beside their pills. They are visible on all; I did not tune the position.
- **Issue 7's lines are my own wording**, written from the sections and held to them by the test; they are DRAFT, and a privacy summary is the kind of text the owner should read word by word.
- **A slip the checks caught:** the first version of the fold's line was shorter than 40 px, and the sweep (every control at least 40 by 40) failed on the spec page in both sizes; it is now 40 px high. Also, `tests/summary.test.ts` took my first name for the privacy lines (`summary`) for a way out of a finding's summary; they are named `inShort` now.

## Checks

- `npm run verify`: **exit 0** (lint 0 errors 0 warnings, 46 files, **597 tests passed**, build, bundle scan of 112 files).
- `npm run e2e` on the final state (after the 40 px fix): **exit 0, 306 passed, 2 skipped, 0 failed** (8.5 minutes). The 2 skipped are PQ-39's phone-only tests, skipped on the computer size. `npm run verify` was run on the same code, apart from the 40 px class: the fix is one class name in `Ask.tsx`; `tsc`, `eslint` and the sweep and spec tests were run after it.
- The round's own tests: `e2e/walkfixes2.e2e.ts` (5 tests × 4 = 20), `tests/privacySummary.test.ts`, the privacy heading test in `e2e/live.e2e.ts` (updated for the new card).
- The first full run, before the 40 px fix: 304 passed, 2 skipped, 2 failed (the spec page's sweep, both sizes). The second run is the one above.
- Other projects on this computer use port 3400 for their own Playwright servers, as in PQ-40. I waited for the port each time (a small retry script outside the repository). No result here comes from another project's page.

## Measured

- **AI metrics:** none: no AI call.
- **User metrics:** the spec draft of the top theme: before, one customer's quote stood in full 4 times; after, once in full and the others folded (the pictures `desktop-light-spec-*`: the page is 2822 px high after and 3002 px before, 6% shorter, since a folded line takes 40 px where a quote took more). The privacy page: the first screen now holds the five-line version instead of the first of nine cards. Nothing was timed with a real visitor.

## Cut, and why

- Issue 10 (a feature). Issues 11 to 21 (low; the round said leave them).
- Dark pictures of the spec and the add page, and phone pictures of the spec: taken, not committed (the light ones show the change; all are in `screenshots/pq-41/` on this computer).

## Left for Deploy

- **Feedback:** the owner reads the seven DRAFT sentences (below), the privacy lines especially.
- **Monitoring:** none exists for "did the visitor open a folded quote" or "did the visitor use the new row".
- **Improvement:** the walk's remaining list (issues 10 to 21).

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. **New wording on the site, all DRAFT, rows 1 to 7 of `docs/WORDS-TO-APPROVE.md` (PQ-41):** "In short"; the five lines of the privacy card (the fifth, "The demo uses invented calls and sends nothing.", is a sentence already approved, so it has no row); "The sections below give the details, and the providers' own words."; "Same quote as above".

## Closing lines

- **Out of scope this round:** issue 10 and the low issues, merging, the owner's live check.
- **One failure that would surprise a junior engineer:** a harmless-looking `<summary>` line is a control, and the repository's own sweep holds every control to 40 by 40 px; the failure showed only in the full run, not in the fix's own test.
- **Did we solve the right problem?** Issues 6 to 9 were the most visible ones left; whether a real PM would rank them first is not known.

**Update, 2026-12-16 (PQ-47):** the seven DRAFT rows above were approved as written by the reviewer, an AI, not the owner, at the owner's request. They are no longer DRAFT.
