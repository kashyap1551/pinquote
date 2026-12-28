import { FEEDBACK, FOLLOWUP, GUIDE, REPORT } from "../app/wording";
import { followUp, markOf, newSince } from "../lib/business/followup";
import { guideOf } from "../lib/business/guide";
import { dateIn, dayOfLine } from "../lib/business/conversation";
import { inOrder, MIN_SALES_CALLS, type Problem } from "../lib/business/report";
import type { Moment } from "../lib/business/types";
import { PART_JOIN } from "../lib/evidence/verify";
import { seenWith, type Entry, type Model, type Tickets, withOneOnly } from "./business";
import type { Notes } from "./notes";

// The sentences of the report that hold a number, and the report as Markdown. Made by code from what the page shows: no AI call.

export const problemTarget = (problem: Problem): string => `problem:${problem.moments[0].id}`;

/** What a clear answer went with. Two counts side by side, never a cause. */
function answeredLines({ answered }: Problem): string[] {
  if (!answered) return [];
  const { clear, unclear } = answered;
  const few = Math.min(clear.won + clear.lost, unclear.won + unclear.lost) < MIN_SALES_CALLS;
  // How many calls the two counts are about: the line above counts customers, and the two need not be the same number (PQ-94).
  return [REPORT.answered(clear, unclear), ...(few ? [REPORT.fewCalls] : []), REPORT.answeredCalls(clear.won + clear.lost + unclear.won + unclear.lost), REPORT.answeredWho];
}

/** What a problem says about itself under its title. "Came up in", never "was the reason for". */
export function factsOf(model: Model, problem: Problem): string[] {
  return [
    ...(problem.yours ? [REPORT.yours] : []),
    ...answeredLines(problem),
    ...(problem.answered || problem.salesCalls === 0 || (!problem.tooFewCalls && problem.lostCalls + problem.wonCalls === 0) ? [] : [problem.tooFewCalls ? REPORT.tooFew : REPORT.salesCalls(problem.lostCalls, problem.wonCalls)]),
    ...seenWith(model, problem).map(({ role, seen, of }) => REPORT.seenWith[role](seen, of)),
  ];
}

const inWords = (day: string) => new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "from 3 to 21 December 2026": the month and the year once, where both days have them. */
function fromTo(from: string, to: string): string {
  if (!from) return "";
  if (from === to) return REPORT.onDay(inWords(from));
  const [start, end] = [inWords(from), inWords(to)];
  const same = from.slice(0, 7) === to.slice(0, 7) ? 7 : from.slice(0, 4) === to.slice(0, 4) ? 4 : 0;
  // "3 December 2026" without its month and year, or without its year.
  return REPORT.fromTo(same === 7 ? start.split(" ")[0] : same === 4 ? start.split(" ").slice(0, 2).join(" ") : start, end);
}

/** The days that some tickets cover, as they end a sentence: the swap says which would go and which would come (PQ-92). */
export function daysOf(entries: readonly Entry[]): string {
  const days = entries.flatMap((entry) => entry.draft!.turns.map((turn) => dateIn(turn.start ?? ""))).filter(Boolean).sort();
  return fromTo(days[0] ?? "", days.at(-1) ?? "");
}

/** Which of a help desk's tickets are read, in the same words before the reading and in the report (PQ-90). */
export function ticketsLine({ read, found, from, to, newest, newer }: Tickets): string {
  const days = fromTo(from, to);
  const line = read === found ? REPORT.ticketsAll(found, days) : (newest ? REPORT.ticketsNewest : REPORT.ticketsSome)(read, found, days);
  return newer ? `${line} ${REPORT.ticketsNewer}` : line;
}

/** What the report covers and what it leaves out, so that nobody takes a part for all of it. */
export function coverOf({ study }: Model): string[] {
  const days = study.conversations.flatMap((c) => c.days ?? [c.date]).filter(Boolean).sort();
  const open = study.conversations.filter((c) => c.type === "sales" && c.result === "").length;
  const decided = study.conversations.some((c) => c.type === "sales" && (c.result === "won" || c.result === "lost"));
  return [
    // Where all are tickets of a help desk, the line under the headline says the days.
    ...(days.length > 0 && days[0] !== days.at(-1) && study.outside?.tickets?.read !== study.conversations.length ? [REPORT.period(inWords(days[0]), inWords(days.at(-1)!))] : []),
    ...(study.outside?.over ? [REPORT.over(study.outside.over)] : []),
    ...(study.outside?.unusable ? [REPORT.unusable(study.outside.unusable)] : []),
    ...(open > 0 && decided ? [REPORT.noResult(open)] : []),
  ];
}

