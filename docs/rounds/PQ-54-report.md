# PQ-54 report: the documents

**Status:** DONE. Free, no paid call. Branch `pq-54-docs`, built on `pq-53-polish` (PQ-53 was pushed first, `01e19a5`). No site code or site wording changed.

## 1. The README

- **First picture replaced.** The framed mockup (`docs/pictures/showcase/mockup.jpg`) still showed the screens from before PQ-50 and I cannot remake it. The README now opens with `docs/pictures/showcase/desktop-home.png`: the home page after PQ-53, with the buttons "Try the demo" and "Add calls" and the notes under them (made by a new test in `e2e/showcase.shot.ts`, 1440 by 900, 569 KB; at 2x it was 1.7 MB, over the limit). The mockup file stays for the reviewer to remake. The other two pictures were retaken in PQ-52 and still match.
- **Demo versus your own calls.** In "How it works", after "The demo does all of this on 12 invented calls and calls no AI.": "The demo needs no code. To find themes in your own calls, you need the access code. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com." All three are the sites' approved words, unchanged.
- **Still being built.** Under the links at the top: "Still being built: this is an early version, and more features are on the way." (approved words).
- **Status and limits, first bullet:** "Online at the live site, still being built. Live mode, for your own calls, is on behind the access code; the demo needs none (checked 2026-12-09)." This replaces "...an access code that I hand out", which is no longer true (the code is on the CV). **New README words: DRAFT**, rows R4 and R5 (with the new alt text) in `docs/WORDS-TO-APPROVE.md`.
- The README is still 120 lines, three pictures, each under 1 MB (`tests/readme.test.ts` passes).

## 2. `private/INTERVIEW-NOTES.md`

Written, git-ignored (checked with `git check-ignore`), one page: the problem, who it is for, three decisions (the AI never counts or decides what a quote is; zero data retention where it can be had, and honesty where it cannot, with the `SPEC_ZDR` switch; a free demo with no AI and a code for live mode), what was cut and why, 14 test results each with number, date and source file, known limits, and what comes next. I traced each number to the file named beside it. Two things the notes say plainly that you may want to hear before an interview: **there is no user test result yet** (the sheet is empty) and **recordings have never been tried on a real call**.

## 3. `docs/HANDOFF.md`

Refreshed (389 words): `main` at `02e6a52`; PQ-53 and PQ-54 waiting, with no pull request opened (`gh` is not installed); the PQ-49 words and README R1 to R5 still DRAFT; `SPEC_ZDR` off; the phone gap; the next round none.

## Checks

`npm run verify`: **exit 0** (tsc OK, lint 0 and 0, 53 files and 671 tests, build OK, bundle 112 files OK). One earlier verify run failed on a test timeout ("the themes' bars are in score order") while two other projects on this computer ran their own browser tests (load average about 20); the same tests passed alone and passed on the rerun. Browser tests were not run: no site code changed.

## Measured, cut, left for Deploy

- **Measured:** AI metrics none; user metrics none.
- **Cut:** a remade framed mockup (not mine); notes beyond one page.
- **Left for Deploy:** the reviewer reads README R4, R5 and remakes the mockup; the owner runs the user test, then updates the notes.

## Checker, live runs, new wording

Checker: not run. Live runs: none. New wording: README R4 and R5, DRAFT; the other new README sentences are approved words.

## Closing lines

- **Out of scope:** the framed mockup; the phone demo's "Add calls".
- **One failure that would surprise a junior engineer:** a unit test failed only because other programs were using the computer.
- **Did we solve the right problem?** For the applications: the first thing a reader of the repository sees now says what the product is, what needs no code, and that it is early.
