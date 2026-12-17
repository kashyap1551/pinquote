# PQ-53 report: final polish before applications

**Status:** DONE. Free, no paid call. Branch `pq-53-polish` from `main` (which has PR #34). Words: approved by the reviewer (an AI, not the owner), at the owner's request, 17 December 2026, as written; recorded in `tests/fixtures/approved-words.json` and `docs/WORDS-TO-APPROVE.md`.

## Item 1: the early-version line
"Still being built: this is an early version, and more features are on the way." is in the shared footer (`src/app/Chrome.tsx`, words in `FOOTER.early`), so it is on **every page**: landing, demo (five views), add calls, privacy, not found and the error page (they all use the footer). As asked, it is also **once more on the landing under "Try the demo"** (`src/app/Site.tsx`), so the landing shows it twice: under the buttons and at the foot.

## Item 2: the access code, every place changed
1. `src/app/wording.ts`: new `HOME.codeNote` = "The demo needs no code. To find themes in your own calls, you need the access code." `LIVE.codeNote` ("Finding themes in your own calls needs an access code from the site's owner. The demo needs none.") is now the same sentence, defined once (`LIVE.codeNote = HOME.codeNote`). New `FOOTER.early`.
2. `src/app/Site.tsx` (landing): the note sits under "Try the demo".
3. `src/app/add/Add.tsx`: no code change; it shows `LIVE.codeNote`, so the page that adds calls now says the new sentence, before the first field.
4. **Every access-code field already showed exactly** "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com." (PQ-50). There are four: the add-calls page's send field (`Add.tsx`), the recording field (`Recording.tsx`), the questions field (`demo/Ask.tsx`) and the spec field (`demo/Spec.tsx`). I changed none; a new unit test (`tests/launch.test.ts`) now pins the exact sentence and that each of the four files has one code field and one line under it.
5. Tests and records: `tests/launch.test.ts` (was "demo needs none", now "demo needs no code"), `tests/fixtures/approved-words.json` (old sentence removed, the two new ones added), `docs/WORDS-TO-APPROVE.md`, `docs/DECISIONS.md`.

## Item 3: the first five seconds
The landing hid where one's own calls go: the page had one button, "Try the demo", and **no way to reach "Add calls" at all** except by finding it inside the demo (on a phone, behind its Menu button). Now: a second button "Add calls" beside "Try the demo", and under them, "The demo needs no code. To find themes in your own calls, you need the access code." and the early-version line. "Demo: 12 invented customer calls..." was already above. Both buttons and both notes are in the first screen at 1280 by 800 and 390 by 844 (the screenshots below, and a browser test that asks for them in the viewport). Not changed: on the demo itself, on a phone, "Add calls" is still only in the Menu (the side menu); the page says "Demo" at the top. Named for the reviewer, not fixed (outside what was asked).

## Item 4: every page, desktop and phone
New browser test `e2e/pages.e2e.ts` opens the nine addresses (landing, the five demo views, add calls, privacy, an address with no page) at both widths and looks for the top menu (How it works, Privacy, GitHub), the footer with the early line and the case-study link, and a link home. I also looked at the demo, spec, add calls, privacy and not-found pages at both widths. **Found: no page missing the menu or footer, and no dead end.** Every page has the menu and footer; every page but the landing (which is home) has the name linking home; the not-found and error pages have "Home" and "Try the demo" buttons (the error page also "Try again"); the add-calls page has "Try the demo" and, after a run, "Back to your results". Nothing needed fixing beyond items 1 to 3. Not checked by a browser: the error page's own look (it shows only when a page breaks; its code uses the same shell, which the not-found page shares).

## Screenshots
`screenshots/pq-53/before/` and `screenshots/pq-53/after/`: `desktop-first-screen.png`, `desktop-whole-page.png`, `phone-first-screen.png`, `phone-whole-page.png` (light theme, taken by `e2e/landing.shot.ts`, which `npm run e2e` does not run). **They are on disk only:** `/screenshots/` is in `.gitignore` (as for every earlier round), so they are not in the pushed branch; `WALK_PHASE=before|after npx playwright test -c playwright.pictures.config.ts e2e/landing.shot.ts` retakes them.

## Checks
- `npm run verify`: **exit 0**; tsc OK, lint 0 and 0, 53 files and 671 tests passed, build OK, bundle scan 112 files OK.
- `npm run e2e`: the first run, on the first version, had 16 failures, all caused by this round and each expected: `look.e2e.ts` (landing's links now include "Add calls"), `quoteparts.e2e.ts` (footer text now has the early line; five pages), `motion.e2e.ts` (my two new paragraphs added two load-sequence steps). I updated those assertions (the footer and link lists), and for the motion test **kept the test as it was** by putting the new notes in the same load step as the buttons. The final run is below. There are no screenshot baselines in this repository (no `toHaveScreenshot`), so none was updated; the only tests changed are those three, plus the unit test line.

The final run, on the final code (`PINQUOTE_E2E_PORT=3411 npx playwright test`): **344 passed, 2 skipped, 0 failed** (25.7 minutes; the 2 skips were skipped before this round). That is 20 more than PQ-50's 324 passed: the 18 new page checks and the landing check, at two widths, plus the two new unit tests are in vitest.

## Measured, cut, left for Deploy
- **Measured:** AI metrics none. User metrics: the two buttons and both notes are in the first screen at both widths (browser test).
- **Cut:** "Add calls" in the top menu on every page (would repeat the add-calls page's own menu); "Add calls" on the demo's phone header (not asked).
- **Left for Deploy:** the reviewer may want "Add calls" visible on the demo on a phone. The footer line is DRAFT no longer; PQ-49's rows 1 to 18 stay DRAFT and `SPEC_ZDR` stays off. Watch whether visitors ask for the code (the email under each field is the feedback channel).

## Checker, live runs, new wording
Checker: not run (small round). Live AI runs: none. New wording: the two sentences above, approved as written; no other.

## Closing lines
- **Out of scope:** the phone demo's header; the README mockup (PQ-52).
- **One failure that would surprise a junior engineer:** a sentence added to a shared footer changes the text of every page, so five tests that compared the footer's exact text failed at once.
- **Did we solve the right problem?** Yes for the landing: a visitor now sees the demo, the way in for their own calls and the code rule at once. The demo's phone header is the next gap.
