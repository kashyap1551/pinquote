# PQ-11 report: ready to go online, except for one file and a live check that has no command yet

**Status:** DONE but for B.2 (`.env.local.example`), which is left for the owner. No AI call and no network call was made. GitHub's checks are recorded under "Checks".

## Decide before merging

1. **`.env.local.example` was not touched.** The round asks to set it to the names only, and also says never to read `.env*` files (CLAUDE.md rule 1). Changing it means reading it, or overwriting it unseen, and a command of the builder's that read it was refused earlier. The project's guard, though, does let this one file be read, so the guard and rule 1 disagree; **the reviewer can say which holds.** The five lines for the owner are under "Questions". Until they are in, the file may lack the live-mode names.
2. **Live mode cannot be switched on yet.** `docs/DEPLOY.md` says it stays off until the live check passes, and **no command for that check exists**: `npm run day0` talks only to Groq, and `npm run eval` names a script that is not there. A round is needed to build it. Stage 1 (the site and the demo) can go online now.
3. **The README now says less than the PR/FAQ.** The old paragraph promised a company-size filter, which does not exist. The new one lists what is not built, in public. Cut that list if the owner would rather not show it.
4. **The demo shows run 2's saved answers,** made with an older version of the instructions than the latest results. The README says so. Refreshing it means choosing a newer saved run.
5. **Vercel's and OpenRouter's screens and limits in `docs/DEPLOY.md` come from memory,** since the round allows no network call: Hobby's non-commercial terms, "Fluid Compute" for a 300-second run, "Sensitive" settings. The file says to follow the screen.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes | `docs/DECISIONS.md` | One line; committed with the round file. |
| B.1 Deploy checklist | yes | `docs/DEPLOY.md` | Two stages: the demo now, live mode after its check. |
| B.2 `.env.local.example` | **no** | none | See "Decide before merging" 1. |
| B.3 Test: no secret in a download | yes | `e2e/served.e2e.ts`, `e2e/canaries.ts`, `playwright.config.ts` | Rival Radar's gate was not looked at: it is outside this folder. |
| B.4 Error pages | yes | `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/wording.ts`, `e2e/problem.e2e.ts` | |
| C. README | yes | `README.md`, `docs/pictures/` | Pictures taken from the built site, invented demo data only. |
| D. Case study draft | yes | `private/CASE-STUDY-DRAFT.md` (not committed) | Opens with what only the owner can confirm. |
| E. Checks | yes | | See below. |
| F. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## What changed
- **`docs/DEPLOY.md`:** the owner's steps, numbered. Settings by name; the access code made with `openssl rand -hex 16 | pbcopy`, the same in Production and Preview; Pinquote's own key with a credit limit; how to stop live mode; what to check on a phone and a computer.
- **A test that nothing served holds a secret's value.** The server under test is now built and started with invented values where the two keys and the access code go (before, they were empty), with live mode off. One test reads every file of the build; another reads every page, script and refusal the server sends. `npm run verify`'s scan for setting names and key shapes is unchanged.
- **Two pages for trouble,** in the Editorial look: any address with no page, and a page that breaks. The second shows nothing of the error, since it could hold words of a call.
- **The README** says what Pinquote is, shows three pictures, how the AI is used and checked, Day 0's results (the failures too), privacy, what live mode needs, how to run it, and what is not built.
- **The case study draft** is in the owner's voice, with no dates.

## Checks
- `npm run verify`: exit 0, 412 tests passed, 0 skipped; build and bundle scan OK.
- `npm run e2e`: exit 0, 76 passed, 0 skipped (desktop and phone).
- The new served-secrets test was seen red: with the access code put into the privacy page, one of its two tests failed naming the files and the other naming the setting. Restored. Seen again after the second test was rewritten.
- `git check-ignore private/CASE-STUDY-DRAFT.md` prints the path: the draft is ignored, and nothing in `private/` is tracked.
- GitHub's checks on commit `ad7a6c5`: `verify` and `e2e` both passed (run 48131411711).

