import { readFileSync } from "node:fs";
import { join } from "node:path";
import { followUp } from "../src/lib/business/followup";
import type { Group, Moment } from "../src/lib/business/types";
import { buildReport } from "../src/lib/business/report";
import { conversationFor, PRIVATE, readBusiness, readConversations } from "../src/lib/day0/rotaplum";
import { answersSchema, overlap } from "../src/lib/day0/rotaplumScore";

// The follow-up against the planted fix (PQ-62): npx tsx scripts/checkFollowUp.ts <a final run's file>. Free. It prints numbers only: which
// problem was planted as fixed is not to be looked at.

const answers = answersSchema.parse(JSON.parse(readFileSync(join(PRIVATE, "answers", "answers.json"), "utf8")));
const run = JSON.parse(readFileSync(process.argv[2], "utf8")) as { moments: Moment[]; groups: Group[] };
const business = readBusiness();
const conversations = readConversations(true).map((item) => conversationFor(item, business));
const { problem: id, date } = answers.fix_marked;
const evidence = [...new Set(answers.problems.find((p) => p.id === id)!.evidence.map((e) => e.conversation))];
const { main } = buildReport(conversations, run.moments, run.groups);
const found = main.map((p) => ({ p, shared: overlap(p, new Set(evidence)) })).filter((x) => x.shared > 0).sort((a, b) => b.shared - a.shared)[0]?.p;
if (!found) {
  console.log("The problem that was planted as fixed is not among the main problems of this run.");
  process.exit(1);
}
const [ours, planted] = [found.conversations, evidence].map((list) => followUp({ conversations: list }, conversations, date));
console.log(`ours: ${ours.state}, ${ours.before.customers} customers before in ${ours.before.conversations}, ${ours.after.customers} after in ${ours.after.conversations}`);
console.log(`planted: ${planted.state}, ${planted.before.customers} before, ${planted.after.customers} after`);
process.exit(ours.state === planted.state ? 0 : 1);
