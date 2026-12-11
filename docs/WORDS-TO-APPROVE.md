# Words to approve

Every sentence a visitor to the site can see that is still DRAFT. To answer, give the numbers of the rows to change, with the new words.

**No row is waiting.** On 2026-12-09 (owner, approval sheet) the owner approved rows 1 to 32 as written, and the README as it is on main. Their words moved to `tests/fixtures/approved-words.json`.

- **Not here, because they are approved:** the headline; the words of PQ-04, PQ-05d and PQ-06; the consent sentence and the privacy page; the 90 more rows approved on 2026-12-09; and the last 32 rows, approved the same day through the approval sheet. PQ-07 and PQ-08 added no sentence.
- **Not here, because they are not our sentences:** the theme names and summaries the AI wrote for the demo, the invented calls, and what a visitor types.
- `{n}`, `{name}` and numbers in a sentence are filled in by code.

`tests/words.test.ts` fails if a sentence in the code is in neither this list nor the approved one (`tests/fixtures/approved-words.json`), and if a row here no longer matches the code. It reads the wording file, the other places a visitor's sentences come from, and every other source file of the site for words written there. A new or changed sentence goes into the table below as row 1 (a row is `| number | words | where it shows | PQ-xx |`, numbered from 1) until the owner approves it; then its words move to that file.

## Rows waiting

| # | Words | Where it shows | Added |
|---|---|---|---|
| 1 | Revenue | Menu | PQ-27 |
| 2 | Revenue at stake | Revenue view, heading | PQ-27 |
| 3 | Each theme adds up the yearly value of the customers who raised it, each customer once. A customer in two themes counts in both, so do not add the themes together. | Revenue view, under the heading | PQ-27 |
| 4 | {total} a year | Revenue view, a theme's amount | PQ-27 |
| 5 | No value in the table for: {names}. | Revenue view, under a theme | PQ-27 |
| 6 | Reach {n} | Revenue view, RICE | PQ-27 |
| 7 | Impact {weight} | Revenue view, RICE | PQ-27 |
| 8 | Confidence {n} | Revenue view, RICE | PQ-27 |
| 9 | Effort | Revenue view, RICE input | PQ-27 |
| 10 | Effort for {theme} | Revenue view, the input's name for screen readers | PQ-27 |
| 11 | RICE {score} | Revenue view, RICE | PQ-27 |
| 12 | RICE = Reach × Impact × Confidence ÷ Effort. Reach: different customers. Impact: average severity (blocker 3, major 2, minor 1). Confidence: findings with a checked quote. Effort: your number, in the same unit for every theme. | Revenue view, under the themes | PQ-27 |
| 13 | Your customer table | Revenue view, heading | PQ-27 |
| 14 | These yearly values are invented for the demo. Change them to see the figures move. | Revenue view, demo | PQ-27 |
| 15 | Type or paste what each customer pays you in a year. It stays in this browser and is never sent anywhere. | Revenue view, live results | PQ-27 |
| 16 | One customer on each line: name, plan, yearly value | Revenue view, the table's label | PQ-27 |
| 17 | Customer, Plan, Yearly value | Revenue view, the table's first line | PQ-27 |
| 18 | 1 of 1 customer in these calls has a value. | Revenue view, under the table | PQ-27 |
| 19 | {n} of {all} customers in these calls have a value. | Revenue view, under the table | PQ-27 |
| 20 | Line {line} was not read: it has no customer name. | Revenue view, a table line that was refused | PQ-27 |
| 21 | Line {line} was not read: the yearly value is not a number such as 1200 or 1,200.50. | Revenue view, a table line that was refused | PQ-27 |
| 22 | Line {line} was not read: this customer is already in the table. | Revenue view, a table line that was refused | PQ-27 |
| 23 | No call has this name: {names}. | Revenue view, under the table | PQ-27 |
| 24 | Reset the table | Revenue view, button | PQ-27 |
| 25 | Put the table and the effort numbers back as they were? | Revenue view, before a reset | PQ-27 |
| 26 | This browser would not save your table. It stays only until you leave this page. | Revenue view, when saving fails | PQ-27 |
| 27 | The table kept in this browser could not be read. Reset it to start again. | Revenue view, when the saved table is broken | PQ-27 |
| 28 | A revenue table and effort numbers you type are kept in this browser and are never sent anywhere. “Delete everything” removes them too. | Privacy page | PQ-27 |
