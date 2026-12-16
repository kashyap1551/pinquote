# PQ-40: the walk, and every issue it found

Written for: the reviewer, and the owner after him. A first-time product manager's walk through https://pinquote.vercel.app's demo, its "Add your calls" page, the privacy page and the page for a missing address, on a computer (1280 by 800) and a phone (390 by 844), in light and dark: 116 pictures, from `e2e/walk.shot.ts` (run with `npx playwright test -c playwright.pictures.config.ts e2e/walk.shot.ts`; they go to `screenshots/pq-40/`, which git ignores). The pictures kept here are in `docs/walk/pq-40/`, one or two for each issue, as small JPEGs. Judged against Nielsen's 10 heuristics:

1 Visibility of system status; 2 Match between the system and the real world; 3 User control and freedom; 4 Consistency and standards; 5 Error prevention; 6 Recognition rather than recall; 7 Flexibility and efficiency of use; 8 Aesthetic and minimalist design; 9 Help users recognise, diagnose and recover from errors; 10 Help and documentation.

How the top five were chosen: highest severity first; among equals, the ones that need **no new feature and no new layout**, and only words that can go in as DRAFT. Severity is for a first-time PM: **high** = they could draw a wrong conclusion or give up; **medium** = they stop, guess or are put off; **low** = a rough edge.

## The issues

