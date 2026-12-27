# How Pinquote works

The longer version of the README's "How it works": the steps, the demo, what happens to your calls, and live mode. For how it was tested, see [EVALUATION.md](EVALUATION.md); for what it does not do, [LIMITS.md](LIMITS.md).

## The business report

For the owner or team lead of a small company. The pages are `/example` (an invented company, finished, no code needed) and `/report` (your own).

1. **You describe your business once.** What you sell, what you promise and the facts your team should know. Below it you list who talks to your customers. The list tells your side from the customer's, and it stays in the browser.
2. **You add up to 60 conversations.** Text in the usual layouts of meeting programs, .vtt and .srt subtitles, a WhatsApp chat as the phone saves it, a saved email (.eml), email threads copied into a text file, a table of messages or of reviews (.csv), a help desk's ticket file (.json) from Zendesk, Freshdesk, Intercom, HubSpot or Gorgias, or recordings. Of a help desk's file an internal note is never taken, and neither is an automatic message, nor a message whose writer or whose being public the file does not say; the page says how many of each. HTML becomes words, and quoted earlier emails and signatures are cut. Of a saved email the older mails it quotes are left out and attachments are named, not read; a mail you sent is refused, when that can be told. Of a table too long for the list the newest are kept. A short call, a short exchange or a message nobody answered can be read as it is, if you say so. A chat that was silent for 14 days is divided there, and you can undo that. When a day can be read in two ways, the page asks. Code reads the speakers, the date, the customer and the result from the file and its name, and takes a conversation for customer service when your person in it works there. A chat that you save again a month later is noticed: its new messages go to the conversation that is there, and when it isn't clear the page asks. Every one of these can be corrected. When it is not clear who is on your side, the page asks, and a name you tick is ticked in the other conversations that had no side yet.
3. **Code cleans the text.** Email addresses, phone numbers and the list of your team are taken out. You can read exactly what will be sent.
4. **An AI model reads one conversation at a time** (Claude Haiku 5.5). It lists moments: a problem, an unmet need, an open question, a promise, a weak answer, poor handling, or a good answer. Each comes with an exact quote and its lines. A request that fails loses one conversation, not the run.
5. **Code checks every quote.** One that isn't in the lines it names, or is on the wrong side, is dropped and counted.
6. **The AI groups the moments into problems** and says where each fix belongs: the offer, a promise, a missing answer, or how people are handled. It sees your description and one-sentence summaries, with the kind, the side and the type of each. It does not see the conversations again.
7. **Code counts and holds the rules:**
   - A customer whose last decided sales call was won is not lost, whatever came before.
   - "G. Pollinger" is the customer "Gareth Pollinger" when no other customer could be.
   - A firm's own chat name is nobody's. A complaint about how one of your people treated somebody counts for that person, also when another wrote the reply or nobody did.
   - A main problem needs at least two customers. The rest goes to "Mentioned once", or, when it came up in three conversations or more with the same person of yours, to the closed line below.
   - What was seen with only, or almost only, one of your people goes to a closed line, without a name. When one person had all the conversations of a kind, the page says that the two can't be told apart.
   - If you tick "This is me, I'm the owner" on your team list, what was seen with you is shown openly instead, from your own conversations, in words that say "you", and a download or a copy warns that it shows your own mistakes. With colleagues this happens only when what stays closed could not be traced to one of them; else it stays closed and the page says why.
   - It says "came up in 4 lost sales calls", never "was the reason for". With fewer than five sales calls it says that there are too few. Where some calls got a clear, true answer and others didn't, it shows how both kinds ended, and never that the answer was the reason.
   - At most five main problems are shown first.
   - The report says which months it covers, what was left out and, under ten conversations, that it is a first look.
8. **The answer guide** shows, for each question, what was asked, what was said and a clear, true answer, with how that conversation ended. It never writes a new promise, price or fact.
9. **The follow-up** counts the customers before and after the date of a fix. "Not raised since" needs at least five conversations after it.

