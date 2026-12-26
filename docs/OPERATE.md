# Watching Pinquote while it runs

One page for whoever runs the site. It is for the live site after the merge. Nothing here has been used on the live site yet.

## What the server writes down

For each step that asks an AI, one line, in Vercel under **Logs**:

`ai step=moments-c12 prompt=199999f37e88 model=claude-haiku-5-5 tokens=2100+350=2450 seconds=6.1 cost=$0.0004 requests=1 outcome=ok`

| Part | What it says |
|---|---|
| `step` | `moments-…`: one conversation is read. `problems`: the problems are put together. The number is only the place in the visitor's list |
| `prompt` | Which instructions the AI had. After a change of the instructions this changes too |
| `model`, `tokens`, `seconds`, `cost` | Who answered, how much text, how long, how much money. The seconds hold the waiting for a free place too |
| `requests` | 2: the first answer could not be used, and it was asked again |
| `outcome` | `ok`, or why it failed: `invalid_answer`, `capacity` (Anthropic is busy), `cap` (our own limit of requests), `refused` (the AI declined, or the text was too long), `unavailable` (no answer came) |

After each conversation that was read, one more: `business step=moments kept=3 dropped=1`. That is how many quotes code found in the conversation, and how many it threw away. And when a limit of the day is reached: `business step=moments outcome=refused kind=daily_cap`.

After each failure: `live outcome=failed kind=…`. **`kind=unexpected` is a fault in our own code.** If Vercel itself stops a request that takes too long, none of our lines is written: look for Vercel's own error there.

**Never in a line:** a word of a conversation, a name, the description, the access code or a key. A test holds that.

## Once a week, ten minutes

Search the logs for `ai step=`, `business step=` and `live outcome=failed`. How far back you can look depends on your Vercel plan. On a small plan, look more often.

| Look at | Act when | Then |
|---|---|---|
| Money: the spend at console.anthropic.com, and at openrouter.ai for recordings and "Add calls" | More than half of the month's limit is used before the 15th | Find the day in the logs. Lower `AI_DAILY_CALL_CAP` (Anthropic) or `LIVE_DAILY_CAP` (all), redeploy |
| Failed requests: `outcome` isn't `ok` | More than 5 in 100 | Look at Anthropic's status page. If it goes on, switch the paid part off |
| Quotes thrown away: `dropped` against `kept` | More than 10 in 100 | The model or the instructions changed. Compare `prompt` and `model` with last week. Do the test again before anything else |
| `kind=unexpected` | Once | Write down the time and the step, and have the code looked at |
| `seconds` for one conversation | Often more than 60 | People will leave. Look at Anthropic's status page |
| `kind=daily_cap`, or `outcome=cap` | On two days in a week | Somebody was sent away. Decide if the limit may go up |

These lines are first guesses. No real week stands behind them. Write down what you see in the first month, then set them again.

## Switch the paid part off, in one step

**Disable both keys:** the one at console.anthropic.com (the business report and the spec draft) and the one at openrouter.ai (recordings, "Add calls" and its questions). That works at once, and nothing needs to be deployed. The example, the demo and the reports in people's browsers keep working. Somebody who starts a report reads that the conversations could not be read.

Afterwards, calmly: remove `LIVE_MODE` in Vercel and redeploy. Then the page says "Live mode is switched off." when somebody presses the button.

## Back to the version before, in one step

In Vercel, open **Deployments**, find the last one that worked, and choose **Instant Rollback** (or **Promote**). The code goes back. Reports stay in people's browsers. A report that a newer version saved may not open in an older one: the page then says so and offers to delete it. Nobody can be told beforehand: we don't know who they are. That is why the page itself says "Save a copy".

## Numbers of the AI, and numbers of people

They are two things, and stay apart.

- **The AI:** everything above. It says if the machine works. It does not say if anybody is helped.
- **People:** we measure **nothing**. We don't know how many visit or if they come back. Lines with `step=problems` and `outcome=ok` count finished reports, but not how many people made them.

**Why not:** conversations stay in the visitor's browser, and no tool for counting visitors is switched on. Counting them would need new words on the privacy page, and often a question to the visitor. What matters most now can't be counted anyway: is a problem true, and does an owner change something? For that, three owners are asked (the test is planned, not done).

**Not seen by anybody:** a wrong report. "This is wrong" stays in the visitor's browser. It reaches us only when they send us the file they downloaded.
