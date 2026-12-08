# PQ-10 report: "This is wrong", "Ask your customers", and PQ-08's two leftovers

**Status:** DONE. The checker's second run was NOT READY; what it found is fixed and tested, but not checked a third time. No AI call and no network call was made. GitHub's checks are recorded under "Checks".

## Decide before merging

1. **In an answer's own words, CLAUDE.md rule 7 ("the AI never counts") holds only as far as the code knows the wording.** Quotes and the app's own counts come from code. The "Ask" gate is a filter, not a proof: it drops a sentence with no given quote behind it, words in quotation marks that are not in a cited quote in that order, a figure or number word (from two up) that no cited quote holds, the counts and rankings on its list, and a second sentence where the punctuation shows one. Both checks found ways through it, which are now closed, and there are surely more: a count worded another way, two thoughts joined by a comma, or a sentence its quote does not support would be shown. Each cited quote stands under its sentence. **Recommended:** keep live mode off until the owner has read live answers against their quotes, and cut "Ask" (first in the cut order) if one counts or strays.
2. **The gate is stricter than the round asked,** and will sometimes drop a fair sentence: two sentences sent as one or on two lines; any figure that no cited quote holds (so "2 hours" where the customer said "two hours"); phrases such as "some customers", "one of them", "everyone" or "the most common complaint", even when the quotes would bear them out. A quote worded as an instruction to an AI is left out of "Ask", even if the customer meant the product; it stays everywhere else. Dropped sentences are counted on screen.
3. **"One question and at most one follow-up" is read as one conversation:** after the follow-up the page offers "Ask a new question". If it should be one question and one follow-up for each set of results, ever, say so.
4. **Questions are counted apart from runs.** With `LIVE_DAILY_CAP` unset that is up to 20 runs and 20 questions a day, in the server's memory. The two routes may not share memory once online, so one shared count was not promised.
5. **A follow-up sends the earlier question, not the earlier answer,** so that the AI is given nothing but questions and checked quotes.
6. **The AI is not told who said a quote, or their plan or country.** A question such as "what do Free plan customers struggle with?" cannot be answered, and the page says what the AI is not told.
7. **The new words are DRAFT,** the privacy page's two new sentences included.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes | `docs/DECISIONS.md` | Three lines; committed with the round file. |
| B. PQ-08's leftovers | yes | `docs/design/README.md`, `src/app/Site.tsx`, `src/demo/brief.ts`, `tests/home.test.ts` | The wall's test was seen to fail on the old wall. |
| C. "This is wrong" | yes | `src/feedback/`, `src/app/demo/Feedback.tsx`, `src/app/demo/`, `src/lib/browserStore.ts` | Live mode and feedback share one small storage helper. |
| D. "Ask your customers" | yes | `src/lib/ask/`, `src/app/api/ask/`, `src/app/demo/Ask.tsx`, `src/live/ask.ts`, `src/demo/ask.json` | |
| E. Checks | yes | `tests/`, `e2e/` | See below. |
| F. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## What changed
- **The quote wall** on the home page takes four quotes from four different customers: theme by theme, passing over a theme whose customers are all on the wall already.
- **"This is wrong"** is on every finding, in the demo and in live results, including the two quotes on the first screen and the quotes cited under an answer. It opens a dialog with four reasons and an optional note. A mark can be changed or removed. A card counts the marks made on that page, exports them as `pinquote-feedback.json` (each with its quote, lines, theme, severity and summary) and deletes them; the demo's marks and the visitor's own are kept apart. Live mode's "Delete everything" removes all of them, and drops the access code from the page. Nothing of it is ever sent.
- **"Ask your customers", live:** `POST /api/ask`, through live mode's door (switch, settings, access code, limits, cap). The AI gets the question, the earlier question for a follow-up, and the checked quotes with their ids, except a quote worded as an instruction to an AI. If no quote is left, no AI call is made and the daily limit is untouched. Its answer goes through the gate on the server and again in the browser. Under each sentence stand its quotes, taken from this browser's own findings, with "Show in the call". If nothing is left: "Not in your calls."
- **"Ask your customers", demo:** three invented questions with answers written by hand, in `src/demo/ask.json`. A test holds them to the same gate with nothing dropped. The third has no answer in the calls. The demo makes no AI call.
- **The "Ask" prompt's hash: `840e3653f011`.** The extraction prompt is unchanged, `f875b9d90771`. A test holds both.

## Checks
- `npm run verify`: exit 0, 412 tests passed, 0 skipped; build and bundle scan OK.
- `npm run e2e`: exit 0, 64 passed, 0 skipped (desktop and phone).
- The three break checks, run again on the final gate, each seen red and then restored (412 passed again afterwards):

| Break | Tests that failed |
|---|---|
| 1. An uncited sentence let through | 4: the gate's tests and the browser's second gate |
| 2. An id that was not given accepted | 3: the gate's and the browser's |
| 3. Feedback sent in a request | 1: "makes no request" |

- GitHub's checks on commit `235ec23`: `verify` and `e2e` both passed (run 48124429600).

## Screenshots
`screenshots/pq-10/` (not committed): "This is wrong" open, the feedback card with its export, an answer with citations (the demo's, and live mode's answered by a made-up AI), and "Not in your calls" (both), each on computer and phone, light and dark.

