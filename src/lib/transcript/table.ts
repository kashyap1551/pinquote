import type { Turn } from "./parse";

// A table (.csv) with a time, who wrote and the message, as help desks save them (PQ-67). With a column that names the conversation, one table
// holds many.

/** The cells of a table. A cell in quotes may hold the mark between cells, quotes and line ends. */
export function cellsOf(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const head = clean.split(/\r?\n/, 1)[0];
  const mark = [",", ";", "\t"].map((m) => ({ m, n: head.split(m).length })).sort((a, b) => b.n - a.n)[0].m;
  const rows: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const row = rows[rows.length - 1];
    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (clean[i + 1] === '"') row[row.length - 1] += clean[i++];
      else quoted = false;
    } else if (char === '"' && row[row.length - 1] === "") quoted = true;
    else if (char === mark) row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }
  return rows.filter((row) => row.some((cell) => cell.trim()));
}

const COLUMNS = {
  time: /^(date|time|timestamp|datetime|date ?time|created|created at|sent|sent at|datum|zeit|zeitpunkt|fecha|hora)$/,
  author: /^(author|author name|from|from name|sender|sender name|speaker|name|user|written by|von|absender|autor|remitente|de)$/,
  message: /^(message|text|body|comment|content|message text|message body|nachricht|mensaje|texto)$/,
  talk: /^(conversation|conversation id|conversation number|ticket|ticket id|ticket number|thread|thread id|chat|chat id|case|case id|case number)$/,
} as const;

/** The conversations of a table, in the order they first appear, or null when its first row does not name the three columns. */
export function tableTalks(text: string): { name: string; turns: Turn[] }[] | null {
  const [head = [], ...rows] = cellsOf(text);
  const names = head.map((cell) => cell.trim().toLowerCase().replace(/[_\-\s]+/g, " "));
  const at = (column: keyof typeof COLUMNS) => names.findIndex((name) => COLUMNS[column].test(name));
  const [time, author, message, talk] = [at("time"), at("author"), at("message"), at("talk")];
  if (time < 0 || author < 0 || message < 0) return null;
  const talks = new Map<string, Turn[]>();
  for (const row of rows) {
    const cell = (i: number) => (row[i] ?? "").replace(/\s+/g, " ").trim();
    const turn = { speaker: cell(author), text: cell(message), start: cell(time) };
    if (!turn.speaker || !turn.text) continue;
    const name = talk < 0 ? "" : cell(talk);
    talks.set(name, [...(talks.get(name) ?? []), turn]);
  }
  return [...talks].map(([name, turns]) => ({ name, turns }));
}
