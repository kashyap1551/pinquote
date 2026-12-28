import type { Turn } from "./parse";

// What customer service tools save or give out as JSON (PQ-86): one ticket with its messages, many of them, or one per line. Only field names
// that the maker publishes are read; the pages are in docs/DECISIONS.md. A message is read only when the file says it is a public one: an
// internal note is never taken, so it can't be sent or quoted, and neither is anything whose kind or writer the file does not say.

export type Tool = "zendesk" | "freshdesk" | "intercom" | "hubspot" | "gorgias";

/** What was not taken, and why. Counts only: none of these words are kept. `noCustomer`: tickets without a word from a customer. */
export type LeftOut = { notes: number; auto: number; unknown: number; empty: number; noCustomer: number };
export const NOTHING_LEFT: LeftOut = { notes: 0, auto: 0, unknown: 0, empty: 0, noCustomer: 0 };

/** One ticket. `ours`: the speakers who are the business. `agent`: who of them answered first, for code to count with, or empty. */
export type DeskTalk = { name: string; turns: Turn[]; ours: string[]; agent: string; customer: string; left: Omit<LeftOut, "noCustomer"> };

/** What a whole file held. `unmarked`: a table that has no column for internal notes. `perTicket`: a table of one row for each ticket. */
export type Totals = { tools: Tool[]; tickets: number; messages: number; left: LeftOut; unmarked?: true; perTicket?: true; /** Somebody who answered has no name in the file. */ unnamed?: true };

export type Desk = { talks: DeskTalk[]; totals: Totals };

/** DRAFT wording: our side, when the file gives no name. */
export const DESK_US = "Customer service";

/** A table or a file may hold this many tickets' worth of objects; more is no export of a small business. */
const MAX_OBJECTS = 100_000;

type Data = Record<string, unknown>;
const isData = (value: unknown): value is Data => typeof value === "object" && value !== null && !Array.isArray(value);
const list = (value: unknown): Data[] => (Array.isArray(value) ? value.filter(isData) : []);
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const id = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value) : "");

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…", euro: "€", pound: "£", uuml: "ü", ouml: "ö", auml: "ä", szlig: "ß", eacute: "é" };
const TAG = /<\/?(p|br|div|span|a|ul|ol|li|table|tbody|tr|td|th|html|head|body|blockquote|strong|b|i|u|em|img|font|h[1-6]|pre|code|hr|style|meta)(\s[^<>]*)?\/?>/i;

/** Without the parts between a tag and its end, the end missing: all that follows. No pattern that could run long on a bad file. */
function without(html: string, tag: string): string {
  const lower = html.toLowerCase();
  let out = "";
  let at = 0;
  for (let open = lower.indexOf(`<${tag}`); open >= 0; open = lower.indexOf(`<${tag}`, at)) {
    out += html.slice(at, open);
    const close = lower.indexOf(`</${tag}`, open);
    const end = close < 0 ? -1 : lower.indexOf(">", close);
    if (end < 0) return out;
    at = end + 1;
  }
  return out + html.slice(at);
}

/** The words of an HTML message, without the older mail it quotes. A text that holds no tag stays as it is. */
export function plainText(raw: string): string {
  if (!TAG.test(raw)) return raw;
  return without(without(without(raw, "style"), "script"), "blockquote")
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6])(\s[^<>]*)?\/?>/gi, "\n")
    .replace(/<[^<>]*>/g, "")
    .replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (all, code: string) => {
      if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? all;
      const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return point <= 0x10ffff ? String.fromCodePoint(point) : all;
    });
}

