import { momentsUser, problemsUser } from "../../src/lib/ai/businessPrompts";
import { teamOf, withoutTeam } from "../../src/lib/business/team";
import { COMPANIES, companyAnswers, companyBusiness, companyItems } from "../../src/lib/day0/companies";
import { conversationFor } from "../../src/lib/day0/rotaplum";

// Three made-up AIs for the test of PQ-68, answering where the internet would be. Code reads the planted answers here and prints nothing of them.

export type StandIn = "perfect" | "finds nothing" | "invents problems";

const flat = (text: string) => text.replace(/\s+/g, " ").trim();

/** `asked` counts the requests. "invents problems" is perfect, but makes a problem of all it is told in the bakery. */
export function companyStandIn(kind: StandIn, dir?: string): { send: typeof fetch; asked: () => number } {
  let asked = 0;
  const known = new Map<string, unknown>();
  for (const name of COMPANIES) {
    const [business, answers] = [companyBusiness(name, dir), companyAnswers(name, dir)];
    for (const item of companyItems(name, dir)) {
      const talk = conversationFor(item, business);
      const at = (quote: string, side?: string) => talk.lines.find((line) => flat(line.text).includes(flat(quote)) && (!side || (line.role === "customer") === (side === "customer")))!;
      const moment = (kindOf: string, quote: string, side: string, summary: string) => ({ kind: kindOf, who: side, quote, lines: [at(quote, side).id], summary, severity: "high" });
      const moments = [
        ...answers.problems.flatMap((p) => p.evidence.filter((e) => e.conversation === talk.id).map((e) => moment(e.side === "customer" ? "problem" : "weak_answer", e.quote, e.side!, `Planted ${p.id}.`))),
        ...answers.good_answers.filter((g) => g.conversation === talk.id).map((g) => moment("good_answer", g.quote, "us", `Planted ${g.problem}.`)),
        ...answers.one_off.filter((o) => o.conversation === talk.id).map((o) => (at(o.quote).role === "customer" ? moment("problem", o.quote, "customer", `Single ${talk.id}.`) : moment("weak_answer", o.quote, "us", `Single ${talk.id}.`))),
      ];
      if (kind === "invents problems" && name === "bakery") {
        const line = talk.lines.find((l) => l.role === "customer" && l.text.split(" ").length >= 4)!;
        moments.splice(0, moments.length, { kind: "problem", who: "customer", quote: line.text, lines: [line.id], summary: "Invented.", severity: "high" });
      }
      known.set(momentsUser(withoutTeam(business, teamOf(business)), talk), { moments: kind === "finds nothing" ? [] : moments });
    }
  }
  const fixes = new Map(COMPANIES.flatMap((name) => companyAnswers(name, dir).problems.map((p) => [`${withoutTeam(companyBusiness(name, dir), teamOf(companyBusiness(name, dir)))}|${p.id}`, p.fix] as const)));
  const businesses = COMPANIES.map((name) => withoutTeam(companyBusiness(name, dir), teamOf(companyBusiness(name, dir))));
  const grouped = (user: string) => {
    const business = businesses.find((b) => user.startsWith(problemsUser(b, []).split("<moments>")[0]))!;
    const groups = new Map<string, string[]>();
    for (const { id, summary } of JSON.parse(/<moments>\n([\s\S]*)\n<\/moments>/.exec(user)![1]) as { id: string; summary: string }[]) groups.set(summary, [...(groups.get(summary) ?? []), id]);
    return { problems: [...groups].map(([summary, moment_ids]) => ({ title: summary, fix: fixes.get(`${business}|${/Planted (.+)\./.exec(summary)?.[1]}`) ?? "offer", moment_ids, question: null, fact: null })) };
  };
  return {
    asked: () => asked,
    send: async (_, init) => {
      asked++;
      const { messages, model } = JSON.parse(String(init?.body)) as { messages: { content: string }[]; model: string };
      const user = messages[0].content;
      const answer = known.get(user) ?? grouped(user);
      return Response.json({ id: "msg", type: "message", role: "assistant", model, content: [{ type: "text", text: JSON.stringify(answer) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1_000, output_tokens: 100 } });
    },
  };
}
