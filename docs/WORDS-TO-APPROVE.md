# Words to approve

Every sentence a visitor to the site can see that is still DRAFT. To answer, give the numbers of the rows to change, with the new words.

**Approved, no longer waiting (PQ-56):** rows 19 (“Call {n} is too short: at least 10 turns.”, the line that names a call too short in “Still needed before you can send”) and 20 (“Start new calls”). Approved on 2026-12-17 by **the reviewer, an AI, not the owner,** at the owner's request, as written; in `tests/fixtures/approved-words.json`. **The two instruction changes of PQ-56 (the grouping rule that a consequence joins its cause, and the summary clause that names the cause; `src/lib/ai/prompts.ts`, hash `90bd1cc98ee8`) are not words a visitor reads. They were approved on 2026-12-17 by the reviewer, an AI, not the owner, at the owner's request, after the owner's eval of 16:27 UTC passed every extraction bar and showed no regression in grouping** (`docs/day0/PQ-27-REMATCH.md`, with a note; whether a consequence now joins its cause is not shown by it).

**DRAFT, waiting for the reviewer (PQ-49): rows 1 to 18 below, and the README sentences listed at the end of this file.** They are the words for when the spec step goes through OpenRouter to zero-data-retention endpoints (the setting `SPEC_ZDR` on). **They show only then.** With it off, which it is, the site says what it said before, and every sentence that says the spec step goes to Anthropic stays as approved. Do not switch `SPEC_ZDR` on before these are approved. Rows 8 to 14 quote Google's and Amazon's own pages; the quotes and links are in `docs/day0/PQ-49-VENDOR-PAGES.md`.

**Approved, no longer waiting (UX-1, PQ-57):** the note under the home page's buttons and at the top of the page that adds calls (“The demo needs no code. Finding themes in your own calls needs an access code. Ask for one at contact@chinmaykashyap.com.”) and the line under every access code field (“Needs an access code. Ask for one at contact@chinmaykashyap.com.”). Approved on 2026-12-17 by **the reviewer, an AI, not the owner,** at the owner's request, as written; in `tests/fixtures/approved-words.json`. They replace the two sentences that named Chinmay's CV (PQ-50, PQ-53), which are no longer in the product or the README.

**Approved, no longer waiting (PQ-53):** the footer's line “Still being built: this is an early version, and more features are on the way.” and the note “The demo needs no code. To find themes in your own calls, you need the access code.” (under “Try the demo” on the landing, and at the top of the page that adds calls, in place of the old sentence). Approved on 2026-12-17 by **the reviewer, an AI, not the owner,** at the owner's request, as written; in `tests/fixtures/approved-words.json`.

