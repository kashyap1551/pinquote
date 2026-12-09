import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

// npm run approve-sheet (PQ-24): writes private/approve.html, one file with every DRAFT sentence of docs/WORDS-TO-APPROVE.md, grouped as the
// list groups them, each with the sentence before and after it, for the owner to approve or change. At the end it adds the questions at the
// top of private/CASE-STUDY-SITE.md, if that file exists. The file is not committed (private/ is git-ignored) and asks for nothing outside itself.
// It reads two files and builds nothing, so it needs no `npm run verify` first. Adapted from the owner's site sheet (read only).

export type Row = { n: number; text: string; where: string; round: string; group: string; before: string; after: string };
export type Question = { n: number; ask: string; detail: string; changes: string };

export const escapeHtml = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

/**
 * Every row of the word list, in the order it stands, with its group (the heading above it).
 * Every row of this list is DRAFT: a row the owner approves moves to tests/fixtures/approved-words.json and leaves the list (see its first lines).
 * shortcut: the sentence "before" and "after" a row is its neighbour in the list's own order, not the one beside it on the page; upgrade when a
 * page is more than a row's group can show.
 */
export function draftRows(list: string): Row[] {
  let group = "";
  const found: Omit<Row, "before" | "after">[] = [];
  for (const line of list.split("\n")) {
    if (line.startsWith("## ")) group = line.slice(3).replaceAll('"', "").trim();
    else if (/^\| \d+ \|/.test(line)) {
      // The same cut as tests/words.test.ts: four cells between " | ".
      const [number, text, where, round] = line.slice(2, -2).split(" | ");
      found.push({ n: Number(number), text, where, round, group });
    }
  }
  return found.map((row, i) => ({
    ...row,
    before: found[i - 1]?.group === row.group ? found[i - 1].text : "",
    after: found[i + 1]?.group === row.group ? found[i + 1].text : "",
  }));
}

/** The numbered questions of the block at the top of the case study ("> 1. **question** detail *Changes: ...*"). None when there is no block. */
export function parseQuestions(markdown: string): Question[] {
  const out: Question[] = [];
  for (const line of markdown.split("\n")) {
    const match = /^> (\d+)\. \*\*(.+?)\*\*\s*(.*)$/.exec(line);
    if (!match) continue;
    const changes = /\*(Changes:[^*]*)\*\s*$/.exec(match[3]);
    out.push({ n: Number(match[1]), ask: match[2], detail: (changes ? match[3].slice(0, changes.index) : match[3]).trim(), changes: changes ? changes[1] : "" });
  }
  return out;
}

const STYLE = `
:root{color-scheme:light dark;--bg:#fafaf7;--text:#161a18;--muted:#6b726e;--line:#d6d9d4;--card:#fff;--accent:#0a7d5c;--ok:#e3f3ec;--edit:#fdf0d8}
@media (prefers-color-scheme:dark){:root{--bg:#0d0f0e;--text:#ecefe9;--muted:#98a09b;--line:#2c322f;--card:#151917;--accent:#37e0b0;--ok:#12332a;--edit:#3a2e12}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:17px/1.5 system-ui,sans-serif;padding-bottom:9rem}
header,main{max-width:46rem;margin:0 auto;padding:0 1rem}
h1{font-size:1.6rem;margin:1.5rem 0 .5rem}
h2{font-size:1.25rem;margin:0}
.group{margin-top:2.5rem}
.head{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;justify-content:space-between;position:sticky;top:0;background:var(--bg);padding:.75rem 0;border-bottom:1px solid var(--line);z-index:1}
ol{list-style:none;padding:0;margin:1rem 0 0}
.row{background:var(--card);border:1px solid var(--line);border-left-width:6px;border-radius:8px;padding:.75rem 1rem;margin-bottom:.75rem}
.row[data-state=a]{border-left-color:var(--accent);background:var(--ok)}
.row[data-state=c]{border-left-color:#d99a1a;background:var(--edit)}
.ctx{color:var(--muted);font-size:.9rem;margin:0}
.sentence{font-size:1.1rem;margin:.35rem 0;font-weight:600}
.where{color:var(--muted);font-size:.85rem;margin:.25rem 0 .5rem}
.buttons{display:flex;gap:.5rem}
button{font:inherit;min-height:44px;padding:.4rem 1rem;border-radius:8px;border:1px solid var(--accent);background:transparent;color:var(--text);cursor:pointer}
button[aria-pressed=true]{background:var(--accent);color:var(--bg);font-weight:600}
button:disabled{opacity:.45;cursor:default}
button:focus-visible,textarea:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
textarea{width:100%;min-height:5rem;margin-top:.5rem;font:inherit;padding:.5rem;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--text)}
.change label,.ask label{display:block;margin-top:.5rem;font-size:.9rem;color:var(--muted)}
.bar{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-top:2px solid var(--accent);padding:.6rem 1rem;z-index:2}
.bar>div{max-width:46rem;margin:0 auto;display:flex;flex-wrap:wrap;gap:.5rem 1rem;align-items:center}
#count{font-weight:700;margin:0;flex:1 1 14rem}
#message{margin:.25rem auto 0;max-width:46rem}
#out{max-width:46rem;margin:.4rem auto 0;display:block;min-height:3.5rem}
#dropped{background:var(--edit);padding:.5rem .75rem;border-radius:8px}
@media (max-width:30rem){.buttons button{flex:1}}
`;

