# What people take for granted elsewhere

Read on 27 December 2026 from the public help pages of three products that also read what customers said: Gong (sales calls), Zendesk QA (support quality) and Dovetail (research). Only what those pages say is written here. They are large products with accounts, servers that keep the data and many users at once; Pinquote is one page that reads up to 60 conversations once and keeps them in the browser. Nothing of their design, words or pictures is copied.

"Small" means worth doing now; each one is in the list of problems (`docs/rounds/PQ-78-issues.md`).

| What people take for granted | Where | Pinquote | Answer |
|---|---|---|---|
| Add calls, documents and tables in common formats | all three | Text, subtitles, WhatsApp, tables, zip; a recording can be turned into text | We have it |
| Add a saved email | Dovetail imports documents; Zendesk works on tickets | A saved `.eml` is refused | We should have it (small) |
| Say which period and how much the numbers cover | Zendesk QA dashboards always show a date filter | The report says how many conversations, not which dates, nor what was left out | We should have it (small) |
| Go from a number to the conversations behind it | all three | Every problem opens its quotes, every quote its conversation | We have it |
| Correct who spoke, rename, merge two entries of one person | Gong, Dovetail | Sides, customer, date and type can be changed per conversation; two entries are one when the customer's name is the same | We have it, once the name is taken from the speaker and not from the file name (small) |
| Change or black out text before it is used | Dovetail (manual redaction), Gong (numbers and private data) | Email addresses and phone numbers are removed; no line can be changed | Not our job tonight: a line editor is new ground. The sentence that promises it is corrected (small) |
| Search and filter by date, person, tag | all three | The browser's own "find in page"; no filters | Not our job: one report of at most 60 conversations. Filtering by one of your people is ruled out by the project's rules |
| Trends over weeks and months | Zendesk QA; Gong and Dovetail have dashboards | None; "We fixed this" marks one problem | Not our job: it needs history and accounts, and nothing is kept on a server |
| Translate what was said | Gong, Dovetail | Quotes stay in the words that were said | Not our job tonight: it needs new instructions to the AI (`private/PROPOSALS-1227.md`) |
| Share with a link, with access rights | Gong, Dovetail; Zendesk has roles | Download, print, or save a copy as a file | Not our job: the site has no accounts and keeps no conversations |
| Export numbers as a table (CSV) | all three | A text download and a page to print | Not our job tonight: the download already holds every problem and quote as text |
| Delete everything | Gong and Dovetail have retention and deletion rules | One button clears the browser; the server saves nothing | We have it |

## Sources

- Gong: <https://help.gong.io/docs/search-filters>, <https://help.gong.io/docs/view-a-call-transcript>, <https://help.gong.io/docs/edit-call-details>, <https://help.gong.io/docs/redact-sensitive-information>, <https://help.gong.io/docs/translate-a-call-transcript>, <https://help.gong.io/docs/enable-call-and-folder-sharing>, <https://help.gong.io/docs/download-call-data>
- Zendesk QA: <https://support.zendesk.com/hc/en-us/articles/7043701144858>, <https://support.zendesk.com/hc/en-us/articles/7043724913690>
- Dovetail: <https://docs.dovetail.com/help/import-data-to-projects>, <https://docs.dovetail.com/help/blur-and-redact/index.md>, <https://docs.dovetail.com/help/projects/transcribe-and-translate/index.md>, <https://docs.dovetail.com/help/projects/download-project-data>
