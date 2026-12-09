# Words to approve

Every sentence a visitor to the site can see that is still DRAFT. To answer, give the numbers of the rows to change, with the new words.

- **Not here, because they are approved:** the headline, and the words of PQ-04, PQ-05d and PQ-06. PQ-07 and PQ-08 added no sentence.
- **Not here, because they are not our sentences:** the theme names and summaries the AI wrote for the demo, the invented calls, and what a visitor types.
- **Also DRAFT, and read where it is:** `README.md`, all of it (PQ-11).
- `{n}`, `{name}` and numbers in a sentence are filled in by code.

`tests/words.test.ts` fails if a sentence in the code is in neither this list nor the approved one (`tests/fixtures/approved-words.json`), and if a row here no longer matches the code. It reads the wording file, the other places a visitor's sentences come from, and every other source file of the site for words written there. Once the owner approves a row, its words move to that file.

## Consent, before anything is sent

| # | Words | Where it shows | Added |
|---|---|---|---|
| 1 | I am allowed to share these calls. I agree that the lines above go to this site's server and, through OpenRouter, to an AI model with zero data retention. The server keeps nothing. | Add calls: beside the box to tick | PQ-09 |
| 2 | How your calls are handled (opens in a new tab) | Add calls: the link under the consent | PQ-09 |

## The privacy page

| # | Words | Where it shows | Added |
|---|---|---|---|
| 3 | Pinquote: privacy | Privacy: the browser tab | PQ-09 |
| 4 | Privacy | Privacy: the heading; and the link to the page, on the home page and in the demo's menu | PQ-09 |
| 5 | Your calls stay in this browser | Privacy: first part, title | PQ-09 |
| 6 | What you paste or upload, the customer names, plans and countries you type, and your results are held in this browser, on this device. The site has no accounts and no database. | Privacy: first part | PQ-09 |
| 7 | The access code is not saved. Your choice of light or dark is remembered in this browser. | Privacy: first part | PQ-09 |
| 8 | What you mark with “This is wrong”, and your notes, are kept in this browser and are never sent anywhere. | Privacy: first part | PQ-10 |
| 9 | Emails and phone numbers are removed first | Privacy: second part, title | PQ-09 |
| 10 | Before anything is sent, code in your browser removes email addresses and phone numbers, and shows you exactly what will be sent. It looks for the usual written forms and can miss some, such as a short local number, a number written with “/”, or one spelled out in words. Names and other details are sent as written. Read the lines before you send them, and remove what you do not want to share. | Privacy: second part | PQ-09 |
| 11 | What is sent, and to whom | Privacy: third part, title | PQ-09 |
| 12 | When you press “Find the themes”, those lines go to this site's server, which sends them through OpenRouter to an AI model, gpt-oss-120b. | Privacy: third part | PQ-09 |
| 13 | Each step is one request: one for each call, and one that groups what was found. A step may be sent again if the connection failed or took too long, if the service was busy or had an error, or if its answer could not be used. | Privacy: third part | PQ-09 |
| 14 | When you ask a question about your results, the question and your checked quotes are sent the same way, after emails and phone numbers are removed. | Privacy: third part | PQ-10 |
| 15 | Every request asks OpenRouter to use only providers with zero data retention that do not collect your data. | Privacy: third part | PQ-09 |
| 16 | The server keeps nothing | Privacy: fourth part, title | PQ-09 |
| 17 | No call, result or name is saved or written to the server's logs. The logs hold only technical figures: the step, the model, the version of its instructions, token counts, the number of requests, the time taken, the cost and whether it worked. | Privacy: fourth part | PQ-09 |
| 18 | The company that hosts the site keeps its usual technical records of a visit, such as its time and your network address. | Privacy: fourth part | PQ-09 |
| 19 | How to delete everything | Privacy: fifth part, title | PQ-09 |
| 20 | Press “Delete everything” on your results. This removes your calls, results and feedback from this browser. Clearing this site's data in your browser does the same. | Privacy: fifth part | PQ-09, changed in PQ-10 |
| 21 | The demo uses invented calls and sends nothing. | Privacy: fifth part | PQ-09 |

