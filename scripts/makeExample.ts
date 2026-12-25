import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { holds } from "../src/lib/business/analyse";
import { teamOf } from "../src/lib/business/team";
import type { Group, Moment } from "../src/lib/business/types";
import { conversationFor, readBusiness, readConversations } from "../src/lib/day0/rotaplum";
import { hideNames, type Study } from "../src/live/business";

// The example company's report (PQ-60), from the saved answers of one final run of PQ-59: npx tsx scripts/makeExample.ts <the run's file>
// Nothing is changed but names: the team's names are taken out, and "p1" and so on stand for its people, so that code can still count them.
// The lines of the conversations go into a file of their own, which the page asks for when the first conversation is opened.

const run = JSON.parse(readFileSync(process.argv[2], "utf8")) as { prompt: string; models: string; dropped: number; moments: Moment[]; groups: Group[] };
const description = readBusiness();
const team = teamOf(description);
const conversations = readConversations(true).map((item) => conversationFor(item, description));
const lines = new Map(conversations.map((c) => [c.id, c.lines]));
for (const m of run.moments) if (!holds(m, lines.get(m.conversation)!)) throw new Error(`The quote of ${m.id} is not in its conversation.`);

const shown = hideNames({ team, conversations, moments: run.moments.map((m) => ({ ...m })), groups: run.groups, dropped: run.dropped, failed: 0 });
const aliases = new Map(team.map((member, i) => [member.name, `p${i + 1}`]));
const alias = (person: string) => {
  const found = aliases.get(person);
  if (!found) throw new Error("A conversation is with someone who is not in the team.");
  return found;
};
const study: Study = { ...shown, team: team.map(({ name, role }) => ({ name: alias(name), role })), conversations: shown.conversations.map((c) => ({ ...c, person: alias(c.person), lines: [] })) };

const ABOUT = "Rotaplum, its customers and these conversations are invented.";
const write = (name: string, value: unknown) => writeFileSync(join("src", "demo", name), `${JSON.stringify(value)}\n`);
write("rotaplum.json", { about: ABOUT, prompt: run.prompt, models: run.models, study });
write("rotaplum-lines.json", { about: ABOUT, lines: Object.fromEntries(shown.conversations.map((c) => [c.id, c.lines])) });
console.log(`${conversations.length} conversations, ${run.moments.length} moments, ${run.groups.length} groups`);