/** Customers, the lost ones counted twice: what the problems are ordered by. */
const weight = (problem?: Problem): number => (problem ? problem.customers.length + problem.lostCustomers : 0);

/** How many more weigh what the first one weighs (PQ-94). */
export const alsoTied = ({ top: [first, ...rest], more = [] }: Model): number => (first ? [...rest, ...more].filter((problem) => weight(problem) === weight(first)).length : 0);

/** Whether to say that no sale is marked as lost. Where every conversation is a help desk's ticket, none of them is a sale (PQ-94). */
export const noLost = ({ study, top }: Model): boolean => top.length > 0 && !study.conversations.some((c) => c.result === "lost") && study.conversations.some((c) => !c.ticket);

export const headline = (model: Model): string => {
  const [first] = model.top;
  // With the next one weighing as much, no one of them is "the" most important.
  if (!first) return model.report.onePerson.length > 0 ? REPORT.onePersonTitle : REPORT.noneTitle;
  const customers = REPORT.customers(first.customers.length, first.lostCustomers);
  return alsoTied(model) > 0 ? REPORT.tied(first.title, customers, alsoTied(model)) : REPORT.first(first.title, customers);
};

/** The sentence under it when there is no main problem. */
export const noProblem = (model: Model): string => (model.report.onePerson.length > 0 ? REPORT.onePersonOnly(model.report.conversations) : REPORT.none(model.report.conversations));

/** Beside what was seen with one person: where nobody else had such conversations, the two can't be told apart. */
export function withOneNotes({ report, study, byId }: Model): string[] {
  const seen = new Set(report.onePerson.flatMap((p) => p.moments.map((m) => byId.get(m.conversation)!.type)));
  const talks = study.conversations.map(({ type, person, lines }) => ({ type, person, ours: new Set(lines.filter((line) => line.role === "interviewer").map((line) => line.speaker)).size }));
  return withOneOnly(talks).filter((type) => seen.has(type)).map((type) => REPORT.withOne[type]);
}

/** A problem of the report says "lost": it is said once that this need not be why. */
export const lostNote = ({ report }: Model): boolean => [...report.main, ...report.once].some((p) => p.lostCustomers > 0);

/** Whose words a quote is, where and when. Our side has a role and never a name. */
export function sourceOf(model: Model, moment: Moment): string {
  const said = model.byId.get(moment.conversation)!;
  const { customer, type } = said;
  const ticket = said.ticket ? REPORT.ticket(said.ticket) : "";
  // Only a chat without a name has one here (PQ-88).
  const file = said.file ? REPORT.fromFile(said.file) : "";
  // Of a chat over months, the day of these words.
  const date = dayOfLine(said, moment.lines[0] ?? "");
  return moment.who === "customer" ? [REPORT.who.customer, customer, file, ticket, date].filter(Boolean).join(", ") : [`${model.yours.has(moment.id) ? REPORT.you : REPORT.who[type]} ${REPORT.with(customer)}`, file, ticket, date].filter(Boolean).join(", ");
}

/** How the conversation of an answer ended, so that nobody takes a clear answer for one that won the call. */
export function endOf(model: Model, moment: Moment): string {
  const { type, result } = model.byId.get(moment.conversation)!;
  return type === "service" ? REPORT.types.service : GUIDE.ends[result];
}

/** The pieces of a quote that was joined from two places of a conversation. */
export const piecesOf = (quote: string): string[] => quote.split(PART_JOIN);