## Adding calls

| # | Words | Where it shows | Added |
|---|---|---|---|
| 22 | Add calls | The link to the page, in the demo's menu | PQ-09 |
| 23 | Pinquote: add calls | Add calls: the browser tab | PQ-09 |
| 24 | Add your calls | Add calls: the heading | PQ-09 |
| 25 | Up to 12 calls, each up to 60,000 characters, one customer for each call. Nothing is sent until you say so. | Add calls: under the heading | PQ-09 |
| 26 | Call {n} | Add calls: the title of each call's box | PQ-09 |
| 27 | Customer name | Add calls: a field's label | PQ-09 |
| 28 | Another call has this name. Use one call for each customer. | Add calls: under the name | PQ-09 |
| 29 | Plan (optional) | Add calls: a field's label | PQ-09 |
| 30 | Country (optional) | Add calls: a field's label | PQ-09 |
| 31 | Transcript | Add calls: a field's label | PQ-09 |
| 32 | One turn on each line, such as “Sam: The export keeps failing.” WebVTT and SRT text work too. | Add calls: under "Transcript" | PQ-09 |
| 33 | Which speaker is the customer? | Add calls: the speaker list's label | PQ-09 |
| 34 | Only the customer's words become findings. | Add calls: under the speaker list | PQ-09 |
| 35 | We took "{name}" to be the customer, because they did not speak first. Check this before reading the findings. | Add calls: in place of row 34, until a speaker is chosen | PQ-00, seen from PQ-09 |
| 36 | Remove call {n} | Add calls: the button on a call's box | PQ-09 |
| 37 | Add another call | Add calls: a button | PQ-09 |
| 38 | Upload .txt files | Add calls: a button | PQ-09 |
| 39 | 1 file was left out: at most 12 calls. | Add calls: after an upload with too many files | PQ-09 |
| 40 | {n} files were left out: at most 12 calls. | Add calls: the same, for more than one | PQ-09 |
| 41 | A file could not be read. | Add calls: after a failed upload | PQ-09 |
| 42 | What will be sent | Add calls: the preview's title | PQ-09 |
| 43 | Only these numbered lines are sent. The customer names, plans and countries you typed stay in this browser. Names and other details inside the lines are sent as written. Code can miss a number or an address, so read the lines before you send them. | Add calls: the preview | PQ-09 |
| 44 | Removed: 1 email address and 1 phone number. | Add calls: the preview, for each call | PQ-09 |
| 45 | Removed: {n} email addresses and {n} phone numbers. | Add calls: the same, for other counts | PQ-09 |
| 46 | [email removed] | Add calls: in a line, where an address was | PQ-00, seen from PQ-09 |
| 47 | [phone removed] | Add calls: in a line, where a number was | PQ-00, seen from PQ-09 |
| 48 | Speaker 1 | Add calls: in place of a speaker shown by an address or a number (then Speaker 2, and so on) | PQ-00, seen from PQ-09 |
| 49 | [customer] | Add calls: in the preview, before each of the customer's lines. Also sent to the AI as written | PQ-00, seen from PQ-09 |
| 50 | [interviewer] | Add calls: in the preview, before each other line. Also sent to the AI as written | PQ-00, seen from PQ-09 |
| 51 | Access code | Add calls, and "Ask" on your results: a field's label | PQ-09 |
| 52 | Find the themes | Add calls: the button that sends | PQ-09 |
| 53 | Reading your calls. This can take a few minutes. Keep this page open. | Add calls: while it runs | PQ-09 |

## When something is refused or fails

