import { customerName, DESK_US, NOTHING_LEFT, ownText, type LeftOut, type Totals } from "./desk";
import type { Turn } from "./parse";

// A table (.csv) with a time, who wrote and the message, as help desks save them (PQ-67). With a column that names the conversation, one table
// holds many. A table of a help desk can say which rows are internal notes or automatic messages, and who of the two wrote (PQ-86): such rows
// are never taken, and neither is one that the column leaves unclear.

/**
 * The cells of a table. A cell in quotes may hold the mark between cells, quotes and line ends. `broken`: a quote is never closed, or is closed
 * in the middle of a cell (PQ-91): then nobody can tell where a message ends, and a note could ride along in a customer's words.
 */
function scan(text: string): { rows: string[][]; broken: boolean } {
  const clean = text.replace(/^\uFEFF/, "");
  const head = clean.split(/\r?\n/, 1)[0];
  const mark = [",", ";", "\t"].map((m) => ({ m, n: head.split(m).length })).sort((a, b) => b.n - a.n)[0].m;
  const rows: string[][] = [[""]];
  let quoted = false;
  let broken = false;
  const endsCell = (at: number) => {
    while (clean[at] === " " || (clean[at] === "\t" && mark !== "\t")) at++;
    return at >= clean.length || clean[at] === mark || clean[at] === "\r" || clean[at] === "\n";
  };
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const row = rows[rows.length - 1];
    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (clean[i + 1] === '"') row[row.length - 1] += clean[i++];
      else {
        quoted = false;
        broken ||= !endsCell(i + 1);
      }
    } else if (char === '"' && row[row.length - 1] === "") quoted = true;
    else if (char === mark) row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }
  return { rows: rows.filter((row) => row.some((cell) => cell.trim())), broken: broken || quoted };
}

export const cellsOf = (text: string): string[][] => scan(text).rows;

const A_TIME = /^\s*"?(\d{1,4}[./-]\d{1,2}[./-]\d{1,4}|\d{10,13}\b)/;

/**
 * A stray quote can also close rightly, at the end of a later row, and take that row into a cell. It shows: a line inside the cell reads like a
 * row, with as many marks as one and a time where the time stands. shortcut: a message that quotes rows of a table is refused too.
 */
function swallowed(rows: readonly string[][], head: string, columns: number, time: number): boolean {
  const mark = [",", ";", "\t"].map((m) => ({ m, n: head.split(m).length })).sort((a, b) => b.n - a.n)[0].m;
  return rows.some((row) => row.some((cell) => cell.includes("\n") && cell.split("\n").slice(1).some((line) => {
    const parts = line.split(mark);
    return parts.length >= columns && A_TIME.test(parts[time] ?? "");
  })));
}

