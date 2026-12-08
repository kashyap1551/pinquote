# PQ-06 report: the home page and the demo have the approved look, in light and dark, on a computer and a phone

**Status:** DONE

## Decide before merging
1. **The bars are not always in order of length.** The mockup ranks themes by number of customers; the product ranks by score (customers × average severity), and that is unchanged. With all calls the bars happen to fall in order. With the plan filter "Free" they read 2, 3, 1 customers. I kept the score order and the line that explains the score, and left out the mockup's "Themes by number of customers" and "ranked by how many customers raised them", which would be false. Keep it so?
2. **The page's heading is now the answer:** "Bank feed reliability issues came up in 5 of 12 calls", recounted with the filters. "What customers raised" shows only when no problem or request is left. "Top theme" means top by score.
3. **The home page's switch has a darker border.** On its violet tint `#848b98` reaches 2.86 to 1, so there the border is `--ink-tertiary`. Everywhere else it is `#848b98`.
4. **Old browser tests changed in four places**, each because the look changed the page: the demo's first heading (the answer sentence), the home page's first heading (the approved headline, no longer the name "Pinquote"), the name is now looked for in the page's header, and the two background colours (the family's canvas). No other old assertion changed.
5. **The new words below are DRAFT.**

## What changed
- **Tokens:** the family's tokens are in `src/app/globals.css` with Pinquote's accent, light and dark. One value differs from the file: `--border-control` is `#848b98` in light.
- **Light / Dark / System:** a switch on both pages, remembered in the browser. With no choice, and with no script, the system's setting decides. With storage blocked the switch still works for that visit.
- **Home page:** the mockup's hero with the approved headline, "Try the demo", the demo's note, and the product picture. The picture is the demo's own first screen drawn from the demo data, with two floating cards. It cannot be clicked or reached by keyboard.
- **Demo:** sidebar, top bar, four number cards, themes with bars, the quotes panel, the plan ring and the brief preview; under them "All themes", praise and "In no theme" as before.
- **Kept:** the top three first, filters that recount, a theme that opens, quoted lines marked in the call, the brief download. The brief's content is unchanged.
- **Phone:** the sidebar folds behind "Menu", which has the control border as it stands on the canvas. Nothing scrolls sideways at 375 px.
- **Records:** the two of part A. The prompt and its hash `f875b9d90771` are unchanged.

## Left out of the mockups, and why
| Left out | Why |
|---|---|
| The search box | there is no search |
| The notifications bell | there are no notifications |
| The "CK" avatar, "Account" | there are no accounts |
| "Add calls" (button and sidebar), "Enter access code", "Read my calls" | no feature yet: PQ-07 |
| "Privacy" (sidebar and home page) | the page does not exist yet: PQ-07 |
| "Calls" and its count in the sidebar | there is no list of calls to go to |
| "+3 this week" | no history is kept |
| "How it works" (home page) | there is no such page or section |
| "Try the demo" in the home page's header | the same link as the button just below |
| The hero's pill and paragraph | the round asks for the approved words; the paragraph also promises upload |

## Where it differs from the approved pictures, by choice
- **Real data:** three plans, not two; 12 countries; 7 problem themes.
- **"3 lines / In no theme yet"** is "1 finding / In no theme": what is counted is findings, not lines.
- **"Matched to their exact line"** says "lines": a quote can span two.
- **The themes card** is titled "Top three themes" (an approved line). The top three also show findings, severity mix and score; the others sit under "More themes". The score is explained under the list.
- **Country filter:** the mockup has none. Its chips are under the bars, so that the bars stay near the top as in the picture. The old page's one "Filters" region is gone with that word; each set of chips is a group named "Plan" or "Country" for a screen reader, and those two words are no longer seen: "All plans" and "All countries" stand in their place.
- **The keyboard focus ring** is 2 px, as in the mockup's kit; it was 3 px.
- **"Themes" in the sidebar** stays marked as the current page after "Quotes" or "Brief" is followed: all three are places on it.
- **The brief preview** shows lines of the real file (so "###", not "##"), each cut to one line.
- **Home page:** the approved headline is longer, so it is 46 px on three lines (the mockup: 64 px on two). "Try the demo" is the filled button, as it is the only one. The floating quote is the top theme's shortest.
- **Not in any mockup, so my own design:** the dark home page; both pages on a phone (cards two by two; the home picture starts after the sidebar and is cut at the right); the theme switch, at the top right.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes | `docs/DECISIONS.md`, `docs/rounds/PQ-06.md` | |
| B. The look | yes | `src/app/` (`globals.css`, `layout.tsx`, `page.tsx`, `wording.ts`, `theme.ts`, `ThemeSwitch.tsx`, `icons.tsx`, `demo/Demo.tsx`, `demo/Overview.tsx`), `src/demo/view.ts`, `tests/contrast.test.ts`, `tests/demo.test.ts` | contrast test and the two new counts written before the code |
| C. Checks | yes | `e2e/look.e2e.ts`, `e2e/demo.e2e.ts`, `e2e/smoke.e2e.ts` | below |
| D. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## Checks
- `npm run verify`: exit 0, 323 tests in 18 files (265 in 17 before).
- `npm run e2e`: exit 0, 22 passed, 0 skipped (12 before). Both sizes.
- GitHub's checks on `8cba3ab`, which holds all of this round's code and tests: `verify` and `e2e` both passed.
- **New browser tests** (`e2e/look.e2e.ts`): every number card against a count made in the test with `rankThemes` and `matches`, for six filter settings; the switch, remembered, and "System" again; storage blocked; both pages at 1440 and 375 in light and dark with no serious accessibility issue and no sideways scroll; the fold.
- **Contrast** (`tests/contrast.test.ts`): text pairs at 4.5 to 1, control borders and focus ring at 3 to 1, light and dark.
- **Break check 1:** with `#8a919e` back as the control border, 2 tests failed: 2.88 to 1 on the canvas, and the value itself. Restored.
- **Break check 2:** with `"12 calls"` typed into the calls card, the count test failed at the filter "Pro" (6 calls expected). Restored.
- **Break check 3**, added after the checker's first run: with the home page's headline made 600 px wide, its sideways-scroll test failed on the phone (616 against 375). Restored.

