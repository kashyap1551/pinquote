# PQ-20 report: only `main` deploys on Vercel

**Status:** DONE

Decide before merging:
1. **The file takes effect only for a branch that contains it.** Vercel reads `vercel.json` from the commit that is pushed, so a new push of PQ-13 to PQ-19 (which do not have the file) can still make a preview deployment, and PQ-20's own branch, and any branch started from it, will not. Once PQ-20 is merged into `main`, any branch started from `main` has it. I could not test this: the round allows no network use, and I read Vercel's rule from the round file only.
2. GitHub: left to the reviewer. The round's `git merge --no-edit origin/main` step was skipped: the guard blocks `git merge` (CLAUDE.md rule 4). No commit of `origin/main` is missing from this branch (`git log --no-merges HEAD..origin/main` is empty).

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. The file | yes | `vercel.json` (new) | exactly the content the round gives; there was no `vercel.json` before; no build, rewrite or header setting added |
| B. Anything that used preview links | yes | none | nothing; see below |
| C. The guard test and its break check | yes | `tests/vercel.test.ts` (new) | below |
| D. Checks | yes | none | below |

## The file, and anything that used preview links
- `vercel.json` at the repo root: `git.deploymentEnabled` is `"**": false` and `"main": true`.
- **Searched** (code, CI files, docs, tests, round files, excluding `node_modules`, `.next` and the git-ignored `private/`) for `VERCEL_URL`, `VERCEL_ENV`, "preview deploy" and `vercel.app` links: **nothing used a preview.** The only `vercel.app` address anywhere is the live one (`https://pinquote.vercel.app`: README, docs, `e2e/live.smoke.ts`, `scripts/smokeLive.ts`, the README test), which the round says to leave alone. `.github/workflows/ci.yml` does not use Vercel. `npm run smoke:live` checks the live site only and needs no change.
- **Two lines still mention Vercel's "Preview" environment** and were left as they are: `docs/DEPLOY.md` lines 48 and 61 say to set `ACCESS_CODE` for "Production **and** Preview", and `docs/DECISIONS.md` (the line of 2026-12-09 about going online) says the same. Since previews no longer deploy, the Preview setting is unused but harmless, and the round says the project's dashboard settings stay as they are. No word was changed.
- Other hits of "preview" are the app's own "brief preview" and "the preview of the calls you add" (`src/app/demo/Overview.tsx`, `src/app/add/`): not Vercel.

## The test and its break check
- `tests/vercel.test.ts` reads and parses `vercel.json` and checks `git.deploymentEnabled["**"]` is `false` and `git.deploymentEnabled.main` is `true`. It uses the unit-test runner already there, no new package, no network.
- **Break check:** `"main": true` set to `false`: the test failed ("expected false to be true"); restored with `git checkout`, and it passed again.

## Checks
- `npm run verify`: exit 0 (tsc, lint 0 warnings, 30 test files, 449 tests, 0 skipped, build, bundle 91 files).
- `npm run e2e`: not run: `vercel.json` cannot affect it (the browser tests build and serve their own production build on port 3400).

## Screenshots
None.

## Checker
- **First run: NOT READY by its own count, but no defect found:** 0 MISSED, 2 PARTLY, no quiet shortcut. Both PARTLY items are things a read-only checker cannot do: it could not repeat the break check (the test is seen red in this report and passes now; the file is as the round gives it), and it did not confirm that the upstream branch's content is contained in this branch (`git log --no-merges HEAD..origin/main` is empty; only its merge commits are not in this branch's history). It ran `npm run verify`: exit 0, 449 tests, and found the file exact, the search complete and nothing outside A, C and E.
- **Second run:** not run: nothing to fix; both items are, by their nature, not closable by a change.

## Live runs
None. No network use, apart from `git push`.

## New wording (DRAFT)
None. No sentence a user will see changed.

## Assumptions made
1. **No DECISIONS line:** the round does not ask for one, and its reason is in the round file; the owner can ask for one.
2. **No change to `docs/DEPLOY.md`** (see above).
3. **The merge step skipped**, as above.
4. **Prose by the file editor** (CLAUDE.md rule 13).

## Questions
- For the reviewer: should the earlier branches (PQ-13 to PQ-19) be rebased or have the file added, so that a push to them does not deploy? Or is it enough that they are merged soon?
- For the owner, one step at a time: none, for this round. After the merge, a look at Vercel's Deployments list on the next push of a branch would confirm that no preview appears (I cannot see it).

## The 4D lines
- **Measured:** AI metrics: none, no AI ran. User metrics: none (no page changed). Checks: 1 new test (2 assertions), seen red once; `npm run verify` 449 tests passed.
- **Cut, and why:** no build, rewrite or header settings (the round forbids them); no change to the Preview setting in `docs/DEPLOY.md`; no test of Vercel itself (no network).
- **Left for Deploy** (feedback, monitoring, improvement): confirm in Vercel's Deployments list, after the merge, that only `main` deploys; watch the daily count of deployments so that the limit is not used up again.

## Closing lines
- **Out of scope this round:** product changes, the live site, any Vercel dashboard setting, the README.
- **One failure that would surprise a junior engineer:** a config file that is correct and still does nothing for a branch that was pushed before the file existed, because Vercel reads it from each pushed commit; the test proves the file says what we want, not that Vercel does it.
- **Predicted against actual:** none predicted.
- **Did we solve the right problem?** Yes for the cause the round names (a branch push made a deployment, and the day's allowance was used up), with one caveat: it stops new previews only from branches that carry the file.
