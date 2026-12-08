# PQ-08 report: every theme row says its score, and the home page and the demo have the Editorial look

**Status:** DONE, except one sentence of part A that was refused (point 1 below). GitHub's checks are recorded under "Checks".

## Decide before merging

1. **The sentence under CLAUDE.md rule 3 is not added.** The edit was refused by Claude Code's permission check, which treats a builder loosening its own rules as an attack on oversight. I did not try another way. The record is in `docs/DECISIONS.md`. For the owner to add at the end of rule 3, if wanted: *"The author's own name, such as in a mockup's footer, is not part of this rule (the owner's decision, 2026-12-08)."*
2. **Merge #10 first.** The round file says to start from `main` after pull request #10; PQ-07b says not to wait. This branch starts from `pq-07-bars`, so until #10 is merged its pull request also shows PQ-07 and PQ-07b.
3. **The owner's full name is now in the public repository,** in the footer of `docs/design/own-look/pinquote-site-own.html` and its picture, as part A records the owner's decision.
4. **The home page has no Light / Dark / System switch any more.** "Home page (dark)": it is dark for everyone, so the switch would have changed nothing there. The demo keeps it, and the choice still holds there.
5. **The third big number is "1 finding, In no theme".** The mockup's is "0 quotes shown that are not in the call", which no approved sentence says. If the zero is wanted, the sentence needs the owner's approval.

## What changed

- Each row under "More themes" says "Score {n}", on the same line the top three use.
- **Home page:** plum ground with corner glows; the headline, big numbers and quotes in Instrument Serif; the gradient card with one square for each call, lit when that call raised the top theme; the glass quote card; three numbers between thin rules; the demo in a glowing frame; a wall of four verified quotes. It is in `src/app/Site.tsx` and draws everything from the model it is given.
- **Demo:** lavender or plum-black ground with violet and pink glows, a frosted sidebar, serif page title and numbers, 24 px cards that lift under a mouse, and the gradient first card with its checker.
- **Motion:** one load sequence, shimmering lit squares and a floating quote card, all stopped for a visitor who asks for less.
- `docs/design/new-direction/` is gone, with its `.gitignore` line. Its four website mockups were never committed; they are moved to `private/new-direction-site-mockups/` on the owner's computer, so that nothing can commit them by mistake.

## Left out of the mockups, and why

