# Round PQ-75 report

## Result
The papers for an interview tell the new version now. They are drafts in `private/`: `DEMO-SCRIPT.md`, `INTERVIEW-NOTES.md` and `CASE-STUDY-SITE.md` (498 words). The way through the demo was clicked in a browser exactly as written, on the computer's own copy of the site: every button is there, and no AI and no other server is called. Nobody has given the demo with it yet.

## Checker
It read every number against its source and said **not ready**. The worst two sentences were false:

- "In the three test runs we threw quotes away." In those runs none was thrown away. The first version's first test threw away 5 of 25.
- "Four of our salespeople said 'I think'." Four were not sure, but only one used those words.

Also corrected: 20 of the 60 test conversations had been used before to improve the instructions, and none of the three papers said so. The numbers that were right are listed with their files.

**The corrections were not checked a second time.**

## For the owner to fill in
- Why the product was turned from product managers to owners. No file says why. The builder's suggestion is marked.
- Who decided three of the five decisions. `docs/DECISIONS.md` shows two of them as the owner's.
- The result of the second test, when it was run.

## Measured
**AI metrics:** none. No paid call. **User metrics:** none.

**Checks:** `npm run verify` exit 0. No code of the product changed in this round.

## Assumptions made
- The demo runs on the owner's own Mac until the branch is merged. The script says how to start it.

## New words, DRAFT
None that a visitor sees. All three papers are drafts.

## Cut, and why
- Slides: the plan didn't ask for them, and the example page shows more.

## Left for Deploy
- **Feedback:** give the demo once to a friend, and write down the first question that isn't among the ten.
- **Monitoring:** nothing.
- **Improvement:** put in what the three owners say.
