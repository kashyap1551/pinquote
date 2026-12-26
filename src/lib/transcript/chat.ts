import type { Turn } from "./parse";

// Chats as WhatsApp saves them (PQ-67), and the lines that a program writes into a conversation by itself. Nobody said those.
// Android: "12/3/26, 10:12 AM - John Smith: words". iPhone: "[03.12.26, 10:12:44] John Smith: words".

/** A day and a time in front of a line. The time may stand in brackets, with seconds and with "AM", "p. m." and the like. */
const STAMP = /^\uFEFF?\[?(\d{1,4}[-./]\d{1,2}[-./]\d{1,4},?\s+(?:à |klo |um )?\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s*[ap]\.?\s?m\.?)?)(?:\]\s*|\s+[-–]\s+|:\s+)/i;

/** Whole texts that WhatsApp and meeting programs write in a person's name or on a line of their own. English, German, Spanish and French. */
const PROGRAM: readonly RegExp[] = [
  /^(messages and calls|messages you send to this (chat|group)|messages to this (chat|group)( and calls)?) are (now )?(secured with )?end-to-end encrypt.*$/,
  /^(<media omitted>|(image|video|audio|sticker|gif|document|contact card|video note|voice message) omitted)$/,
  /^(this message was deleted.{0,60}|you deleted this message)$/,
  /^missed (group )?(voice|video) call\b.{0,40}$/,
  /^(voice|video) call, (no answer|\d+ ?(sec|min|h).{0,20})$/,
  /^<(attached|anhang|adjunto|pièce jointe)\s?: [^>]+>$/,
  /^[^\s].{0,120}\.\w{2,5} \((file attached|datei angehängt|archivo adjunto|fichier joint)\)$/,
  /^waiting for this message\b.{0,60}$/,
  /^(your security code with .{1,60} changed|this chat is with a business account|this business uses a secure service)\b.*$/,
  /^nachrichten und anrufe sind ende-zu-ende-verschlüsselt.*$/,
  /^(<medien ausgeschlossen>|(bild|video|audio|sticker|gif|dokument) weggelassen|diese nachricht wurde gelöscht|du hast diese nachricht gelöscht|verpasster (sprach|video)anruf.{0,40})$/,
  /^los mensajes y las llamadas están cifrados de extremo a extremo.*$/,
  /^(<multimedia omitido>|(imagen|video|audio|sticker|gif|documento) omitid[oa]|se eliminó este mensaje|eliminaste este mensaje|(video)?llamada perdida.{0,40})$/,
  /^les messages et les appels sont chiffrés de bout en bout.*$/,
  /^(<médias omis>|(image|vidéo|audio) absente?|ce message a été supprimé)$/,
  /^(recording|transcription|transcript) (has )?(started|stopped|ended)( after [\d:]+)?$/,
  /^this (meeting|call) is (now )?being (recorded|transcribed)$/,
  /^this editable transcript was computer generated\b.*$/,
];
/** On a line of its own only: with a name in it, and so never cut out of what somebody said. */
const PROGRAM_ROW = /^\p{Lu}[^:.!?]{1,60} ((has )?(started|stopped) (the )?(recording|transcription)|(has )?(joined|left) the (meeting|call|chat|conversation))$/u;

const EDITED = /\s*<(this message was edited|diese nachricht wurde bearbeitet|se editó este mensaje|ce message a été modifié)>\s*$/i;

/** The whole text is a program's own. */
export const isProgramText = (text: string): boolean => {
  const said = text.trim().toLowerCase().replace(/[’]/g, "'").replace(/\.$/, "");
  return PROGRAM.some((pattern) => pattern.test(said) || pattern.test(`${said}.`));
};

export const isProgramRow = (row: string): boolean => isProgramText(row) || PROGRAM_ROW.test(row.replace(/\.$/, ""));

const withoutProgram = (text: string): string => (isProgramText(text) ? "" : text.replace(EDITED, ""));

/** "Ana changed the group name to: x" is the program's line, not the words of somebody called "Ana changed the group name to". */
const EVENT = /\b(changed (the|this|their)|created (the )?group|added|removed|joined using|pinned a message|turned (on|off))\b/i;

/** The turns of a chat whose lines carry a day and a time, or null when the file is none. A stamped line without a name is the program's. */
export function chatTurns(rows: readonly string[]): Turn[] | null {
  const read = rows.map((row) => row.trim()).filter(Boolean);
  if (!STAMP.test(read[0] ?? "") || read.filter((row) => STAMP.test(row)).length < 2) return null;
  const turns: Turn[] = [];
  // Rows under a line of the program belong to it.
  let open: Turn | null = null;
  for (const row of read) {
    const stamp = STAMP.exec(row);
    if (!stamp) {
      const more = withoutProgram(row);
      if (open && more) open.text = open.text ? `${open.text} ${more}` : more;
      continue;
    }
    const [, name = "", words = ""] = /^~?\s*([^:]{1,60}):(?:\s+(.*))?$/.exec(row.slice(stamp[0].length)) ?? [];
    open = name && !EVENT.test(name) ? { speaker: name.trim(), text: withoutProgram(words), start: stamp[1] } : null;
    if (open) turns.push(open);
  }
  return turns.length > 0 ? turns : null;
}
