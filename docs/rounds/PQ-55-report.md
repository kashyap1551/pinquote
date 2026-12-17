# PQ-55 report: access-code wording

**Status:** DONE. Free, no paid call. Branch `pq-55-code-wording`, from `pq-54-docs`. No pull request opened, as asked.

## What changed

`src/app/Chrome.tsx` now makes the contact address a link in one place (`WithMail`), used by the old line under each code box (`CodeHelp`, unchanged in what it shows) and by a new `CodeNote`: "The demo needs no code. To find themes in your own calls, you need the access code." then, straight after it, "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com." with the address a `mailto:` link.

| Where the site says you need the access code | Before | Now |
|---|---|---|
| Home page, under "Try the demo" (`src/app/Site.tsx`) | the note only | the note, then the CV sentence, address linked |
| Add calls page, above the first call (`src/app/add/Add.tsx`) | the note only | the same |
| The four code boxes (Add calls, recording, questions, spec) | the CV sentence, address linked | **unchanged** |

Other places say "access code" without saying you need it (the privacy page: "The access code is not saved"; the error "The access code is missing or wrong."; the list of what is still needed before sending). I left them, as asked: nothing else changed.

**No new words:** both sentences were approved word for word on 2026-12-17 (PQ-53) and 2026-12-16 (PQ-50). The words test passes without a change to its record.

## Tests

- Unit: `tests/launch.test.ts` now checks that the Add calls page uses the note, before the first field (its old check looked for a name that is no longer in that file).
- Browser: `e2e/pages.e2e.ts` and `e2e/launch.e2e.ts` check that each note holds the CV sentence and the address is `mailto:contact@chinmaykashyap.com`; `e2e/look.e2e.ts`'s list of the home page's links gained that address.
- `npm run verify`: **exit 0** (53 files, 671 tests, build and bundle OK).
- Browser (`pages`, `launch`, `quoteparts`, `look`, `axe`, `motion`, `live`, on port 3411): **152 passed, 0 failed, 0 skipped** (2.7 minutes). The whole suite was **not** rerun: the change is to two notes and their link; the full suite last passed on PQ-53 (344 passed, 2 skipped).

## Measured, cut, left for Deploy

- **Measured:** AI metrics none; user metrics none.
- **Cut:** nothing. **Left for Deploy:** none; the wording is the reviewer's, already approved.

## Checker, live runs, new wording

Checker: not run (small round). Live runs: none. New wording: none (two approved sentences placed together).

## Closing lines

- **Out of scope:** the other mentions of the access code named above.
- **One failure that would surprise a junior engineer:** a test that looked for a name in a file passed by accident when the name left the file, because "not found" is smaller than any position.
- **Did we solve the right problem?** Yes: a visitor who reads that they need a code now learns in the same breath where to get it, and can mail with one tap.
