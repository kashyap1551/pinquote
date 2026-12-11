# Words to approve

Every sentence a visitor to the site can see that is still DRAFT. To answer, give the numbers of the rows to change, with the new words.

**The rows below, added by PQ-27, are waiting.** Before them, on 2026-12-09 (owner, approval sheet) the owner approved rows 1 to 32 as written, and the README as it is on main. Their words moved to `tests/fixtures/approved-words.json`.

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
| 29 | Spec | Sidebar, the name of the view | PQ-27 |
| 30 | Spec draft | Spec view, heading | PQ-27 |
| 31 | Draft | Spec view, label beside the heading | PQ-27 |
| 32 | This is a draft. Check every claim against the quotes under it before you use it. | Spec view and the downloaded file | PQ-27 |
| 33 | The demo has drafts, written by hand, for three themes. No AI is called here. | Spec view, demo | PQ-27 |
| 34 | Written by hand for the demo. No AI made it. | Spec view and the downloaded file, demo | PQ-27 |
| 35 | An AI model wrote this draft from your checked quotes. Code left out every claim that cites none of them. | Spec view and the downloaded file, your results | PQ-27 |
| 36 | The AI is given the theme's name and its checked quotes, not who said them, or their plan or country. They go through OpenRouter with zero data retention. | Spec view, your results | PQ-27 |
| 37 | The demo has no draft for this theme. With your own calls you can draft any theme. | Spec view, demo, a theme with no prepared draft | PQ-27 |
| 38 | Draft the spec | Spec view, button | PQ-27 |
| 39 | Draft it again | Spec view, button, once there is a draft | PQ-27 |
| 40 | Drafting the spec. This can take up to a minute. | Spec view, while the AI works | PQ-27 |
| 41 | Draft spec: {theme} | Spec view, the draft's title | PQ-27 |
| 42 | Problem | Spec view, section | PQ-27 |
| 43 | Who asked | Spec view, section | PQ-27 |
| 44 | User stories | Spec view, section | PQ-27 |
| 45 | Success metric | Spec view, section | PQ-27 |
| 46 | Risks | Spec view, section | PQ-27 |
| 47 | Open questions | Spec view, section | PQ-27 |
| 48 | 1 customer raised this, counted by code. | Spec view, under “Who asked” | PQ-27 |
| 49 | {n} customers raised this, counted by code. | Spec view, under “Who asked” | PQ-27 |
| 50 | No checked quote supports a claim here. | Spec view, an empty section | PQ-27 |
| 51 | 1 claim was left out: it did not hold up against the quotes. | Spec view, under the draft | PQ-27 |
| 52 | {n} claims were left out: they did not hold up against the quotes. | Spec view, under the draft | PQ-27 |
| 53 | Download the brief with this draft | Spec view, button | PQ-27 |
| 54 | pinquote-brief-and-spec.md | Spec view, the downloaded file's name | PQ-27 |
| 55 | Wrong claim | A mark on a claim, in the exported feedback | PQ-27 |
| 56 | This claim is wrong | Spec view, under each claim | PQ-27 |
| 57 | What is wrong with this claim? | Spec view, the mark's dialog | PQ-27 |
| 58 | 1 claim of a draft spec marked wrong, kept in this browser only. | Your feedback card | PQ-27 |
| 59 | {n} claims of a draft spec marked wrong, kept in this browser only. | Your feedback card | PQ-27 |
| 60 | This theme is too large to draft. | Spec view, when the server refuses the theme | PQ-27 |
| 61 | When you press “Draft the spec”, the theme's name and its checked quotes are sent the same way, after emails and phone numbers are removed. | Privacy page | PQ-27 |
| 62 | The bank feed shows payments twice and misses others, so the books cannot be trusted. | Spec view, demo draft for “Bank feed reliability issues” | PQ-27 |
| 63 | Closing the month stalls when it is unclear which figures are right. | Spec view, demo draft for “Bank feed reliability issues” | PQ-27 |
| 64 | As a bookkeeper, I want to be told when a transaction fails to arrive, so that I do not learn it from a client who has already paid. | Spec view, demo draft for “Bank feed reliability issues” | PQ-27 |
| 65 | As a finance lead, I want every bank transaction to appear once, so that the numbers can be signed off. | Spec view, demo draft for “Bank feed reliability issues” | PQ-27 |
| 66 | The share of bank transactions that appear in Billow once, checked against the bank statement. | Spec view, demo draft for “Bank feed reliability issues” | PQ-27 |
| 67 | If the feed stays unreliable, the books may be moved to another tool. | Spec view, demo draft for “Bank feed reliability issues” | PQ-27 |
| 68 | Which bank connections lose or repeat payments, and what changed in September? | Spec view, demo draft for “Bank feed reliability issues” | PQ-27 |
| 69 | Chasing overdue invoices is done by hand, takes hours of the week and feels awkward. | Spec view, demo draft for “Automated overdue reminders” | PQ-27 |
| 70 | Nothing sends a follow-up by itself when a bill is late. | Spec view, demo draft for “Automated overdue reminders” | PQ-27 |
| 71 | As a business owner, I want reminders to go out on their own when a bill is late, so that writing them stops taking my Monday morning. | Spec view, demo draft for “Automated overdue reminders” | PQ-27 |
| 72 | As a developer who bills clients, I want Billow to chase overdue invoices for me, so that I do not have to act as a debt collector. | Spec view, demo draft for “Automated overdue reminders” | PQ-27 |
| 73 | The hours spent each week chasing overdue invoices by hand, before and after reminders are switched on. | Spec view, demo draft for “Automated overdue reminders” | PQ-27 |
| 74 | A fixed schedule may not fit, because the timings asked for differ. | Spec view, demo draft for “Automated overdue reminders” | PQ-27 |
| 75 | Should the user set the schedule, including a reminder before the due date? | Spec view, demo draft for “Automated overdue reminders” | PQ-27 |
| 76 | An invoice can only be raised in the home currency, even when the client wants to pay in their own. | Spec view, demo draft for “Multi-currency invoicing support” | PQ-27 |
| 77 | The way round it is converting amounts by hand or in a spreadsheet, which costs hours every week. | Spec view, demo draft for “Multi-currency invoicing support” | PQ-27 |
| 78 | As someone who bills clients abroad, I want to raise an invoice in the client's own currency, so that I stop doing the sums by hand. | Spec view, demo draft for “Multi-currency invoicing support” | PQ-27 |
| 79 | As a bookkeeper, I want foreign-currency invoices raised inside Billow, so that they no longer live in a spreadsheet outside it. | Spec view, demo draft for “Multi-currency invoicing support” | PQ-27 |
| 80 | The hours spent each week rebuilding invoices in another currency outside Billow. | Spec view, demo draft for “Multi-currency invoicing support” | PQ-27 |
| 81 | A wrong exchange rate would put a wrong amount on the client's invoice. | Spec view, demo draft for “Multi-currency invoicing support” | PQ-27 |
| 82 | Where should the exchange rate come from, given that today it is looked up by hand? | Spec view, demo draft for “Multi-currency invoicing support” | PQ-27 |
