# Limits and what is not built

The full list behind the README's "Status and limits". Figures are from invented calls; see [EVALUATION.md](EVALUATION.md).

## The business report

- **Only invented conversations so far.** The same family of AI models wrote them, their planted answers and much of the product. How it does on real ones is not known.
- **Planted problems are missed.** One of ten in each of the three runs as they were made, and still one in run 2 with the rule that was corrected afterwards ([EVALUATION.md](EVALUATION.md)). The test prints totals only, so it is not known which.
- **English instructions, English checks.** Other languages are read, but nothing was measured with them. The list of names that are also words is English.
- **Names.** Your team's names are hidden by code. A name that is also a word, such as "Will", stays when it is written in small letters. So does the middle part of a longer name. Names of customers are shown and are sent as written.
- **A first name that a colleague and the customer share stays** in that customer's quotes: hiding it would hide the customer's own name too.
- **When it is not known who had some of the conversations,** and one person had all the others, at least half, the problem counts as that person's.
- **Whether a customer is lost** is what the last sales call with a date says. Of two on the same day, the later in the list counts.
- **A customer called like one of your people and more,** such as “Ana Silva Santos” beside your Ana Silva, loses the part that is your colleague's name. Correct it on the row.
- **WhatsApp chats and meeting files were tried with invented files only.** WhatsApp, Zoom and Google Meet show no example of theirs, so how the lines look is partly a guess.
- **A chat that grew is read in two steps,** when its older part was read and still counts: only its new messages are sent, with a few older ones before them. A question that was open last month and is answered in the new messages still counts as open. No AI run has measured this way of reading.
- **A message that was edited or deleted later** stays as it was when you first added the chat. A last message that was deleted, with another one sent in the same minute, is taken for one that was edited.
- **Whether a chat is there already** is told by its words, days and times. A chat saved in another time zone isn't noticed, and neither is text without days whose names changed. Then remove the older one.
- **A chat that goes on after a fix** counts among the conversations before and after it, also when only a "thank you" came after.
- **Of one table, the first 2,000 conversations are looked at, and of one .zip about 20 million characters of text.** A report takes 60 conversations.
- **A saved email (.eml) is one conversation.** An exchange of several saved mails is several conversations of the same customer. A mail that has only a web-page version, and Outlook's .msg, are not read. Whether you sent a mail yourself is guessed from the addresses in the files added together, and from the name.
- **A left-out line is left out by hand.** Nothing finds bank or health words for you.
- **Two names for one customer are only asked about** when one holds the initial of the other's surname and the first names begin alike ("GazP", "Gareth Pollinger"). Other nicknames are not noticed.
- **A person who is only talked about is not always found.** A review or a complaint that names one of your people counts for that person. In a call that another of yours took, it does only when the complaint is about how someone was treated, or says "he" or "she".
- **One customer under two spellings** is joined only for an initial and a surname ("G. Pollinger" and "Gareth Pollinger"). A nickname stays a second customer until you correct the name on the file's row.
- **A promise that one person makes can still count for the business** when other people take the complaints about it.
- **The table that a Zendesk view saves cannot be used:** it holds no messages. Its full JSON export can, when an admin and Zendesk Support switch it on.
- **No help desk file from a real account has been read yet.** The readers follow the field names the makers publish, and the files in `fixtures/desk` are invented. Zendesk and Gorgias do not publish every name in their files: a real file may need a change.
- **Zendesk's export may not name people.** Without names, a message of a second colleague is left out (the file does not say who wrote), and customers show as "Customer" with a code.
- **A table that marks internal notes under a heading of its own is read whole.** Public, Private, Internal, Visibility and Type are known. The page says when it finds none; "Look and correct" shows every line that will be sent.
- **With a table of one row for each ticket only the first message is read,** and it is taken as the customer's own words unless a source or channel column says phone, outbound or agent.
- **A signature without a closing or a "--" line stays** in the message.
- **A small team can hide a real problem.** When one person stands behind three quarters of a problem's conversations, the report treats it as that person's, also when the cause is the business.
- **An owner with one employee sees no more than before.** Showing the owner's own points would say, by what stays closed, what is the employee's.
- **"Your own" conversations are the ones you answered first.** A colleague may have written later in one of them; what that colleague said is not shown with your points, but the customer's words from it are.
- **The tick "I'm the owner" is believed.** Somebody who ticks it on another person's name sees that person's points, when two other people had enough conversations each.
- **A colleague who is missing in your team list counts as a customer.** The row of each file shows who is on which side.
- **A call with clock times but no seconds is taken for a chat,** so a shorter one is accepted.
- **Two answers that contradict each other** stand on one card, but code says "Our answers differ" only when one of them was a good one.
- **"First heard on" needs 20 earlier conversations** without the problem.
- **About 3 full reports a day for each server,** because of the cap of 200 AI calls a day (`AI_DAILY_CALL_CAP`). The count is in the server's memory.
- **An hour of stereo sound needs a lot of memory:** over 4 GB for a moment in Chromium, under 1 GB in WebKit, measured on a Mac. Phones were not tried.
- **A recording with two customers:** 74.8% of the words were given to the right side in the one that was tried, 99.6% or more in the other seven.
- **A transcript of a recording is not saved until you use it.** The browser asks before the page is closed.
- **The report is kept in one browser.** Another one has it only after you save a copy there and open it. Two copies are never put together: the one you open takes the place of the other.
- **Two tabs, and no room left in the browser:** what one tab could not save is lost as soon as the other one saves or deletes.
- **A copy is not locked.** Whoever has the file can read it. When it is opened, every quote is looked up in the conversation that the file holds. Somebody who changes a conversation and its quote alike is not noticed.

## Known limits of the first version

- The ranking can differ from a person's: on the invented calls the model's top three themes were not the key's, because it rated two of the price-rise findings "major" where the key says "blocker", so that theme came fourth, not second ([why](day0/RANKING-GAP.md)).
- The kind and severity of a finding are the model's judgement; on the invented calls they matched the key in 26 of 31 and 24 of 26 cases (live check, 2026-12-09).
- A quote that is really in the call can still not support the sentence it sits under; code cannot tell, so each quote is shown for you to judge.
- Code removes email addresses and phone numbers, not names; read the lines before you send them.
- Live mode's daily limit on runs is kept in the server's memory, so a restart resets it; the credit limit on the OpenRouter key and the spend limit on the Anthropic key are the real ceilings.
- A recording's words and speakers are a model's guess; you are asked to check the speakers, not the words. Both transcription models have been run on computer voices only ([results](day0/PQ-29-AUDIO.md)), never on a real recording.
- A recording's sound cannot have names, emails or phone numbers taken out before it is sent.
- A long recording is transcribed in pieces of about two minutes, cut at the quietest moment near each end.
- A spec draft goes to Anthropic, which is not zero data retention: what it keeps, and for how long, is on the privacy page. The live path to Claude has met the real service once, in a smoke test of one draft, run on the owner's computer and not on the deployed site.
- One browser test, that a click on a theme must not move the page, failed once in its first run on 2026-12-09 and 7 of 35 of its repeats, with the page jumping to the bottom; it passed in the full run after that. The cause is not found. The test and the page are from PQ-15.
- Results are kept in one browser: another browser or device does not have them.
- Every figure of the first version comes from invented calls, one model and two routes. It does not show how the product does on your calls.

## Not built yet

- Filters by company size and role
- Uploading .vtt or .srt files in "Add calls" (their text can be pasted; the business report takes the files)
- A PDF of the brief (Markdown only)
- Refusing calls in languages other than English
- A feedback email link
- AI judges for summaries, kinds and severity

