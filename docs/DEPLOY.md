# Putting Pinquote online on Vercel (Hobby plan)

Do the steps in order, one at a time. This file names the settings. Their secret values never go in a file, a message or the repository.

**The site is online already.** To put the business report online, only the next part is needed. The stages below say how the site was set up.

There are two stages. **Stage 1** puts the site and the demo online with live mode off. You can do it now. **Stage 2** switches live mode on. It waits for the live check to pass: see step 11.

Vercel's and OpenRouter's screens and limits could not be checked while this was written. If a screen differs from a step, follow the screen and tell the reviewer.

## The day the business report goes live (branch `week-1228`)

About 20 minutes. Until step 3 nothing changes for visitors. Vercel's screens could not be looked at while this was written.

**The settings the live site needs** (Vercel, **Settings**, **Environment Variables**, Production; names only, never write a value here):

| Name | For the business report |
|---|---|
| `ANTHROPIC_API_KEY` | Reads the conversations and groups the problems. **Without it no report can be made** |
| `OPENROUTER_API_KEY` | Only for recordings, and for "Add calls" |
| `ACCESS_CODE` | As before |
| `LIVE_MODE` | As before: the word `on` |
| `AI_DAILY_CALL_CAP` | New to decide. One report of 60 conversations takes 61 requests, more when an answer has to be asked again. The 200 of today are about 3 full reports a day |
| `LIVE_DAILY_CAP` | As before. Here one run is one report |
| `AI_PROVIDER`, `OPEN_TRY`, `OPEN_TRY_DAILY_USD`, `SPEC_ZDR` | Leave them out |

**The order:**

1. In Vercel, under **Deployments**, write down which deployment is live now. That is the one to go back to.
2. At console.anthropic.com, check that the key has a monthly limit you can live with.
3. The reviewer opens the pull request of `week-1228` on GitHub and merges it. Its checks must be green first. Vercel then puts `main` online by itself.
4. Set `AI_DAILY_CALL_CAP` if you decided on another number, and redeploy.

**Five things to click afterwards,** on a phone too:

1. The home page, then **See the example report**. The first sentence names 5 customers. Then `/example/shop`.
2. In the example: **Show in the conversation** on the first quote. The line is marked.
3. `/demo`, then `/add`. Both addresses stand in your CV.
4. `/report`: add three invented conversations from `fixtures/day0/`, type the code, and make the report. It costs less than one cent. This is the only step that uses AI.
5. On that report: **Save a copy**, then **Delete everything**, then **Open a copy**.

**Back in one step:** Vercel, **Deployments**, the one from step 1, **Instant Rollback**. The settings stay as they are. Reports in people's browsers stay too, but the first version has no page for them.

Afterwards, once a week: `docs/OPERATE.md`.

## Stage 1: the site and the demo

1. Check that the open pull requests are merged into `main`, oldest first (PQ-09, then PQ-10, then PQ-11).
2. Sign in at vercel.com with your GitHub account, on the **Hobby** plan. Hobby is for personal, non-commercial use: move to a paid plan before Pinquote is sold or used for a business.
3. Choose **Add New**, then **Project**, and import `kashyap1551/pinquote`.
4. Keep what Vercel fills in (Next.js and its own build command). Add **no** settings.
5. Press **Deploy**.
6. In the project's settings, check that the Node.js version is **24.x**, and that **Fluid Compute** is on (a live run may take up to 300 seconds). Leave Analytics and Speed Insights **off**: the privacy page does not describe them.
7. Do the checks under "What to check, with live mode off".
8. Give the reviewer the site's address, so that the README can link to it.

## Stage 2: live mode

### The key

9. At openrouter.ai, make a **new key for Pinquote only**.
10. Give that key a **credit limit**. This is the real ceiling on what live mode can cost.

### The live check, before live mode is switched on