/** A table whose quotes don't hold together (PQ-91). */
export function brokenTable(text: string): boolean {
  const { rows: [head = [], ...rows], broken } = scan(text);
  if (broken) return true;
  const time = head.findIndex((name) => COLUMNS.time.test(name.trim().toLowerCase().replace(/[_\-\s#.:]+/g, " ").trim()));
  return time >= 0 && head.length > 2 && swallowed(rows, text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0], head.length, time);
}

const COLUMNS = {
  time: /^(date|time|timestamp|datetime|date ?time|created|created at|create date|created date|created time|date created|sent|sent at|sent date|datum|zeit|zeitpunkt|erstellt|erstellt am|fecha|hora|fecha de creación|date de création|créé le|data|data de criação|datum\/tijd|aangemaakt)$/,
  author: /^(author|author name|from|from name|sender|sender name|speaker|name|user|written by|von|absender|autor|remitente|de|auteur|expéditeur|autore|mittente|afzender)$/,
  message: /^(message|text|body|comment|content|message text|message body|comment body|plain body|html body|body html|nachricht|nachrichtentext|mensaje|texto|texte|testo|messaggio|bericht|mensagem)$/,
  talk: /^(conversation|conversation id|conversation number|ticket|ticket id|ticket number|ticketnummer|id du ticket|id de ticket|id ticket|thread|thread id|chat|chat id|case|case id|case number|(ticket|case|conversation|chat|thread|request|issue) (no|nr|num|key|ref|reference)|(request|issue|interaction|session|contact) (id|number))$/,
} as const;

// Columns that say what a row is (PQ-86), and what may stand in them.
const PUBLIC = /^(public|is public|public comment|öffentlich|publique|público)$/;
const PRIVATE = /^(private|is private|internal|is internal|internal note|private note|intern|privat|privé|privado|interne)$/;
const VISIBILITY = /^(visibility|sichtbarkeit|visibilité|visibilidad)$/;
const KIND = /^(type|message type|comment type|entry type|note type|kind|typ)$/;
const AUTOMATIC = /^(auto|automated|automatic|is automated|is automatic|auto generated|automatisch)$/;
const ROLE = /^(author type|sender type|author role|sender role|role|from type|user type|direction|absendertyp)$/;
const BY_US = /^(from agent|is agent|is from agent)$/;
const BY_THEM = /^(incoming|is incoming)$/;
// Under these names a column can only be a yes or a no: what it leaves unclear is not taken (PQ-91). "Internal note" can hold the note's words.
const FLAG_ONLY = /^(private|is private|internal|is internal|intern|privat|privé|privado|interne|public|is public|öffentlich|publique|público)$/;
/** Words that such a column may hold instead of a yes or a no. */
const OPEN = /^(public|external|öffentlich|publique|público)$/;
const CLOSED = /^(private|internal|intern|privat|privé|privado|interne)$/;
const YES = /^(true|yes|y|1|x|ja|oui|sí|si|sim|wahr)$/;
const NO = /^(false|no|n|0|nein|non|não|falsch)$/;
const US = /^(agent|admin|staff|team|teammate|support|employee|operator|outgoing|outbound|mitarbeiter|agente)$/;
const THEM = /^(customer|end user|enduser|contact|requester|visitor|client|user|lead|incoming|inbound|kunde|cliente)$/;
const MACHINE = /^(system|bot|automation|automated|automatic|trigger|rule|auto)$/;
// A column of kinds: what names one, and what in it is a message that was sent. Anything else in such a column is not taken (PQ-91).
const KIND_WORD = /\b(reply|message|comment)\b|note|notiz|intern|private/;
const SENT = /reply|response|message|mail|answer|chat|sms|whatsapp|call|comment|public|incoming|outgoing|inbound|outbound|description|ticket|question|antwort|nachricht|frage|réponse|respuesta|mensaje|bericht/;
// A table of one row for each ticket: who opened it, and what they wrote.
const DESCRIPTION = /^(description|ticket description|ticket body|beschreibung|descripción|descrizione|omschrijving|descrição)$/;
const REQUESTER = /^(requester|requester name|requester email|customer|customer name|contact|contact name|kunde|solicitante|demandeur|richiedente|aanvrager)$/;
const TICKET_ID = /^(record id|id)$/;
const CHANNEL = /^(source|channel|via|quelle|kanal)$/;
const NOT_WRITTEN = /phone|telefon|outbound|agent/;

export type TableTalk = {
  name: string;
  turns: Turn[];
  unsure?: true;
  review?: { reply: string | null };
  /** What a help desk's columns said. `ours`: null when no column says who wrote; then the team's names decide, as for any table. */
  desk?: { ours: string[] | null; agent: string; customer: string; left: Omit<LeftOut, "noCustomer"> };
};
/** A column of stars or a rating: with no column that names a conversation, each row is a review of its own. */
const RATING = /^(rating|stars|star rating|review score|review rating|bewertung|sterne|valoración|puntuación|estrellas)$/;
/** What review sites call the date, the writer and the words. Looked at only beside a column of stars. */
const REVIEW = {
  time: /^(review date|date of review|posted|posted on|submitted|submitted on|published|published on|visit date|date of visit)$/,
  author: /^(reviewer|reviewer name|review author|guest|guest name|customer|customer name|client|nickname|display name)$/,
  message: /^(review|review text|review body|review comment|comments|feedback|your review|content of review)$/,
} as const;
const REPLY = /^(reply|response|owner reply|owner response|our reply|business reply|antwort|respuesta)$/;
const REPLIER = /^(replied by|reply by|reply author|responded by)$/;
const REPLIED = /^(reply date|replied at|response date)$/;
/** May name the conversation, or only the message or what it is about: it counts when several messages share one and nothing clearer is there. */
const MAYBE_TALK = /^(request|issue|id|order|order id|order number|order no|reference|ref|number|no|nr|vorgang|vorgangsnummer|caso|folio)$/;

const word = (value: string) => value.trim().toLowerCase().replace(/[_-]+/g, " ");

/** The conversations alone. */
export const tableTalks = (text: string): TableTalk[] | null => readTable(text)?.talks ?? null;

/**
 * The conversations of a table, in the order they first appear (`unsure`: the column may name something else), or null when its first row does
 * not name the columns that are needed: a time, who wrote and the message, or for one row each ticket a ticket, a customer and a description.
 */
export function readTable(text: string): { talks: TableTalk[]; totals?: Totals } | null {
  if (brokenTable(text)) return null;
  const [head = [], ...written] = cellsOf(text);
  // A row that stands twice, cell for cell, is one message that was saved twice (PQ-91).
  const rows = [...new Map(written.map((row) => [JSON.stringify(row), row])).values()];
  const names = head.map((cell) => cell.trim().toLowerCase().replace(/[_\-\s#.:]+/g, " ").trim());
  const at = (column: keyof typeof COLUMNS) => names.findIndex((name) => COLUMNS[column].test(name));
  const shares = (i: number) => {
    const values = rows.map((row) => (row[i] ?? "").trim()).filter(Boolean);
    return values.length > 1 && new Set(values).size <= values.length / 2;
  };
  const column = (pattern: RegExp) => names.findIndex((name) => pattern.test(name));
  const valueIn = (row: string[], i: number) => (i < 0 ? "" : (row[i] ?? "").replace(/\s+/g, " ").trim());
  const rated = column(RATING) >= 0;
  const [time, author, message] = (["time", "author", "message"] as const).map((key) => (at(key) < 0 && rated ? column(REVIEW[key]) : at(key)));
  const talk = at("talk") >= 0 ? at("talk") : names.findIndex((name, i) => MAYBE_TALK.test(name) && shares(i));

  // A column that holds no yes and no at all, such as one with the words of the notes, marks nothing.
  const marks = (pattern: RegExp) => {
    const i = column(pattern);
    const privacy = pattern === PUBLIC || pattern === PRIVATE;
    const flags = (value: string) => YES.test(value) || NO.test(value) || (privacy && (OPEN.test(value) || CLOSED.test(value)));
    return i >= 0 && ((privacy && FLAG_ONLY.test(names[i])) || rows.some((row) => flags(word(row[i] ?? "")))) ? i : -1;
  };
  const [isPublic, isPrivate, isAutomatic, byUs, byThem] = [PUBLIC, PRIVATE, AUTOMATIC, BY_US, BY_THEM].map(marks);
  const [visibility, kind, roles, requester] = [VISIBILITY, KIND, ROLE, REQUESTER].map(column);
  const role = roles >= 0 && rows.some((row) => US.test(word(row[roles] ?? "")) || THEM.test(word(row[roles] ?? ""))) ? roles : -1;
  const sided = role >= 0 || byUs >= 0 || byThem >= 0;
  // "COMMENT" beside "MESSAGE" is what one program calls an internal note.
  const kinds = new Set(kind < 0 ? [] : rows.map((row) => word(row[kind] ?? "")));
  const notesByKind = [...kinds].some((value) => /note|notiz|intern|private/.test(value)) || (kinds.has("comment") && kinds.has("message"));
  const marked = isPublic >= 0 || isPrivate >= 0 || visibility >= 0 || notesByKind;

  const leftOut = (row: string[]): "notes" | "auto" | "unknown" | null => {
    const flag = (i: number) => word(row[i] ?? "");
    const [shown, hidden] = [isPublic >= 0 ? flag(isPublic) : "", isPrivate >= 0 ? flag(isPrivate) : ""];
    if (isPublic >= 0 && !YES.test(shown) && !OPEN.test(shown)) return NO.test(shown) || CLOSED.test(shown) ? "notes" : "unknown";
    if (isPrivate >= 0 && !NO.test(hidden) && !OPEN.test(hidden)) return YES.test(hidden) || CLOSED.test(hidden) ? "notes" : "unknown";
    if (visibility >= 0 && !/^(public|external|customer|öffentlich|publique|público)$/.test(flag(visibility))) return /intern|private|privat/.test(flag(visibility)) ? "notes" : "unknown";
    if (kind >= 0 && (/note|notiz|intern|private/.test(flag(kind)) || (kinds.has("message") && flag(kind) === "comment"))) return "notes";
    // Where this column says what a row is, a row that leaves it empty or says something unknown could be a note.
    if (kind >= 0 && [...kinds].some((value) => KIND_WORD.test(value)) && !SENT.test(flag(kind))) return "unknown";
    // A mark too many moves every cell after it (PQ-91).
    if ((marked || sided) && row.slice(head.length).some((cell) => cell.trim())) return "unknown";
    if ((kind >= 0 && MACHINE.test(flag(kind))) || (isAutomatic >= 0 && YES.test(flag(isAutomatic))) || (role >= 0 && MACHINE.test(flag(role)))) return "auto";
    return null;
  };
  const sideOf = (row: string[]): "us" | "them" | null => {
    const flag = (i: number) => word(row[i] ?? "");
    if (role >= 0) return US.test(flag(role)) ? "us" : THEM.test(flag(role)) ? "them" : null;
    if (byUs >= 0) return YES.test(flag(byUs)) ? "us" : NO.test(flag(byUs)) ? "them" : null;
    return YES.test(flag(byThem)) ? "them" : NO.test(flag(byThem)) ? "us" : null;
  };

  // A colleague written like a customer of the same file would be taken for that customer.
  const theirNames = new Set(sided ? rows.flatMap((row) => (sideOf(row) === "them" ? [valueIn(row, author), valueIn(row, requester)] : [])) : []);
  const talks = new Map<string, Turn[]>();
  const counts = new Map<string, Omit<LeftOut, "noCustomer">>();
  const sides = new Map<string, { ours: Set<string>; theirs: string[] }>();
  const countsOf = (name: string) => counts.get(name) ?? counts.set(name, { notes: 0, auto: 0, unknown: 0, empty: 0 }).get(name)!;
  const sum = (extra: Partial<Totals>, kept: TableTalk[]): Totals => {
    const left = { ...NOTHING_LEFT };
    for (const one of counts.values()) for (const key of ["notes", "auto", "unknown", "empty"] as const) left[key] += one[key];
    const there = new Set(kept.map((one) => one.name));
    left.noCustomer = [...counts.keys()].filter((name) => !there.has(name)).length;
    return { tools: [], tickets: kept.length, messages: kept.reduce((n, one) => n + one.turns.length, 0), left, ...extra };
  };

  const description = column(DESCRIPTION);
  const ticket = talk >= 0 ? talk : column(TICKET_ID);
  if (message < 0 && description >= 0 && requester >= 0 && ticket >= 0) {
    const channel = column(CHANNEL);
    const kept: TableTalk[] = rows.flatMap((row, i) => {
      const name = valueIn(row, ticket) || `row ${i + 2}`;
      const left = countsOf(name);
      const out = leftOut(row) ?? (channel >= 0 && NOT_WRITTEN.test(word(row[channel] ?? "")) ? "unknown" : null);
      const said = out ? "" : ownText(row[description] ?? "");
      if (out) left[out]++;
      else if (!said) left.empty++;
      if (!said) return [];
      const customer = customerName(valueIn(row, requester), `table ${valueIn(row, requester) || name}`);
      return [{ name, turns: [{ speaker: customer, text: said, start: valueIn(row, time) }], desk: { ours: [], agent: "", customer, left } }];
    });
    return { talks: kept, totals: sum({ perTicket: true }, kept) };
  }

  if (time < 0 || message < 0 || (author < 0 && !sided)) return null;
  const writers = new Set(rows.map((row) => (row[author] ?? "").trim()));
  if (talk < 0 && rated && rows.length > 1 && writers.size >= rows.length * 0.8) {
    const [reply, by, when] = [column(REPLY), column(REPLIER), column(REPLIED)];
    return {
      talks: rows.flatMap((row, i) => {
        const cell = (at: number) => valueIn(row, at);
        const review = { speaker: cell(author), text: cell(message), start: cell(time) };
        if (!review.speaker || !review.text) return [];
        // The name in the reply column is one of ours; with none, the reply is still ours.
        const replier = cell(reply) ? cell(by) || "Our side" : null;
        const turns = replier ? [review, { speaker: replier, text: cell(reply), start: cell(when) || review.start }] : [review];
        return [{ name: `row ${i + 2}`, turns, review: { reply: replier } }];
      }),
    };
  }
  for (const row of rows) {
    const name = valueIn(row, talk);
    const raw = (row[message] ?? "").trim();
    const writer = valueIn(row, author);
    if (!raw || (!writer && !sided)) continue;
    const out = leftOut(row);
    const side = sided ? sideOf(row) : null;
    const left = countsOf(name);
    if (out || (sided && !side)) {
      left[out ?? "unknown"]++;
      continue;
    }
    const said = ownText(raw);
    if (!said) {
      left.empty++;
      continue;
    }
    let speaker = writer;
    if (sided) {
      const held = sides.get(name) ?? sides.set(name, { ours: new Set(), theirs: [] }).get(name)!;
      // One name for both sides would make one of the two of ours.
      speaker = side === "them" ? customerName(writer || valueIn(row, requester), `table ${name}`) : /\p{L}/u.test(writer) && !writer.includes("@") && !theirNames.has(writer) ? writer : DESK_US;
      if (side === "us") held.ours.add(speaker);
      else held.theirs.push(speaker);
    }
    const turn = { speaker, text: said, start: valueIn(row, time) };
    const turns = talks.get(name);
    if (turns) turns.push(turn);
    else talks.set(name, [turn]);
  }
  const unsure = talk >= 0 && at("talk") < 0;
  const kept: TableTalk[] = [...talks].flatMap(([name, turns]) => {
    const held = sides.get(name);
    if (sided && !held?.theirs.length) return [];
    const desk = { ours: held ? [...held.ours] : null, agent: held ? ([...held.ours].find((speaker) => speaker !== DESK_US) ?? "") : "", customer: held?.theirs[0] ?? "", left: countsOf(name) };
    const counted = Object.values(desk.left).some((n) => n > 0);
    return [{ name, turns, ...(unsure ? { unsure } : {}), ...(sided || counted ? { desk } : {}) }];
  });
  // Said once about a table of tickets that marks no internal note anywhere.
  const tickets = at("talk") >= 0 && !marked;
  const counted = [...counts.values()].some((one) => Object.values(one).some((n) => n > 0));
  return { talks: kept, ...(sided || counted || tickets ? { totals: sum(tickets ? { unmarked: true } : {}, kept) } : {}) };
}