| # | Words | Where it shows | Added |
|---|---|---|---|
| 54 | This text is over 60,000 characters. Shorten it, for example by leaving out the small talk. | Add calls: under a call | PQ-00, changed in PQ-09 |
| 55 | This call has over 5,000 lines. Shorten it, for example by leaving out the small talk. | Add calls: under a call | PQ-09 |
| 56 | This does not look like a conversation: we need at least two people who each speak more than once, written as "Name: words". | Add calls: under a call | PQ-00, seen from PQ-09 |
| 57 | This conversation is too short: we need at least 10 turns between the speakers. | Add calls: under a call | PQ-00, seen from PQ-09 |
| 58 | Live mode is switched off. | Add calls and "Ask": the server's refusal | PQ-09 |
| 59 | Live mode is not set up on this server. | Add calls and "Ask": the server's refusal | PQ-09 |
| 60 | The access code is missing or wrong. | Add calls and "Ask": the server's refusal | PQ-09 |
| 61 | These calls are outside the limits: at most 12 calls, each up to 60,000 characters and 5,000 lines. | Add calls: the server's refusal | PQ-09 |
| 62 | One of these calls cannot be read. | Add calls: the server's refusal | PQ-09 |
| 63 | Today's limit is used up. Try again tomorrow. | Add calls and "Ask": the server's refusal | PQ-09, changed in PQ-10 |
| 64 | This question is outside the limits: up to 500 characters, with at most one follow-up. | "Ask": the server's refusal | PQ-10 |
| 65 | The AI service did not finish. Your calls are still here. Try again. | Add calls and "Ask": when the AI step fails | PQ-09 |
| 66 | The server could not be reached or did not answer properly. Your calls are still here. Try again. | Add calls and "Ask": when no answer comes | PQ-09 |

## Your results

| # | Words | Where it shows | Added |
|---|---|---|---|
| 67 | Your calls | Results: the label above the page | PQ-09 |
| 68 | Your calls: 1 call. An AI model found the issues; code checked every quote against its call and counted everything. | Results: the note under the heading | PQ-09 |
| 69 | Your calls: 2 calls. An AI model found the issues; code checked every quote against its call and counted everything. 1 finding was left out: the quote was not found in the customer's words. | Results: the same note, when a finding was left out | PQ-09 |
| 70 | Your calls: 2 calls. An AI model found the issues; code checked every quote against its call and counted everything. 2 findings were left out: the quote was not found in the customer's words. | Results: the same note, for more than one | PQ-09 |
| 71 | Plan not given | Results: beside a customer with no plan | PQ-09 |
| 72 | Other plans | Results: the ring of plans | PQ-09 |
| 73 | Delete everything | Results: a button | PQ-09 |
| 74 | Delete your calls, results and feedback from this browser? | Results: the question before deleting | PQ-09, changed in PQ-10 |
| 75 | This browser would not save the results. They stay only until you leave this page. | Results: a warning | PQ-09 |
| 76 | The results saved in this browser could not be read. | Add calls: when saved results are unreadable | PQ-09 |
| 77 | This browser would not delete the saved results. Clear this site's data in your browser's settings. | Results: a warning | PQ-09 |

## "This is wrong" (the demo and your results)

