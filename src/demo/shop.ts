import { readAll } from "../lib/business/conversation";
import type { Member } from "../lib/business/team";
import type { Totals } from "../lib/transcript/desk";
import { NO_WORK, studyOf, takeGroups, takeMoments, waitingOf, withBusiness, withEntries, type Read, type Study, type Work } from "../live/business";
import { place } from "../live/files";
import reading from "./shop-reading.json";

// The example of an online shop (PQ-89), made when the site is built. The shop's ticket file goes the way a visitor's own file goes: the same
// reader, the same quote check, the same counting and the same hiding of names. Only what an AI would answer is written by hand.

export const SHOP_FILE = "shop.jsonl";

export function shopReport(raw: string): { study: Study; totals: Totals } {
  const team = reading.team as Member[];
  const { drafts, totals } = readAll(SHOP_FILE, raw, team)!;
  const work: Work = withEntries(withBusiness(NO_WORK, { description: reading.description, people: team }), () => place([], [{ file: SHOP_FILE, bad: null, drafts }]).entries);
  const read: Record<string, Read> = Object.fromEntries(
    waitingOf(work).map((piece) => {
      const ticket = piece.draft!.file.slice(SHOP_FILE.length + 2);
      const moments = reading.moments.filter((moment) => moment.ticket === ticket).map((moment) => ({ ...moment, lines: [`L${piece.draft!.turns.findIndex((turn) => turn.text.includes(moment.quote)) + 1}`] }));
      return [piece.key, takeMoments(work, piece, { dropped: 0, moments })];
    }),
  );
  const said = Object.values(read).flatMap(({ moments }) => moments);
  const quotesOf = (problem: string) => new Set(reading.moments.filter((moment) => moment.problem === problem).map((moment) => moment.quote));
  const groups = takeGroups({ ...work, read }, { groups: reading.problems.map(({ id, title, fix, question, fact }) => ({ title, fix, question, fact, momentIds: said.filter((m) => quotesOf(id).has(m.quote)).map((m) => m.id) })) });
  const study = studyOf({ ...work, read, groups });
  // The names of the shop's people do not go to the visitor's browser: a number stands for each, which code can still count.
  const alias = new Map(study.team.map(({ name }, i) => [name, `p${i + 1}`]));
  return {
    totals: totals!,
    study: {
      ...study,
      team: study.team.map(({ name, role }) => ({ name: alias.get(name)!, role })),
      conversations: study.conversations.map((c) => ({ ...c, person: alias.get(c.person) ?? "" })),
      moments: study.moments.map((m) => (m.person ? { ...m, person: alias.get(m.person) ?? "" } : m)),
    },
  };
}