const QUOTED = [
  /^\s*(On|Am|Le|El|Il|Op|Em)\b.{0,200}\b(wrote|schrieb|a écrit|escribió|ha scritto|schreef|escreveu)\b.{0,80}:\s*$/i,
  /^\s*-{2,}\s*(Original Message|Ursprüngliche Nachricht|Message d'origine|Mensaje original|Forwarded message)\s*-{2,}/i,
  /^\s*_{8,}\s*$/,
];
const CLOSING = /^(best regards|kind regards|warm regards|regards|all the best|many thanks and regards|mit freundlichen grüßen|freundliche grüße|viele grüße|liebe grüße|cordialement|bien cordialement|saludos|un saludo|atentamente|distinti saluti|cordiali saluti|met vriendelijke groet|atenciosamente)[,!.]?$/i;
const SIGNATURE = /^(--|—|sent from my .{1,40}|get outlook for .{1,20}|von meinem .{1,30} gesendet|envoyé de mon .{1,30}|enviado desde mi .{1,30})$/i;

/**
 * A message without the earlier mail it quotes and without the signature under it. A closing such as "Kind regards" ends it only when what
 * follows is short and asks nothing: a name, a job, a firm.
 */
export function ownText(raw: string): string {
  const rows = plainText(raw).split(/\r\n?|\n/);
  const quoted = rows.findIndex((row, i) => QUOTED.some((pattern) => pattern.test(row)) || (i > 0 && /^\s*(From|Von|De)\s*:/.test(row) && rows.slice(i + 1, i + 5).some((next) => /^\s*(Sent|Date|To|Gesendet|Datum|An|Envoyé|À|Enviado|Para)\s*:/.test(next))));
  const own = (quoted < 0 ? rows : rows.slice(0, quoted)).filter((row) => !row.trimStart().startsWith(">")).map((row) => row.trim()).filter(Boolean);
  const end = own.findIndex((row, i) => i > 0 && (SIGNATURE.test(row) || (CLOSING.test(row) && own.length - i <= 6 && own.slice(i + 1).every((next) => next.length <= 60 && !next.includes("?")))));
  return (end < 0 ? own : own.slice(0, end)).join(" ").replace(/\s+/g, " ").trim();
}

/** "2026-03-02 10:05", from an ISO time or from seconds since 1970. Empty when it is neither. */
export function timeOf(value: unknown): string {
  const number = typeof value === "number" ? value : /^\d{10}(\d{3})?$/.test(text(value)) ? Number(value) : null;
  const date = new Date(number !== null ? (number < 1e11 ? number * 1000 : number) : /^\d{4}-\d{2}-\d{2}/.test(text(value)) ? text(value) : NaN);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 16).replace("T", " ");
}

/** A number for some words, the same every time (FNV-1a), so that a customer without a name is the same one in every file. */
const codeOf = (words: string): string => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < words.length; i++) hash = Math.imul(hash ^ words.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(36).toUpperCase();
};

/** A customer's name, or "Customer K3F9Q" when the file gives none or only an address. */
export const customerName = (name: string, key: string): string => (/\p{L}/u.test(name) && !name.includes("@") ? name.replace(/\s+/g, " ").trim().slice(0, 80) : `Customer ${codeOf(key)}`);

type Message = { side: "us" | "them"; name?: string; person?: string; body: string; time: string };
type Ticket = { name: string; customer: { name: string; key: string }; messages: (Message | Exclude<keyof LeftOut, "noCustomer">)[] };

function talkOf({ name, customer, messages }: Ticket, total: LeftOut): DeskTalk | null {
  const kept: Message[] = [];
  const left = { notes: 0, auto: 0, unknown: 0, empty: 0 };
  for (const message of messages) {
    if (typeof message === "string") left[message]++;
    else {
      const body = ownText(message.body);
      if (body) kept.push({ ...message, body });
      else left.empty++;
    }
  }
  for (const key of ["notes", "auto", "unknown", "empty"] as const) total[key] += left[key];
  if (!kept.some((message) => message.side === "them")) {
    total.noCustomer++;
    return null;
  }
  // The files give no sure order; the times do.
  kept.sort((a, b) => a.time.localeCompare(b.time));
  const theirs = customerName(customer.name, customer.key);
  const speaker = (m: Message) => (m.side === "them" ? theirs : m.name && /\p{L}/u.test(m.name) && !m.name.includes("@") && m.name.trim() !== theirs ? m.name.replace(/\s+/g, " ").trim().slice(0, 80) : DESK_US);
  const turns = kept.map((m) => ({ speaker: speaker(m), text: m.body, start: m.time }));
  const first = kept.find((m) => m.side === "us");
  return {
    name,
    turns,
    ours: [...new Set(kept.flatMap((m) => (m.side === "us" ? [speaker(m)] : [])))],
    agent: first ? (speaker(first) === DESK_US ? (first.person ?? "") : speaker(first)) : "",
    customer: theirs,
    left,
  };
}