**Approved, no longer waiting (PQ-50, PQ-51):** the footer (“Built by Chinmay Kashyap · Read the case study”), the sentence under each access code field, rows 19 (“and later in the same call:”) and 20 (“Site”, the top menu's name, read aloud and never shown). All were approved on 2026-12-16 by **the reviewer, an AI, not the owner,** at the owner's request, as written, and are in `tests/fixtures/approved-words.json`. The PQ-49 rows above stay DRAFT.

Before them: on 2026-12-16 **the reviewer, an AI, not the owner,** approved at the owner's request rows 1 to 7 of PQ-41 (the privacy card's "In short" and the fold's "Same quote as above") and the README sentences R1 to R24 of PQ-35 (the diagram and the two sentences above it), all as written. The words of the rows moved to `tests/fixtures/approved-words.json`. Not approved yet: the words that would replace the privacy page's sentences about Anthropic when `SPEC_ZDR` is switched on (`private/PQ-43-privacy-words.md`); `SPEC_ZDR` stays off until the zero-retention check has passed, and then the reviewer reads them. On 2026-12-15 **the reviewer, an AI, not the owner,** approved rows 1 to 8 of PQ-40 (the walk's five fixes) as written. Their words moved to `tests/fixtures/approved-words.json`. On 2026-12-14 **the reviewer, not the owner,** approved rows 1 to 6 of PQ-31 (the sample recording) as written, at the owner's request. Before them, on 2026-12-13 **the reviewer, not the owner,** read all 140 rows of PQ-27, PQ-28 and PQ-29 on `pq-29-audio` and approved them all, at the owner's request. Their words moved to `tests/fixtures/approved-words.json`. Three of them replaced wording approved earlier: the consent sentence, one sentence of the privacy page about OpenRouter, and the paragraph that began “Before anything is sent”.

Before them, on 2026-12-09 (owner, approval sheet) the owner approved rows 1 to 32 as written, and the README as it is on main. Their words moved to `tests/fixtures/approved-words.json`.

- **Not here, because they are approved:** the headline; the words of PQ-04, PQ-05d and PQ-06; the consent sentence and the privacy page; the 90 more rows approved on 2026-12-09; and the last 32 rows, approved the same day through the approval sheet. PQ-07 and PQ-08 added no sentence.
- **Not here, because they are not our sentences:** the theme names and summaries the AI wrote for the demo, the invented calls, and what a visitor types.
- `{n}`, `{name}` and numbers in a sentence are filled in by code.

`tests/words.test.ts` fails if a sentence in the code is in neither this list nor the approved one (`tests/fixtures/approved-words.json`), and if a row here no longer matches the code. It reads the wording file, the other places a visitor's sentences come from, and every other source file of the site for words written there. A new or changed sentence goes into the table below as row 1 (a row is `| number | words | where it shows | PQ-xx |`, numbered from 1) until the owner approves it; then its words move to that file.

## Rows waiting

| # | Words | Where it shows | Added |
|---|---|---|---|
| 1 | The AI is given the theme's name and its checked quotes, not who said them, or their plan or country. They go through OpenRouter, which is asked to use only endpoints it lists as having zero data retention. | The note beside “Draft the spec”, only with the spec step on zero data retention | PQ-49 |
| 2 | I am allowed to share these calls. I agree that the lines above go to this site's server and, through OpenRouter, to an AI model with zero data retention. The server keeps nothing. If I later press “Draft the spec”, that theme's checked quotes go through OpenRouter too, to an endpoint it lists as having zero data retention. | The consent sentence on “Add calls”, only with the spec step on zero data retention | PQ-49 |
| 3 | Lines go through OpenRouter to an AI model when you find themes, ask a question or draft a spec. OpenRouter is asked to use only endpoints that it lists as having zero data retention. | Privacy, “In short”, line 3, only with the spec step on zero data retention | PQ-49 |
| 4 | The site’s server saves no call, result or name. “Delete everything” clears them from this browser, but it cannot delete what a provider keeps. | Privacy, “In short”, line 4, only with the spec step on zero data retention | PQ-49 |
| 5 | Checked on 13 December 2026: the OpenRouter account this site uses is set to “ZDR only” for “All other models”, the group that covers the two models the other steps ask for, so Safety Retention endpoints are not used for them. Neither is run by OpenAI: gpt-oss-120b was published by OpenAI, and other companies run it. The account also requires zero-data-retention endpoints for Anthropic models asked for through OpenRouter, which is how the spec step asks for Claude Haiku 5.5. | Privacy, “What OpenRouter and the companies behind it keep”, third paragraph, only with the spec step on zero data retention | PQ-49 |
| 6 | When you press “Draft the spec”, this site's server sends the theme's name and its checked quotes through OpenRouter to an AI model, Claude Haiku 5.5, after emails and phone numbers are removed. Every such request asks for endpoints with zero data retention only. OpenRouter lists two for this model, run by Google and by Amazon, and Anthropic's own endpoint is not used. If neither answers, the draft fails and nothing is sent anywhere else. | Privacy, “What is sent, and to whom”, the “Draft the spec” paragraph, only with the spec step on zero data retention | PQ-49 |
| 7 | Who runs the model that drafts the spec | Privacy, title of the section that replaces “What Anthropic keeps when you draft a spec”, only with the spec step on zero data retention | PQ-49 |
| 8 | The spec step asks OpenRouter for Claude Haiku 5.5, and only for endpoints on its list of zero-data-retention endpoints. That list, read on 16 December 2026, names two for this model: Google (Vertex AI) and Amazon Bedrock. It marks neither as keeping prompts and responses for safety. Anthropic's own endpoint is not on the list and is not asked. The list changes, and this page says what it said that day. | Privacy, “Who runs the model that drafts the spec”, paragraph 1, only with the spec step on zero data retention | PQ-49 |
| 9 | Google's page on data governance says: “By default, Google-managed Claude Opus, Claude Sonnet, and Claude Haiku models without Anthropic's Cyber Verification Program (CVP) enabled aren't subject to 30-day abuse-monitoring logging, and they require no ZDR enrollment.” It also says that for “Claude Fable models, Claude Mythos models, and any Claude model with CVP enabled”, “This data is retained for up to 30 days to conduct safety and abuse monitoring.” | Privacy, “Who runs the model that drafts the spec”, paragraph 2, only with the spec step on zero data retention | PQ-49 |
| 10 | Google's page on abuse monitoring names “Haiku >=5.5 when advancedAiEnabled” among the models that count, when that setting is on for the Cyber Verification Program. The site's owner cannot see whether it is on for this endpoint. The data governance page also says: “Google doesn't define ZDR for these models.” And: “Google won't use your data to train or fine-tune any AI/ML models without your prior permission or instruction.” | Privacy, “Who runs the model that drafts the spec”, paragraph 3, only with the spec step on zero data retention | PQ-49 |
| 11 | Amazon's page on data retention for Bedrock says: “Amazon Bedrock doesn't share your content with model providers under any mode.” With its setting “none”, Amazon Bedrock “doesn't write your inputs or outputs to durable storage”. With its setting “default”: “AWS may retain your inputs and outputs for abuse detection. The model provider doesn't receive them.” Its FAQ says: “With Amazon Bedrock, your content is not used to improve the base models and is not shared with any model providers.” | Privacy, “Who runs the model that drafts the spec”, paragraph 4, only with the spec step on zero data retention | PQ-49 |
| 12 | The same page says: “Claude models released before Claude Fable 5 don't require data retention.” It does not name Claude Haiku 5.5, and nothing on it says which setting OpenRouter uses with Amazon. So neither company's pages settle zero retention for this model; the only statement that it has none is OpenRouter's list. Count on the chance that one of them keeps what is sent for a short time to look for abuse. | Privacy, “Who runs the model that drafts the spec”, paragraph 5, only with the spec step on zero data retention | PQ-49 |
| 13 | The pages were read on 16 December 2026. “Delete everything” clears this browser. It cannot delete what a provider keeps. | Privacy, “Who runs the model that drafts the spec”, paragraph 6, only with the spec step on zero data retention | PQ-49 |
| 14 | OpenRouter's list of zero-data-retention endpoints | Privacy, “Who runs the model that drafts the spec”, a link, only with the spec step on zero data retention | PQ-49 |
| 15 | Google's page on data governance | Privacy, “Who runs the model that drafts the spec”, a link, only with the spec step on zero data retention | PQ-49 |
| 16 | Google's page on abuse monitoring | Privacy, “Who runs the model that drafts the spec”, a link, only with the spec step on zero data retention | PQ-49 |
| 17 | Amazon's page on data retention in Bedrock | Privacy, “Who runs the model that drafts the spec”, a link, only with the spec step on zero data retention | PQ-49 |
| 18 | Amazon Bedrock's FAQ | Privacy, “Who runs the model that drafts the spec”, a link, only with the spec step on zero data retention | PQ-49 |
| 19 | [our colleague] | The business report, wherever the name of one of our people stood | PQ-59 |
| 20 | Example report | The menu | PQ-60 |
| 21 | Your report | The menu | PQ-60 |
| 22 | This conversation cannot be read by the server. Check its file, its length and who is on your side. | A message of the server | PQ-60 |
| 23 | If you make a report on your business, your description and your conversations go to Anthropic, which may keep them for up to 30 days, and longer in some cases. | The privacy page | PQ-60 |
| 24 | If you make a report on your business | The privacy page | PQ-60 |
| 25 | When you start the reading, your browser sends one conversation at a time to this site's server: its lines, whether it is a sales call or customer service, and whether the sale was won or lost. Your description of the business goes with it, without the lines that list your team. The server sends this to Anthropic, to an AI model, Claude Haiku 5.5. A last request sends one-sentence summaries of what was found. | The privacy page | PQ-60 |
| 26 | The names of your team, the customer's name, the date and the file's name stay in this browser. Names inside the conversations are sent as written. | The privacy page | PQ-60 |
| 27 | Pinquote: example report | The report, the example and yours, and its download | PQ-60 |
| 28 | What is costing you customers | The report, the example and yours, and its download | PQ-60 |
| 29 | What is costing Rotaplum its customers | The report, the example and yours, and its download | PQ-94 |
| 30 | Rotaplum is an invented company, and its {n} conversations are invented too. The result is a real one: an AI model read them, and code checked every quote and counted everything. | The report, the example and yours, and its download | PQ-60 |
| 31 | From 1 conversation. An AI model read them. Code checked every quote and counted everything. | The report, the example and yours, and its download | PQ-60 |
| 32 | From {n} conversations. An AI model read them. Code checked every quote and counted everything. | The report, the example and yours, and its download | PQ-60 |
| 33 | 1 conversation could not be read and is not in this report. | The report, the example and yours, and its download | PQ-60 |
| 34 | {n} conversations could not be read and are not in this report. | The report, the example and yours, and its download | PQ-60 |
| 35 | Parts of the report | The report, the example and yours, and its download | PQ-60 |
| 36 | Problems | The menu | PQ-60 |
| 37 | The most important thing: {problem}. It came up with {customers}. | The report, the example and yours, and its download | PQ-60 |
| 38 | Nothing here costs you customers again and again. | The report, the example and yours, and its download | PQ-60 |
| 39 | In 1 conversation, no problem came up with two or more customers. | The menu | PQ-60 |
| 40 | In {n} conversations, no problem came up with two or more customers. | The menu | PQ-60 |
| 41 | 1 customer, lost | The report pages | PQ-60 |
| 42 | Change what we sell or how it works | The report pages | PQ-88 |
| 43 | Promise only what we can keep | The report pages | PQ-88 |
| 44 | Agree on one answer and write it down | The report pages | PQ-88 |
| 45 | Listen, don’t push, and follow up | The report pages | PQ-88 |
| 46 | Came up in 1 lost sales call and 1 won sales call. | The report, the example and yours, and its download | PQ-60 |
| 47 | Came up in {n} lost sales calls and {n} won sales calls. | The report, the example and yours, and its download | PQ-60 |
| 48 | Too few calls to say anything about won and lost. | The report, the example and yours, and its download | PQ-69 |
| 49 | Seen with {n} of 1 salesperson. | The report, the example and yours, and its download | PQ-60 |
| 50 | Seen with {n} of {all} salespeople. | The report, the example and yours, and its download | PQ-60 |
| 51 | Seen with {n} of your {all} people in customer service. | The report, the example and yours, and its download | PQ-60 |
| 52 | Our salesperson | The report, the example and yours, and its download | PQ-60 |
| 53 | Our customer service | The report, the example and yours, and its download | PQ-60 |
| 54 | with {customer} | The home page | PQ-60 |
| 55 | All {n} quotes | The menu | PQ-60 |
| 56 | Show in the conversation | The report, the example and yours, and its download | PQ-60 |
| 57 | Conversation with {customer} | The report, the example and yours, and its download | PQ-60 |
| 58 | Sales call | The report, the example and yours, and its download | PQ-60 |
| 59 | Customer service | The report, the example and yours, and its download | PQ-60 |
| 60 | Won | The report, the example and yours, and its download | PQ-60 |
| 61 | Lost | The report, the example and yours, and its download | PQ-60 |
| 62 | Still open | The report, the example and yours, and its download | PQ-60 |
| 63 | Result not given | The report, the example and yours, and its download | PQ-60 |
| 64 | No date | The report, the example and yours, and its download | PQ-60 |
| 65 | Opening the conversation. | The report, the example and yours, and its download | PQ-60 |
| 66 | The conversation could not be opened. Close this and try again. | The report, the example and yours, and its download | PQ-60 |
| 67 | 1 more problem | The report, the example and yours, and its download | PQ-60 |
| 68 | {n} more problems | The report, the example and yours, and its download | PQ-60 |
| 69 | Mentioned once ({n}) | The report, the example and yours, and its download | PQ-60 |
| 70 | Each came up with one customer only. It may be chance. | The report, the example and yours, and its download | PQ-60 |
| 71 | Seen only, or almost only, with one person. Talk to them in private. | The report, the example and yours, and its download | PQ-66 |
| 72 | What is wrong with this problem? | The report, the example and yours, and its download | PQ-60 |
| 73 | What is wrong with this quote? | The report, the example and yours, and its download | PQ-60 |
| 74 | Not a real problem | The report, the example and yours, and its download | PQ-60 |
| 75 | The fix belongs somewhere else | The report, the example and yours, and its download | PQ-60 |
| 76 | These are different problems | The report, the example and yours, and its download | PQ-60 |
| 77 | The quote does not show this problem | The report, the example and yours, and its download | PQ-60 |
| 78 | The wrong person is named as the speaker | The report, the example and yours, and its download | PQ-60 |
| 79 | Something else | The report, the example and yours, and its download | PQ-60 |
| 80 | You marked this as wrong: {reason} | The report, the example and yours, and its download | PQ-60 |
| 81 | This is wrong: {words} | The report, the example and yours, and its download | PQ-60 |
| 82 | Your marks in this browser could not be read. Delete them to start again. | The report, the example and yours, and its download | PQ-60 |
| 83 | This browser could not save your marks. They stay only until you leave this page. | The report pages | PQ-69 |
| 84 | Delete my marks | The report, the example and yours, and its download | PQ-60 |
| 85 | Delete your marks on this report? | The report, the example and yours, and its download | PQ-60 |
| 86 | Download the report | The report, the example and yours, and its download | PQ-60 |
| 87 | pinquote-report.md | The report, the example and yours, and its download | PQ-60 |
| 88 | Page to print | The report, the example and yours, and its download | PQ-60 |
| 89 | Print | The report, the example and yours, and its download | PQ-60 |
| 90 | Back to the report | The report, the example and yours, and its download | PQ-60 |
| 91 | Read your own conversations | The report, the example and yours, and its download | PQ-60 |
| 92 | The demo for product managers | The report, the example and yours, and its download | PQ-60 |
| 93 | Pinquote: your report | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 94 | See the example report | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 95 | 1. Your business | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 96 | 2. Your conversations | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 97 | 3. Read them | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 98 | What do you sell, to whom, and what do you promise? | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 99 | Add prices, contract terms, delivery times and the facts your team should know. Five sentences are enough to start. | “Your report”: describing the business, adding and reading conversations | PQ-67 |
| 100 | Example: “We rent coffee machines to offices in Leeds. A machine costs £40 a month, for at least one year. We deliver within five working days. Repairs are free, and we come within two days.” | “Your report”: describing the business, adding and reading conversations | PQ-67 |
| 101 | The description is {n} characters too long. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 102 | Your team, with the names in your description: {names}. This list stays in this browser. | “Your report”: describing the business, adding and reading conversations | PQ-67 |
| 103 | No names yet. Without them you choose your side in every conversation yourself. | “Your report”: describing the business, adding and reading conversations | PQ-67 |
| 104 | Add files: up to {n} conversations | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 105 | Pick many at once. It can be plain text, the subtitle file of a call, a saved email, a WhatsApp chat, a table of messages or a help desk’s ticket file. A date, a customer and “won” or “lost” in a file name are read too. | “Your report”: describing the business, adding and reading conversations | PQ-94 |
| 106 | 1 conversation was left out: at most {all} fit in one report. | The report pages | PQ-67 |
| 107 | {n} conversations were left out: at most {all} fit in one report. | The report pages | PQ-67 |
| 108 | {n} of 1 conversation ready. | The report pages | PQ-60 |
| 109 | {n} of {all} conversations ready. | The report pages | PQ-60 |
| 110 | Show only those that need you | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 111 | Ready | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 112 | Needs you | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 113 | Type | The report pages | PQ-60 |
| 114 | Date | The report, the example and yours, and its download | PQ-60 |
| 115 | Result of the sales call | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 116 | Who is on your side? | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 117 | Yes, this is right | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 118 | Look and correct | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 119 | Read what will be sent | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 120 | Remove | The report pages | PQ-60 |
| 121 | Remove {file} | The report pages | PQ-60 |
| 122 | Remove all files that cannot be used | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 123 | This file is empty. Save the conversation again and add it once more. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 124 | This is not a text file. Photos, PDF and Word files cannot be read. Save the conversation as plain text (.txt). | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 125 | This text is too long for one conversation. Split it into one file for each conversation. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 126 | This file could not be opened. It may have been moved. Add it again. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 127 | The same conversation is in the list already. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 128 | No speakers were found. Write each turn as “Name: words” on a line of its own. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 129 | Only one speaker was found. Write each turn as “Name: words”, with both sides. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 130 | None of the speakers is in your team list. Choose who is on your side. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 131 | Everybody is on your side. Leave out the customer when you choose. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 132 | This call is too short: at least 10 turns. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 133 | This is too short: at least 3 messages, from both sides. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 134 | Type the name of the customer. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 135 | I am allowed to share these conversations. I agree that my description, without the team’s names, and the lines of each conversation go to this site’s server and to Anthropic, to an AI model, Claude Haiku 5.5. The server keeps nothing. Anthropic may keep what is sent for up to 30 days, and longer in some cases. | A message of the server | PQ-60 |
| 136 | Email addresses and phone numbers are removed first. Code can miss some, and names inside the lines are sent as written. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 137 | Read 1 conversation | The report pages | PQ-60 |
| 138 | Read {n} conversations | The report pages | PQ-60 |
| 139 | Go on with 1 conversation | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 140 | Go on with {n} conversations | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 141 | Make the report | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 142 | This takes about 1 minute. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 143 | This takes about {n} minutes. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 144 | Still needed: | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 145 | a description of your business | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 146 | at least one conversation that is ready | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 147 | 1 file needs you and will be left out for now. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 148 | {n} files need you and will be left out for now. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 149 | {n} of {all} read. | The report pages | PQ-60 |
| 150 | About 1 minute left. Keep this page open. | The menu | PQ-60 |
| 151 | About {n} minutes left. Keep this page open. | The menu | PQ-60 |
| 152 | Less than a minute left. Keep this page open. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 153 | All read. Putting the problems together. This can take a minute or two. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 154 | Stop | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 155 | Stopped. What is read is kept, and you can go on later. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 156 | 1 conversation could not be read. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 157 | {n} conversations could not be read. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 158 | Try them again | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 159 | Make the report without them | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 160 | The server cannot be reached. Check your internet connection. What is read is kept, and you can go on from there. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 161 | This browser could not save your work. It stays only until you leave this page. | The report pages | PQ-69 |
| 162 | What this browser had saved could not be read. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 163 | Change or add conversations | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 164 | Back to your report | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 165 | Delete your description, conversations, report and marks from this browser? | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 166 | This browser could not delete what it saved. Clear this site’s data in your browser’s settings. | The report pages | PQ-69 |
| 167 | {n} customers, all of them lost | The report pages | PQ-60 |
| 168 | {n} customers, {lost} of them lost | The report pages | PQ-60 |
| 169 | Answer guide | The answer guide | PQ-61 |
| 170 | What to say next time | The answer guide | PQ-61 |
| 171 | The questions we answered badly, differently or not at all. Every answer here was said in a conversation or stands in your description. None is made up. | The answer guide | PQ-61 |
| 172 | Customers asked | The answer guide | PQ-61 |
| 173 | We said | The answer guide | PQ-61 |
| 174 | A clear, true answer | The answer guide | PQ-66 |
| 175 | From your description | The answer guide | PQ-61 |
| 176 | Nobody has a good answer yet. Decide it once and write it down. | The answer guide | PQ-61 |
| 177 | Our answers differ. Agree on one. | The answer guide | PQ-61 |
| 178 | We fixed this | “We fixed this” in the report | PQ-62 |
| 179 | We fixed this: {problem} | “We fixed this” in the report | PQ-62 |
| 180 | When was it fixed? | “We fixed this” in the report | PQ-62 |
| 181 | Keep this date | “We fixed this” in the report | PQ-62 |
| 182 | Take this back | “We fixed this” in the report | PQ-62 |
| 183 | You marked this as fixed on {date}. | “We fixed this” in the report | PQ-62 |
| 184 | Before: 1 customer in 1 conversation. | “We fixed this” in the report | PQ-62 |
| 185 | Before: {n} customers in {n} conversations. | “We fixed this” in the report | PQ-62 |
| 186 | Since then: 1 customer in 1 conversation. | “We fixed this” in the report | PQ-62 |
| 187 | Since then: {n} customers in {n} conversations. | “We fixed this” in the report | PQ-62 |
| 188 | Still raised. | “We fixed this” in the report | PQ-62 |
| 189 | Not raised since. | “We fixed this” in the report | PQ-62 |
| 190 | Too early to say. | “We fixed this” in the report | PQ-62 |
| 191 | First heard on {date} | “We fixed this” in the report | PQ-66 |
| 192 | 1 quote was left out: code could not confirm it. | The report, the example and yours, and its download | PQ-69 |
| 193 | {n} quotes were left out: code could not confirm them. | The report, the example and yours, and its download | PQ-69 |
| 194 | Things did come up again. They are in the last line below. | The report’s headline, when everything is with one person | PQ-83 |
| 195 | In 1 conversation, what came up again was seen only, or almost only, with one of your people, so it is not shown as a problem of the business. To read it, open the last line below. | The menu | PQ-66 |
| 196 | In {n} conversations, what came up again was seen only, or almost only, with one of your people, so it is not shown as a problem of the business. To read it, open the last line below. | The menu | PQ-66 |
| 197 | There is no question here that the whole team should answer differently. | The answer guide | PQ-60 |
| 198 | We cannot say: a conversation with this problem has no date. | “We fixed this” in the report | PQ-60 |
| 199 | 1 conversation has no date and is not counted here. | The report pages | PQ-60 |
| 200 | {n} conversations have no date and are not counted here. | The report pages | PQ-60 |
| 201 | This conversation is too long: at most 60,000 characters and 5,000 turns. Leave out parts that do not matter. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 202 | One of the speakers may be on your side. Check who is. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 203 | Something was changed while it was read. What is read is kept. Press the button to go on. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 204 | Your report is being made in another tab. Wait until it is done there. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 205 | The server took too long to answer. Try again in a few minutes. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 206 | Your side: not chosen. Customer: nobody. | The report pages | PQ-60 |
| 207 | Your side: {names}. Customer: {names}. | “Your report”: describing the business, adding and reading conversations | PQ-60 |
| 208 | What you mark as fixed or wrong stays in this browser and in the file you download. “Delete everything” under your report removes your description, conversations, report and marks. The results of “Add calls” have a button of their own. | The privacy page | PQ-60 |
| 209 | mp3, m4a, wav, webm, mp4 or mov, at most 800 MB and 60 minutes. Of a video only the sound is used. A long recording needs a lot of memory, so use a computer for it. Choosing a file sends nothing. | The report pages | PQ-63 |
| 210 | Choose an mp3, m4a, wav, webm, mp4 or mov file. | Adding a recording | PQ-63 |
| 211 | This file is over 800 MB. | Adding a recording | PQ-63 |
| 212 | This browser could not read the sound in this file. Save only the sound as an mp3 or m4a file, or try another browser, and add it again. | Adding a recording | PQ-63 |
| 213 | An AI model guessed who said each sentence. Fix any that are wrong: the report depends on who said what. | Adding a recording | PQ-63 |
| 214 | Our side | The report pages | PQ-63 |
| 215 | The recording is in the list below as text. Check its type, date, customer and result there. | The report pages | PQ-63 |
| 216 | Who of your people is it? | The report pages | PQ-63 |
| 217 | Not known | The report pages | PQ-63 |
| 218 | Today's places without an access code are taken. Try again tomorrow, or ask for a code. | A message of the server | PQ-64 |
| 219 | Without an access code you can have 3 conversations read today. | “Your report”: describing the business, adding and reading conversations | PQ-64 |
| 220 | at most 3 conversations, or an access code | A message of the server | PQ-64 |
| 221 | See what is costing you customers, in their own words. | The home page | PQ-65 |
| 222 | For small companies that can't listen to every call | The home page | PQ-65 |
| 223 | Pinquote reads your sales and customer service conversations. It shows the problems that keep coming up, where each fix belongs, and what to say next time. | The home page | PQ-65 |
| 224 | The example needs no code. Your own conversations need an access code. Ask for one at contact@chinmaykashyap.com. | The home page | PQ-65 |
| 225 | Example, an invented company | The home page | PQ-65 |
| 226 | 1 conversation | The report, the example and yours, and its download | PQ-65 |
| 227 | {n} conversations | The report pages | PQ-65 |
| 228 | invented conversations in the example | The home page | PQ-65 |
| 229 | What you get | The home page | PQ-65 |
| 230 | A business report | The home page | PQ-65 |
| 231 | The few problems that cost the most. Each shows how many customers raised it, how many you lost, and their exact words. | The home page | PQ-65 |
| 232 | An answer guide | The home page | PQ-65 |
| 233 | For each hard question: what customers asked, what your team said, and a clear, true answer. | The home page | PQ-66 |
| 234 | A follow-up | The home page | PQ-65 |
| 235 | Mark a problem as fixed on a date. Later conversations show whether customers still raise it. | The home page | PQ-65 |
| 236 | Their words, not a summary | The home page | PQ-65 |
| 237 | Describe your business once. Then add conversations as text or recordings, and say which sales calls you won or lost. | The home page | PQ-65 |
| 238 | An AI model reads one conversation at a time. Code checks every quote and does all the counting. | The home page | PQ-65 |
| 239 | For product managers | The home page | PQ-65 |
| 240 | The first version is still here. | The home page | PQ-65 |
| 241 | You have used today's 3 tries without an access code. Go on tomorrow, or ask for a code. | A message of the server | PQ-65 |
| 242 | If you add a recording, its sound goes through OpenRouter to Mistral first, as with any recording here. The reading itself does not go through OpenRouter and has no zero data retention: what is sent may be kept there for up to 30 days, and longer in some cases. | The privacy page | PQ-65 |
| 243 | There are already 60 conversations. Remove one to add a recording. | Adding a recording | PQ-65 |
| 244 | All sentences are on one side. Mark who said what. | The report pages | PQ-65 |
| 245 | Save the words as a text file, change them there, and add that file. | The report pages | PQ-65 |
| 246 | Save the words as a text file | The report pages | PQ-65 |
| 247 | Describe your business, add your conversations, and read what is costing you customers. Your text is sent only when you press the button at the end. A recording is sent earlier, when you ask for its text. | “Your report”: describing the business, adding and reading conversations | PQ-69 |
| 248 | the text of your recording | “Your report”: describing the business, adding and reading conversations | PQ-69 |
| 249 | quotes in its report, each found in its conversation by code | The home page | PQ-65 |
| 250 | main problems first, so that you know where to start | The home page | PQ-65 |
| 251 | In the report, every quote opens the conversation it comes from. A quote that code can't find there is never shown. | The home page | PQ-65 |
| 252 | Read the report, mark what is wrong, and download it. Your team's names are hidden, and nobody is scored. | The home page | PQ-65 |
| 253 | The parts that were transcribed are kept: press the button again to go on from there. | Adding a recording | PQ-65 |
| 254 | There are already 60 conversations. Save the words as a text file, throw this transcript away, remove a conversation, and add the file. | Adding a recording | PQ-65 |
| 255 | With a clear, true answer: {n} won, {n} lost. Without one: {n} won, {n} lost. | Under a problem that is about a question, in the report and its download | PQ-66 |
| 256 | Few calls: a hint, not proof. | After the line above, when either side has fewer than 5 calls | PQ-66 |
| 257 | Sales call, won | The answer guide, beside a clear, true answer | PQ-66 |
| 258 | Sales call, lost | The answer guide, beside a clear, true answer | PQ-66 |
| 259 | Sales call, still open | The answer guide, beside a clear, true answer | PQ-66 |
| 260 | Sales call, result not given | The answer guide, beside a clear, true answer | PQ-66 |
| 261 | Customers said | The answer guide, in place of “Customers asked” when no quote is a question | PQ-66 |
| 262 | The fix is in the offer. A better answer alone will not solve it. | The answer guide, when the fix is in the offer and nobody has an answer | PQ-66 |
| 263 | “Lost” does not say why: a customer may have left for another reason too. | The report and its download, under the main problems | PQ-66 |
| 264 | Where do I find my conversations? | “Where do I find my conversations?” on your report | PQ-67 |
| 265 | Help page: {program} | “Where do I find my conversations?” on your report | PQ-67 |
| 266 | WhatsApp on iPhone | “Where do I find my conversations?” on your report | PQ-67 |
| 267 | Open the chat. | “Where do I find my conversations?” on your report | PQ-67 |
| 268 | Tap the name at the top, then “Export chat”. | “Where do I find my conversations?” on your report | PQ-67 |
| 269 | Choose “Without media”, then “Save to Files” or mail it to yourself. | “Where do I find my conversations?” on your report | PQ-67 |
| 270 | You get a .zip file. Add it here as it is. | “Where do I find my conversations?” on your report | PQ-67 |
| 271 | https://faq.whatsapp.com/1180414079177245/?cms_platform=iphone | “Where do I find my conversations?” on your report | PQ-67 |
| 272 | WhatsApp on Android | “Where do I find my conversations?” on your report | PQ-67 |
| 273 | Tap the menu with three dots, then “More”, then “Export chat”. | “Where do I find my conversations?” on your report | PQ-67 |
| 274 | Choose “Without media”, then how to send it, such as Gmail. | “Where do I find my conversations?” on your report | PQ-67 |
| 275 | https://faq.whatsapp.com/1180414079177245/?cms_platform=android | “Where do I find my conversations?” on your report | PQ-67 |
| 276 | Zoom | “Where do I find my conversations?” on your report | PQ-67 |
| 277 | On the Zoom website, open “Recordings and Transcripts”, then “Cloud recordings”. | “Where do I find my conversations?” on your report | PQ-67 |
| 278 | Click the meeting. | “Where do I find my conversations?” on your report | PQ-67 |
| 279 | Take the file with the audio transcript (.vtt). | “Where do I find my conversations?” on your report | PQ-67 |
| 280 | This needs a paid Zoom account that recorded the call in the cloud with a transcript. | “Where do I find my conversations?” on your report | PQ-67 |
| 281 | https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0064927 | “Where do I find my conversations?” on your report | PQ-67 |
| 282 | Microsoft Teams | “Where do I find my conversations?” on your report | PQ-67 |
| 283 | Open the chat of the meeting. | “Where do I find my conversations?” on your report | PQ-67 |
| 284 | Choose “Recap”, then “Transcript”. | “Where do I find my conversations?” on your report | PQ-67 |
| 285 | Click the arrow beside “Download” and choose .vtt. | “Where do I find my conversations?” on your report | PQ-67 |
| 286 | Normally only the person who set up the meeting can do this. | “Where do I find my conversations?” on your report | PQ-67 |
| 287 | https://support.microsoft.com/en-us/teams/meetings/start-stop-and-download-live-transcripts-in-microsoft-teams-meetings | “Where do I find my conversations?” on your report | PQ-67 |
| 288 | Google Meet | “Where do I find my conversations?” on your report | PQ-67 |
| 289 | Open the transcript in Google Drive. It is a Google document. | “Where do I find my conversations?” on your report | PQ-67 |
| 290 | Choose “File”, then “Download”, then plain text (.txt). | “Where do I find my conversations?” on your report | PQ-67 |
| 291 | There is a transcript only if somebody started it in the meeting. | “Where do I find my conversations?” on your report | PQ-67 |
| 292 | https://support.google.com/meet/answer/12849897?hl=en | “Where do I find my conversations?” on your report | PQ-67 |
| 293 | To add it as one conversation, copy the emails into one text file (.txt), the oldest first. Above each write three lines: “From: the name”, “Date: 14 May 2026” and “Subject: the subject”. | “Where do I find my conversations?” on your report | PQ-67 |
| 294 | Another help desk program | “Where do I find my conversations?” on your report | PQ-86 |
| 295 | A table (.csv) can be read with one row for each message: a time, who wrote and the message, and a ticket number if it holds several tickets. A column such as “Public” or “Private” keeps internal notes out. With one row for each ticket it needs a ticket number, the customer’s name and the description. | “Where do I find my conversations?” on your report | PQ-86 |
| 296 | Who talks to your customers? | The team’s list on your report | PQ-67 |
| 297 | One name on each line, as it stands in your conversations. It tells us which side is yours. This list stays in this browser and is not in the report you download or print. A copy you save holds it. | The team’s list on your report | PQ-67 |
| 298 | Name of person {n} | The team’s list on your report | PQ-67 |
| 299 | Ana Ruiz | The team’s list on your report | PQ-67 |
| 300 | Where person {n} works | The team’s list on your report | PQ-67 |
| 301 | Sales | The team’s list on your report | PQ-67 |
| 302 | Add a person | The team’s list on your report | PQ-67 |
| 303 | Remove person: {name} | The team’s list on your report | PQ-67 |
| 304 | This table cannot be read as messages. If it holds no words from customers, remove it. If it does, its first row must name the columns, with one for the time, one for who wrote and one for the message, such as “Date, Author, Message”. | A table that cannot be read | PQ-91 |
| 305 | A day in this conversation can be read in two ways. Choose the right one. | A chat in the list of conversations | PQ-67 |
| 306 | “{written}” is {day} | A chat in the list of conversations | PQ-67 |
| 307 | This chat goes from {day} to {day}. Its date in the report is {day}. | A chat in the list of conversations | PQ-67 |
| 308 | This chat goes from {day} to {day}. It has no date in the report. | A chat in the list of conversations | PQ-67 |
| 309 | Part {n} of {n} of this chat. It was divided where nobody wrote for 14 days or more. | A chat in the list of conversations | PQ-67 |
| 310 | Make it one conversation again | A chat in the list of conversations | PQ-67 |
| 311 | This .zip file could not be opened. Open it on your computer, and add the text file that is in it. | A .zip that cannot be opened | PQ-67 |
| 312 | One person had all the sales calls here. So we can't tell if a problem comes from them or from your business. Add a colleague's sales calls, if you can. | Your report, in the closed line about one person, and on “Your report” before reading | PQ-69 |
| 313 | One person did all the customer service here. So we can't tell if a problem comes from them or from your business. Add a colleague's conversations, if you can. | Your report, in the closed line about one person, and on “Your report” before reading | PQ-69 |
| 314 | 1 sales call has no result yet. Did you win or lose it? The report needs this to compare won and lost calls. | “Your report”, under the number of conversations | PQ-69 |
| 315 | {n} sales calls have no result yet. Which did you win or lose? The report needs this to compare won and lost calls. | “Your report”, under the number of conversations | PQ-69 |
| 316 | Customer {n} without a name | The report and its download, for a customer who is only a phone number or an email address in the file | PQ-70 |
| 317 | This may be a conversation that is in the list already. | A row that asks, in the list of conversations | PQ-72 |
| 318 | Is it the one from “{file}”? Nothing in it is new. | A row that asks, in the list of conversations | PQ-72 |
| 319 | Is it the one from “{file}”? Then 1 message in it is new. | A row that asks, in the list of conversations | PQ-72 |
| 320 | Is it the one from “{file}”? Then {n} messages in it are new. | A row that asks, in the list of conversations | PQ-72 |
| 321 | Yes, the same | A row that asks, button, in the list of conversations | PQ-72 |
| 322 | No, another conversation | A row that asks, and a chat that grew, button, in the list of conversations | PQ-72 |
| 323 | This chat was already here. 1 new message was added. | A chat that grew, in the list of conversations | PQ-72 |
| 324 | This chat was already here. {n} new messages were added. | A chat that grew, in the list of conversations | PQ-72 |
| 325 | Only the new messages will be read. What was read before stays. | A chat that grew, when it was read before, in the list of conversations | PQ-72 |
| 326 | The newest messages of 1 conversation could not be read and are not in this report. | The report, at the top | PQ-72 |
| 327 | The newest messages of {n} conversations could not be read and are not in this report. | The report, at the top | PQ-72 |
| 328 | Take your report with you | “Your report”, at the end, heading | PQ-73 |
| 329 | Your report is only in this browser. Save a copy to open it on another device, or to keep it if this browser is cleared. Nothing is sent anywhere. | “Your report”, at the end | PQ-73 |
| 330 | The file holds your customers’ words and names, and the names of your team. Whoever has the file can read them. | “Your report”, at the end | PQ-73 |
| 331 | Save a copy | “Your report”, at the end, button | PQ-73 |
| 332 | Open a copy | “Your report”, at the end, file field | PQ-73 |
| 333 | Open this copy? It takes the place of the description, conversations, report and marks that are in this browser now. | “Your report”, at the end, question before it replaces | PQ-73 |
| 334 | The copy is open: 1 conversation. | “Your report”, at the end | PQ-73 |
| 335 | The copy is open: {n} conversations. | “Your report”, at the end | PQ-73 |
| 336 | This file is too large to be a copy of a report. | “Your report”, at the end, fault | PQ-73 |
| 337 | This file is not a copy of a report. Choose the file that “Save a copy” made. Its name is “pinquote-copy.json”, unless you changed it. | “Your report”, at the end, fault | PQ-73 |
| 338 | This copy was made by a newer version of Pinquote. Reload this page and try again. | “Your report”, at the end, fault | PQ-73 |
| 339 | This copy is damaged or was changed, so it can’t be opened. What is in this browser stays as it is. | “Your report”, at the end, fault | PQ-73 |
| 340 | This browser could not read the file. Choose it again. | “Your report”, at the end, fault | PQ-73 |
| 341 | This browser can’t keep this copy: there is no room for it, or saving is switched off. What was here before is still here. | “Your report”, at the end, fault | PQ-73 |
| 342 | Your marks and notes could not be read, so they are not in the copy. | “Your report”, at the end, fault | PQ-73 |
| 343 | “Save a copy” makes a file on your own device with all of it, names included. It is sent nowhere. “Delete everything” can’t delete that file: delete it yourself. | Privacy page, “If you make a report on your business” | PQ-73 |
| 344 | This table has messages of more than one customer, and no column that says which belong together, such as “Ticket”. Add that column and choose the file again, or say that it is one conversation. | “Your report”, a row of the list, fault | PQ-76 |
| 345 | This saved email could not be read: it has no sender, no date or no plain text. Copy its words into a text file, as “Where do I find my conversations?” says. | “Your report”, a row of the list, fault | PQ-76 |
| 346 | It is one conversation | “Your report”, a row of the list, button | PQ-76 |
| 347 | The AI judged which answers were clear and true. These counts take every sales call where it was asked, also where it did no harm. | The report pages | PQ-81 |
| 348 | The conversations are from {date} to {date}. | The report pages | PQ-81 |
| 349 | 1 conversation did not fit in one report and is not counted. Of a long table the newest are kept. | Your report | PQ-81 |
| 350 | {n} conversations did not fit in one report and are not counted. Of a long table the newest are kept. | Your report | PQ-81 |
| 351 | 1 file or row could not be used and is not counted. | Your report | PQ-81 |
| 352 | {n} files or rows could not be used and are not counted. | Your report | PQ-81 |
| 353 | Sales calls without a result, in neither won nor lost: {n}. | Your report | PQ-81 |
| 354 | From 1 conversation only: a first look, not proof. | The report pages | PQ-81 |
| 355 | From {n} conversations only: a first look, not proof. | The report pages | PQ-81 |
| 356 | Problems are in this order: by how many customers raised them, a lost customer counting twice. | The report pages | PQ-81 |
| 357 | Read it as it is | Your report, the file list | PQ-81 |
| 358 | For a short exchange or call, or a message that nobody answered. | Your report, the file list | PQ-81 |
| 359 | Try again. If it fails again, make the report without them. | Your report | PQ-81 |
| 360 | To keep a line back, press “Leave out” beside it under “Look and correct”, or remove that conversation. | The privacy page | PQ-81 |
| 361 | Making a report on your business? Read that part | The privacy page | PQ-81 |
| 362 | Gmail on a computer | Your report, where the files are | PQ-82 |
| 363 | Open the email. | Your report, where the files are | PQ-82 |
| 364 | Choose “More”, then “Download message”. | Your report, where the files are | PQ-82 |
| 365 | You get one .eml file for each email. Add them here as they are. | Your report, where the files are | PQ-82 |
| 366 | Outlook on the web | Your report, where the files are | PQ-82 |
| 367 | Select the email. | Your report, where the files are | PQ-82 |
| 368 | Choose “More actions”, then “Download”. | Your report, where the files are | PQ-82 |
| 369 | Add the .eml file. A .msg file cannot be read: copy its words into a text file. | Your report, where the files are | PQ-82 |
| 370 | Apple Mail on a Mac | Your report, where the files are | PQ-82 |
| 371 | Choose “File”, then “Save As”. | Your report, where the files are | PQ-82 |
| 372 | As the format, choose “Raw Message Source”. | Your report, where the files are | PQ-82 |
| 373 | A whole email conversation | Your report, where the files are | PQ-82 |
| 374 | Attached and not read: {names}. | Your report, where the files are | PQ-82 |
| 375 | https://support.google.com/mail/answer/9261412 | Your report, where the files are | PQ-82 |
| 376 | https://support.microsoft.com/en-US/Outlook/mail/save-an-outlook-message-as-a-eml-file-a-pdf-file-or-as-a-draft | Your report, where the files are | PQ-82 |
| 377 | https://support.apple.com/guide/mail/save-emails-as-files-or-pdfs-mlhlp1044/16.0/mac/15.0 | Your report, where the files are | PQ-82 |
| 378 | Read all {n} short ones as they are | Your report, the file list | PQ-83 |
| 379 | A name you tick here is ticked in your other conversations that have no side yet. | Your report, a row of the list | PQ-83 |
| 380 | This is a mail you sent, so the customer's words are not in it. Add the mail they sent. | Your report, a row of the list, fault | PQ-83 |
| 381 | Only {n} of your {all} conversations are in this report: the newest of a long table. | Your report, at the top | PQ-83 |
| 382 | Everything else in a line goes as written, also bank, health or money details. | Your report, above the button that reads | PQ-83 |
| 383 | Customer {n} | Your report, under the first line | PQ-83 |
| 384 | Hide customers’ names | Your report, under the first line | PQ-83 |
| 385 | For showing the report to your team. Names inside the words stay as written. | Your report, under the first line | PQ-83 |
| 386 | Among the biggest things: {problem}. It came up with {customers}. 1 more is just as big. | The report’s headline, when two problems weigh the same | PQ-94 |
| 387 | A line you leave out is not sent and is not in the report. | Your report, what will be sent | PQ-83 |
| 388 | Leave out | Your report, beside a line | PQ-83 |
| 389 | Put back | Your report, beside a line | PQ-83 |
| 390 | Leave out line {n} | Your report, for screen readers | PQ-83 |
| 391 | Put back line {n} | Your report, for screen readers | PQ-83 |
| 392 | Is this the same customer as {name}? | Your report, a file’s row | PQ-83 |
| 393 | Yes, the same customer | Your report, a file’s row | PQ-83 |
| 394 | Privacy of your report | The privacy page for your report | PQ-83 |
| 395 | Read the whole privacy page | The privacy page for your report | PQ-83 |
| 396 | Seen in your own conversations, so this one is yours to change. Those are the ones you answered first, or that nobody answered. | Your report, a problem of the owner’s own | PQ-87 |
| 397 | You | Your report, under a quote of the owner’s own words | PQ-85 |
| 398 | This copy shows your own mistakes. | Your report, beside download, print and save a copy | PQ-85 |
| 399 | Your own points stay in this line too. If they were shown openly, what is left here would point at a colleague. | Your report, the closed line | PQ-85 |
| 400 | Are you this person, and the owner? Press “Change or add conversations” and say so on your team list, to read your own points here. | Your report, the closed line | PQ-85 |
| 401 | You said | The answer guide, the owner’s own card | PQ-85 |
| 402 | Your answers differ. Decide on one. | The answer guide, the owner’s own card | PQ-85 |
| 403 | This is me, I’m the owner | Your report, the team list | PQ-85 |
| 404 | This is me, I’m the owner: {name} | Your report, the team list, for screen readers | PQ-85 |
| 405 | Is this you, and is the business yours? | Your report, a team list with one name | PQ-85 |
| 406 | What is seen only with you is shown to you openly, with its quotes. | Your report, the team list, once ticked | PQ-85 |
| 407 | Zendesk | Your report, where the files are | PQ-86 |
| 408 | In Admin Center, choose “Account” in the sidebar, then “Tools”, then “Reports”. | Your report, where the files are | PQ-86 |
| 409 | Open the “Export” tab. | Your report, where the files are | PQ-86 |
| 410 | Choose “JSON export”, pick the dates and your tickets, then “Export”. | Your report, where the files are | PQ-86 |
| 411 | Zendesk emails you a link to a .zip file. Add it here as it is. | Your report, where the files are | PQ-86 |
| 412 | Only an admin can do this, Zendesk Support has to switch it on first, and not every plan has it. A table saved from a view holds no messages. Zendesk does not publish every detail of this file, so check what the page says it read. | Your report, where the files are | PQ-86 |
| 413 | https://support.zendesk.com/hc/en-us/articles/4408886165402 | Your report, where the files are | PQ-86 |
| 414 | Freshdesk | Your report, where the files are | PQ-86 |
| 415 | Open the “Tickets” tab and the view “All tickets”. | Your report, where the files are | PQ-86 |
| 416 | Choose “Export” at the top right. | Your report, where the files are | PQ-86 |
| 417 | Choose CSV. Tick the ticket ID, the requester’s name, the created time, the source and, under “Show multiline text fields”, “Description”. | Your report, where the files are | PQ-86 |
| 418 | This table holds the first message of each ticket, not the answers. The XML file of the account export cannot be read. A file from Freshdesk’s API, as JSON, can. | Your report, where the files are | PQ-86 |
| 419 | https://support.freshdesk.com/support/solutions/articles/225158 | Your report, where the files are | PQ-86 |
| 420 | Intercom | Your report, where the files are | PQ-86 |
| 421 | Open “Settings”, then “Data”, “Imports & exports” and “Export data”, and choose “New data export”. | Your report, where the files are | PQ-86 |
| 422 | As the output format choose JSON, and as the destination your Amazon S3 or Google Cloud Storage. | Your report, where the files are | PQ-86 |
| 423 | Download the files from there and add them here. | Your report, where the files are | PQ-86 |
| 424 | This needs an administrator and a storage account. The text and PDF files of single conversations cannot be read as such: copy their words into a text file. | Your report, where the files are | PQ-86 |
| 425 | https://intercom.com/help/en/articles/7029721-export-conversations-data-to-amazon-s3 | Your report, where the files are | PQ-86 |
| 426 | HubSpot Service | Your report, where the files are | PQ-86 |
| 427 | Open “CRM”, then “Tickets”, and the view with all your tickets. | Your report, where the files are | PQ-86 |
| 428 | Open “View settings”, then under “Sharing” choose “Export”. | Your report, where the files are | PQ-86 |
| 429 | Choose CSV and add the properties “Ticket description”, “Create date” and the contact’s name. | Your report, where the files are | PQ-86 |
| 430 | This table holds the first message of each ticket, not the answers, and the column with the contact’s name must be headed “Customer”. HubSpot saves no file of whole conversations. A file from HubSpot’s API, as JSON, can be read. | Your report, where the files are | PQ-86 |
| 431 | https://knowledge.hubspot.com/import-and-export/export-records | Your report, where the files are | PQ-86 |
| 432 | Gorgias | Your report, where the files are | PQ-86 |
| 433 | Choose “Analytics” in the menu at the top left and open a report. | Your report, where the files are | PQ-86 |
| 434 | Click a number to see its tickets. | Your report, where the files are | PQ-86 |
| 435 | Choose “Export”, then “Export with message content”. | Your report, where the files are | PQ-86 |
| 436 | Only the owner, admins and leads can do this. It covers the last 30 days and no internal notes. Gorgias does not publish the headings of this table: if the page cannot read it, rename them to Date, Author, Message and Ticket. | Your report, where the files are | PQ-86 |
| 437 | https://docs.gorgias.com/en-US/analyze-your-gorgias-metrics-with-the-drill-down-338008 | Your report, where the files are | PQ-86 |
| 438 | {file}: 1 ticket with 1 message found. | Your report, after adding a help desk’s file and on its rows | PQ-87 |
| 439 | {file}: {n} tickets with {n} messages found. | Your report, after adding a help desk’s file and on its rows | PQ-87 |
| 440 | Left out: {what}. | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 441 | 1 internal note | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 442 | {n} internal notes | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 443 | 1 automatic message | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 444 | {n} automatic messages | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 445 | 1 message where the file does not say clearly who wrote or whether it is public | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 446 | {n} messages where the file does not say clearly who wrote or whether it is public | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 447 | 1 empty message | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 448 | {n} empty messages | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 449 | 1 ticket without a word from a customer | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 450 | {n} tickets without a word from a customer | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 451 | Internal notes are never sent and never quoted. | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 452 | No column in this table marks internal notes, so every message was read. Open a conversation to see what will be sent. | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 453 | This table has one row for each ticket, so only the description was read, as the customer’s words. A ticket that your team typed in would be read the same way. | Your report, after adding a help desk’s file and on its rows | PQ-86 |
| 454 | This .json file is not one Pinquote knows. It reads the ticket files of Zendesk, Freshdesk, Intercom, HubSpot and Gorgias, as said under “Where do I find my conversations?”. | Your report, on the row of a file that can't be read | PQ-86 |
| 455 | No words from a customer were found in this file. What was left out is said above the list. If customers did write, save the tickets again with all their messages and add the new file. | Your report, on the row of a file that can't be read | PQ-91 |
| 456 | This is a saved copy of a report. Open it with “Open a copy” further down. | Your report, on the row of a file that can't be read | PQ-86 |
| 457 | ticket {number} | Your report, under a quote from a help desk’s ticket | PQ-87 |
| 458 | 1 point | Your report, on the closed last line | PQ-87 |
| 459 | {n} points | Your report, on the closed last line | PQ-87 |
| 460 | No conversation here is marked as a lost sale, so this report can’t say who stopped coming back. | Your report, under the problems | PQ-87 |
| 461 | This guide leaves out what was seen only, or almost only, with one person. | Your report, the answer guide | PQ-87 |
| 462 | It came up in {n} sales calls that were won or lost. | Under a problem that is about a question, after the two counts | PQ-94 |
| 463 | This file does not name your people: their answers show as “Customer service”. The report still sees which answers are from the same person, but it cannot know which are yours. | Your report, after adding a help desk’s file | PQ-87 |
| 464 | 1 more conversation did not fit and will not be read. | Your report, above the button that reads | PQ-87 |
| 465 | {n} more conversations did not fit and will not be read. | Your report, above the button that reads | PQ-87 |
| 466 | from the file “{file}” | Your report, under a quote of a chat without a name | PQ-88 |
| 467 | To mark one, press “Change or add conversations”, then “Look and correct” on that conversation. Set its type to “Sales call” and its result to “Lost”. It is then read again. | Your report, under the problems, when no sale is marked as lost | PQ-88 |
| 468 | I’m not the owner: close these points | Your report, beside the warning about your own mistakes | PQ-88 |
| 469 | Only the owner should open this. Is this your own name? | Your report, the team list, after ticking “This is me” | PQ-88 |
| 470 | See an example from a shop’s help desk tickets | The home page, “Your report” and the software company’s example: the link to the shop’s example | PQ-89 |
| 471 | Pinquote: example report for an online shop | The browser tab of the shop’s example | PQ-89 |
| 472 | What is costing Fernleaf Lamps its customers | The shop’s example, the heading | PQ-94 |
| 473 | Fernleaf Lamps and its tickets are invented, and so are the findings: they were written by hand, not by an AI. Every quote was checked against its ticket and every number counted, as for a real report. | The shop’s example, at the top | PQ-94 |
| 474 | See the example of a software company | The shop’s example, under the report | PQ-89 |
| 475 | The 1 ticket is read. | Which tickets are read, before the button and in the report | PQ-90 |
| 476 | All {n} tickets are read{days}. | Which tickets are read, before the button and in the report | PQ-90 |
| 477 | The newest {read} of {n} tickets are read{days}. | Which tickets are read, when more were found than fit | PQ-90 |
| 478 | 1 of {n} tickets is read{days}. | Which tickets are read, when one of many could be read | PQ-90 |
| 479 | {read} of {n} tickets are read{days}. | Which tickets are read, when they are not the newest | PQ-90 |
| 480 | Some tickets that did not fit are newer. | After that sentence, when newer tickets were left out | PQ-90 |
| 481 | , from {day} to {day} | The days, at the end of that sentence | PQ-90 |
| 482 | , all of {day} | The days, when all tickets are of one day | PQ-90 |
| 483 | This file is damaged or was cut off, so nothing in it was read. Save it again and add the new file. | On a file that was cut off, or a table whose quotation marks don’t hold together | PQ-91 |
| 484 | This file is too large to read. Save a shorter time, such as one month, and add that file. | On a table or help desk file that is too large | PQ-91 |
| 485 | Show the {n} tickets that are ready | The list of files, over the help desk tickets that need nothing | PQ-91 |
| 486 | Read the newer ones instead? | Your report, when a newer help desk file is added to a full list | PQ-92 |
| 487 | Would go: 1 older ticket{days}. | Under that question, when one would go | PQ-92 |
| 488 | Would go: {n} older tickets{days}. | Under that question | PQ-92 |
| 489 | Would come: 1 newer ticket{days}. | Under that question, when one would come | PQ-92 |
| 490 | Would come: {n} newer tickets{days}. | Under that question | PQ-92 |
| 491 | Read the newer ones | The button that swaps | PQ-92 |
| 492 | Keep these | The button that says no | PQ-92 |
| 493 | 1 newer ticket is in and 1 older one is out. | After the swap, of one ticket | PQ-92 |
| 494 | {n} newer tickets are in and {n} older ones are out. | After the swap | PQ-92 |
| 495 | Take it back | The button that undoes the swap | PQ-92 |
| 496 | To try: {fix} | The report, the label on a problem, and the download | PQ-94 |
| 497 | Among the biggest things: {problem}. It came up with {customers}. {n} more are just as big. | The report’s headline, when more than two problems weigh the same | PQ-94 |
| 498 | From the shop’s help desk: {n} tickets with {n} messages. | The same, with other numbers | PQ-94 |
| 499 | It came up in 1 sales call that was won or lost. | Under a problem that is about a question, after the two counts | PQ-94 |
| 500 | Pinquote reads a small company’s calls and messages and lists what keeps costing it customers. | The top of the shop’s example | PQ-94 |
| 501 | Try it with your own | The link after that sentence | PQ-94 |
| 502 | From the shop’s help desk: 36 tickets with 78 messages. | The shop’s example, under the note | PQ-94 |

## README sentences waiting (PQ-49, DRAFT)

The README is not checked by the words test. These are the sentences PQ-49 added or changed in it; each is true with `SPEC_ZDR` off, which it is.

- R1. In "Your data": the new paragraph that says the spec step can be moved to OpenRouter's zero-data-retention endpoints (the setting is off), what the live check showed, and what Google's and Amazon's own pages say.
- R2. In "What I'm proud of": the end of the sentence on paid runs, "and the two on 2026-12-16 about $0.06 more".
- R3. In "Status and limits": the sentence on the 12 hard recordings (computer voices with added noise, not real calls) and "twice" for spec drafting meeting the real service.

## README sentences waiting (PQ-54, DRAFT)

Added to the README by PQ-54. The three sentences about the early version, the demo's code and where the code is are the site's own, approved on 2026-12-17 (PQ-53), word for word. Not approved yet:

- R4. In "Status and limits", the first sentence: "Online at the live site, still being built. Live mode, for your own calls, is on behind the access code; the demo needs none (checked 2026-12-09)."
- R5. The alt text of the first picture: "The home page on a computer: the headline, the buttons Try the demo and Add calls, and under them that the demo needs no code and your own calls need the access code". The picture replaces the framed mockup (`docs/pictures/showcase/mockup.jpg`), which still shows the screens from before PQ-50; the file stays for the reviewer.

## README sentences waiting (PQ-65, DRAFT)

- R6. Everything above "The first version, for product managers", that section's own sentences, and the new lines on the business report in "Your data" and "Status and limits".

## README sentences waiting (PQ-85 to PQ-87, DRAFT)

- R7. In "Status and limits": "No ticket file from a real help desk account has been read yet."
- R8. The sentences PQ-85 and PQ-86 added in "What it does" and "How the report is made": the owner's own points, and a help desk's ticket file.
- R9. The sentences PQ-89 to PQ-91 added: the shop's example, which tickets are read, and that a damaged file is not read.

## README sentences waiting (PQ-92, DRAFT)

- R10. In "How the report is made": "When a newer file comes after the list is full, the page offers to read the newer tickets instead, and can take that back."