11. Run it on your computer. It reads the 12 invented calls and the 4 of set B through OpenRouter, as live mode does, asks one question, and prints PASS or FAIL against Day 0's bars.
    - In the file `.env.local` in the project folder, add a line that starts `OPENROUTER_API_KEY=`, with the key from step 9 after it. Type it yourself. This file stays on your computer.
    - In Terminal, in the project folder, run:

      ```
      PINQUOTE_LIVE_GO=yes npm run live-check -- --publish
      ```

    - It takes a few minutes. Before it sends anything it prints the most it could cost, about $0.19, and it stops if that is over $0.50. The real cost, which OpenRouter reports, should be far less.
    - Read the answer under "Ask your customers" against its quotes. Then tell the reviewer, who reads `docs/day0/LIVE-CHECK-RESULTS.md`.
    - If it says FAIL, do not set `LIVE_MODE`.

### The settings

In Vercel: the project, **Settings**, **Environment Variables**.

| Name | What it is | Put it in |
|---|---|---|
| `OPENROUTER_API_KEY` | Pinquote's own key from step 9 | Production |
| `ACCESS_CODE` | the code a visitor types before anything is sent | Production **and** Preview, the same code |
| `LIVE_DAILY_CAP` | how many runs a day, and (counted apart) how many questions a day. 20 if you leave it out; 0 stops both | Production |
| `OPEN_TRY` | leave it out. With the word `on`, visitors without a code may have 3 conversations read. Not before the counts are in a shared store, the privacy words are changed and `AI_DAILY_CALL_CAP` is raised, because these visitors can use up to 240 of its AI calls (`docs/rounds/PQ-64-report.md`) | none |
| `OPEN_TRY_DAILY_USD` | the most those visitors may cost in a day, in US dollars. 0.5 if you leave it out | none |
| `LIVE_MODE` | the switch. Live mode runs only when it is the word `on` | Production, added last |

`GROQ_API_KEY` is only for your own computer (the Day 0 check, and the comparison of PQ-29): do not add it to Vercel.

12. Add `OPENROUTER_API_KEY`. Mark it **Sensitive**.
13. On your computer, in Terminal, run this. It makes a code and copies it without showing it:

    ```
    openssl rand -hex 16 | pbcopy
    ```

14. Add `ACCESS_CODE`, paste the code, tick **Production** and **Preview**, and mark it **Sensitive**.
15. Paste the same code into your password manager. You cannot read it back from Vercel.
16. Add `LIVE_DAILY_CAP` if you want a number other than 20.
17. Only after step 11 has passed: add `LIVE_MODE` with the word `on`.
18. **Redeploy** (Deployments, the latest one, Redeploy). A changed setting does nothing until then.
19. Do the checks under "What to check, with live mode on".

### To stop live mode

- **At once:** disable the key at openrouter.ai, and the key at console.anthropic.com.
- Then remove `LIVE_MODE` in Vercel and redeploy.

The daily cap is counted in the server's memory. Online it can start again from zero, or be counted by more than one server, so rely on the key's credit limit, not on the cap.

## Claude for the spec draft (PQ-28)

One step of live mode, "Draft the spec", asks Claude Haiku 5.5 through Anthropic's API. Every other step stays on OpenRouter. Which model answers which step is one table, `STEPS` in `src/lib/ai/models.ts`. The privacy page says what Anthropic keeps: it is not zero data retention.

| Name | What it is |
|---|---|
| `ANTHROPIC_API_KEY` | Pinquote's own key from console.anthropic.com, with a spend limit. Without it "Draft the spec" answers "Live mode is not set up on this server." and sends nothing; the other steps work |
| `AI_PROVIDER` | The kill switch. **Leave it out.** Set to anything (say `openrouter`), every step is back on OpenRouter |
| `AI_DAILY_CALL_CAP` | How many requests to Claude in a day. 200 if you leave it out; 0 stops them all |

The spec draft's daily cap is 20 drafts (`LIVE_DAILY_CAP`, counted apart from runs and questions). A draft is one request, or two if the first answer could not be used.

To switch the spec step on:

1. At console.anthropic.com, make a new key for Pinquote only, with a spend limit.
2. In Vercel, add `ANTHROPIC_API_KEY`, mark it **Sensitive**, Production.
3. Redeploy.

To stop it at once, disable the key at console.anthropic.com. To put the step back on OpenRouter, add `AI_PROVIDER` with the word `openrouter` and redeploy.

### The smoke test (PQ-28, Phase B), on your computer

