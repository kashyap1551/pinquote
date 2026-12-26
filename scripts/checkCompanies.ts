import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COMPANIES, COMPANIES_DIR, companyAnswers, companyItems, plantedFaults } from "../src/lib/day0/companies";
import { companiesEval } from "../src/lib/day0/companiesEval";
import { wrongIn } from "../src/lib/day0/rotaplum";
import { companyStandIn } from "../tests/fixtures/companyStandIns";

// The four companies of PQ-68, checked without anybody reading them: npx tsx scripts/checkCompanies.ts. Free. It prints numbers and file
// numbers only, never a word of a conversation or an answer. Then three made-up AIs take the whole test on them, to show that the marks can be
// reached and can be missed. Nothing is sent.

let bad = false;
for (const name of COMPANIES) {
  if (!existsSync(join(COMPANIES_DIR, name, "answers", "answers.json"))) {
    console.log(`${name}: not written yet`);
    bad = true;
    continue;
  }
  const business = readFileSync(join(COMPANIES_DIR, name, "business.md"), "utf8");
  const items = companyItems(name);
  const read = items.map((item) => ({ id: item.row.id, wrong: wrongIn(item, business) })).filter(({ wrong }) => wrong.length > 0);
  const faults = plantedFaults(name, companyAnswers(name), items, business);
  console.log(`${name}: ${items.length - read.length} of ${items.length} files read right; ${faults.length} faults in what was planted`);
  for (const { id, wrong } of read) console.log(`  file ${id}: ${wrong.join(", ")}`);
  for (const fault of faults) console.log(`  ${fault}`);
  bad ||= read.length > 0 || faults.length > 0;
}
async function standIns() {
  let wrong = false;
  for (const [kind, missed] of [["perfect", []], ["finds nothing", [2, 4, 7]], ["invents problems", [6]]] as const) {
    const raw = mkdtempSync(join(tmpdir(), "pinquote-stand-in-"));
    const said: string[] = [];
    try {
      await companiesEval({ dry: false, env: { PINQUOTE_NIGHT_USD: "5", ANTHROPIC_API_KEY: "made-up" }, loadSettings: () => {}, say: (line) => said.push(line), publish: () => {}, keep: () => {}, send: companyStandIn(kind).send, raw });
    } finally {
      rmSync(raw, { recursive: true, force: true });
    }
    console.log(`made-up AI, ${kind}:`);
    for (const line of said.filter((l) => l.startsWith("run 1:") || l.includes("stopped"))) console.log(`  ${line}`);
    // The seven marks of each of the three runs, in the order of docs/EVALUATION.md.
    const right = [1, 2, 3].every((n) => {
      const marks = said.filter((l) => l.startsWith(`run ${n}:`));
      return marks.length === 7 && marks.every((l, i) => l.includes("FAIL") === (missed as readonly number[]).includes(i + 1));
    });
    console.log(right ? "  as it deserves, in all three runs" : "  NOT as it deserves");
    wrong ||= !right;
  }
  process.exit(wrong ? 1 : 0);
}

if (bad) process.exit(1);
void standIns();
