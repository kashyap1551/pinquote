import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chooseOurs, conversationOf, customerKey, problemOf, readDraft, type Conversation, type ConversationType, type SalesResult } from "../business/conversation";
import { fold, teamOf } from "../business/team";

// The invented company's conversations, read from disk for the checks and the paid runs (PQ-58, PQ-59). Scripts and tests only.
// Nothing here prints a word of a conversation. The 40 held-out conversations stay in private/ and are read by scripts only.

export const FIXTURES = join("fixtures", "rotaplum");
export const PRIVATE = join("private", "rotaplum");

export type Row = { id: string; file: string; date: string; type: ConversationType; result: SalesResult; customer: string; person: string; speaker: string; layout: string };

/** One line of a CSV file, with quotes. */
const cells = (row: string): string[] => [...row.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] === undefined ? m[2] : m[1].replace(/""/g, '"')));

export function readRows(folder: string, table = join(folder, "conversations.csv")): Row[] {
  const [head, ...rest] = readFileSync(table, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).map(cells);
  const at = (row: string[], name: string) => row[head.indexOf(name)] ?? "";
  return rest.map((row) => ({
    id: at(row, "id"),
    file: at(row, "file"),
    date: at(row, "date"),
    type: at(row, "type") === "sales call" ? "sales" : "service",
    result: at(row, "sales result") as SalesResult,
    // "Whitlock's Diner, Ohio, USA, 34 staff": the company is what stands before the first comma.
    customer: at(row, "customer").split(",")[0],
    person: at(row, "our person"),
    speaker: at(row, "our speaker in the file"),
    layout: at(row, "layout"),
  }));
}

/** A row's file: by the number in front, because a name with an accent may be spelled differently on disk. */
export function fileOf(folder: string, id: string): string {
  const file = readdirSync(folder).find((name) => name.startsWith(`${id} `));
  if (!file) throw new Error(`Conversation ${id} has no file.`);
  return file;
}

export type Item = { row: Row; text: string; name: string };

export const readSet = (folder: string, table?: string): Item[] =>
  readRows(folder, table).map((row) => {
    const name = fileOf(folder, row.id);
    return { row, name, text: readFileSync(join(folder, name), "utf8") };
  });

/** Round 1, and with `all` the 40 held-out conversations too: from fixtures once they are public, else from private/. */
export function readConversations(all: boolean): Item[] {
  if (!all) return readSet(join(FIXTURES, "round-1"));
  const held = [join(FIXTURES, "held-out"), join(PRIVATE, "held-out")].find((folder) => existsSync(folder));
  if (!held) throw new Error("The held-out conversations are not on this computer.");
  return [...readSet(join(FIXTURES, "round-1")), ...readSet(held)];
}

export const readBusiness = (): string => readFileSync(join(FIXTURES, "business.md"), "utf8");

/** What the reader got wrong about a file, held against its row. Empty: all of it is right. */
export function wrongIn({ row, text, name }: Item, business: string): string[] {
  const team = teamOf(business);
  let draft = readDraft(name, text, team);
  const wrong: string[] = [];
  // A label such as "Speaker 1" matches no name, and then the reader must ask.
  if (row.speaker !== row.person) {
    if (draft.oursBy !== "none" || problemOf(draft) !== "no_side") wrong.push("our side was guessed");
    draft = chooseOurs(draft, [row.speaker], team, row.person);
  }
  if (problemOf(draft)) wrong.push(`refused: ${problemOf(draft)}`);
  if (draft.ours.length !== 1 || !fold(draft.ours[0]).startsWith(fold(row.speaker))) wrong.push("our side");
  if (draft.person !== row.person) wrong.push("our person");
  if (draft.type !== row.type) wrong.push("type");
  if (draft.date !== row.date) wrong.push("date");
  if (customerKey(draft.customer) !== customerKey(row.customer)) wrong.push("customer");
  return wrong;
}

/** A row's conversation as the person would have it after filling in the result and, for a "Speaker 1" file, our side. */
export function conversationFor({ row, text, name }: Item, business: string): Conversation {
  const team = teamOf(business);
  const read = readDraft(name, text, team);
  const draft = read.ours.length > 0 ? read : chooseOurs(read, [row.speaker], team, row.person);
  const problem = problemOf(draft);
  if (problem) throw new Error(`Conversation ${row.id} could not be read: ${problem}.`);
  return conversationOf({ ...draft, result: row.result, customer: row.customer }, row.id);
}