| In the mockups | Here | Why |
|---|---|---|
| "How it works", "Privacy", "Read my calls", "Send feedback" | left out | no page behind them |
| The closing line "Find what your customers keep saying" and the footer | left out | new sentences, and not in part C's list |
| Headline "Turn customer calls into a roadmap you can defend" at 92 px | today's approved headline, at 60 px | the words stay; the longer sentence does not fit at 92 px |
| Eyebrow, paragraph, "Quotes you can defend" and its text | "Exact words only", the demo note, "Quotes", "A quote that is not word for word in its call is never shown." | approved words |
| A mosaic of about a hundred squares | twelve, one for each call | no pattern may look like a count when it is not one |
| "customers said pricing is hard to compare" | "customers" and the theme's name | approved words |
| The quote card over the squares | over the card's padding only | a hidden square would make the count wrong |
| Button gradient `#8b5cf6` to `#6366f1` | `#7c3aed` to `#4f46e5` | white text on the mockup's is about 4.2 to 1, under AA |
| Corner glow 0.55, checker 0.16, quote glass 0.85 | 0.45, 0.08, 0.9 | white and grey text stay at AA at the lightest point |
| The family greys for borders, hover, chosen and (in dark) text and surfaces, beside the plum canvas and cards | all retinted: plum in dark, lavender in light | grey parts looked foreign on the new ground; the contrast tests hold the new values |
| A second "Try the demo" in the header, and a see-through secondary pill | one "Try the demo", as the main button | with "Read my calls" gone, the demo is the only action |
| "+3 this week" on the calls card | left out | the product keeps no dates of calls |
| A plain first card in the dark mockup | the gradient in dark too | part C asks for it; the mockup's dark card rule covers it up |
| Search, bell, initials, "Add calls", "Calls", "Account" in the app | left out | features the product does not have |

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes, but one sentence | `docs/DECISIONS.md`, `docs/design/`, `.gitignore`, the round file | Mockups in their own commit (`53c478c`), the removal in its own (`2b9ca1b`). CLAUDE.md: point 1. |
| B. A score on every row | yes | `Overview.tsx`, `tests/bars.test.ts` | The test was seen red (four rows said no score) before the change. |
| C. The Editorial look | yes | `src/app/`, `tests/`, `e2e/` | |
| D. Checks | yes | `tests/home.test.ts`, `tests/contrast.test.ts`, `e2e/motion.e2e.ts` | |
| E. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## Checks
- `npm run verify`: exit 0, 335 tests passed, 0 skipped.
- `npm run e2e`: exit 0, 36 passed, 0 skipped.
- **Break checks,** each seen red, then restored:
  1. "5 of 12" typed into the gradient card: `tests/home.test.ts` failed on the altered data (the number was still right for today's data, which is why the page is also drawn from other data).
  2. The reduced-motion rule removed: the "nothing moves" browser test failed on computer and phone.
  3. The sidebar's secondary text made lighter (`#7d8392`): 6 contrast tests failed, the frosted sidebar's among them.
- GitHub's checks: `verify` and `e2e` both passed on commit 860aaa5 ([run](https://github.com/kashyap1551/pinquote/actions/runs/48106275271)).

## Screenshots
`screenshots/pq-08/` (not committed): the home page, the demo with and without the Pro filter, the open menu and an open call; computer and phone, light and dark. The home page is the same in both settings. Looked at beside the mockups; the differences are the table above.

## Checker
- **First run: NOT READY.** One item PARTLY: the table of differences left out the retinted palette, the header link and secondary pill, "+3 this week" and the checker's size. Fixed: three rows added, and the checker now has the mockup's 12 px. It also found a `catch` with no reason (one comment added) and that no test held the home page's picture to the data (one test added). The CLAUDE.md sentence stays with the owner.
- **Second run: READY,** with the sentence still for the owner. Small notes left as they are: the new picture test checks that the frame holds the demo, so words typed beside it inside the frame would pass; the mockups' checker also has a 6 px corner radius, not applied.

## Live runs
None. The prompt is unchanged, hash `f875b9d90771`.

## New wording (DRAFT)
No new sentence. Approved words stand in new places: "Exact words only" above the headline; "Quotes" and "A quote that is not word for word in its call is never shown." over the quote wall; the demo cards' figures and notes in the row of three; and "5 of 12 customers", split so that the numbers are large and "customers" sits under them.

## Assumptions made
- "Beside its bar, as the top three do": the score is on the line under the row's name, where the top three have it.
- The quote wall takes, for each of the four first themes, the first quote its brief would give that is not on the card already.
- The quote card keeps the shortest quote of the top theme, as before.
- Cards lift only for a mouse, and not for a visitor who asks for less motion.

## Questions
- For the reviewer:
  1. The five under "Decide before merging".
  2. `docs/design/README.md` still calls the shared Product Family look the approved one. Should it point to `own-look/`?
  3. The quote wall can hold two quotes from one customer (today: Arjun twice). Should it take four different customers?
- For the owner, one step at a time: add the sentence of point 1 to CLAUDE.md, if wanted.

## The 4D lines
- **Measured:** AI metrics: none, since no AI call was made. User metrics: none, since the product is not online. Code checks only: contrast, motion, blur layers, serif sizes, and the home page's numbers and quotes.
- **Cut, and why:** the parts of the mockups in the table above.
- **Left for Deploy** (feedback, monitoring, improvement): ask a first visitor what the twelve squares mean. Check the blur and the glows on an older phone. Nothing watches the live site yet, because there is none.

## Closing lines
- **Out of scope this round:** live mode, any AI call, the access code, the privacy page, "Ask your customers", "This is wrong".
- **One failure that would surprise a junior engineer:** built as drawn, the quote card would have covered squares of the mosaic. Every test that counts the squares in the markup would still pass, and a visitor would count a wrong number. A browser test now measures the gap.
- **Predicted against actual:** the round file predicted no number.
- **Did we solve the right problem?** The look is built and its numbers are held to the data; whether it makes a product manager trust the ranking more is not tested.
