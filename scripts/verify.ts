import { spawn } from "node:child_process";
import { GATES, lastLines, type Gate } from "./verifySummary";

// npm run verify: the five checks before a commit, ONE line each, told in order. The types go first, because that step writes files the others
// read; the lint, the tests and the build need nothing from each other and run side by side; the scan reads what the build made.
// On the first failure it prints the end of that check's output and exits non-zero. The checks run with every key set to empty, whatever the shell or a local settings file says.

const env = { ...process.env, FORCE_COLOR: "0", GROQ_API_KEY: "", OPENROUTER_API_KEY: "", PINQUOTE_LIVE_GO: "", PINQUOTE_NIGHT_USD: "", ACCESS_CODE: "", LIVE_MODE: "", LIVE_DAILY_CAP: "", AI_PROVIDER: "", ANTHROPIC_API_KEY: "", AI_DAILY_CALL_CAP: "", OPEN_TRY: "", NEXT_TELEMETRY_DISABLED: "1" };

const run = (command: string, args: string[]) =>
  new Promise<{ output: string; status: number | null }>((resolve) => {
    const child = spawn(command, args, { env, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.setEncoding("utf8").on("data", (text: string) => (output += text));
    child.stderr.setEncoding("utf8").on("data", (text: string) => (output += text));
    child.on("error", (error) => resolve({ output: `${output}${error.message}`, status: null }));
    child.on("close", (status) => resolve({ output, status }));
  });

async function check(gate: Gate) {
  let output = "";
  let status: number | null = 0;
  for (const [command, ...args] of gate.commands) {
    const ended = await run(command, args);
    output += ended.output;
    status = ended.status;
    if (status !== 0) break;
  }
  return { ...gate.read(output, status), output };
}

async function main() {
  const [types, lint, test, build, bundle] = GATES;
  for (const together of [[types], [lint, test, build], [bundle]]) {
    const results = await Promise.all(together.map(check));
    for (const result of results) console.log(result.line);
    const failed = results.filter((result) => !result.ok);
    for (const result of failed) console.log(lastLines(result.output));
    if (failed.length > 0) process.exit(1);
  }
  console.log("verify OK");
}

void main();