## Screenshots
`screenshots/pq-06/` (not committed): `home-*` and `demo-*` for `desktop` (1440 by 1000) and `phone` (375), light and dark, also full length (`-full-`), the open menu and a call. Compared with the approved pictures; fixed after looking: the sidebar's width and its card's place, the filter chips' place, the headline's size, the floating quote's "Verified", the cut-off picture on the phone, and the "More themes" label.

## Checker
- First run: **NOT READY**, three items partly done and one quiet shortcut: the phone "Menu" button stood on the canvas with the faint border (1.18 to 1); the home page's `overflow-x-clip` meant its sideways-scroll test could not fail; the report said 11 countries where there are 12. All fixed, with break check 3. It also noted a "Filters" region that held only the countries (removed) and a plan ring with three colours (now marked as a shortcut).
- Second run: **READY**; nothing missed or partly done, no quiet shortcut. It ran both checks itself with the same results.

## Live runs
None. No AI call was made and no package was installed.

## New wording (DRAFT)
Words in `{braces}` are filled by code; "calls", "quotes" and "customers" are singular for one.

Seen on the pages:
- "Light", "Dark", "System"
- "Themes", "Quotes", "Brief", "Menu"
- "Exact words only"
- "A quote that is not word for word in its call is never shown."
- "{theme} came up in {n} of {m} calls"
- "Top theme"
- "More themes"
- "{n} calls"
- "Read in full, line by line"
- "{n} quotes"
- "All verified"
- "Matched to their exact lines"
- "Worth a look"
- "All plans"
- "All countries"
- "All plans, all countries" (the line under the themes card's title; with filters on it names them, such as "Pro, all countries" or "All plans, India")
- "What they said about {theme}"
- "All {n}"
- "Verified"
- "Who raised {theme}"
- "{plan} plan"
- "Brief preview"
- "Markdown"
- "{n} of {m} customers"

Read only by a screen reader: "Theme" (the switch), "Main" (the sidebar's links).

## Assumptions made
- The other three products' folders are outside this one, so I did not read their code: the switch and the folding sidebar are built from the round file's words. The reviewer may want to compare them.
- The plan ring ("Who raised") is not named in part B.4, but it is in the approved picture and the demo has its data, so it is built.
- "Quotes" in the sidebar leads to "All themes", where every quote is.
- The "35 quotes" card counts the findings shown for the filter; each finding is one quote.
- The picture on the home page is drawn by the page, not saved as an image, so its numbers cannot go stale.

## Questions
- For the reviewer: the five under "Decide before merging".
- For the owner, one step at a time: read the new words above and say which to change.

## The 4D lines
- **Measured:** AI metrics: none new; no call was made, and the findings, themes and scores are the saved ones. User metrics: none measured. About the pages: 323 tests, 22 browser tests, the contrast pairs.
- **Cut, and why:** everything under "Left out of the mockups": nothing real stands behind it.
- **Left for Deploy** (feedback, monitoring, improvement): "This is wrong" on a finding; a feedback email link in the footer (PRD section 4); how long a visitor takes to the first ranked theme.

## Closing lines
- **Out of scope this round:** live mode, any AI call, the access code, the privacy page, "Ask your customers", "This is wrong".
- **One failure that would surprise a junior engineer:** the border colour chosen to pass on the grey canvas (3.11 to 1) fails on the home page's violet tint (2.86), where the same switch also stands. A colour passes on a ground, not by itself.
- **Predicted against actual:** the round file gave 3.11 for `#848b98` and 2.88 for `#8a919e` on the canvas; both hold.
- **Did we solve the right problem?** For the look, yes: the pages that exist now match the approved pictures with real numbers. Whether a visitor understands a score order beside bars of customers is open (decision 1).
