# How Pinquote works

The longer version of the README's "How it works": the steps, the demo, what happens to your calls, and live mode. For how it was tested, see [EVALUATION.md](EVALUATION.md); for what it does not do, [LIMITS.md](LIMITS.md).

## What it does

1. You add up to 12 calls as text (pasted, or .txt files; WebVTT and SRT text work too), one customer for each. Or you upload a recording (mp3, m4a, wav or webm, at most 25 MB and 60 minutes), tick that you have permission, and check who the transcript says spoke; then it is a call like any other.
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

![The home page on a computer in dark colours, with the top theme card and one verified quote](pictures/home-desktop.jpg)

![The home page on a phone](pictures/home-phone.jpg)


## Privacy

- Your calls, names, results and marks are kept in your browser. There are no accounts and no database.
- Code removes email addresses and phone numbers before anything is sent. It can miss some, such as a short local number, a number written with “/”, or one spelled out in words. Names are sent as written, so read the lines first.
- Live mode sends the lines through this site's server and OpenRouter, asking only for providers with zero data retention that do not collect data. A question you ask goes the same way, with your quotes. The server saves and logs nothing of a call.
- A recording goes through OpenRouter to Mistral's Voxtral Small, asking for zero data retention, which writes it down and marks who spoke. The site saves no recording.
- A spec draft is an exception: the theme's name and its checked quotes go to Anthropic (Claude Haiku 5.5), which is not zero data retention. The [README](../README.md#your-data) says what Anthropic keeps.

The site's privacy page says this in full.

## Live mode

Live mode reads your own calls. It is on at https://pinquote.vercel.app (checked 2026-12-09: a request with no code is refused, so it is on), behind an access code that the owner gives out; this page names no way to ask for one. Read the [privacy page](https://pinquote.vercel.app/privacy) before you send anything.

To run your own copy, live mode needs an OpenRouter key of its own with a credit limit, an Anthropic key with a spend limit for the spec draft, an access code of 16 characters or more, and the switch turned on. The steps are in [docs/DEPLOY.md](DEPLOY.md).
