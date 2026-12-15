# PQ-36 report: the case study for the new version

**Status:** DONE. `private/CASE-STUDY-SITE.md` is rewritten: 595 words (the limit was 600, counted with `wc -w`). It is not committed, and nothing of it is published. Nothing merged, no pull request.

## For Chinmay, before it goes anywhere

1. **It replaces the whole earlier text**, which was 810 words about the first version: the failed first test, the click that jumped and the pronouns are gone. The earlier text is kept at `private/CASE-STUDY-SITE-before-PQ-36.md`.
2. **It is written as you.** Check each "I", above all: that you typed the command for each paid run, that you chose Voxtral against your own rule, and "Nobody outside has used the new views".
3. **The sample's voices:** it says the file reached a public branch, the licence was flagged, the first decision was to keep it, and that this was reversed. GitHub may still serve the old commit to someone who has its full id (`PQ-32-report.md`); the case study does not say so.
4. **The picture** is a path inside the repository: a page published elsewhere needs the picture uploaded with it.

## What it holds

The problem, what was built (PQ-27 to PQ-32), the three paid runs with each cost and US$0.14 in all, the override of the recommendation rule, the spec ratings named as an AI reviewer's, the mistake with the sample's voices and its fix, what is not known, and what comes next.

## Where the figures come from

| Figure | Source |
|---|---|
| $0.0706, the three models | `docs/day0/PQ-27-REMATCH.md`, `PQ-27-report.md` |
| $0.0011, the smoke test | `PQ-28-report.md` (as the owner read it from the printed output; not saved to a file) |
| $0.0725, the transcribers, 100% and 94.2%, six times the price | `docs/day0/PQ-29-AUDIO.md`, `PQ-29-report.md` |
| The blind ratings | `PQ-27-report.md` |

PQ-30 to PQ-32 had no paid run.

## Checks

- `npm run verify`: exit 0; 579 tests in 44 files.
- `npm run e2e`: exit 0; 182 passed, on a computer's and a phone's screen.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording on the site: none.

## Questions

- For the owner: the four points above.

## The 4D lines

- **Measured:** nothing new; every figure is from an earlier round.
- **Cut, and why:** the stories of the first version, to fit 600 words and keep to the new one.
- **Left for Deploy:** publishing it, after the owner has read it.

## Closing lines

- **Out of scope this round:** publishing, pictures.
- **One failure that would surprise a junior engineer:** a file git ignores has no history: writing over it loses it unless a copy is made first.
- **Did we solve the right problem?** It tells the new version's story with its figures and its mistake. Whether it reads well to a hiring manager or a product manager is not known.