| # | Where | What a first-time PM meets | Heuristic | Severity | Picture | Status |
|---|---|---|---|---|---|---|
| 1 | Demo, "Ask your customers", with a plan or country filter on | The page says "Counting 3 of 12 calls", but the example answer shows quotes from customers outside the filter, and nothing says why. A PM reads it as a filtered answer. | 1 | **High** | [desktop](../walk/pq-40/desktop-light-ask-with-a-filter.jpg) | **Fixed** (step 2) |
| 2 | Add your calls, empty form | "Find the themes" is greyed out, and nothing says what is missing (a call, the tick, the access code). | 1, 5, 9 | Medium | [desktop](../walk/pq-40/desktop-light-add-calls-empty.jpg) | **Fixed** (step 3) |
| 3 | Demo, Spec | "Drafts, written by hand, for three themes", then seven themes to press; four of them lead to "The demo has no draft for this theme". | 5 | Medium | [phone](../walk/pq-40/phone-light-spec-chips.jpg), [desktop](../walk/pq-40/desktop-light-spec.jpg) | **Fixed** (step 4) |
| 4 | Demo, Revenue | Seven empty "Effort" boxes with no hint of what goes in them (the explanation is in small print at the foot of the list), and the boxes are not lined up: each starts where the text before it ends. | 6, 10, 4 | Medium | [desktop](../walk/pq-40/desktop-light-revenue.jpg) | **Fixed** (step 5) |
| 5 | Demo, Brief | The preview is tagged "Markdown", and the download is a `.md` file: a PM who expects a document is not told what it is or what opens it. | 2, 10 | Medium | [desktop](../walk/pq-40/desktop-light-brief.jpg) | **Fixed** (step 6) |
| 6 | "Add your calls" and Privacy | Neither page has the side menu the demo has: only the logo and, on Add calls, a "Try the demo" link. From Privacy the only way on is the logo or Back. | 3, 4 | Medium | [add calls](../walk/pq-40/desktop-light-add-calls-empty.jpg), [privacy](../walk/pq-40/desktop-light-privacy.jpg) | **Fixed** in PQ-41 (the ways on, in one row under the logo, with the page you are on marked; before and after in docs/walk/pq-41/) |
| 7 | Privacy | Nine dense cards of small print, with no short summary at the top, for the page a PM reads before deciding whether to upload customer calls. | 8, 10 | Medium | [desktop](../walk/pq-40/desktop-light-privacy.jpg) | **Fixed** in PQ-41 (a card "In short" at the top, five lines each held to a phrase of the sections below by a test; DRAFT words) |
| 8 | Demo, Spec | The same quote is shown again under several claims (one customer's quote five times in one draft), so a long page says little new. | 8 | Medium | [desktop](../walk/pq-40/desktop-light-spec.jpg) | **Fixed** in PQ-41 (a quote already shown in full above is folded behind "Same quote as above"; every quote is still on the page and every claim still cites its quotes; DRAFT words) |
| 9 | Demo, the four number cards | "5 customers", "12 calls", "35 quotes", "1 finding" are buttons that open what they count, but look like labels; on a phone nothing hints they can be pressed. | 6, 4 | Low to medium | [phone](../walk/pq-40/phone-light-themes-first-screen.jpg) | **Fixed** in PQ-41 (a card that opens something carries an arrow) |
| 10 | Demo, Quotes, Brief, Revenue, Spec | They say "Counting 3 of 12 calls" while a filter is on, but the filter buttons are only on Themes, so a PM cannot change it where they are. | 3, 7 | Low to medium | [desktop](../walk/pq-40/desktop-light-quotes.jpg) | Listed in PQ-41: needs the filters on every view, which is a feature, not a fix |
| 11 | Demo, a theme opened by its address on a phone | The heading of the dialog has a purple focus ring round it, though nothing was pressed (the same kind of fault as PQ-37 fixed for Revenue and Spec, in a dialog). | 4, 8 | Low | [phone](../walk/pq-40/phone-light-theme-by-address.jpg) | Listed: the dialog must take focus; telling a keyboard visitor from a link needs a closer look |
| 12 | Demo, Revenue | "21,240 a year": no currency. | 2 | Low | [desktop](../walk/pq-40/desktop-light-revenue.jpg) | Listed: the table has no currency column (a feature) |
| 13 | Demo, Themes | The plan filter is at the top of the list and the country filter is at its foot, with a screen's worth of themes between. | 4, 6 | Low | [desktop](../walk/pq-40/desktop-light-themes.jpg) | Listed |
| 14 | Demo, every view | A card "Your feedback: No finding is marked wrong." at the foot of every view, with no word on what it is for. | 6, 10 | Low | [desktop](../walk/pq-40/desktop-light-themes.jpg) | Listed: new words |
| 15 | Demo, Spec | Two download buttons that do different things: "Download the brief" (top) and "Download the brief with this draft" (foot). | 4 | Low | [desktop](../walk/pq-40/desktop-light-spec.jpg) | Listed |
| 16 | Demo, a call | In the call's text the interviewer's and the customer's lines look alike (only a small label tells them apart), though only the customer's words are findings. | 6 | Low | [desktop](../walk/pq-40/desktop-light-a-call.jpg) | Listed |
| 17 | Demo, on a phone | The menu button, the light-and-dark switch, the title, the brief button and four cards come before the first theme: about a screen and a half. | 7, 8 | Low | [phone](../walk/pq-40/phone-light-themes-first-screen.jpg) | Listed |
| 18 | Demo, in dark, Revenue | The "Effort" boxes' borders are faint against the dark page. | 6 | Low | [desktop dark](../walk/pq-40/desktop-dark-revenue.jpg) | Listed |
| 19 | Demo, Quotes | The arrows that open a theme's quotes are very small. | 6 | Low | [desktop](../walk/pq-40/desktop-light-quotes.jpg) | Listed |
| 20 | Home | The only way on is "Try the demo"; "Add your calls", the point of the product for a PM with real calls, is found inside the demo's menu. | 7 | Low | [desktop](../walk/pq-40/desktop-home.jpg) | Listed: a home-page change |
| 21 | Demo, Spec | Two groups on the Spec page are both named "Theme": the light and dark switch and the chips that choose a theme. A screen reader user hears the same name for two different things. Found while testing issue 3. | 4 | Low | none | Listed |

## What worked, for the record

The page for a missing address says what happened and offers two ways on. "Exact words only" is in the menu on every demo view. The prepared-answer and prepared-draft notes say plainly that no AI is called. The consent sentence says where the calls go. "This is wrong" explains what it keeps and where. Every screen has an h1 and the light and dark themes agree: the axe scan of PQ-34 is clean on all of them.

## What this walk did not cover

A real recording or a real call upload (it needs the access code, and no paid call is allowed here); a screen reader; Safari and Firefox; a real phone; a PM who has never seen the product reading the words aloud. The judgement is mine, on the pictures, and is not user testing.