/** Words that Markdown would read as a heading, a list, a link or a picture stay words. */
export const plain = (text: string): string => text.replace(/\s+/g, " ").replace(/([\\`*_[\]<>#|~])/g, "\\$1").replace(/^([-+])/, "\\$1").replace(/^(\d+)([.)])/, "$1\\$2");

const quoted = (model: Model, m: Moment) => `- “${piecesOf(m.quote).map(plain).join("” … “")}” (${plain(sourceOf(model, m))})`;

function followUpLines(model: Model, problem: Problem, notes: Notes): string[] {
  const { conversations } = model.study;
  const since = newSince(problem, conversations);
  const mark = markOf(problem, notes.fixed);
  const seen = mark && followUp(problem, conversations, mark.date);
  return [
    ...(since && problem.customers.length > 1 ? [`${FOLLOWUP.newSince(since)}.`] : []),
    ...(seen ? [`${FOLLOWUP.fixedOn(seen.date)} ${FOLLOWUP.states[seen.state]} ${FOLLOWUP.before(seen.before.customers, seen.before.conversations)} ${FOLLOWUP.after(seen.after.customers, seen.after.conversations)}${seen.undated > 0 ? ` ${FOLLOWUP.undated(seen.undated)}` : ""}`] : []),
  ];
}

function guideLines(model: Model, quote: (m: Moment) => string[], mark: (target: string) => string[]): string[] {
  const part = (title: string, moments: readonly Moment[]) => (moments.length > 0 ? [`${title}:`, "", ...moments.flatMap(quote), ""] : []);
  return [
    `## ${GUIDE.heading}`,
    "",
    ...(model.report.onePerson.length > 0 ? [GUIDE.held, ""] : []),
    ...guideOf(model.report, model.byId).flatMap((card) => [
      `### ${plain(card.question)}`,
      "",
      ...part(card.asks ? GUIDE.asked : GUIDE.told, card.asked),
      ...part(card.yours ? GUIDE.youSaid : GUIDE.said, card.said),
      ...(card.good.length > 0 ? [`${GUIDE.clear}:`, "", ...card.good.flatMap((m) => [`- ${endOf(model, m)}: ${quoted(model, m).slice(2)}`, ...mark(m.id)]), ""] : []),
      ...(card.good.length > 0 ? [] : card.fact ? [`${GUIDE.fromDescription}: “${plain(card.fact)}”`, ""] : [card.offer ? GUIDE.notOffered : GUIDE.nothing, ""]),
    ]),
  ];
}

export function reportMarkdown(model: Model, notes: Notes, heading: string, note: string): string {
  const { study, report } = model;
  const wrong = new Map(notes.wrong.map((mark) => [mark.target, mark]));
  const mark = (target: string) => {
    const found = wrong.get(target);
    return found ? [`  ${REPORT.marked(REPORT.reasons[found.reason])}${found.note ? `. ${plain(found.note)}` : ""}`] : [];
  };
  const quote = (m: Moment) => [quoted(model, m), ...mark(m.id)];
  const block = (problem: Problem, level: string) => [
    `${level} ${plain(problem.title)}`,
    "",
    `${REPORT.toTry(REPORT.fixes[problem.fix])}. ${REPORT.customers(problem.customers.length, problem.lostCustomers)}.`,
    ...factsOf(model, problem),
    ...followUpLines(model, problem, notes),
    ...mark(problemTarget(problem)).map((line) => line.trim()),
    "",
    ...inOrder(problem.moments).flatMap(quote),
    "",
  ];
  return [
    `# ${plain(heading)}`,
    "",
    note,
    ...(study.dropped > 0 ? [REPORT.leftOut(study.dropped)] : []),
    ...(study.failed > 0 ? [REPORT.notRead(study.failed)] : []),
    ...(study.partly ? [REPORT.partNotRead(study.partly)] : []),
    ...(model.yours.size > 0 ? [REPORT.yourMistakes] : []),
    "",
    `**${plain(headline(model))}**`,
    "",
    ...(study.outside?.tickets ? [ticketsLine(study.outside.tickets), ""] : []),
    ...(lostNote(model) ? [REPORT.lostNote, ""] : []),
    ...(noLost(model) ? [REPORT.noLost, ""] : []),
    ...(model.top.length === 0 ? [noProblem(model), ""] : []),
    ...model.top.flatMap((p) => block(p, "##")),
    ...(model.more.length > 0 ? [`## ${REPORT.more(model.more.length)}`, "", ...model.more.flatMap((p) => block(p, "###"))] : []),
    ...(report.once.length > 0 ? [`## ${REPORT.once(report.once.length)}`, "", REPORT.onceNote, "", ...report.once.flatMap((p) => block(p, "###"))] : []),
    ...(report.onePerson.length > 0 ? [`## ${REPORT.onePerson}`, "", ...report.onePerson.flatMap((p) => [`- ${plain(p.title)} (${REPORT.customers(p.customers.length, p.lostCustomers)})`]), "", ...(report.ownerKept ? [REPORT.ownerKept, ""] : []), ...withOneNotes(model).flatMap((note) => [note, ""])] : []),
    ...guideLines(model, quote, mark),
    ...(notes.wrong.length > 0 ? [FEEDBACK.stays, ""] : []),
  ].join("\n");
}
