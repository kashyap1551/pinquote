import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import approvedWords from "./fixtures/approved-words.json";
import { buildSheet, draftRows, escapeHtml, parseQuestions } from "../scripts/approveSheet";

// The approval sheet (PQ-24): one HTML file that shows every DRAFT sentence of docs/WORDS-TO-APPROVE.md, for the owner to approve or change.
// What the page does in a browser is scripts/approveSheetClient.js, loaded here as it is.

const realList = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8");
// Every row of the real list is DRAFT: an approved row moves to tests/fixtures/approved-words.json (see the list's first lines), and once all are
// approved the list holds no row (PQ-25). So the tests of the sheet's behaviour read this list of invented rows, which never changes.
const list = [
  "## First group",
  "",
  "| # | Words | Where it shows | Added |",
  "|---|---|---|---|",
  ...[1, 2, 3].map((n) => `| ${n} | Words number ${n}. | Here ${n} | PQ-0${n} |`),
  "",
  "## Second group",
  "",
  ...[4, 5, 6].map((n) => `| ${n} | Words number ${n}. | There ${n} | PQ-0${n} |`),
  "",
].join("\n");
const rowsOf = (markdown: string) =>
  markdown
    .split("\n")
    .filter((line) => /^\| \d+ \|/.test(line))
    .map((line) => {
      const [number, text] = line.slice(2, -2).split(" | ");
      return { number: Number(number), text };
    });
const listed = rowsOf(list);

type State = Record<string, { s: "a" | "c"; t?: string }>;
const client = new Function(`${readFileSync("scripts/approveSheetClient.js", "utf8")}\nreturn { copyText, restore, hash, ranges };`)() as {
  copyText: (state: State, answers?: Record<string, string>) => { text: string; missing: number[] };
  restore: (saved: unknown, rows: { n: number; h: string }[]) => { state: State; dropped: number };
  hash: (text: string) => string;
  ranges: (numbers: number[]) => string;
};

const QUESTIONS = `> **For the owner only.**
>
> 1. **Did anyone try it?** yes / no, and what they said. *Changes: the last two sentences of "The problem".*
> 2. **Have you felt this problem yourself?** If yes, one sentence. *Changes: adds a first sentence.*

# Pinquote`;

const sheet = buildSheet(list, parseQuestions(QUESTIONS));

describe("the rows", () => {
  it("has every DRAFT row of the list exactly once, in order", () => {
    expect(listed.length).toBeGreaterThan(0);
    expect(sheet.rows.map((r) => r.n)).toEqual(listed.map((r) => r.number));
    for (const { number, text } of listed) {
      expect(sheet.html.split(`data-row="${number}"`).length - 1, `row ${number}`).toBe(1);
      expect(sheet.html.split(`<p class="sentence">${escapeHtml(text)}</p>`).length - 1, `row ${number}`).toBe(1);
    }
  });

  it("has no approved sentence as a row, nor as a neighbour in grey, and shows every row of the real list (none, once all are approved)", () => {
    const real = buildSheet(realList, []);
    expect(real.rows.map((r) => r.n)).toEqual(rowsOf(realList).map((r) => r.number));
    for (const text of approvedWords.approved) {
      expect(real.html, text).not.toContain(`<p class="sentence">${escapeHtml(text)}</p>`);
      expect(real.html, text).not.toContain(`<p class="ctx">${escapeHtml(text)}</p>`);
    }
  });

  it("leaves out a row that is no longer in the list, and shows only the rows it is given", () => {
    const without = list.split("\n").filter((line) => !line.startsWith("| 5 |")).join("\n");
    const smaller = buildSheet(without, []);
    expect(smaller.rows.map((r) => r.n)).not.toContain(5);
    expect(smaller.html).not.toContain('data-row="5"');
    expect(smaller.rows).toHaveLength(listed.length - 1);
  });

  it("shows each row with its group, where it shows, the neighbours in the same group only, and the buttons", () => {
    const rows = draftRows(`## First\n\n| # | Words | Where it shows | Added |\n|---|---|---|---|\n| 1 | One. | Here | PQ-01 |\n| 2 | Two. | There | PQ-02 |\n\n## Second\n\n| 3 | Three. | Else | PQ-03 |\n`);
    expect(rows).toEqual([
      { n: 1, text: "One.", where: "Here", round: "PQ-01", group: "First", before: "", after: "Two." },
      { n: 2, text: "Two.", where: "There", round: "PQ-02", group: "First", before: "One.", after: "" },
      { n: 3, text: "Three.", where: "Else", round: "PQ-03", group: "Second", before: "", after: "" },
    ]);
    expect(sheet.html).toContain('data-act="a"');
    expect(sheet.html).toContain('data-act="c"');
    expect(sheet.html).toContain("<textarea");
  });

  it("writes the words as text, never as markup", () => {
    const tricky = buildSheet("## G\n\n| 1 | A <b>\"x\"</b> & 'y' | Where | PQ-01 |\n", []);
    expect(tricky.html).toContain("A &lt;b&gt;&quot;x&quot;&lt;/b&gt; &amp; &#39;y&#39;");
    expect(tricky.html).not.toContain("<b>");
  });
});

