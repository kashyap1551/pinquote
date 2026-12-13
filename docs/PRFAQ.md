# Pinquote — PR/FAQ

Written by the reviewer with the owner, 2026-12-08. Working backwards: this is the press release we want to be true at launch.

## Press release

**Pinquote turns customer calls into a roadmap you can defend, with the customer's own words behind every line.**

Product managers at small software companies talk to customers every week, then lose most of it. The transcripts sit in a folder; the roadmap meeting runs on memory, and the loudest or latest customer wins. When someone asks "how many customers said that?", nobody knows.

Pinquote reads your call transcripts and pulls out every pain point, request, risk of leaving and piece of praise, each with the customer's exact words and the line they said it on. Code checks that every quote really is in the transcript; a quote it cannot find is never shown. Pinquote groups what it found into themes and ranks them by how many different customers raised each one and how badly it hurts them, counted by code, not guessed. Filter by plan, company size or country, ask a question ("what do agencies on the Free plan struggle with?") and get an answer built only from quotes. Export a one-page opportunity brief for your roadmap meeting.

"I used to quote the customer I remembered," says a product manager in the demo. "Now I quote all eleven who said it."

Pinquote works for any product and any country. Try the demo with invented calls; with an access code, paste your own.

## Next: from themes to a spec (PQ-27, DRAFT until the owner approves it)

Pick a theme and Pinquote drafts a one-page spec: the problem, who asked, user stories, a success metric, risks and open questions. Every claim stands on a customer's quote that code has found in its call, and a claim without one is left out. Paste in what each customer pays you in a year and Pinquote shows the revenue behind each theme and fills in a RICE score; you give the effort. The AI reads and writes. Code counts, adds up and decides what is shown. The draft is a starting point for your own spec, never a decision.

## Next: from a recording to a transcript (PQ-29, DRAFT until the owner approves it)

No transcript? Upload the call's recording. Tick that you have permission, and Pinquote writes the words down and marks who was asking and who was the customer. You check the speakers and fix any that are wrong, and from there it is the same product: your calls, the same quote check, the same counts. Pinquote does not keep the recording. The AI services that hear it, and what each may keep, are named on the privacy page.

## FAQ (customer)

**What do I put in?** Transcripts as text: pasted, or a .txt, .vtt or .srt export from Zoom, Google Meet, Otter or similar. For each call, a customer name and optional tags (plan, company size, country, role).

**What do I get?** Findings with quotes and line numbers; themes ranked by distinct customers and severity; a question box that answers only from quotes; a one-page brief to export.

**Can it make things up?** It can try; code stops it. Every quote is matched against the transcript before it is shown, and every count is computed by code. Pinquote also says when a question cannot be answered from the calls.

**What about my customers' privacy?** Emails and phone numbers are removed before anything goes to the AI. Transcripts stay in your browser; our server keeps nothing. Live mode uses an AI service that keeps no data (the privacy page names it).

**What does it cost?** The demo is free. Real use is by access code while Pinquote is a portfolio product.

## FAQ (internal)

**Riskiest assumption:** that a model finds the right findings with exact quotes and correct lines, and does not credit the interviewer's words to the customer. Day 0 tests exactly this on invented calls with a key written before any answer is seen.

**Why us:** the verification pattern is proven in Rival Radar (every quote found in its source) and Career Co-pilot (line-cited evidence, code decides what it can).

**What is out of scope:** recording calls, integrations with Gong or Zoom, team accounts, a database. Transcribing an uploaded recording was out of scope until PQ-29 (2026-12-13).