/** One ticket that stood twice: each message once, and of what was left out as many as the fuller one had. */
function joined(first: Ticket, more: Ticket): Ticket {
  const written = (message: Ticket["messages"][number]) => JSON.stringify(message);
  const there = new Map<string, number>();
  for (const message of first.messages) there.set(written(message), (there.get(written(message)) ?? 0) + 1);
  const added = more.messages.filter((message) => {
    const n = there.get(written(message)) ?? 0;
    there.set(written(message), n - 1);
    return n <= 0;
  });
  return { ...first, messages: [...first.messages, ...added] };
}

// Zendesk: the ticket comment as its API publishes it (body, html_body, plain_body, public, author_id, created_at, via, metadata.flags). The
// account's own JSON export is one {"ticket": ...} per line; the maker does not publish what its comments are called, so any list of such
// objects in the ticket is read, and nothing else.
const isComment = (value: Data): boolean => "public" in value && "author_id" in value && ("plain_body" in value || "body" in value || "html_body" in value);
const commentsIn = (ticket: Data): Data[] => list(Object.values(ticket).find((value) => Array.isArray(value) && value.length > 0 && value.every(isData) && value.some(isComment)));

function zendesk(ticket: Data, comments: Data[], users: Map<string, Data>): Ticket {
  const requester = id(ticket.requester_id);
  const assignee = id(ticket.assignee_id);
  const roleOf = (author: string) => text(users.get(author)?.role);
  const customerId = requester || id(comments.find((c) => roleOf(id(c.author_id)) === "end-user")?.author_id);
  return {
    name: id(ticket.id),
    customer: { name: text(users.get(customerId)?.name), key: `zendesk ${customerId || id(ticket.id)}` },
    messages: comments.map((comment) => {
      if (comment.public !== true) return "notes";
      const flags = isData(comment.metadata) && Array.isArray(comment.metadata.flags) ? comment.metadata.flags : [];
      const rel = isData(comment.via) && isData(comment.via.source) ? text(comment.via.source.rel) : "";
      // Flag 4: "automatically generated". A trigger or an automation is a rule of the business, not a person.
      if (flags.includes(4) || rel === "trigger" || rel === "automation") return "auto";
      const author = id(comment.author_id);
      const role = roleOf(author);
      const side = role === "end-user" ? "them" : role === "agent" || role === "admin" ? "us" : author && author === requester ? "them" : author && author === assignee ? "us" : null;
      if (!side) return "unknown";
      return { side, name: text(users.get(author)?.name), person: `desk:${author}`, body: text(comment.plain_body) || text(comment.body) || text(comment.html_body), time: timeOf(comment.created_at) };
    }),
  };
}

// Freshdesk: its API's ticket with "conversations" (body, body_text, incoming, private, user_id, created_at). The ticket's description is the
// customer's when the ticket came by email, the portal, chat or the feedback widget (source 1, 2, 7, 9).
const FROM_CUSTOMER = new Set([1, 2, 7, 9]);

function freshdesk(ticket: Data): Ticket {
  const requester = isData(ticket.requester) ? ticket.requester : {};
  const description = text(ticket.description_text) || text(ticket.description);
  return {
    name: id(ticket.id),
    customer: { name: text(requester.name), key: `freshdesk ${id(ticket.requester_id) || id(ticket.id)}` },
    messages: [
      ...(description ? [FROM_CUSTOMER.has(Number(ticket.source)) ? { side: "them" as const, body: description, time: timeOf(ticket.created_at) } : ("unknown" as const)] : []),
      ...list(ticket.conversations).map((c) => {
        if (c.private !== false) return "notes" as const;
        if (typeof c.incoming !== "boolean") return "unknown" as const;
        return { side: c.incoming ? ("them" as const) : ("us" as const), person: `desk:${id(c.user_id)}`, body: text(c.body_text) || text(c.body), time: timeOf(c.created_at) };
      }),
    ],
  };
}

