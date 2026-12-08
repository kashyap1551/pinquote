---
description: Run one Pinquote round from its round file, start to finish, with the round-checker before the report. Use when the owner types "next" or /round.
argument-hint: "[round id such as PQ-01; empty means the next round]"
---

# Run a round

Written by the reviewer. This holds the builder's steps; docs/AUTOPILOT.md describes the loop around them. CLAUDE.md's rules always apply.

## 1. Pick the round
1. `git switch main` and `git pull --ff-only`.
2. The round is `$ARGUMENTS` if given. Otherwise it is the lowest-numbered `docs/rounds/PQ-xx.md` with no `PQ-xx-report.md` on main, or whose report on its branch has Status STOPPED (then switch to its branch and do only the unfinished parts). A report the reviewer has closed says CLOSED and is skipped.
3. New round: `git switch -c pq-xx-<short-name>`. The round file is given and uncommitted; `git status` may show only it and any files the round file says the reviewer wrote.

## 2. Do the parts
1. Read the round file, then CLAUDE.md, then only the parts of docs/PRD.md it names.
2. Do the parts in order. After each part run `npm run verify`, and `npm run e2e` if a page changed. A failing check gets at most 2 fixes. Then commit that part by named files, message starting with the round id.
3. A part marked OWNER, a live AI run, or anything that needs a secret: stop at it and leave it for the owner, as CLAUDE.md says.
4. Where the round file leaves a choice open, choose the plain, reversible option and write it under "Assumptions made" in the report. Stop and ask instead when the choice costs money, can't be undone, or contradicts the PRD.

## 3. Draft the report, then check
1. Run both checks once more and read each exit status directly.
2. Write `docs/rounds/PQ-xx-report.md` from `docs/templates/ROUND-REPORT.md`. Fill every heading except "Checker"; write "none" rather than deleting one. Commit it.
3. **Use the round-checker agent** with the round id. It changes nothing and returns a table of every item of the round file and every CLAUDE.md rule, with a verdict and evidence. Steps that by design come after it (the "Checker" heading, the push) are AFTER, not MISSED.
4. Fix every item it marks MISSED or PARTLY (at most 2 attempts each), commit, and use the round-checker once more. Write both runs under "Checker", with anything still open and why.

## 4. Push
1. Commit the report and push the branch. Never merge and never push to `main`. The reviewer opens the pull request.
3. **Chain:** if the round file says `Chain: PQ-yy`, both checks are green, the checker says READY and no OWNER step is open, go on to PQ-yy on the same branch and add its report. Never chain more than 2 rounds.

## Stop, write a report with Status STOPPED, push, and stop when
- a check is still red after 2 fixes
- a part is marked OWNER
- a live AI run would go over the round's token cap
- a step needs anything outside this folder, or a secret other than through `process.env` at run time
- the round file is unclear or contradicts the PRD
