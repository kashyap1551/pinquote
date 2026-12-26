# Round PQ-67 report

## Result
A WhatsApp chat can be added as the phone saves it, also as a .zip. Dates are read from the lines, and when a day can be read in two ways the page asks. The team is a list. "Where do I find my conversations?" shows how to get a conversation out of five programs.

**Tested on invented files made for these tests, and not on a real export.** The layouts of WhatsApp's lines come from people who describe them, not from WhatsApp.

## What was looked up
All pages were read on 2026-12-26.

| Program | How it is exported | What the file looks like |
|---|---|---|
| WhatsApp, iPhone | [Help page](https://faq.whatsapp.com/1180414079177245/?cms_platform=iphone): open the chat, tap the name, Export chat, Without media. "Your chat history will be exported as a ZIP file." | No example on the page. **The layout is a guess**, from [one](https://github.com/Pustur/whatsapp-chat-parser) and [another](https://github.com/Amberword/whatsapp-export-format) public description |
| WhatsApp, Android | [Help page](https://faq.whatsapp.com/1180414079177245/?cms_platform=android): open the chat, three dots, More, Export chat, Without media | The same: a guess |
| Zoom | [Cloud recordings](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0064927): "Audio transcripts are saved in VTT format." Also [Save transcript](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0085682) in the meeting (.txt) and [Save chat](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0067312) | No example. .vtt is a public standard; the two .txt layouts are a guess |
| Microsoft Teams | [Help page](https://support.microsoft.com/en-us/teams/meetings/start-stop-and-download-live-transcripts-in-microsoft-teams-meetings): meeting chat, Recap, Transcript, the arrow beside Download, .docx or .vtt | [An example of the .vtt](https://learn.microsoft.com/en-us/graph/api/calltranscript-get?view=graph-rest-1.0) in the documentation for programmers |
| Google Meet | [Help page](https://support.google.com/meet/answer/12849897?hl=en): the transcript is a Google document; [File, Download](https://support.google.com/docs/answer/49114?hl=en) | No example: a guess. "Plain text (.txt)" stands only on the [page for programmers](https://developers.google.com/workspace/drive/api/guides/ref-export-formats) |
| Gmail | No way to save a whole conversation as text. [Print all](https://support.google.com/mail/answer/8255), or [one message](https://support.google.com/mail/answer/9261412) as .eml | The page says to copy the emails into one text file, and how |
| Zendesk | [Help page](https://support.zendesk.com/hc/en-us/articles/4408886165402-Exporting-ticket-user-or-organization-data-from-your-account): the CSV "does not include" ticket comments; the JSON does, after Zendesk's support has switched it on | **Our table reader does not read Zendesk's own export.** The page says so |

## Items
| Item | State | What |
|---|---|---|
| 1 | Done | The table above |
| 2 | Done | `src/lib/transcript/chat.ts`, `src/lib/business/conversation.ts` (`daysToAsk`, `chooseDays`), `src/lib/transcript/parse.ts` |
| 3 | Done | `spanOf`, `splitChat`, `joinChat`; the row says "Part 2 of 3 of this chat" and has "Make it one conversation again" |
| 4 | Done | `src/lib/transcript/table.ts`, 51 lines. Without the columns it needs, the page says what to do instead |
| 5 | Done | `src/app/report/Exports.tsx`. Closed at the start |
| 6 | Done | `src/app/report/Team.tsx`, `src/live/business.ts` (`parseWork` moves the old form over) |
| 7 | Done | See Checks |

Not in the plan, and added because the vendor's page showed that it was needed: `src/live/zip.ts`. An iPhone saves a chat only as a .zip, and an owner would have had to unpack it first. The browser unpacks it, no package was added, only the text files in it are read, and a file that unpacks to more than a text file may have is refused.

## Checks
- `tests/exports.test.ts`: 24 tests with invented files, one or more for each layout.
- `npx tsx scripts/checkReading.ts`: 60 of 60 old files read right. The variations made by code are part of `npm test` and pass.
- `e2e/report.e2e.ts`: the team's list, the old form, and the help with exports with a divided chat and an unclear day, each at 390 and 1280 px, with the check for accessibility.
- The click sweep has a new state for these parts.
- `npm run verify`: exit 0, 839 tests. All browser tests in eight parts: 432 passed, 0 failed, 2 skipped (they test a dialog that only a phone has, and pass there).

## Screenshots
None kept. New pictures come with PQ-70.

## Checker
Runs after this commit. Its result is in the next commit of this round.

## Live runs
None. Nothing was sent. Prompt hash unchanged: 199999f37e88.

## New wording (DRAFT)
The rows of PQ-67 in `docs/WORDS-TO-APPROVE.md`.

## Assumptions made
- A silence of 14 days divides a chat. The number is the plan's example.
- A date is used only when it can be read in one way. Where the lines have none, the report has no date for that conversation, as before.
- Names that still stand in the description in the old form are found too, and are taken out before anything is sent. A name in the middle of a sentence is taken out only when it is in the list.
- When only the place of a person changes, what was read stays. When a name changes, the files are matched again, and what was read is dropped, because the sides may be others.

## Questions
- For the owner: could you save one real WhatsApp chat of your own and try it? It stays in your browser until you press the button to read it. That is the one check nobody could make tonight.

## The 4D lines
- **Measured:** AI: nothing new. Users: nothing. Files: 60 old ones and the invented ones in the tests.
- **Cut, and why:** the export of Zendesk (its table has no messages, its JSON must be switched on by Zendesk). Word files (.docx) of Teams: the .vtt beside it is read. Saving a meeting's transcript or chat in Zoom is read, but is not in the help, to keep it short.
- **Left for Deploy:** count which files people add that are refused, by the reason only.

## Closing lines
- **Out of scope this round:** connecting to any of these programs.
- **One failure that would surprise a junior engineer:** `3/4/26` was read as a date, was right in half of the world, and moved a customer's complaint to the other side of a fix.
- **Predicted against actual:** the plan expected that tables may need too much code. They needed little. The .zip was not expected.
- **Did we solve the right problem?** For WhatsApp, probably; only a real file can say.