// Intercom: a conversation as its API and its export to Amazon S3 give it ("source", and "conversation_parts"). Of the parts only "comment" is
// read: the pages do not say which other kinds are a reply, and a note must never pass.
function intercom(conversation: Data): Ticket {
  const source = isData(conversation.source) ? conversation.source : {};
  const first = isData(source.author) ? source.author : {};
  const delivered = text(source.delivered_as);
  const parts = isData(conversation.conversation_parts) ? list(conversation.conversation_parts.conversation_parts) : [];
  const started = delivered === "customer_initiated" ? id(first.id) : "";
  const customers = [first, ...parts.map((p) => (isData(p.author) ? p.author : {}))].filter((a) => ["contact", "user"].includes(text(a.type)) || (started !== "" && id(a.id) === started));
  const message = (author: Data, body: string, time: unknown, more: Data = {}) => {
    const type = text(author.type);
    if (type === "bot" || more.is_ai_answer === true || author.from_ai_agent === true || author.is_ai_answer === true) return "auto" as const;
    const side = customers.includes(author) ? ("them" as const) : type === "admin" || type === "team" ? ("us" as const) : null;
    if (!side) return "unknown" as const;
    return { side, name: text(author.name), person: `desk:${id(author.id)}`, body, time: timeOf(time) };
  };
  return {
    name: id(conversation.id),
    customer: { name: text(customers[0]?.name), key: `intercom ${id(customers[0]?.id) || id(conversation.id)}` },
    messages: [
      ...(text(source.body) ? [delivered === "automated" ? ("auto" as const) : message(first, text(source.body), conversation.created_at)] : []),
      ...parts.flatMap((part): Ticket["messages"] => {
        const kind = text(part.part_type);
        if (kind.startsWith("note")) return ["notes" as const];
        if (!text(part.body)) return [];
        if (kind !== "comment") return ["unknown" as const];
        return [message(isData(part.author) ? part.author : {}, text(part.body), part.created_at, part)];
      }),
    ],
  };
}

// HubSpot: the messages of a thread as its conversations API gives them. "COMMENT" is internal, "WELCOME_MESSAGE" is automatic.
function hubspot(thread: string, messages: Data[]): Ticket {
  const senderOf = (m: Data) => list(m.senders)[0] ?? {};
  const theirs = messages.find((m) => m.direction === "INCOMING" && m.type === "MESSAGE");
  return {
    name: thread,
    customer: { name: theirs ? text(senderOf(theirs).name) : "", key: `hubspot ${theirs ? id(senderOf(theirs).actorId) || thread : thread}` },
    messages: messages.flatMap((m): Ticket["messages"] => {
      const body = text(m.text) || text(m.richText);
      if (m.type === "COMMENT") return ["notes" as const];
      if (m.type === "WELCOME_MESSAGE") return ["auto" as const];
      if (m.type !== "MESSAGE") return body ? ["unknown" as const] : [];
      const sender = senderOf(m);
      if (id(sender.actorId).startsWith("S-") || (isData(m.client) && m.client.clientType === "SYSTEM")) return ["auto" as const];
      const side = m.direction === "INCOMING" ? ("them" as const) : m.direction === "OUTGOING" ? ("us" as const) : null;
      if (!side) return ["unknown" as const];
      return [{ side, name: text(sender.name), person: `desk:${id(sender.actorId)}`, body, time: timeOf(m.createdAt) }];
    }),
  };
}

// Gorgias: its API's ticket with "messages" (public, from_agent, rule_id, sender, stripped_text, body_text, body_html, created_datetime).
function gorgias(ticket: Data): Ticket {
  const customer = isData(ticket.customer) ? ticket.customer : {};
  return {
    name: id(ticket.id),
    customer: { name: text(customer.name), key: `gorgias ${id(customer.id) || text(customer.email) || id(ticket.id)}` },
    messages: list(ticket.messages).map((m) => {
      if (m.public !== true) return "notes";
      // Sent by a rule of the business.
      if (m.rule_id !== undefined && m.rule_id !== null) return "auto";
      if (typeof m.from_agent !== "boolean") return "unknown";
      const sender = isData(m.sender) ? m.sender : {};
      return { side: m.from_agent ? "us" : "them", name: text(sender.name), person: `desk:${id(sender.id)}`, body: text(m.stripped_text) || text(m.body_text) || text(m.body_html), time: timeOf(m.created_datetime) };
    }),
  };
}

/** The objects of a .json file, or of one with a JSON object on each line. Null: it is neither. */
export function objectsIn(raw: string): unknown[] | null {
  const clean = raw.replace(/^\uFEFF/, "").trim();
  try {
    const whole: unknown = JSON.parse(clean);
    return Array.isArray(whole) ? whole : [whole];
  } catch {
    try {
      return clean.split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line) as unknown);
    } catch {
      return null;
    }
  }
}