describe("the page", () => {
  it("is one file that asks for nothing outside itself", () => {
    expect(sheet.html).not.toMatch(/https?:\/\//);
    expect(sheet.html).not.toMatch(/<link\b|<img\b|<iframe\b|@import|url\(|\ssrc=|\shref=/);
    expect(sheet.html.match(/<script\b/g)).toHaveLength(1);
    expect(sheet.html).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  });

  it("works light and dark, with the controls the owner needs", () => {
    expect(sheet.html).toContain("color-scheme:light dark");
    expect(sheet.html).toContain("prefers-color-scheme:dark");
    expect(sheet.html).toContain("Copy for the reviewer");
    expect(sheet.html).toContain("Start over");
    expect(sheet.html).toContain('id="count"');
    expect(sheet.html).toContain("position:fixed");
    expect(sheet.html).toMatch(/Approve all \d+ on this page/);
    expect(sheet.html).toContain("localStorage");
    expect(sheet.html).toContain('lang="en"');
  });

  it("says when nothing is waiting", () => {
    const empty = buildSheet("# Words\n", []);
    expect(empty.html).toContain("No sentence is waiting for approval.");
    expect(empty.html).toContain('<p id="count">0 left</p>');
  });
});

describe("the questions", () => {
  it("are read from the top block of the case study, with what each changes", () => {
    expect(parseQuestions(QUESTIONS)).toEqual([
      { n: 1, ask: "Did anyone try it?", detail: "yes / no, and what they said.", changes: 'Changes: the last two sentences of "The problem".' },
      { n: 2, ask: "Have you felt this problem yourself?", detail: "If yes, one sentence.", changes: "Changes: adds a first sentence." },
    ]);
    expect(parseQuestions("# Pinquote\n\nNo block here.")).toEqual([]);
  });

  it("come last on the sheet, each with an answer box, and are left out when there are none", () => {
    expect(sheet.html).toContain('data-q="1"');
    expect(sheet.html).toContain('data-q="2"');
    expect(sheet.html.indexOf('data-q="1"')).toBeGreaterThan(sheet.html.lastIndexOf("data-row="));
    expect(sheet.html).toContain("Your answer to question 2");
    expect(buildSheet(list, []).html).not.toContain("data-q=");
  });
});

describe("the line for the reviewer", () => {
  it("is the line the round shows: approved ranges, then changes with their words", () => {
    const state: State = {};
    for (const n of [1, 2, 3, 40, 42]) state[n] = { s: "a" };
    state[41] = { s: "c", t: "new words" };
    expect(client.copyText(state).text).toBe('PINQUOTE approved: 1-3, 40, 42. Change: 41 "new words".');
  });

  it("runs only the numbers that follow each other, and sorts them", () => {
    expect(client.ranges([1, 2, 3, 5, 7, 8])).toBe("1-3, 5, 7-8");
    const state: State = { 9: { s: "a" }, 2: { s: "a" }, 3: { s: "a" } };
    expect(client.copyText(state).text).toBe("PINQUOTE approved: 2-3, 9.");
  });

  it("quotes a change safely, tidies its spaces, and sorts the changes", () => {
    const state: State = { 7: { s: "c", t: 'say  "hi"\nthere' }, 3: { s: "c", t: "x" } };
    expect(client.copyText(state).text).toBe('PINQUOTE Change: 3 "x", 7 "say \\"hi\\" there".');
  });

  it("gives no line while a change has no words, and names the numbers", () => {
    const state: State = { 5: { s: "c", t: "  " }, 1: { s: "c" }, 2: { s: "a" } };
    expect(client.copyText(state)).toEqual({ text: "", missing: [1, 5] });
  });

  it("adds each answered question as Q1: words, and skips an empty answer", () => {
    expect(client.copyText({ 4: { s: "a" } }, { 1: "no", 2: "  ", 3: "a few\nwords" }).text).toBe("PINQUOTE approved: 4. Q1: no Q3: a few words");
    expect(client.copyText({}, { 2: "yes" }).text).toBe("PINQUOTE Q2: yes");
    expect(client.copyText({}, {}).text).toBe("");
    expect(client.copyText({}).text).toBe("");
  });
});

describe("what the browser remembers", () => {
  const rows = [{ n: 1, h: client.hash("Same.") }, { n: 2, h: client.hash("Changed now.") }];

  it("keeps a tick for the same sentence and lets go of a tick for a changed one", () => {
    const saved = { 1: { s: "a", h: client.hash("Same.") }, 2: { s: "c", t: "mine", h: client.hash("Changed before.") }, 9: { s: "a", h: "x" } };
    expect(client.restore(saved, rows)).toEqual({ state: { 1: { s: "a" } }, dropped: 2 });
  });

  it("keeps a change with its words, and survives what is not an object", () => {
    expect(client.restore({ 2: { s: "c", t: "mine", h: client.hash("Changed now.") } }, rows).state).toEqual({ 2: { s: "c", t: "mine" } });
    for (const bad of [null, undefined, "x", 4, []]) expect(client.restore(bad, rows)).toEqual({ state: {}, dropped: 0 });
  });
});
