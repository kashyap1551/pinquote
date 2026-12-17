# PQ-52 report: the README screenshots retaken

**Status:** PARTLY DONE. Two of the README's three pictures and the phone picture are retaken and match PQ-50. **The third README picture, the framed mockup at the top (`mockup.jpg`), still shows the old screens, and I could not retake it** (see below). No paid call; no site code or wording changed.

## What was retaken

`npm run pictures -- showcase` (port 3411), from the production build of `main` (which has PR #33, so PQ-50), invented demo data, light theme, 1440 by 900 at 2x for the computer, 390 by 844 at 3x for the phone. I looked at each once.

| Picture | In the README? | Now shows |
|---|---|---|
| `docs/pictures/showcase/desktop-hero.png` (854 KB) | yes | The top theme's quotes **in parts**: "…skips others completely" and, under "and later in the same call:", "Last month one client payment…", each with its own "Show in the call"; no "…" joins; **one top menu** (How it works, Privacy, GitHub, then Light, Dark, System); Privacy gone from the side menu; arrows on the number cards |
| `docs/pictures/showcase/desktop-new.png` (513 KB) | yes | The Revenue view with the same top menu and side menu, effort typed for every theme |
| `docs/pictures/showcase/phone.png` (643 KB) | no (not linked from the README; kept as the set) | The phone's header with Menu, the top links, arrows on the cards |
| `docs/pictures/showcase/mockup.jpg` | yes | **Not retaken**, see below |

## What does not match

1. **`mockup.jpg` is stale.** It is the framed laptop-and-phone graphic at the top of the README, placed there by the reviewer (PQ-31), not made by a script of ours: its copy and frames are a design I cannot rebuild, and I may not install an image tool. It still shows the old laptop screen: a quote joined with "…" ("…skips others completely … Last month…"), the Privacy entry in the side menu, no top menu links and no arrows on the cards. **For the reviewer:** remake it from the three new pictures, or replace it; `tests/readme.test.ts` wants exactly three pictures under 1 MB with alt text.
2. **The footer is in none of the pictures.** It sits at the end of the page, about 600 px below a 900 px screen (the demo page is 1,560 px tall; its footer, "Built by Chinmay Kashyap · Read the case study", starts at 1,496). The pictures are one screen, so it cannot show without making them much taller, which would change what the README shows. I checked the page itself: the footer is there and reads as approved. Say if you want a taller picture.

## The README's text against the pictures

I read the README against the retaken pictures and the page. **Nothing in the README's text contradicts them**: the alt text of the two README pictures ("the top themes ranked by how many customers raised them, with the customers' exact quotes for the chosen theme beside them"; "each theme with the yearly value of the customers who raised it, the effort typed for it and its RICE score") is still what they show; the README says nothing about the menus or footer, nor about quotes being joined. Line 86 ("quotes the model had stitched together across the interviewer were refused by the code") is still true, and PQ-50 is the later step that shows such quotes in their parts. I changed no README text.

## Checks

`npm run verify`: **exit 0**; tsc OK, lint 0 errors 0 warnings, 53 files and 669 tests passed, build OK, bundle scan 112 files OK. All three pictures are under 1 MB; the README test still passes. The browser tests (`npm run e2e`) were not run: nothing but three pictures changed. The local server I started on port 3412 to measure the footer was stopped.

## Measured, cut, left for Deploy

- **Measured:** AI metrics none; user metrics none.
- **Cut:** the mockup (not mine to remake), a taller picture with the footer.
- **Left for Deploy:** the reviewer remakes or replaces `mockup.jpg`. The other pictures in `docs/pictures/` (home, theme, quote in call; used by other documents, not the README) were not retaken, as the README does not use them; `npm run pictures` retakes them.

## Checker, live runs, new wording

Checker: not run (three pictures and a report). Live AI runs: none. New wording: none.

## Closing lines

- **Out of scope:** the framed mockup's design; the pictures other documents use.
- **One failure that would surprise a junior engineer:** a README picture can be stale while every test passes: the tests check that a picture exists, has alt text and is under 1 MB, not what it shows.
- **Did we solve the right problem?** Half: the two README screenshots now show the app as it is, but the first picture a reader sees at the top is still the old one, and that is the reviewer's to replace.
