# PQ-45 report: user test kit

**Status:** DONE. Three files in `private/PQ-45-user-test/` (git ignores them: not committed, not public, waiting for the owner's approval). No paid call. Nothing was tried on a real participant.

## What exists now

| File | What it holds |
|---|---|
| `01-test-script.md` | The 30-minute script for 5 PMs on their own calls: what the participant may bring and what is sent where (read aloud), the minute-by-minute plan, 4 tasks each with what to watch and what counts as done, a help rule, the closing questions, the success bars, what to write down, the after-session steps |
| `02-recruiting-message.md` | A subject and a message of 132 words |
| `03-results-sheet.md` | One column for each of P1 to P5 with every measure, a table against the bars, and places for where it went wrong and what to change first |

## The two measures, as asked

- **Time from adding calls to a first ranked theme:** the observer's stopwatch, two laps: A, the first touch of "Add your calls" to pressing "Find the themes"; B, that press to the first ranked theme. Bars: at most 10 minutes for 3 of 5 (pass), at most 5 minutes for 3 of 5 (strong).
- **Clicking a quote to check it:** whether the participant opens "Show in the call" on a quote before being asked (pass 3 of 5, strong 4 of 5), and if only after being asked, how many seconds after.

## Pass bars, against what happened

1. Fits 30 minutes: **met** (3 + 2 + 15 + 5 + 3 + 2 = 30; tasks 2 and 3 share minutes 20 to 25).
2. At least four tasks with a watch list and a done-when: **met** (4).
3. The metric and thresholds written before any session; the second metric: **met.**
4. What may be brought, what is sent where, the access code never written down: **met.** The privacy sentences follow the site's own words (consent sentence; the spec draft going to Anthropic, kept up to 30 days).
5. Recruiting message under 150 words: **met** (132).
6. A row for each of 5 participants with every measure: **met.**
7. Nothing committed; no real name, email or company: **met** (`git check-ignore` confirms the folder is ignored; the kit holds only the demo's and the privacy page's public addresses).

## Choices that are the owner's

- **Real calls are personal data.** The script has the participant bring only calls they are allowed to use, suggests made-up customer names, and does **not** ask anyone to press "Draft the spec" on their own calls, because that step goes to Anthropic without zero data retention (until PQ-43's switch is on and new words are approved). If you would rather the test cover spec drafts, use the demo's invented calls for that task.
- **The access code** is for you to hand out, privately. The kit tells you not to write it in the sheet.
- **Five participants** is the number you gave. It shows where people stumble; it does not give a percentage anyone should quote. The bars are counts of 5, and the script says so.
- **No instrument in the site:** the time is by stopwatch. I added no timing code to the site.

## What I cannot tell you

- Whether 30 minutes is enough: Task 1 is allowed 15 minutes, and a first run on real calls (a few thousand lines each) may take longer to read than to find themes. Do one dry run yourself first, with the demo's calls.
- Whether the tasks match what a PM does: the tasks are mine, built from the product's own views (add calls, themes, quote in its call, count and segment, ask).
- The wording the participant sees on the site is the site's; some of it is still DRAFT (`docs/WORDS-TO-APPROVE.md`), so what a participant reads can change before the test.

## Measured

- **AI metrics:** none. **User metrics:** none yet; the kit is how they will be measured.

## Cut, and why

- No consent form: the script's spoken points and the recruiting message carry it. If a participant's company needs a signed form, that is the owner's to add.
- No recording or screen-capture tooling: it would hold the participant's customer calls.

## Left for Deploy

- **Feedback:** run the 5 sessions; fill the sheet; read it against the bars before telling anyone.
- **Monitoring:** the laps and the "quote opened before asking" count are the two numbers to compare from one round of changes to the next.
- **Improvement:** the sheet's last table, "what I will change first".

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording on the site: none (the kit's words are for you, not for visitors).

## Closing lines

- **Out of scope:** running the sessions; any change to the site.
- **One failure that would surprise a junior engineer:** a user test "using their own calls" is a data-handling event before it is a usability test; the first page of the script is about what leaves the participant's computer.
- **Did we solve the right problem?** The kit lets one person run five sessions and read one result. Whether the result changes the product depends on running it.
