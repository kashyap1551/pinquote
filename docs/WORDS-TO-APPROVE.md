# Words to approve

Every sentence a visitor to the site can see that is still DRAFT. To answer, give the numbers of the rows to change, with the new words.

**Nothing is waiting: no row of the table, and no README sentence.** On 2026-12-16 **the reviewer, an AI, not the owner,** approved at the owner's request rows 1 to 7 of PQ-41 (the privacy card's "In short" and the fold's "Same quote as above") and the README sentences R1 to R24 of PQ-35 (the diagram and the two sentences above it), all as written. The words of the rows moved to `tests/fixtures/approved-words.json`. Not approved yet: the words that would replace the privacy page's sentences about Anthropic when `SPEC_ZDR` is switched on (`private/PQ-43-privacy-words.md`); `SPEC_ZDR` stays off until the zero-retention check has passed, and then the reviewer reads them. On 2026-12-15 **the reviewer, an AI, not the owner,** approved rows 1 to 8 of PQ-40 (the walk's five fixes) as written. Their words moved to `tests/fixtures/approved-words.json`. On 2026-12-14 **the reviewer, not the owner,** approved rows 1 to 6 of PQ-31 (the sample recording) as written, at the owner's request. Before them, on 2026-12-13 **the reviewer, not the owner,** read all 140 rows of PQ-27, PQ-28 and PQ-29 on `pq-29-audio` and approved them all, at the owner's request. Their words moved to `tests/fixtures/approved-words.json`. Three of them replaced wording approved earlier: the consent sentence, one sentence of the privacy page about OpenRouter, and the paragraph that began “Before anything is sent”.

Before them, on 2026-12-09 (owner, approval sheet) the owner approved rows 1 to 32 as written, and the README as it is on main. Their words moved to `tests/fixtures/approved-words.json`.

- **Not here, because they are approved:** the headline; the words of PQ-04, PQ-05d and PQ-06; the consent sentence and the privacy page; the 90 more rows approved on 2026-12-09; and the last 32 rows, approved the same day through the approval sheet. PQ-07 and PQ-08 added no sentence.
- **Not here, because they are not our sentences:** the theme names and summaries the AI wrote for the demo, the invented calls, and what a visitor types.
- `{n}`, `{name}` and numbers in a sentence are filled in by code.

`tests/words.test.ts` fails if a sentence in the code is in neither this list nor the approved one (`tests/fixtures/approved-words.json`), and if a row here no longer matches the code. It reads the wording file, the other places a visitor's sentences come from, and every other source file of the site for words written there. A new or changed sentence goes into the table below as row 1 (a row is `| number | words | where it shows | PQ-xx |`, numbered from 1) until the owner approves it; then its words move to that file.

## Rows waiting

| # | Words | Where it shows | Added |
|---|---|---|---|

