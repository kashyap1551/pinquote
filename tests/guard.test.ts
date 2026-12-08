import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// The project's guard (.claude/hooks/guard.mjs, the reviewer's) is run as Claude Code runs it: the tool's input on standard input.
// Exit 2 blocks the call, exit 0 lets it through. Nothing named here is run: the guard only reads the words.

const GUARD = ".claude/hooks/guard.mjs";
const guard = (input: string) => spawnSync(process.execPath, [GUARD], { input, encoding: "utf8" });

const bash = (command: string) => JSON.stringify({ tool_name: "Bash", tool_input: { command } });
const file = (tool: "Read" | "Edit", path: string) => JSON.stringify({ tool_name: tool, tool_input: { file_path: `/work/pinquote/${path}` } });

describe("the guard blocks", () => {
  it.each([
    ["a push to main", bash("git push origin main")],
    ["a force-push", bash("git push --force origin pq-02-day0-read")],
    ["a merge", bash("git merge pq-02-day0-read")],
    ["a merge of main", bash("git merge main")],
    ["a merge with --no-ff", bash("git merge --no-ff x")],
    ["a pull request merge", bash("gh pr merge 3")],
    ["a hard reset", bash("git reset --hard HEAD~1")],
    ["a rebase", bash("git rebase main")],
    ["npm i", bash("npm i left-pad")],
    ["npm install", bash("npm install")],
    ["npx -y", bash("npx -y create-next-app")],
    ["printing a secrets file", bash("cat .env.local")],
    ["Read of a secrets file", file("Read", ".env.local")],
    ["Edit of the settings", file("Edit", ".claude/settings.json")],
    ["input that is not JSON", "not json"],
  ])("%s", (_, input) => {
    const { status, stderr } = guard(input);
    expect(status).toBe(2);
    expect(stderr).toContain("Blocked by the project's guard");
  });
});

describe("the guard allows", () => {
  it.each([
    ["a push of the round branch", bash("git push -u origin pq-02-day0-read")],
    ["a fast-forward pull", bash("git pull --ff-only")],
    ["reading the merge base", bash("git merge-base main HEAD")],
    ["a log of the merges", bash("git log --merges")],
    ["the checks", bash("npm run verify")],
    ["printing the example settings file", bash("cat .env.local.example")],
    ["a commit message that mentions the secrets file", bash('git commit -m "PQ-02: say how .env.local is read"')],
    ["a search for process.env", bash("grep -rn process.env src")],
    ["Read of the guard itself", file("Read", ".claude/hooks/guard.mjs")],
    ["Edit of a source file", file("Edit", "src/app/page.tsx")],
  ])("%s", (_, input) => {
    const { status, stderr } = guard(input);
    expect([status, stderr]).toEqual([0, ""]);
  });
});
