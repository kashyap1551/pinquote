# Putting Pinquote online on Vercel (Hobby plan)

Do the steps in order, one at a time. This file names the settings. Their secret values never go in a file, a message or the repository.

There are two stages. **Stage 1** puts the site and the demo online with live mode off. You can do it now. **Stage 2** switches live mode on. It waits for the live check to pass: see step 11.

Vercel's and OpenRouter's screens and limits could not be checked while this was written. If a screen differs from a step, follow the screen and tell the reviewer.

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
| `LIVE_MODE` | the switch. Live mode runs only when it is the word `on` | Production, added last |

`GROQ_API_KEY` is only for the Day 0 check on your own computer: do not add it to Vercel.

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

- **At once:** disable the key at openrouter.ai.
- Then remove `LIVE_MODE` in Vercel and redeploy.

The daily cap is counted in the server's memory. Online it can start again from zero, or be counted by more than one server, so rely on the key's credit limit, not on the cap.

## Claude as the AI (PQ-27): not for the live site yet

The code can send each AI step to Claude instead of OpenRouter. **Do not set this on the live site yet.** The privacy page and the consent sentence promise OpenRouter with zero data retention, and Claude would make them false. First, both of these:

1. Zero data retention arranged for your Anthropic key. It needs a sales agreement with Anthropic.
2. New wording for the privacy page, the consent sentence and the two notes on the screen, approved by you and merged.

Live mode never uses Anthropic's Batch API, which keeps what it is sent. Only the rematch on the invented calls does.

| Name | What it is |
|---|---|
| `AI_PROVIDER` | `openrouter` (the same as leaving it out) or `anthropic`. Any other word switches live mode off |
| `ANTHROPIC_API_KEY` | Pinquote's own key from console.anthropic.com, with a spend limit. Needed only when `AI_PROVIDER` is `anthropic`; without it live mode answers "Live mode is not set up on this server." |
| `AI_DAILY_CALL_CAP` | how many requests to Claude in a day. 200 if you leave it out; 0 stops them all. A run of 12 calls takes 13 |

Which model reads which step is set in one file, `src/lib/ai/models.ts` (`CLAUDE_STEPS`).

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
- [ ] "Delete everything" returns to the empty form, and the results are gone after a reload.
- [ ] At openrouter.ai, the key's activity shows these requests and the cost you expect.