| # | Words | Where it shows | Added |
|---|---|---|---|
| 78 | This is wrong | The button on a finding | PQ-10 |
| 79 | What is wrong with this finding? | The form's title | PQ-10 |
| 80 | Wrong quote | The form: a reason | PQ-10 |
| 81 | Wrong theme | The form: a reason | PQ-10 |
| 82 | Wrong severity | The form: a reason | PQ-10 |
| 83 | Not a real issue | The form: a reason | PQ-10 |
| 84 | Note (optional) | The form: a field's label | PQ-10 |
| 85 | Keep this mark | The form: a button | PQ-10 |
| 86 | Cancel | The form: a button | PQ-10 |
| 87 | Remove the mark | The form: a button | PQ-10 |
| 88 | Kept in this browser only. It is never sent anywhere. | The form: under the fields | PQ-10 |
| 89 | Marked: wrong quote | On a marked finding | PQ-10 |
| 90 | Marked: wrong theme | On a marked finding | PQ-10 |
| 91 | Marked: wrong severity | On a marked finding | PQ-10 |
| 92 | Marked: not a real issue | On a marked finding | PQ-10 |
| 93 | Marked wrong | On a marked finding, in short | PQ-10 |
| 94 | Your feedback | The feedback card's title | PQ-10 |
| 95 | No finding is marked wrong. | The feedback card | PQ-10 |
| 96 | 1 finding marked wrong, kept in this browser only. | The feedback card | PQ-10 |
| 97 | {n} findings marked wrong, kept in this browser only. | The feedback card | PQ-10 |
| 98 | Export the feedback | The feedback card: a button | PQ-10 |
| 99 | pinquote-feedback.json | The name of the exported file | PQ-10 |
| 100 | Delete the feedback | The feedback card: a button | PQ-10 |
| 101 | Delete every mark you made on these findings? | The question before deleting | PQ-10 |
| 102 | This browser would not delete the feedback. Clear this site's data in your browser's settings. | A warning | PQ-10 |
| 103 | This browser would not save the mark. It stays only until you leave this page. | A warning | PQ-10 |
| 104 | The feedback kept in this browser could not be read. Delete it to mark findings again. | A warning | PQ-10 |

## "Ask your customers"

| # | Words | Where it shows | Added |
|---|---|---|---|
| 105 | Ask your customers | The card's title | PQ-10 |
| 106 | Three example questions with answers written for this demo. No AI is called here. Every sentence of an answer stands on quotes from the calls. | The demo: under the title | PQ-10 |
| 107 | Answers use only your checked quotes. The AI is not told who said them, or their plan or country. Your question and the quotes go through OpenRouter with zero data retention. | Your results: under the title | PQ-10 |
| 108 | Your question | Your results: a field's label | PQ-10 |
| 109 | One follow-up question | Your results: the second field's label | PQ-10 |
| 110 | Ask | Your results: the button | PQ-10 |
| 111 | Ask a new question | Your results: a button | PQ-10 |
| 112 | Looking through the quotes. | Your results: while it runs | PQ-10 |
| 113 | Not in your calls. | When the quotes do not answer | PQ-10 |
| 114 | 1 sentence was left out: it did not hold up against the quotes. | Under an answer | PQ-10 |
| 115 | {n} sentences were left out: they did not hold up against the quotes. | Under an answer | PQ-10 |
| 116 | What goes wrong with the bank feed? | The demo: first example question | PQ-10 |
| 117 | The bank feed can show a payment twice and leave others out. | The demo: its answer | PQ-10 |
| 118 | A missing transaction may only come to light when a client says they have paid. | The demo: its answer | PQ-10 |
| 119 | While the figures are in doubt, the books cannot be closed or signed off. | The demo: its answer | PQ-10 |
| 120 | Why might price make a customer leave? | The demo: second example question | PQ-10 |
| 121 | Moving from Pro to Business raises the bill sharply, and partners and directors question it. | The demo: its answer | PQ-10 |
| 122 | A renewal on the same terms would send them to price up other software before signing. | The demo: its answer | PQ-10 |
| 123 | Looking at other tools has already begun. | The demo: its answer | PQ-10 |
| 124 | What do customers say about an Android tablet app? | The demo: third example question, answered by row 113 | PQ-10 |

## The pages for trouble

| # | Words | Where it shows | Added |
|---|---|---|---|
| 125 | Pinquote: page not found | No such page: the browser tab | PQ-11 |
| 126 | Page not found | No such page: the heading | PQ-11 |
| 127 | There is no page at this address. | No such page | PQ-11 |
| 128 | Something went wrong | A broken page: the heading | PQ-11 |
| 129 | This page could not be shown. Try again, or start from the home page. | A broken page | PQ-11 |
| 130 | Try again | A broken page: a button | PQ-11 |
| 131 | Go to the home page | Both pages: a link | PQ-11 |
| 132 | Open the demo | No such page: a link | PQ-11 |
