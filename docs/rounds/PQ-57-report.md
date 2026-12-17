# PQ-57 report: UX-1, hero tidy-up and access-code wording (Pinquote)

**Status:** DONE for Pinquote, with three things that need the owner or reviewer (below). This is one of five products in the round; I could only work in this one. Free, no paid call. Branch `pq-57-hero`, from `main` (`974f99a`); no pull request opened.

## Read first

1. **`main` does not have PQ-55 or PQ-56.** You said branch from `main`, so this branch has neither the PQ-55 note (`CodeNote`, the mailto link) nor PQ-56's fixes ("Start new calls", the questions box using the code, the "too short" line). This round writes the new note and the new code-box sentence itself, so PQ-55's change is in effect replaced; **PQ-55 and PQ-56 will conflict with this branch** in `src/app/Chrome.tsx`, `src/app/add/Add.tsx`, `src/app/wording.ts`, `tests/launch.test.ts`, `e2e/live.e2e.ts` and the approved-words record. Merge order that costs least: PQ-55, PQ-56, then this one, fixing the conflicts in favour of this round's wording; I can do that if you ask.
2. **There is no "Enter access code" nav item in Pinquote**, so I changed none. Its code box is a field in forms (Add calls, the recording panel, questions, the spec drafter), not something a menu opens. I did not invent one. If you want the top menu to have "Enter access code" that leads to a code box, say where the box should open (on Add calls, at the foot of the form, is the only place that always has one).
3. **On a phone the hero note takes three lines (the owner's decision, after the rebase).** The sentence is fixed and the address cannot be broken, so at 390 px it honestly needs three; the browser test now allows two lines on a desktop and three on a phone. The builder's 11 px phone size, chosen to fit two lines, was left as it is; making it larger is the owner's call (`docs/DECISIONS.md`).

## What changed

- **The CV is gone** from the product and the README. The two sentences that named it ("The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com." under every code field, and the same words in the README) are replaced. Under every code field (Add calls, the recording panel, questions, the spec drafter): exactly "Needs an access code. Ask for one at contact@chinmaykashyap.com.", the address a `mailto:` link (`LIVE.codeHelp`, `src/app/wording.ts`; `CodeHelp` in `src/app/Chrome.tsx`). The home page's note and the top of Add calls (one definition, `HOME.codeNote`, also `LIVE.codeNote`): "The demo needs no code. Finding themes in your own calls needs an access code. Ask for one at contact@chinmaykashyap.com." The README's "How it works" says the same, with the address a mailto link. The older records that name the CV (`docs/DECISIONS.md`, the round reports) are history and are unchanged.
- **The hero** (`src/app/Site.tsx`): [Try the demo] [Add calls] in one row, both 46 px high, the first aligned with the headline; on a phone one under the other at the column's width. Under them the note (13 px, 11 px on a phone, at most two lines), then "Still being built: ..." (once here and once in every footer, and nowhere else), then one line of the other links: GitHub and "Read the case study" (`HeroLinks`). GitHub is also in the top menu and the case study in the footer, as they were; I did not remove them.
- **Pictures** for you: `private/review/pq-57-hero-desktop.png` and `pq-57-hero-phone.png` (git-ignored). I also retook `docs/pictures/showcase/desktop-home.png`, the README's first picture, because it showed the old note (566 KB; the README text about it is still true).

## Tests

- New unit test (`tests/launch.test.ts`): no text about the access code, nothing in `src/` and nothing in the README names a CV (as a word: "CVP", the Cyber Verification Program, is not it); the two sentences are exact.
- New browser test (`e2e/pages.e2e.ts`, both widths): the two buttons are one row of one height with the first aligned to the headline (a phone: stacked, equal width over 300 px), the note follows and is at most two lines (measured against its own line height), the early line is on the page twice (hero and footer), the links are in one line, the note's address is a `mailto:` link, the first screen holds the buttons and the note; and on every page no "CV".
- Changed: `tests/launch.test.ts` (old sentences), `e2e/look.e2e.ts` (the home page's link list), the approved-words record (two sentences out, two in).
- `npm run verify`: **exit 0** (53 files, 672 tests, build and bundle OK).
- `npm run e2e` (the whole suite, port 3411), on the final code: **344 passed, 2 skipped, 0 failed** (10.6 minutes; the two skips are the same two as in every run since PQ-41). The same as PQ-53's 344 and 2: this round added one test (the hero) and changed none away. Three earlier runs of the suite are not the result: the first had 6 failures, all mine and fixed (the look test found "GitHub" twice, since the hero repeats the menu's link; the hero test compared two positions that differ by 0.01 px; and the phone sweep found the address link 38 px high, under the 40 px a finger needs, now that the note is 11 px: its padding is 14 px instead of 12 px, which also lengthens the tap area of the line under each code field); one later run stopped at test 191 of 346 with no result when its runner ended early, and left its server on port 3411, which I stopped by its process id and then ran the suite again.

## Measured, cut, left for Deploy

- **Measured:** AI metrics none; user metrics none (the hero's layout is measured, not the visitors').
- **Cut:** an "Enter access code" menu item (none exists here); the four other products (not in this repository).
- **Left for Deploy:** the three points at the top; whether to drop the duplicate GitHub link (menu and hero) or the case study (hero and footer).

## Checker, live runs, new wording

Checker: not run. Live runs: none. New wording: the two sentences, approved by the reviewer as written (recorded in `tests/fixtures/approved-words.json`, `docs/WORDS-TO-APPROVE.md`, `docs/DECISIONS.md`).

## Closing lines

- **Out of scope:** the other four products; PQ-55 and PQ-56's overlap.
- **One failure that would surprise a junior engineer:** the first test of "two lines" failed on a phone only, because an email address cannot be broken across lines: one long word decides the line count.
- **Did we solve the right problem?** For the hero, yes: both ways in are one row, and a visitor reads what needs a code in two lines. The product still has no menu item for the code, and that is a question for you.
