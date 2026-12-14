# PQ-31 report: a visitor with no access code can see a recording go through

**Status:** DONE. Nothing merged, no pull request. The words are approved by the reviewer, not the owner, and the owner kept the sample made with "say" (both 2026-12-14).

## The sample's voices: the owner's decision

The macOS licence, section 2F, allows the system voices for "your own original content and projects for your personal, non-commercial use", and says no other use is permitted, "including … publishing or redistribution … in a profit, non-profit, public sharing or commercial context" (read on this Mac, 2026-12-14). `public/sample-recording.m4a` is made with them, as the round asked, and is now in a public repository; after the merge the site serves it. Removing the file later does not take it out of git's history.

**Decided 2026-12-14:** the owner keeps this recording and will not record his own voice. **Changed the same day (PQ-32):** it goes, and Kokoro reads the sample instead. Do not merge this branch until that is done (`PQ-32-report.md`).

## What a visitor gets

"Add calls" has "See a sample recording". It opens "Check the speakers" with a player (36 seconds, 154 KB, an invented call about an invoice export), 14 sentences with their speakers, and the real buttons. "Use this transcript" puts it into a call, where "What will be sent" shows as for any call. Without a code, "Find the themes" stays off. Nothing is run after that: the path ends where an access code is needed.

## Parts

| Part | Done | Files changed | Note |
|---|---|---|---|
| 1. The sample on "Add calls" | yes | `src/app/add/Add.tsx`, `Recording.tsx`, `src/demo/sample.json`, `public/sample-recording.m4a`, `scripts/makeRecordings.ts` | The real speaker screen and the real step into a call |
| 2. No AI call, proved | yes | `e2e/sample.e2e.ts` | Every request on the way is a GET to this site, none to `/api/` |
| 3. Phone, light and dark, browser tests, words | yes | `e2e/sample.e2e.ts`, `e2e/sweep.e2e.ts`, `tests/sample.test.ts`, `src/app/wording.ts`, `docs/WORDS-TO-APPROVE.md` | 6 sentences, since approved |
| 4. Checks, records, push | yes | this report, `docs/DECISIONS.md`, `docs/HANDOFF.md` | |

## Found on the way, and fixed

- **"Use this transcript" left the visitor far below the line that says where it went**, on a computer and a phone. This was so for a real upload too (PQ-29). The focus now moves to that line. The sample's browser test holds it in view.
- **The first script would have been refused:** a call needs at least 10 turns and it had 7. It now has 11, and `tests/sample.test.ts` runs the sample through the same check as a pasted call.

## Checks

- `npm run verify`: exit 0; 579 tests in 44 files, build, and the scan of the built site (112 files).
- `npm run e2e`: exit 0; 182 passed, on a computer's and a phone's screen.
- The full run before it failed 2 (180 passed): the sweep called "Swap the two speakers" a dead click on the sample's screen. The button changes only what the dropdowns show, which the sweep did not read. It reads it now (`e2e/sweep.e2e.ts`), and the sample's own test checks that every speaker flips and flips back.
- Click-path audit of "Add calls": the one finding is the first one above. Not measured: where "Throw this transcript away" leaves the visitor on the form (the same button as in a real upload).
- No test calls the network or an AI.

## Added after the round: a picture at the top of the README

At the reviewer's request, `docs/pictures/showcase/mockup.jpg` (1600 by 1000, 192 KB; placed there by the reviewer, not made by the builder) now stands under the README's title and pitch, with the alt text the reviewer gave. The other two pictures are where they were. `tests/readme.test.ts` allowed exactly two pictures; it now expects three. The browser tests were not run again: no code of the site changed.

## Screenshots

`screenshots/pq-31/` (not committed): the form, the sample's speaker check and the filled call, on a computer and a phone, light and dark.

## Checker

Not run: the round was pasted, not started with "next", and no checker was asked for.

## Live runs

None.

## New wording (approved by the reviewer, not the owner)

Approved as written on 2026-12-14. Their numbers are the ones they had while waiting in `docs/WORDS-TO-APPROVE.md`:

1. See a sample recording
2. This is a demo. The call is invented, and computer voices read it.
3. The transcript was made earlier: it is the script the voices read. No AI model heard this recording, and nothing is sent now.
4. Sample recording
5. In a real upload, an AI model guesses who said each sentence, and you fix any that are wrong. Only the customer's words become findings.
6. This is the invented sample, not one of your calls. Clear it before you send your own.

## Assumptions made

- **The "saved transcript" is the script the voices read**, not a model's output, which would have needed a paid call. So the sample shows the screen, not how well a model hears. The screen says so.
- "Exactly as the real flow shows it": the same component, with two sentences replaced because they are not true of the sample (an AI model guessed; your recording was not saved), and the player added.
- The recording starts when the button is pressed, with a pause button. A browser that holds it back shows the player, ready to play.
- A new short call, not one of the 12: those are over 60 lines each.
- The transcript goes into the visitor's first empty call, as a real one does, and a sentence says to clear it.

## Questions

- For the reviewer: none.
- For the owner: none.

## The 4D lines

- **Measured:** AI metrics: none, no AI was run. Code checks: above. User metrics: none.
- **Cut, and why:** nothing.
- **Left for Deploy:** *feedback:* none on the sample. *Monitoring:* none; a visit to the sample is not counted. *Improvement:* a transcript a model really made of the sample, saved once, so the screen shows a model's work.

## Closing lines

- **Out of scope this round:** merging, deploying, the pull request, results for the sample call, the README.
- **One failure that would surprise a junior engineer:** a sample that looks complete on the speaker screen and is refused one step later, because it is too short to be a call.
- **Did we solve the right problem?** A visitor with no code can now hear a recording become a call, but not what a model makes of sound; nobody outside has tried it, and it has not been played on a real phone, Safari or Firefox, nor listened to by the builder.