/** A copy of a report (PQ-73) is JSON too: it is opened elsewhere on the page. */
export const isReportCopy = (raw: string): boolean => /^\s*\{\s*"app"\s*:\s*"pinquote"/.test(raw.replace(/^\uFEFF/, ""));

/** The tickets of a help desk's JSON file, or null when it is not JSON or holds nothing this reader knows. */
export function deskTalks(raw: string): Desk | null {
  const objects = objectsIn(raw);
  if (!objects || objects.length > MAX_OBJECTS) return null;
  const tickets: Ticket[] = [];
  const tools = new Set<Tool>();
  const threads = new Map<string, Data[]>();
  // A message of HubSpot that stands twice in the file is one (PQ-91).
  const seen = new Set<string>();
  const numbered = new Map<string, number>();
  const add = (tool: Tool, ticket: Ticket) => {
    tools.add(tool);
    // An export of two days, or two exports put together, can hold one ticket twice (PQ-91).
    const key = ticket.name ? `${tool} ${ticket.name}` : "";
    const at = numbered.get(key);
    if (at !== undefined) tickets[at] = joined(tickets[at], ticket);
    else {
      if (key) numbered.set(key, tickets.length);
      tickets.push(ticket);
    }
  };
  // Zendesk's users stand beside the comments, or in an object of their own.
  const users = new Map<string, Data>();
  const gather = (value: unknown) => {
    if (isData(value)) for (const user of list(value.users)) if ("role" in user) users.set(id(user.id), user);
  };
  objects.forEach(gather);

  function look(value: unknown, depth: number): void {
    if (!isData(value) || depth > 3) return;
    if (isData(value.ticket)) {
      const ticket: Data = { comments: value.comments, ...value.ticket };
      // Zendesk leaves the comments out of a very large ticket: it is counted, not passed over.
      if ("requester_id" in ticket && !("description_text" in ticket) && commentsIn(ticket).length === 0 && !("messages" in ticket)) return add("zendesk", zendesk(ticket, [], users));
      return look(ticket, depth + 1);
    }
    if (isData(value.conversation_parts)) return add("intercom", intercom(value));
    if (list(value.messages).some((m) => "from_agent" in m)) return add("gorgias", gorgias(value));
    if (value.conversationsThreadId !== undefined && value.direction !== undefined) {
      const written = JSON.stringify(value);
      if (seen.has(written)) return;
      seen.add(written);
      const thread = id(value.conversationsThreadId);
      return void (threads.get(thread)?.push(value) ?? threads.set(thread, [value]));
    }
    if (list(value.conversations).some((c) => "private" in c || "incoming" in c) || ("requester_id" in value && "description_text" in value)) return add("freshdesk", freshdesk(value));
    const comments = commentsIn(value);
    if (comments.length > 0) return add("zendesk", zendesk(value, comments, users));
    // A list under a name of its own: {"tickets": [...]}, {"results": [...]}.
    for (const key of ["tickets", "results", "conversations", "data"]) for (const one of list(value[key])) look(one, depth + 1);
  }
  objects.forEach((value) => look(value, 0));
  for (const [thread, messages] of threads) add("hubspot", hubspot(thread, messages));
  if (tickets.length === 0) return null;

  const left = { ...NOTHING_LEFT };
  const talks = tickets.flatMap((ticket) => talkOf(ticket, left) ?? []);
  const unnamed = talks.some((talk) => talk.agent.startsWith("desk:")) ? { unnamed: true as const } : {};
  return { talks: named(talks), totals: { tools: [...tools], tickets: talks.length, messages: talks.reduce((sum, talk) => sum + talk.turns.length, 0), left, ...unnamed } };
}

/** Each ticket under a name of its own: two with one name would be taken for the parts of one chat. */
function named(talks: DeskTalk[]): DeskTalk[] {
  const seen = new Set<string>();
  return talks.map((talk, i) => {
    let name = talk.name.replace(/[\s,]+/g, " ").trim().slice(0, 60) || `ticket ${i + 1}`;
    while (seen.has(name)) name = `${name} (${i + 1})`;
    seen.add(name);
    return { ...talk, name };
  });
}