A conversation is read again only when something that was sent has changed: its kind, its result, who is on your side, or your description. A new name in your team list changes the description too, when it stands in it. Undo the change, and what was read counts again.

Everything is kept in your browser. "Save a copy" puts all of it into one file, and "Open a copy" reads that file on another device. Every quote in it is looked up again. "This is wrong" marks and fixes are in the file you download.

A hexagon is a step the AI does. Every other step is done by code or by you.

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 520, "rankSpacing": 26, "nodeSpacing": 24}}}%%
flowchart TD
    accTitle: How Pinquote turns conversations into a business report
    accDescr: Files are read by code in the browser. An AI model reads one conversation at a time. Code checks every quote. The AI groups what it found. Code counts and ranks.
    you["You: describe your business once, add up to 60 conversations"]
    read["Code, in your browser: finds the speakers, the date, the customer and the result,<br/>and asks you when it is not sure"]
    clean["Code: takes out email addresses, phone numbers and your team's list"]
    ai{{"AI: Claude Haiku 5.5 reads one conversation at a time<br/>and lists moments, each with an exact quote"}}
    check["Code: finds each quote in the lines it names, on the right side, or drops it"]
    group{{"AI: puts the moments together into problems<br/>and says where each fix belongs"}}
    count["Code: counts customers, won and lost calls and people,<br/>and holds the rules on what may be shown"]
    out(["Business report, answer guide and follow-up"])
    you --> read --> clean --> ai --> check --> group --> count --> out