## Screenshots
`screenshots/pq-11/` (not committed): "Page not found" and "Something went wrong", computer and phone, light and dark. The README's three pictures are committed in `docs/pictures/`.

## Checker
- First run: **NOT READY**. All fixed:
  - B.1: one live-site check left out typing the customer name, without which its button stays off.
  - B.3, a quiet shortcut: a response the test could not read counted as clean. Removing that showed there were such responses; each is now read on its way to the page.
  - C: the README said every name and company here is invented (the owner's name is in a mockup); it listed only some of the failed bars; and it did not say that the 4 held-back calls were no longer unseen, or that none of them holds a planted instruction.
  - D: the case study overstated the checker and the owner's approval of words, said the severity definitions were first written for the third run, and left out three failed bars.
  - It also noted that the guard exempts `.env.local.example` ("Decide before merging" 1).
- Second run: **NOT READY**, on two points of wording, both fixed (a round has two runs at most, so the fixes are not checked again):
  - C: the third picture's description said the customer's lines are marked; the quoted lines are.
  - D: the case study gave a reason for the early cuts that the record does not give, and left the .vtt and .srt uploads out of what was not built.
  - Smaller, also fixed: `docs/day0/` holds only the first and third runs' results, and the list of what is not built now has the user metrics.

## Live runs
None.

## New wording (DRAFT)

**The two error pages**
- Pinquote: page not found
- Page not found
- There is no page at this address.
- Something went wrong
- This page could not be shown. Try again, or start from the home page.
- Try again
- Go to the home page
- Open the demo

**`README.md`:** all of it, with the descriptions of its three pictures. Read it there.

**`docs/DEPLOY.md`** is written for the owner, and is public with the repository.

## Assumptions made
- **`OPENROUTER_API_KEY`, `LIVE_DAILY_CAP` and `LIVE_MODE` go in Production only;** the round names Preview only for the access code, so previews stay unable to run.
- **The checklist writes two things that are not secrets:** the word `on` for `LIVE_MODE`, and the cap's default of 20. The step cannot be followed without them.
- **"Something went wrong" covers a page that breaks,** not a failure of the outermost frame, which would show Next's own page.

## Questions
- For the reviewer:
  1. Build the live check next (see "Decide before merging" 2)?
  2. The PRD or the PR/FAQ asks for these and no round has built them: PDF export, .vtt and .srt uploads, company-size and role filters, a refusal of other languages, a feedback email link, the user metrics, the narrow graders. Plan them or cut them?
- For the owner, one step at a time:
  1. Open `.env.local.example` and make it exactly these lines, with nothing after any `=`:

     ```
     GROQ_API_KEY=
     OPENROUTER_API_KEY=
     ACCESS_CODE=
     LIVE_MODE=
     LIVE_DAILY_CAP=
     ```
  2. Read the words under "New wording" and say which to change.
  3. Read `private/CASE-STUDY-DRAFT.md` and settle the block at its top.
  4. After the pull requests are merged, do stage 1 of `docs/DEPLOY.md`.

## The 4D lines
- **Measured:** AI metrics: none new, because no AI call was made; the README repeats the last Day 0 run's. User metrics: none, because nothing is online. What was checked is code: 412 tests and 76 browser tests.
- **Cut, and why:** B.2, for rule 1. Copying Rival Radar's gate, because it is outside this folder.
- **Left for Deploy** (feedback, monitoring, improvement): going online; the live check; a way for a visitor to send feedback (the marks stay in their browser, and there is no email link); no monitoring beyond the host's records and OpenRouter's activity page.

## Closing lines
- **Out of scope this round:** deploying, any setting in Vercel or OpenRouter, any real AI call.
- **One failure that would surprise a junior engineer:** a test for "no secret is served" that runs with the secrets empty can never fail; the server under test needs invented values in their places.
- **Predicted against actual** (when the round file predicted a number): no number was predicted.
- **Did we solve the right problem?** For putting the demo online, yes; for live mode, what stands in the way is a check nobody can run yet.