## Checker
- First run: **NOT READY**. All fixed:
  - C.1: the quotes cited under an answer had no "This is wrong". They do now.
  - C.2: the card counted and exported one page's marks but deleted both pages'. It now deletes what it counts.
  - D.3, and CLAUDE.md rule 7: the gate let through counts the AI made ("Both customers…"), a count using a number a quote held in another sense, a misquote in single marks, and two sentences joined by a line break. The checker's sentences are now tests.
  - D.5: the made-up answer that follows an instruction inside a call was caught only by its wording. The quote that carries the instruction is now withheld, so nothing can stand on it.
  - F: this report claimed more than the code did, and left out the export's file name and the home picture's buttons.
  - It also noted new lines in `docs/rounds/NEXT.md`: the reviewer wrote them, and they were committed with the round file.
- Second run: **NOT READY**. The first run's fixes held. Found, then fixed with its samples as tests (a round has two runs at most, so these fixes are not checked again):
  - C.2: after unreadable feedback was deleted, the warning and the delete button stayed. A browser test now covers it.
  - D.3, and rule 7: still kept were figures joined to letters ("90k", "3x", "2nd"), "billions", counts and rankings worded otherwise ("A third of customers", "the most common complaint"), two sentences that looked like one, a quote opened with another kind of mark, and quoted parts put in another order.
  - F: "Decide before merging" claimed more than the gate does. Rewritten.
  - Also noted: the access code stayed on the page after "Delete everything" (it now goes).

## Live runs
None.

## New wording (DRAFT)

**"This is wrong"**
- This is wrong
- What is wrong with this finding?
- Wrong quote
- Wrong theme
- Wrong severity
- Not a real issue
- Note (optional)
- Keep this mark
- Cancel
- Remove the mark
- Kept in this browser only. It is never sent anywhere.
- Marked: wrong quote / Marked: wrong theme / Marked: wrong severity / Marked: not a real issue
- Marked wrong
- Your feedback
- No finding is marked wrong.
- 1 finding marked wrong, kept in this browser only. / 2 findings marked wrong, kept in this browser only.
- Export the feedback
- Delete the feedback
- Delete every mark you made on these findings?
- pinquote-feedback.json (the exported file's name)
- This browser would not delete the feedback. Clear this site's data in your browser's settings.
- This browser would not save the mark. It stays only until you leave this page.
- The feedback kept in this browser could not be read. Delete it to mark findings again.

**"Ask your customers"**
- Ask your customers
- Three example questions with answers written for this demo. No AI is called here. Every sentence of an answer stands on quotes from the calls.
- Answers use only your checked quotes. The AI is not told who said them, or their plan or country. Your question and the quotes go through OpenRouter with zero data retention.
- Your question
- One follow-up question
- Ask
- Ask a new question
- Looking through the quotes.
- Not in your calls.
- 1 sentence was left out: it did not hold up against the quotes. / 2 sentences were left out: they did not hold up against the quotes.
- This question is outside the limits: up to 500 characters, with at most one follow-up.

**The demo's example questions and answers** (invented)
- What goes wrong with the bank feed?
  - The bank feed can show a payment twice and leave others out.
  - A missing transaction may only come to light when a client says they have paid.
  - While the figures are in doubt, the books cannot be closed or signed off.
- Why might price make a customer leave?
  - Moving from Pro to Business raises the bill sharply, and partners and directors question it.
  - A renewal on the same terms would send them to price up other software before signing.
  - Looking at other tools has already begun.
- What do customers say about an Android tablet app?
  - (no answer: "Not in your calls.")

**Changed**
- Delete your calls, results and feedback from this browser?
- Today's limit is used up. Try again tomorrow.
- Privacy page, added: What you mark with “This is wrong”, and your notes, are kept in this browser and are never sent anywhere.
- Privacy page, added: When you ask a question about your results, the question and your checked quotes are sent the same way, after emails and phone numbers are removed.
- Privacy page, changed: Press “Delete everything” on your results. This removes your calls, results and feedback from this browser. Clearing this site's data in your browser does the same.

## Assumptions made
- **"On every finding"** means every place a finding is shown in the demo and in live results; the home page's quote cards are marketing and have no button, and its picture of the product draws the buttons but cannot be clicked or reached.
- **A mark can be removed one at a time,** from its dialog; the round asked only for deleting everything.
- **The demo's own delete is "Delete the feedback":** the demo has nothing else to delete.
- **A question may be 500 characters,** and the server takes at most 1,000 quotes.
- **The conversation is not saved:** a reload clears it. The results stay.
- **A mark is tied to a finding's number, which starts again with each run.** If results are lost without "Delete everything" while marks are kept (a full browser store), an old mark could show on a new finding. Not fixed; the exported file holds each mark's own quote.

## Questions
- For the reviewer: none beyond "Decide before merging".
- For the owner, one step at a time:
  1. Read the words under "New wording" and say which to change.

## The 4D lines
- **Measured:** AI metrics: none, because no AI call was made; how often the gate drops a real model's sentences is unknown. User metrics: none, because nothing is online. What was checked is code: 412 tests and 64 browser tests.
- **Cut, and why:** nothing from the round. Not built: the earlier answer in a follow-up, plan or country in a question, a saved conversation.
- **Left for Deploy** (feedback, monitoring, improvement): the owner's live check of "Ask" on the invented calls (read each answer against its quotes, and count what is dropped); the exported feedback is reviewed before each prompt change.

## Closing lines
- **Out of scope this round:** any real AI call, going online, any setting in Vercel or OpenRouter, a database.
- **One failure that would surprise a junior engineer:** a second "status" line on the page, added for the feedback count, broke six older browser tests that had looked for "the" status line.
- **Predicted against actual** (when the round file predicted a number): no number was predicted.
- **Did we solve the right problem?** For feedback, yes. For "Ask", the rules the PRD can check are held by code; whether its answers are faithful is the open question, and only a live check can say.
