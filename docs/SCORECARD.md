# Scorecard

The bars of the night plan of 27 December 2026, measured on the production build on one Mac (port 3400), before anything was changed ("before", the code of PQ-76) and at the end of the night ("after"). No AI was called. The browser is Chromium; the phone is 390 by 844 with touch. Measure again with `npm run build && npm run start -- -p 3400`, then `npx tsx scripts/scorecard.ts`.

The speed numbers are Google's limits for "good". What stands here is one computer with a processor slowed 4 times and Chrome's "Slow 4G", the middle of 5 tries, **not real visitors**.

| What | Bar | Before | After |
|---|---|---|---|
| Problems that are big or stop a person (3 and 4) after the second walk | 0 | not walked yet | |
| Accessibility scan (axe), every state, light and dark, phone and computer | 0 findings | 0 findings in 152 scans of 38 states. States that need a finished report of one's own, a run in progress or a fault are not among them | |
| Keyboard: every stop shows a focus ring and nothing covers it | all yes | 0 of 1,221 stops without (computer) | |
| Text at 200% | yes | Browser zoom at 200%: nothing sticks out. **Browser text size at 200%: most text stays as small as before** (38 of 38 states), because type is set in pixels | |
| Buttons at least 24 px; main buttons 44 px on a phone | all yes | 2 radio buttons' rows 20 px (demo, “This is wrong”). **61 main buttons are 42 px high on a phone** | |
| Less motion when the person asks for it | yes | yes: 0 of 38 states still move | |
| Widths 320, 390, 768, 1280 and 1920 | nothing sticks out, overlaps or leaves a large hole | 0 states stick out. Holes and overlaps are judged on the walks' pictures | |
| Speed on a slow phone: largest content, layout jumps, slowest reaction to a press | ≤ 2.5 s, ≤ 0.1, ≤ 200 ms | `/` 1.92 s, 0.000, no reaction to measure · `/example` 1.55 s, 0.000, 56 ms · `/report` 1.53 s, 0.000, 176 ms · `/demo` 1.55 s, 0.000, 80 ms · `/add` 1.56 s, 0.000, 72 ms · `/privacy` 1.55 s, 0.000, 32 ms | |
| Errors or warnings in the console | 0 | 0 while measuring 38 states | |
| States with a clear sentence and a next step, each with a picture | all | not looked at yet | |
| Security headers, limits, no key in the browser's files, strangers' text never as HTML | all yes, each tested | **No content policy, framing, sniffing or referrer header at all.** `x-powered-by: Next.js` is sent. Limits, the key scan and the text are tested already | |
| Title and description of every page, shared picture, icon, useful 404 | all yes | Each page has its own title. **All seven have the same description.** Picture, icon and 404 page are there | |
| The privacy page says what really leaves the device | the same | not watched yet | |
| Statements on the site and in the README without a source | 0 | not counted yet | |
