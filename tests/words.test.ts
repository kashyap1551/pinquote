import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as wording from "@/app/wording";
import prepared from "@/demo/ask.json";
import { REFUSALS } from "@/lib/transcript/gate";
import { defaultCustomerWarning, parseTranscript } from "@/lib/transcript/parse";
import { EMAIL_REMOVED, PHONE_REMOVED, redactTranscript } from "@/lib/transcript/redact";
import approvedWords from "./fixtures/approved-words.json";

// Every sentence a visitor can see is either approved by the owner or listed in docs/WORDS-TO-APPROVE.md (CLAUDE.md, rule 9). A new or
// changed sentence is in neither, and fails here.

/** What each sentence with a blank in it is called with, to write it out. A new one without an entry fails the first test. */
const SAMPLES: Record<string, unknown[][]> = {
  "DEMO.note": [["{n}"]],
  "DEMO.counting": [["{n}", 1], ["{n}", "{all}"]],
  "DEMO.scoreLine": [[3, 2, 1]],
  "DEMO.customers": [[1], ["{n}"]],
  "DEMO.findings": [[1], ["{n}"]],
  "DEMO.score": [["{score}"]],
  "DEMO.lines": [[["{line}"]], [["{line}", "{line}"]]],
  "DEMO.callWith": [["{name}"]],
  "DEMO.cameUp": [["{theme}", "{n}", 1], ["{theme}", "{n}", "{all}"]],
  "DEMO.callCount": [[1], ["{n}"]],
  "DEMO.quoteCount": [[1], ["{n}"]],
  "DEMO.counted": [[[], []]],
  "DEMO.saidAbout": [["{theme}"]],
  "DEMO.allOf": [["{n}"]],
  "DEMO.whoRaised": [["{theme}"]],
  "DEMO.planName": [["{plan}"], [""]],
  "DEMO.ofAll": [["{n}", "{all}"]],
  "DEMO.customersWord": [[1], [2]],
  "DEMO.brief.filters": [[[]], [["{filters}"]]],
  "ASK.dropped": [[1], ["{n}"]],
  "FEEDBACK.marked": [["quote"], ["theme"], ["severity"], ["not_real"]],
  "FEEDBACK.kept": [[0], [1], ["{n}"]],
  "LIVE.call": [["{n}"]],
  "LIVE.remove": [["{n}"]],
  "LIVE.leftOut": [[1], ["{n}"]],
  "LIVE.removed": [[1, 1], ["{n}", "{n}"]],
  "LIVE.note": [[1, 0], [2, 1], [2, 2]],
};

function written(value: unknown, path: string): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") {
    if (!SAMPLES[path]) throw new Error(`${path} has a blank: say in SAMPLES what to call it with.`);
    return SAMPLES[path].map((args) => (value as (...a: unknown[]) => string)(...args));
  }
  return Object.entries(value as object).flatMap(([key, inner]) => written(inner, Array.isArray(value) ? path : `${path}.${key}`));
}

const renamed = redactTranscript(parseTranscript("sam@example.com: hello\nDana: hello")).transcript.speakers[0];

const inCode = new Set([
  ...Object.entries(wording).flatMap(([name, value]) => written(value, name)),
  ...Object.values(REFUSALS),
  defaultCustomerWarning("{name}"),
  EMAIL_REMOVED,
  PHONE_REMOVED,
  renamed,
  ...prepared.examples.flatMap((example) => [example.question, ...example.sentences.map((s) => s.text)]),
]);

const rows = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8")
  .split("\n")
  .filter((line) => /^\| \d/.test(line))
  .map((line) => line.slice(2, -2).split(" | "));
const listed = rows.map((row) => row[1]);
const approved: string[] = approvedWords.approved;

describe("the words a visitor can see", () => {
  it("are each approved, or listed to be approved", () => {
    expect([...inCode].filter((words) => !listed.includes(words) && !approved.includes(words))).toEqual([]);
  });

  it("are listed exactly, once each, with where they show and the round", () => {
    for (const row of rows) {
      expect(row, row[0]).toHaveLength(4);
      expect(row[2].length, row[0]).toBeGreaterThan(0);
      expect(row[3], row[0]).toMatch(/^PQ-\d\d/);
    }
    expect(rows.map((row) => Number(row[0]))).toEqual(rows.map((_, i) => i + 1));
    expect(listed.filter((words) => !inCode.has(words) || approved.includes(words) || listed.indexOf(words) !== listed.lastIndexOf(words))).toEqual([]);
    expect(approved.filter((words) => !inCode.has(words))).toEqual([]);
  });

  it("are written in no page itself, where this test could not see them", () => {
    const found: string[] = [];
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((file) => file.endsWith(".tsx"));
    for (const file of files) {
      const source = ts.createSourceFile(file, readFileSync(join("src", file), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const note = (words: string) => /\p{L}{2}/u.test(words) && found.push(`${file}: ${words.trim()}`);
      const visit = (node: ts.Node) => {
        if (ts.isJsxText(node)) note(node.text);
        if (ts.isJsxExpression(node) && node.expression && ts.isStringLiteralLike(node.expression) && !ts.isJsxAttribute(node.parent)) note(node.expression.text);
        if (ts.isJsxAttribute(node) && /^(aria-label|aria-description|alt|title|placeholder)$/.test(node.name.getText()) && node.initializer && ts.isStringLiteral(node.initializer)) note(node.initializer.text);
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    expect(files.length).toBeGreaterThan(10);
    expect(found).toEqual([]);
  });
});
