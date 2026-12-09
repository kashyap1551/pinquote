# Why the live run's top three themes differ from the key's

The calls are invented for testing. No real person or company.

The live check of 2026-12-09 01:09 UTC (`LIVE-CHECK-RESULTS.md`) passed, but reported that its top three themes are not the key's. This is why. It was worked out from that run's saved answers (`day0/raw/live-check/`, kept on the owner's computer) by putting them through the check's own code again, with no model call. The replay gave the same bars and gates as the results file.

A theme's score is its different customers × the mean severity weight of its findings (blocker 3, major 2, minor 1). Equal scores are ordered by customers, then findings, then name.

## The two top threes

**The live run's**

| Place | Theme (the model's name) | Customers | Findings and severities | Score |
|---|---|---|---|---|
| 1 | Bank feed reliability | 5: Arjun, Sophie, Lukas, Tom, Oskar | 5, all blocker | 15.00 |
| 2 | Manual payment follow‑ups | 4: Arjun, Lukas, Tom, Femi | 5, all major | 8.00 |
| 3 | Multi‑currency invoicing | 4: Maya, Arjun, Kenji, Nadia | 5, all major | 8.00 |
| 4 | Price increase churn risk | 3: Sophie, Tom, Oskar | 3: Sophie blocker, Tom major, Oskar major | 7.00 |

**The key's**

| Place | Theme (the key's name) | Customers | Findings and severities | Score |
|---|---|---|---|---|
| 1 | Bank sync misses or duplicates transactions | 5: Arjun, Sophie, Lukas, Tom, Oskar | 5, all blocker | 15.00 |
| 2 | The jump in price to the Business plan | 3: Sophie, Tom, Oskar | 3, all blocker | 9.00 |
| 3, tied | Invoices in other currencies | 4: Maya, Arjun, Kenji, Nadia | 4, all major | 8.00 |
| 3, tied | Automatic late-payment reminders | 4: Arjun, Lukas, Tom, Femi | 4, all major | 8.00 |

Either of the tied themes may take the key's third place.

## Each difference and its cause

### 1. The price theme is 4th, not 2nd: severity

This is the whole gap. The model found all three customers and grouped them together, but rated two of the three "major" where the key says "blocker":

| Customer | Lines | Model | Key | What the customer said |
|---|---|---|---|---|
| Sophie | C3 L18, L19 | blocker | blocker | "If the renewal in April looks the same, we'll be pricing up other software before we sign anything." |
| Tom | C6 L35, L37 | **major** | blocker | "He's asked me to get quotes from two other vendors before July." |
| Oskar | C10 L24, L25 | **major** | blocker | "…if one of them is kinder on price we will switch in January." |

The model's instructions say a blocker is when "the customer cannot do the job, pays for a workaround, or says they may leave", and give "will price up other software before renewing" as an example of one. It listed all three as churn risks, so it read each as someone who may leave. Sophie's words are close to that example; Tom's and Oskar's are the same thing said another way, and both were rated major.

One of the two rated blocker would not be enough: the theme would score 8.00 and still come 4th, since the two themes at 8.00 have more customers (4 against 3).

The Groq run of 2026-12-08 gave the same two ratings and the same 7.00 (`docs/DECISIONS.md`).

### 2. Both tied themes are in the live top three

This follows from 1: with the price theme below 8.00, there is room for both.

### 3. Their order: a tie broken by name

The two themes are level on score (8.00), customers (4) and findings (5), so the name decides. The key accepts either, so this is no part of the gap.

### 4. Five findings where the key has four: the same point listed twice

Tom's reminders came as two findings (a pain on L30, a request on L31), and Nadia's currencies as two (a pain and a request with the same quote, L29 and L31). All are major, so no score moves.

### 5. Grouping

No finding that decides the top three was put in the wrong theme. The model left three findings in no theme: Lukas's reverse-charge rate (C4, major), Tom's books being out (C6, blocker) and Nadia's recurring invoices (C9, minor). Putting each where the key has it changes no score in the top four.

## Fixes that need no new AI call

None was built.

| Fix | What it would do to the gap | Why it was not built |
|---|---|---|
| Another tie rule | Nothing: the price theme is below on score, so no tie rule reaches it | No effect |
| Code weighs every churn risk as a blocker | Closes it on the live run: the price theme scores 9.00 and comes 2nd. It does **not** close it in the demo, whose saved answers are from an older run: there the theme goes from 6.75 to 7.50 and stays 4th | The reviewer's choice, not the builder's: the PRD gives severity to the AI with a rubric, the rule was thought of after seeing the key, and code would overrule a rating on screen |
| Merge two findings of one call on the same lines | Nothing: it changes Nadia's count only | No effect on the gap |

## Fixes that need a prompt change (a later round, with the owner's live check)

No prompt was changed here. These 16 calls are no longer a fair test of a new prompt (`docs/DECISIONS.md`, 2026-12-08), so each of these also needs new held-out calls, keyed before any run.

1. **Severity.** This is the one that bears on the gap. The instructions already have the rubric line and the pricing-up example, so another example of the same kind may not help. The change to try is a flat rule: "a churn_risk is always a blocker".
2. **One point, one finding.** The instructions already say "One finding for each distinct point". Add that a complaint and the wish that would fix it are one point.
3. **Grouping.** The instructions already say "Use every id once", and three findings were still left out. Add that a finding with nothing like it gets a theme of its own.