```

## What the first version does, for product managers

1. You add up to 12 calls as text (pasted, or .txt files; WebVTT and SRT text work too), one customer for each. Or you upload a recording (mp3, m4a, wav, webm, mp4 or mov, at most 800 MB and 60 minutes), tick that you have permission, and check who the transcript says spoke; then it is a call like any other.
2. Code refuses what is not a conversation, numbers the lines, removes email addresses and phone numbers, and shows you what will be sent.
3. An AI model lists what the customer raised, with a quote, its lines, a kind and a severity. A second request groups the findings into themes.
4. Code checks every quote, counts the customers behind each theme and ranks the themes: different customers × average severity.
5. You can read each quote in its call, ask a question, mark a finding as wrong, and download the brief as Markdown.


## The demo

`/demo` shows 12 invented calls with customers of an invented invoicing product. It calls no AI and sends nothing. Everything opens in place: choose a theme and its quotes appear beside it, and "See all" opens every finding of the theme in a panel. Its findings and theme names are a model's saved answers from an earlier test run (Day 0, run 2), made with an older version of the instructions than the latest results below; code checks the quotes when the page is built and does the counting, again each time you filter. Its three example questions have answers written by hand.

![The demo with every finding of a theme open in a panel, each with its quote and the line it came from](pictures/demo-findings-light.jpg)

![A quote opened in its call, with the line it came from marked](pictures/quote-in-call-light.jpg)

![The demo in dark colours on a computer, showing the quotes for a theme](pictures/demo-theme-dark.jpg)

On a phone the page is one column, and a theme's quotes fill the screen with a button back to the themes; light and dark colours both work.

![The demo on a phone in light colours: a theme's quotes filling the screen, with a button back to the themes](pictures/phone-theme-light.jpg)

![The demo on a phone in dark colours: a theme's quotes filling the screen, with a button back to the themes](pictures/phone-theme-dark.jpg)

![The home page on a computer: the headline, two buttons, and a card of the example with its first problem and one verified quote](pictures/home-desktop.jpg)

![The home page on a phone](pictures/home-phone.jpg)


## Privacy

- Your calls, names, results and marks are kept in your browser. There are no accounts and no database.
- Code removes email addresses and phone numbers before anything is sent. It can miss some, such as a short local number, a number written with “/”, or one spelled out in words. Names are sent as written, so read the lines first.
- Live mode sends the lines through this site's server and OpenRouter, asking only for providers with zero data retention that do not collect data. A question you ask goes the same way, with your quotes. The server saves and logs nothing of a call.
- A recording goes through OpenRouter to Mistral's Voxtral Small, asking for zero data retention, which writes it down and marks who spoke. The site saves no recording.
- A business report goes to Anthropic (Claude Haiku 5.5), which is not zero data retention: your description without the list of your team, and the lines of each conversation. Names inside the lines are sent as written.
- A spec draft is another exception: the theme's name and its checked quotes go to Anthropic (Claude Haiku 5.5), which is not zero data retention. The [README](../README.md#your-data) says what Anthropic keeps.

The site's privacy page says this in full.

## Live mode

Live mode reads your own calls. It is on at https://pinquote.vercel.app (checked 2026-12-09: a request with no code is refused, so it is on), behind an access code that the owner gives out; this page names no way to ask for one. Read the [privacy page](https://pinquote.vercel.app/privacy) before you send anything.

To run your own copy, live mode needs an OpenRouter key of its own with a credit limit, an Anthropic key with a spend limit for the business report and the spec draft, an access code of 16 characters or more, and the switch turned on. The steps are in [docs/DEPLOY.md](DEPLOY.md).

## The first version, drawn

- You add up to 12 calls, one customer for each, as text or as a recording that is transcribed and that you check for who spoke. Code takes out email addresses and phone numbers and shows you what will be sent.
- An AI model lists what each customer raised, with their exact words and the line they said it on.
- Code checks every quote against its call (a quote it cannot find is never shown), then counts how many different customers raised each theme and ranks the themes.
- You can filter by plan or country, open any quote in its call, ask a question that is answered only from the quotes, and download a one-page brief.
- The demo does all of this on 12 invented calls and calls no AI. The demo needs no code. Finding themes in your own calls needs an access code.

With your own calls, this is the path. A hexagon is a step an AI model does; every other step is done by code or by you.

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 520, "rankSpacing": 26, "nodeSpacing": 24}}}%%
flowchart TD
    accTitle: How Pinquote turns calls into themes, revenue at stake and a spec draft
    accDescr: Text or a recording becomes checked lines. AI models list and group what customers raised. Code checks every quote, counts and ranks. Revenue at stake and a spec draft follow from the themes.
    text["You: paste a call's text or add a .txt file"]
    rec["You: upload a recording"]
    file["Code: checks its type, size and length"]
    hear{{"AI: Voxtral Small writes it down and marks who spoke.<br/>The sound is sent as it is"}}
    who["Code: cuts it into sentences.<br/>You: check who spoke"]
    gate["Code: refuses what is not a conversation, numbers the lines"]
    redact["Code: takes out email addresses and phone numbers,<br/>then shows you what will be sent"]
    extract{{"AI: gpt-oss-120b lists what each customer raised,<br/>with the quote, its lines, a kind and a severity"}}
    check["Code: finds each quote in the customer's own lines, or drops it"]
    clean["Code: rewrites he and she in the summaries,<br/>takes out addresses and numbers again"]
    group{{"AI: gpt-oss-120b groups the findings into themes"}}
    once["Code: keeps each finding in one theme at most"]
    rank["Code: checks the quotes again in your browser, counts different<br/>customers, ranks themes by customers × average severity"]
    themes(["Themes, ranked"])
    table["You: each customer's yearly value, and an effort"]
    money["Code: adds up each customer once, works out a RICE score"]
    revenue(["Revenue at stake"])
    fit["Code: leaves out praise and any quote that talks to an AI"]
    draft{{"AI: Claude Haiku 5.5 drafts from the theme's name and its quotes"}}
    claims["Code: drops a claim that cites no quote, is more than one sentence,<br/>has a quotation or a number its quotes do not, or says how many customers"]
    spec(["Spec draft"])

    text --> gate
    rec --> file --> hear --> who --> gate
    gate --> redact --> extract --> check --> clean --> group --> once --> rank --> themes
    themes & table --> money --> revenue
    themes --> fit --> draft --> claims --> spec
```
