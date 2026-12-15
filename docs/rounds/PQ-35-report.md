# PQ-35 report: how it works, drawn

**Status:** DONE. The diagram is in the README under "How it works", and renders on GitHub in light and dark. Its words are DRAFT. Nothing merged, no pull request.

## What it shows

Calls, as text or a recording, to ranked themes, then to revenue at stake and to a spec draft. Each box starts with who does the step: "AI", "Code" or "You". The AI steps are also hexagons.

- **AI steps (4):** Voxtral Small writes a recording down and marks who spoke; gpt-oss-120b lists what each customer raised; gpt-oss-120b groups the findings; Claude Haiku 5.5 drafts the spec.
- **Code checks:** the file's type, size and length; the refusal of what is not a conversation; removal of email addresses and phone numbers (and again from the summaries, with the pronoun rule); the quote check, and again in the browser; one theme for each finding; counting, ranking and revenue; praise and quotes that talk to an AI left out of the draft; the claim check.

It was written against the code, not the older documents. It says plainly that a recording's sound is sent as it is. Left out: "Ask your customers", which the round did not name, and the fallback for recordings, which is not in use.

## Checks

- Read on GitHub with a headless browser: no render error in light or dark. The first version was 3,416 px tall because GitHub wrapped every label narrowly; a setting in the diagram brought it to 1,459 px.
- `npm run verify`: exit 0; 579 tests in 44 files.
- `npm run e2e`: exit 0; 182 passed (run before the last change, which is in the README only).

## New wording (DRAFT)

24 sentences, R1 to R24 at the end of `docs/WORDS-TO-APPROVE.md`. They are in a list of their own: the table there is checked against words in the code, and a README sentence would fail that test.

## Assumptions made

- The diagram shows live mode, on your own calls. The demo's steps were already said in a bullet above it.
- The short list above the diagram stays.

## Limits

- The README is now at its limit of 120 lines (`tests/readme.test.ts`): the next addition has to move something out.
- The diagram is not checked against the code by any test.

## Checker, live runs, screenshots

Checker: not run. Live AI runs: none. Screenshots: none committed.

## Questions

- For the owner: approve or change R1 to R24.

## The 4D lines

- **Measured:** nothing new.
- **Cut, and why:** "Ask your customers", not asked for.
- **Left for Deploy:** redraw when a step or a model changes.

## Closing lines

- **Out of scope this round:** the site, the other documents.
- **One failure that would surprise a junior engineer:** a diagram that is valid and still unreadable, which only looking at the rendered page shows.
- **Did we solve the right problem?** A reader can now see which steps are a model's and which are checked. No reader has tried it.
