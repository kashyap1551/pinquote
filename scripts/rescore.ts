import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildReport } from "../src/lib/business/report";
import type { Group, Moment } from "../src/lib/business/types";
import { NIGHT_DIR } from "../src/lib/day0/night";
import { conversationFor, PRIVATE, readBusiness, readConversations } from "../src/lib/day0/rotaplum";
import { scoreRun } from "../src/lib/day0/rotaplumEval";
import { answersSchema } from "../src/lib/day0/rotaplumScore";

// The saved final runs of PQ-59, scored again with today's report code (PQ-66): npx tsx scripts/rescore.ts. Free: nothing is sent, and it
// needs no key. It prints numbers only. "saved" is what the run scored when it was paid for.

type Saved = { moments: Moment[]; groups: Group[]; dropped: number; score: Record<"quotesNotFound" | "quotes" | "planted" | "found" | "falseAlarms" | "nothingWrong" | "fixRight", number> };

const answers = answersSchema.parse(JSON.parse(readFileSync(join(PRIVATE, "answers", "answers.json"), "utf8")));
const business = readBusiness();
const conversations = readConversations(true).map((item) => conversationFor(item, business));
const line = (s: Saved["score"]) => `quotes not in the conversation ${s.quotesNotFound} of ${s.quotes}; found ${s.found} of ${s.planted}; nothing wrong but used ${s.falseAlarms} of ${s.nothingWrong}; fix right ${s.fixRight}`;

let worse = false;
for (const file of readdirSync(NIGHT_DIR).filter((name) => /^run-all-.*\.json$/.test(name)).sort()) {
  const { moments, groups, dropped, score: saved } = JSON.parse(readFileSync(join(NIGHT_DIR, file), "utf8")) as Saved;
  const report = buildReport(conversations, moments, groups);
  const s = scoreRun({ conversations, moments, groups, dropped, report }, answers);
  const now = { ...s, found: s.found.length, falseAlarms: s.falseAlarms.length, fixRight: s.fixRight.length };
  worse ||= now.quotesNotFound > saved.quotesNotFound || now.found < saved.found || now.falseAlarms > saved.falseAlarms || now.fixRight < saved.fixRight;
  console.log(`${file}\n  saved: ${line(saved)}\n  now:   ${line(now)}\n  problems now: ${report.main.length} main, ${report.onePerson.length} with one person, ${report.once.length} once`);
}
console.log(worse ? "WORSE in at least one mark" : "no mark is worse");
process.exit(worse ? 1 : 0);
