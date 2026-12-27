// A saved email (.eml), read by code without a package (PQ-82): who sent it, when, the subject and the plain text. Older mails that a reply
// quotes are left out, and attachments are named, not read. What has no sender, date or plain text is not read at all: the page says so.

/** One character for each byte, so that a part is decoded with its own character set. */
function binary(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return text;
}

const bytesOf = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0));

function decoded(text: string, charset: string): string {
  try {
    return new TextDecoder(charset || "utf-8", { fatal: !charset }).decode(bytesOf(text));
  } catch {
    return new TextDecoder("windows-1252").decode(bytesOf(text));
  }
}

const base64 = (text: string): string => {
  try {
    return atob(text.replace(/[^A-Za-z0-9+/]/g, ""));
  } catch {
    return "";
  }
};
const quotedPrintable = (text: string) => text.replace(/[ \t]+$/gm, "").replace(/=\r?\n/g, "").replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

/** "=?UTF-8?B?...?=" in a name or a subject. Two that follow each other belong together. */
const words = (value: string): string =>
  value
    .replace(/(\?=)\s+(?==\?)/g, "$1")
    .replace(/=\?([^?\s]+)\?([bq])\?([^?]*)\?=/gi, (_, charset: string, how: string, text: string) => decoded(how.toLowerCase() === "b" ? base64(text) : quotedPrintable(text.replace(/_/g, " ")), charset.split("*")[0]));

type Part = { headers: Map<string, string>; body: string };

function split(raw: string): Part {
  const at = /\r?\n\r?\n/.exec(raw);
  const head = (at ? raw.slice(0, at.index) : raw).replace(/\r?\n[ \t]+/g, " ");
  const headers = new Map<string, string>();
  for (const line of head.split(/\r?\n/)) {
    const [, name, value] = /^([!-9;-~]+):\s*(.*)$/.exec(line) ?? [];
    if (name && !headers.has(name.toLowerCase())) headers.set(name.toLowerCase(), value);
  }
  return { headers, body: at ? raw.slice(at.index + at[0].length) : "" };
}

const parameter = (header: string, name: string): string => new RegExp(`;\\s*${name}\\*?=\\s*(?:"([^"]*)"|([^;]+))`, "i").exec(header)?.slice(1).find(Boolean)?.trim() ?? "";

/** The first plain text that is no attachment, and the names of what is attached. */
function walk(part: Part, depth: number, found: { text: string | null; attached: string[] }): void {
  const type = part.headers.get("content-type") ?? "text/plain";
  const how = part.headers.get("content-disposition") ?? "";
  const name = words(parameter(how, "filename") || parameter(type, "name"));
  const boundary = parameter(type, "boundary");
  if (/^multipart\//i.test(type) && boundary && depth < 10) {
    const pieces = `\n${part.body}`.split(`\n--${boundary}`);
    for (const piece of pieces.slice(1, 100)) {
      if (piece.startsWith("--")) break;
      walk(split(piece.replace(/^[^\n]*\n/, "").replace(/\r$/, "")), depth + 1, found);
    }
    return;
  }
  if (/^attachment/i.test(how) || (name && !/^text\/(plain|html)/i.test(type))) return void found.attached.push(name || type.split(";")[0]);
  if (found.text !== null || !/^text\/plain/i.test(type)) return;
  const encoding = (part.headers.get("content-transfer-encoding") ?? "").toLowerCase().trim();
  const bytes = encoding === "base64" ? base64(part.body) : encoding === "quoted-printable" ? quotedPrintable(part.body) : part.body;
  found.text = decoded(bytes, parameter(type, "charset"));
}

/** Where a reply begins to quote what was written before. */
const QUOTED = [
  /^\s*(On|Am|Le|El|Il|Op)\b.{0,200}\b(wrote|schrieb|a écrit|escribió|ha scritto|schreef)\b.{0,80}:\s*$/i,
  /^\s*-{2,}\s*(Original Message|Ursprüngliche Nachricht|Message d'origine|Mensaje original|Forwarded message)\s*-{2,}/i,
  /^\s*_{8,}\s*$/,
  /^\s*\d{4}年.{0,120}(>:|wrote:|書きました[:：]?)\s*$/,
];

/** The new words of a mail: up to the first line that begins a quote, without the lines quoted with ">". */
function ownWords(text: string): string {
  const rows = text.split(/\r\n?|\n/);
  const header = (i: number) => /^\s*\**(From|Von|De|差出人)\s*[:：]/.test(rows[i]) && rows.slice(i + 1, i + 5).some((row) => /^\s*\**(Sent|Date|To|Gesendet|Datum|An|Envoyé|À|Enviado|Para|送信日時|宛先)\s*[:：]/.test(row));
  // "On Mon, 3 Aug 2026, Dana Kay" and "wrote:" may stand on two lines.
  const end = rows.findIndex((row, i) => QUOTED.some((pattern) => pattern.test(row) || pattern.test(`${row} ${rows[i + 1] ?? ""}`.trim())) || (i > 0 && header(i)));
  return (end < 0 ? rows : rows.slice(0, end)).filter((row) => !row.trimStart().startsWith(">")).join("\n").trim();
}

export type Mail = {
  /** The mail as a text file has it, ready for the reader of emails. */
  text: string;
  attached: string[];
  /** The addresses, to tell which mails of a batch the business sent itself. `mailbox`: where this one was delivered, when it says so. */
  from: string;
  to: string[];
  mailbox: string;
};

const addresses = (value: string): string[] => (value.toLowerCase().match(/[^\s<>(),;:"']+@[^\s<>(),;:"']+/g) ?? []);

/** The addresses of the business itself: where mail was delivered, and whoever two or more others write to. */
export function ownAddresses(mails: readonly Mail[]): Set<string> {
  const writers = new Map<string, Set<string>>();
  for (const { from, to } of mails) for (const address of to) if (address !== from) writers.set(address, (writers.get(address) ?? new Set()).add(from));
  return new Set([...mails.map((mail) => mail.mailbox).filter(Boolean), ...[...writers].filter(([, from]) => from.size > 1).map(([address]) => address)]);
}

export function readEml(bytes: Uint8Array): Mail | null {
  const mail = split(binary(bytes));
  const header = (name: string) => words(decoded(mail.headers.get(name) ?? "", "")).replace(/[\r\n]+/g, " ").trim();
  const [from, date] = [header("from"), header("date")];
  if (!from || !date) return null;
  const found = { text: null as string | null, attached: [] as string[] };
  walk(mail, 0, found);
  const body = ownWords(found.text ?? "");
  if (!body) return null;
  return { text: `From: ${from}\nDate: ${date}\nSubject: ${header("subject")}\n\n${body}\n`, attached: found.attached, from: addresses(from)[0] ?? "", to: addresses(header("to")), mailbox: addresses(header("delivered-to"))[0] ?? "" };
}
