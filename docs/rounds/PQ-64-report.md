# PQ-64 report: try it without a code

**Status:** DONE, and switched off. It must not be switched on yet: see "What a real store needs".

## Parts
| Part | Done | Files | Note |
|---|---|---|---|
| 1 the setting | yes | `src/lib/config.ts` | off for "", "yes", "ON", "true" and "1" (test) |
| 2 the limits | yes | `src/lib/business/openTry.ts`, `src/lib/business/handler.ts` | 3 conversations and 3 reports a visitor, 20 visitors, $0.50 a day; each held before a request is sent |
| 3 what a real store needs | yes | this file | |
| 4 the privacy words | yes | `private/PRIVACY-OPEN-TRY.md` | DRAFT |
| 5 not switched on | yes | | |

## What a real store needs
The counts are in the memory of one server. A restart, a new version or a second server starts them at zero, so the dollar limit is not a hard one today. A real store needs:
- **One place for all servers,** with counting that two requests at the same moment can't confuse.
- **Dollars set aside before a request** and corrected after it, as the code does now, in one step with the count.
- **The salt of the scrambled address** in the same place, changed every day. Today each server makes its own, so two servers would count one visitor twice.
- **Everything deleted after 24 hours** by the store itself.
- **Something better than an address.** One person can have many, and one office shares one. The address is also only to be trusted where the host writes it, as Vercel does.

## Checks
Unit tests for each limit, for ten requests at once, for midnight, and for requests where nothing is sent. The page was looked at once on this computer with the switch on: the line about 3 conversations shows and no code is needed.

## Screenshots
None.

## Checker
NOT READY to be switched on; no difference found on any route while it is off. Corrected: a request that was never sent held its worst cost and used up a try, so one visitor could take most of the day's dollars; tries and people with a code shared one count of runs; the message after failed answers was wrong; the privacy draft said two things that were not true.

Left, and to be decided before it is switched on:
- Tries and people with a code share the 200 AI calls a day (`AI_DAILY_CALL_CAP`). Tries can take up to 240, so it has to be raised.
- A request that times out may be billed without being counted.
- An answer that failed still uses up a try. Otherwise a visitor could go on failing until the day's dollars are gone.

## Live runs
None.

## New wording (DRAFT)
The rows of PQ-64 in `docs/WORDS-TO-APPROVE.md`.

## Assumptions made
Each visitor may also have three reports made from the three conversations.

## Questions
- For the owner: which store, in which country, and how many dollars a day?

## The 4D lines
- **Measured:** nothing about people. Nobody has tried it.
- **Cut, and why:** the store itself, because it needs an account, a contract and new privacy words.
- **Left for Deploy:** all of "What a real store needs".

## Closing lines
- **Out of scope this round:** a check that a visitor is a person.
- **One failure that would surprise a junior engineer:** a limit in memory looks right in every test and is no limit once there are two servers.
- **Predicted against actual:** nothing was predicted.
- **Did we solve the right problem?** Yes: a new customer won't write an email to get a code. The example without a code helps already.
