# PQ-33 report: the live site after the merge of the sample recording

**Status:** DONE. **The live site passed: SHIP, 176 of 176 checks** (run on 2026-12-15, after pull request #27 was merged). Nothing merged, no pull request.

## What was checked

`npm run smoke:live`: a headless browser over https://pinquote.vercel.app at 1440 by 900 and 390 by 844, beside the local build of the same `main`. No access code, no AI, nothing but GET requests to the site (the browser stops anything else and counts it: none).

| Asked for | Computer | Phone | What passed |
|---|---|---|---|
| Demo | yes | yes | Each view and theme loads, clean console, no serious axe finding, the same words as the local build; theme, call and findings panels open in view |
| Revenue | yes | yes | The same, and the menu opens it with its heading in view |
| Spec | yes | yes | The same |
| Add calls | yes | yes | The same; without a code, "Find the themes" stays off |
| Sample recording | yes | yes | It plays (43.5 seconds), goes into a call, and the file served is byte for byte the repository's (the Kokoro one) |

Also: home and privacy load clean. From the home page, the first quote is 2 clicks and under 0.7 s away on both sizes (live), as the walk measures it.

## Seen, not changed

- On a phone, Revenue puts the yearly value of a theme with a long name on a line of its own, under the name.
- A Revenue or Spec view opened directly by its address draws the focus outline around its heading.

## What changed in the repository

`e2e/live.smoke.ts`: the walk now also opens Revenue and Spec, and has one new check for the sample recording. No code of the site changed.

## Not covered

Live mode behind the access code (never typed): an upload, a run, "Ask" and a spec drafted by AI. Safari, Firefox and a real phone.

## Checks

- `npm run smoke:live`: SHIP, 176 of 176.
- `npm run verify`: exit 0; 579 tests in 44 files, build, and the scan of the built site (112 files).
- `npm run e2e`: exit 0; 182 passed, on a computer's and a phone's screen.

## Screenshots

`screenshots/pq-18/` (not committed), with `verdict.txt`.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording: none.

## Questions

None.

## The 4D lines

- **Measured:** AI metrics: none, no AI was run. Code checks: above. User metrics: none; the site counts no visits.
- **Cut, and why:** nothing.
- **Left for Deploy:** *feedback:* none. *Monitoring:* this walk is run by hand; nothing watches the site between runs. *Improvement:* a check of live mode by the owner, with the code.

## Closing lines

- **Out of scope this round:** changing the site.
- **One failure that would surprise a junior engineer:** a walk that passes on every page it lists, and never visits the two views added since it was written.
- **Did we solve the right problem?** For a visitor with no code, yes: everything they can reach works. What a customer with a code gets was not tried.