One invented call, one spec draft and one question, through the same code as the live site: at most 5 requests and $0.10. `.env.local` needs both `OPENROUTER_API_KEY` and `ANTHROPIC_API_KEY`.

```
PINQUOTE_LIVE_GO=yes npm run eval -- --smoke
```

### The rematch (PQ-27, Phase B), on your computer

It compares the current model with Claude Haiku 5.5 and Sonnet 5.5 on the 12 invented calls. At most about $0.81; it stops before it could pass $2.

1. In the file `.env.local` in the project folder, add a line that starts `ANTHROPIC_API_KEY=`, with your key after it. `OPENROUTER_API_KEY` is already there from the live check. Type them yourself.
2. In Terminal, in the project folder, run:

   ```
   PINQUOTE_LIVE_GO=yes npm run eval
   ```

3. It usually finishes within an hour. You can stop it and run it again: nothing is paid for twice.
4. Read `private/pq-27/specs-to-rate.md` and decide for each of the three drafts: useful or not. Only then open `which-model.json` beside it.

## What to check, with live mode off

On a computer **and** on a phone:

- [ ] The home page opens, in the light and the dark setting of the device, and nothing scrolls sideways.
- [ ] "Try the demo" opens the themes. Choosing a plan changes the counts.
- [ ] "Show in the call" opens the call with the quote marked.
- [ ] An example question under "Ask your customers" answers with quotes.
- [ ] "This is wrong" marks a finding; "Export the feedback" saves a file; "Delete the feedback" removes the mark.
- [ ] The privacy page opens.
- [ ] An address that does not exist (add `/nothing` to the site's address) shows "Page not found".
- [ ] "Add calls": type a customer name, paste one of the invented calls from `fixtures/day0/`, pick which speaker is the customer, tick the consent box, type anything as the access code and press "Find the themes". It says "Live mode is switched off."

## What to check, with live mode on

Use invented calls only (`fixtures/day0/`). On a computer **and** on a phone:

- [ ] A wrong code says "The access code is missing or wrong." and nothing else happens.
- [ ] The right code with two invented calls gives themes.
- [ ] "Show in the call" finds each quote you try in its call.
- [ ] A question under "Ask your customers" answers only with sentences that their quotes bear out. A question about something no call mentions says "Not in your calls."
- [ ] "Draft the spec" on one theme gives a draft with quotes under its claims.
- [ ] "Delete everything" returns to the empty form, and the results are gone after a reload.
- [ ] At openrouter.ai, and for the spec draft at console.anthropic.com, the key's activity shows these requests and the cost you expect.

## Call recordings (PQ-29)

A recording is written down, and its speakers marked, by Mistral's Voxtral Small through OpenRouter. **No new setting:** it uses the `OPENROUTER_API_KEY` that live mode already has.

- At openrouter.ai, in the account's privacy settings, **All other models** must stay **ZDR only** (checked 2026-12-13): the privacy page says so. Without it, a request that asks for zero data retention may still go to a provider that keeps data to prevent abuse. A copy of your own needs the same setting.
- **Cost.** About $0.37 for an hour of audio (Phase B). A day allows 15 minutes of audio for each run of `LIVE_DAILY_CAP`: at 20, 300 minutes, about $1.84, counted by each server apart. The key's credit limit is the real ceiling.

**The fallback**, Groq's Whisper with Claude Haiku marking the speakers, is built and not in use. It is not zero data retention, and nothing switches to it on its own. To use it: change `TRANSCRIBER` in `src/lib/ai/models.ts`, change the privacy page and the upload card to match, add `GROQ_API_KEY` in Vercel (`ANTHROPIC_API_KEY` is there for the spec draft), and redeploy.

### The comparison (PQ-29, Phase B), on your computer

`.env.local` needs `GROQ_API_KEY`, `ANTHROPIC_API_KEY` and `OPENROUTER_API_KEY`.

```
npm run recordings                             # makes the 3 test recordings with macOS "say"; sends nothing
PINQUOTE_LIVE_GO=yes npm run eval -- --audio   # both candidates on them; at most $0.30
```

It prints word accuracy, speakers right, seconds and cost for each, and writes `docs/day0/PQ-29-AUDIO.md`.
