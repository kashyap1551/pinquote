# Words to approve

Every sentence a visitor to the site can see that is still DRAFT. To answer, give the numbers of the rows to change, with the new words.

- **Not here, because they are approved:** the headline; the words of PQ-04, PQ-05d and PQ-06; and, on 2026-12-09, 111 of the 132 rows this list first held: the consent sentence and the privacy page (21), then 90 more. PQ-07 and PQ-08 added no sentence.
- **Why the rows below are still here:** the approval of 2026-12-09 was recorded as "every remaining row", numbered "1 to 90", while the list then held 111. The last 21 wait for the owner to say whether they were meant too. They are rows 1 to 21 here (rows 91 to 111 before).
- **Not here, because they are not our sentences:** the theme names and summaries the AI wrote for the demo, the invented calls, and what a visitor types.
- **Also DRAFT, and read where it is:** `README.md`, all of it (PQ-11 and PQ-13).
- `{n}`, `{name}` and numbers in a sentence are filled in by code.

`tests/words.test.ts` fails if a sentence in the code is in neither this list nor the approved one (`tests/fixtures/approved-words.json`), and if a row here no longer matches the code. It reads the wording file, the other places a visitor's sentences come from, and every other source file of the site for words written there. Once the owner approves a row, its words move to that file.

## "Ask your customers"

| # | Words | Where it shows | Added |
|---|---|---|---|
| 1 | Looking through the quotes. | Your results: while it runs | PQ-10 |
| 2 | Not in your calls. | When the quotes do not answer | PQ-10 |
| 3 | 1 sentence was left out: it did not hold up against the quotes. | Under an answer | PQ-10 |
| 4 | {n} sentences were left out: they did not hold up against the quotes. | Under an answer | PQ-10 |
| 5 | What goes wrong with the bank feed? | The demo: first example question | PQ-10 |
| 6 | The bank feed can show a payment twice and leave others out. | The demo: its answer | PQ-10 |
| 7 | A missing transaction may only come to light when a client says they have paid. | The demo: its answer | PQ-10 |
| 8 | While the figures are in doubt, the books cannot be closed or signed off. | The demo: its answer | PQ-10 |
| 9 | Why might price make a customer leave? | The demo: second example question | PQ-10 |
| 10 | Moving from Pro to Business raises the bill sharply, and partners and directors question it. | The demo: its answer | PQ-10 |
| 11 | A renewal on the same terms would send them to price up other software before signing. | The demo: its answer | PQ-10 |
| 12 | Looking at other tools has already begun. | The demo: its answer | PQ-10 |
| 13 | What do customers say about an Android tablet app? | The demo: third example question, answered by row 2 | PQ-10 |

## The pages for trouble

| # | Words | Where it shows | Added |
|---|---|---|---|
| 14 | Pinquote: page not found | No such page: the browser tab | PQ-11 |
| 15 | Page not found | No such page: the heading | PQ-11 |
| 16 | There is no page at this address. | No such page | PQ-11 |
| 17 | Something went wrong | A broken page: the heading | PQ-11 |
| 18 | This page could not be shown. Try again, or start from the home page. | A broken page | PQ-11 |
| 19 | Try again | A broken page: a button | PQ-11 |
| 20 | Go to the home page | Both pages: a link | PQ-11 |
| 21 | Open the demo | No such page: a link | PQ-11 |

## A theme beside the list, and the home page's top bar

| # | Words | Where it shows | Added |
|---|---|---|---|
| 22 | See 1 finding | Under a theme's two quotes: the button that opens its findings, when there is one | PQ-15 |
| 23 | See all {n} findings | The same button, for more than one | PQ-15 |
| 24 | Back to the themes | A theme opened full screen on a phone: the button that closes it | PQ-15 |
| 25 | How it works | The home page: a link in the top bar, and the heading it leads to | PQ-15 |
| 26 | GitHub | The home page: a link in the top bar, to the public code | PQ-15 |

## When something went wrong, instead of "no problems"

| # | Words | Where it shows | Added |
|---|---|---|---|
| 27 | 1 problem or request was found, but it is in no theme. | Where the themes would be, when the one problem found is in no theme: the page and the brief | PQ-16 |
| 28 | {n} problems and requests were found, but none is in a theme. | The same, for more than one | PQ-16 |
| 29 | No finding passed the quote check. | Where the themes would be, when every finding of a run was left out | PQ-16 |

## Before a visitor adds calls

| # | Words | Where it shows | Added |
|---|---|---|---|
| 30 | Finding themes in your own calls needs an access code from the site's owner. The demo needs none. | The page that adds calls, under the first sentence, with a link "Try the demo" (already approved) | PQ-21 |

## Severity, said as a list (PQ-22)

| # | Words | Where it shows | Added |
|---|---|---|---|
| 31 | blockers | The line under a theme, as in "3 blockers, 2 major, 0 minor": the word for a count other than one. "blocker", "major" and "minor" are approved; the commas are code | PQ-22 |

## Adding calls over results that are kept (PQ-22)

| # | Words | Where it shows | Added |
|---|---|---|---|
| 32 | Back to your results | The form that adds calls, opened from "Add calls" over kept results: the link that leaves it | PQ-22 |
