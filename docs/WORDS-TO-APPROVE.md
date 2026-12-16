# Words to approve

Every sentence a visitor to the site can see that is still DRAFT. To answer, give the numbers of the rows to change, with the new words.

**The rows of the table (PQ-41) are DRAFT and waiting, and so are the README sentences of PQ-35 listed at the end; no other row is.** On 2026-12-15 **the reviewer, an AI, not the owner,** approved rows 1 to 8 of PQ-40 (the walk's five fixes) as written. Their words moved to `tests/fixtures/approved-words.json`. On 2026-12-14 **the reviewer, not the owner,** approved rows 1 to 6 of PQ-31 (the sample recording) as written, at the owner's request. Before them, on 2026-12-13 **the reviewer, not the owner,** read all 140 rows of PQ-27, PQ-28 and PQ-29 on `pq-29-audio` and approved them all, at the owner's request. Their words moved to `tests/fixtures/approved-words.json`. Three of them replaced wording approved earlier: the consent sentence, one sentence of the privacy page about OpenRouter, and the paragraph that began “Before anything is sent”.

Before them, on 2026-12-09 (owner, approval sheet) the owner approved rows 1 to 32 as written, and the README as it is on main. Their words moved to `tests/fixtures/approved-words.json`.

- **Not here, because they are approved:** the headline; the words of PQ-04, PQ-05d and PQ-06; the consent sentence and the privacy page; the 90 more rows approved on 2026-12-09; and the last 32 rows, approved the same day through the approval sheet. PQ-07 and PQ-08 added no sentence.
- **Not here, because they are not our sentences:** the theme names and summaries the AI wrote for the demo, the invented calls, and what a visitor types.
- `{n}`, `{name}` and numbers in a sentence are filled in by code.

`tests/words.test.ts` fails if a sentence in the code is in neither this list nor the approved one (`tests/fixtures/approved-words.json`), and if a row here no longer matches the code. It reads the wording file, the other places a visitor's sentences come from, and every other source file of the site for words written there. A new or changed sentence goes into the table below as row 1 (a row is `| number | words | where it shows | PQ-xx |`, numbered from 1) until the owner approves it; then its words move to that file.

## Rows waiting

| # | Words | Where it shows | Added |
|---|---|---|---|
| 1 | In short | Privacy page, the heading of a new card at the top | PQ-41 |
| 2 | Your calls, results and notes are kept in this browser. The site has no accounts and no database. | Privacy, first line of that card | PQ-41 |
| 3 | Before a call’s lines are sent, your browser removes email addresses and phone numbers. It can miss some, and names and other details are sent as written. A recording’s sound is sent as it is. | Privacy, second line of that card | PQ-41 |
| 4 | Lines go through OpenRouter to an AI model when you find themes or ask a question, and a theme’s name and quotes go to Anthropic when you draft a spec. Anthropic may keep what the spec step sends for up to 30 days, and longer in some cases. | Privacy, third line of that card | PQ-41 |
| 5 | The site’s server saves no call, result or name. “Delete everything” clears them from this browser, but it cannot delete what Anthropic has. | Privacy, fourth line of that card | PQ-41 |
| 6 | The sections below give the details, and the providers' own words. | Privacy, under the lines of that card | PQ-41 |
| 7 | Same quote as above | Demo, Spec: over a quote a draft has already shown in full above, one press opens it | PQ-41 |

## README words waiting (DRAFT, PQ-35)

The diagram under "How it works" in the README, and the two sentences above it. They are not on the site, so `tests/words.test.ts` cannot hold a table row for them; answer by these numbers.

- R1. With your own calls, this is the path. A hexagon is a step an AI model does; every other step is done by code or by you.
- R2. How Pinquote turns calls into themes, revenue at stake and a spec draft
- R3. Text or a recording becomes checked lines. AI models list and group what customers raised. Code checks every quote, counts and ranks. Revenue at stake and a spec draft follow from the themes.
- R4. You: paste a call's text or add a .txt file
- R5. You: upload a recording
- R6. Code: checks its type, size and length
- R7. AI: Voxtral Small writes it down and marks who spoke. The sound is sent as it is
- R8. Code: cuts it into sentences. You: check who spoke
- R9. Code: refuses what is not a conversation, numbers the lines
- R10. Code: takes out email addresses and phone numbers, then shows you what will be sent
- R11. AI: gpt-oss-120b lists what each customer raised, with the quote, its lines, a kind and a severity
- R12. Code: finds each quote in the customer's own lines, or drops it
- R13. Code: rewrites he and she in the summaries, takes out addresses and numbers again
- R14. AI: gpt-oss-120b groups the findings into themes
- R15. Code: keeps each finding in one theme at most
- R16. Code: checks the quotes again in your browser, counts different customers, ranks themes by customers × average severity
- R17. Themes, ranked
- R18. You: each customer's yearly value, and an effort
- R19. Code: adds up each customer once, works out a RICE score
- R20. Revenue at stake
- R21. Code: leaves out praise and any quote that talks to an AI
- R22. AI: Claude Haiku 5.5 drafts from the theme's name and its quotes
- R23. Code: drops a claim that cites no quote, is more than one sentence, has a quotation or a number its quotes do not, or says how many customers
- R24. Spec draft