/** The sheet. `list` is the word list; `questions` are the owner's questions (none leaves the group out). */
export function buildSheet(list = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8"), questions: Question[] = readQuestions()): { html: string; rows: Row[]; questions: Question[] } {
  const rows = draftRows(list);
  const groups = [...new Set(rows.map((row) => row.group))];
  const words = rows.reduce((sum, row) => sum + row.text.split(/\s+/).length, 0);
  const item = (row: Row) => `<li class="row" data-row="${row.n}" data-group="${escapeHtml(row.group)}">
${row.before ? `<p class="ctx">${escapeHtml(row.before)}</p>` : ""}<p class="sentence">${escapeHtml(row.text)}</p>
${row.after ? `<p class="ctx">${escapeHtml(row.after)}</p>` : ""}<p class="where">No. ${row.n}. ${escapeHtml(row.where)}. Added in ${escapeHtml(row.round)}.</p>
<div class="buttons"><button type="button" data-act="a" aria-pressed="false">Approve</button><button type="button" data-act="c" aria-pressed="false">Change</button></div>
<div class="change" hidden><label>Your own words for No. ${row.n}<textarea rows="3"></textarea></label></div>
</li>`;
  const section = (group: string) => {
    const mine = rows.filter((row) => row.group === group);
    return `<section class="group"><div class="head"><h2>${escapeHtml(group)} (${mine.length})</h2><button type="button" data-all="${escapeHtml(group)}">Approve all ${mine.length} on this page</button></div>
<ol>
${mine.map(item).join("\n")}
</ol></section>`;
  };
  const ask = (q: Question) => `<li class="row" data-q="${q.n}">
<p class="sentence">${q.n}. ${escapeHtml(q.ask)}</p>
${q.detail ? `<p class="ctx">${escapeHtml(q.detail)}</p>` : ""}${q.changes ? `<p class="where">${escapeHtml(q.changes)}</p>` : ""}
<div class="ask"><label>Your answer to question ${q.n}<textarea rows="2"></textarea></label></div>
</li>`;
  const asked = questions.length
    ? `<section class="group"><div class="head"><h2>Questions (${questions.length})</h2></div>
<ol>
${questions.map(ask).join("\n")}
</ol></section>`
    : "";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Approve the words</title><style>${STYLE}</style></head>
<body>
<header><h1>Approve the words of Pinquote</h1>
<p>${rows.length ? `${rows.length} sentences, about ${Math.max(1, Math.ceil(words / 200))} minutes to read. Each stands among its neighbours, which are in grey. Press Approve, or Change and write your own words. Your ticks stay in this browser, so you can stop and come back. The README is also still a draft: read it where it is.` : "No sentence is waiting for approval."}</p>
<noscript><p>This sheet needs JavaScript to tick.</p></noscript>
<p id="dropped" role="status" hidden></p></header>
<main>
${groups.map(section).join("\n")}
${asked}
</main>
<div class="bar"><div><p id="count">${rows.length} left</p><button type="button" id="copy" disabled>Copy for the reviewer</button><button type="button" id="reset">Start over</button></div>
<p id="message" role="status"></p><textarea id="out" readonly hidden aria-label="The line for the reviewer"></textarea></div>
<script>
${readFileSync("scripts/approveSheetClient.js", "utf8")}
</script>
</body></html>
`;
  return { html, rows, questions };
}

function readQuestions(file = "private/CASE-STUDY-SITE.md"): Question[] {
  return existsSync(file) ? parseQuestions(readFileSync(file, "utf8")) : [];
}

if (process.argv[1]?.endsWith("approveSheet.ts")) {
  const sheet = buildSheet();
  mkdirSync("private", { recursive: true });
  writeFileSync("private/approve.html", sheet.html);
  console.log(`private/approve.html written: ${sheet.rows.length} sentences in ${new Set(sheet.rows.map((r) => r.group)).size} groups, ${sheet.questions.length} questions`);
}
