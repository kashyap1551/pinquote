import data from "../src/demo/data.json";
import { loadDemo } from "../src/demo/load";
import { viewDemo } from "../src/demo/view";
import { CLAUDE_STEPS, MODEL, OPENROUTER_CEILING_PER_MILLION_USD } from "../src/lib/ai/models";
import { findingSchema } from "../src/lib/ai/schemas";
import { readFixtures } from "../src/lib/day0/key";
import { prepare } from "../src/lib/day0/pipeline";
import { CHALLENGERS, currentTokens, firstBatch, plannedUsd, REMATCH_CAP_USD, worstCaseUsd, type Inputs } from "../src/lib/day0/rematch";

// npm run eval -- --dry          PQ-27's rematch: what would be sent and the most it could cost; no call, and no settings file is read
// shortcut: only the dry run exists; the live run is added with the Anthropic SDK, before Phase B.

function inputs(): Inputs {
  const { key, calls } = readFixtures();
  const [top] = viewDemo(loadDemo()).problems;
  return {
    key,
    customers: calls.map((c) => ({ id: c.id, name: c.customer, tags: c.tags })),
    calls: prepare(calls),
    fixed: Object.fromEntries(data.calls.map((c) => [c.id, c.findings.map((f) => findingSchema.parse(f))])),
    theme: { name: top.name, quotes: top.items.map((f) => ({ id: f.id, kind: f.kind, severity: f.severity, text: f.quote })) },
  };
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.length !== 1 || args[0] !== "--dry") {
    console.error("Nothing was sent. Only the dry run exists so far: npm run eval -- --dry");
    return 1;
  }
  const given = inputs();
  const first = await firstBatch(given);
  console.log("PQ-27 rematch (dry run: nothing is sent)");
  console.log(`${given.calls.length} invented calls, all passed the input gate and redaction; spec theme: ${given.theme.name}`);
  for (const model of CHALLENGERS) {
    const own = first.filter((r) => r.params.model === model);
    console.log(`  ${model}: ${own.length} requests in the first batch and 1 grouping in the second; at most $${worstCaseUsd(own).toFixed(3)} for the first`);
  }
  console.log(`  effort: extraction ${CLAUDE_STEPS.extract.effort}, grouping ${CLAUDE_STEPS.group.effort}, spec ${CLAUDE_STEPS.spec.effort}`);
  const { input, output } = currentTokens(given);
  const current = (input * OPENROUTER_CEILING_PER_MILLION_USD.prompt + output * OPENROUTER_CEILING_PER_MILLION_USD.completion) / 1_000_000;
  console.log(`  ${MODEL} through OpenRouter: ${given.calls.length + 3} requests; at most about $${current.toFixed(3)} at a ceiling price set high on purpose`);
  const claude = plannedUsd(first);
  console.log(`most it could cost: Claude $${claude.toFixed(2)} (batches, half price) + current model $${current.toFixed(2)} = $${(claude + current).toFixed(2)}, cap $${REMATCH_CAP_USD}`);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    // The message only: nothing here prints a setting or a request.
    console.error(error instanceof Error ? error.message : "The run failed.");
    process.exit(1);
  },
);
