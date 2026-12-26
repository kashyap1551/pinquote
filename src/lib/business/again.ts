import { chooseDays, customerKey, dateIn, dateInWords, daysToAsk, isLabel, messagesIn, type Draft } from "./conversation";
import { fold } from "./team";
import type { Turn } from "../transcript/parse";

// Whether a new file holds a conversation that is in the list already (PQ-72): an owner saves the same chat every month. Code only. Two
// messages are one when their words, their time and their day are the same. Where that proves too little, the person is asked.

/** Messages with a day that must be the same before two files are taken for one chat. */
const MIN_SHARED = 3;
/** Without days: this many turns, all the same from the start on. A few polite sentences can open many calls. */
const MIN_UNDATED = 10;
/** Without days the same words may come again, so the next one is looked for only this near. */
const NEAR = 20;

type Seen = { text: string; clock: string; day: string };

/** "10:12 AM", "10:12:44" and "10.12" as hours and minutes: one phone writes seconds and the other does not. */
function clockOf(start: string): string {
  const [, hour, minute, half = ""] = /(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*([ap])?/i.exec(start.replace(/^\d{1,4}[-./]\d{1,2}[-./]\d{1,4}/, "")) ?? [];
  if (!hour) return "";
  const h = half ? (Number(hour) % 12) + (half.toLowerCase() === "p" ? 12 : 0) : Number(hour);
  return `${String(h).padStart(2, "0")}:${minute}`;
}

const plain = (text: string) => text.normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim();
/** With the company in brackets: "Customer (Acme)" and "Customer (Beta)" are two. */
const nameOf = (speaker: string) => fold(plain(speaker).replace(/^~\s*/, ""));
/** A day that can be read in one way only, else as it is written. */
const dayIn = (start: string) => dateIn(start) || dateInWords(start) || (/^\d{1,2}[-./]\d{1,2}[-./]\d{2,4}/.exec(start)?.[0] ?? "");

const seenIn = new WeakMap<readonly Turn[], Seen[]>();
function seen(turns: readonly Turn[]): Seen[] {
  const known = seenIn.get(turns);
  if (known) return known;
  const made = turns.map(({ text, start = "" }) => ({ text: plain(text), clock: clockOf(start), day: dayIn(start) }));
  seenIn.set(turns, made);
  return made;
}

/** The places of the messages that both have, in order: [in the old one, in the new one]. */
function shared(old: readonly Seen[], now: readonly Seen[], times: boolean, who?: { old: (i: number) => string; now: (j: number) => string }): [number, number][] {
  const dated = old.every((o) => o.day) && now.every((n) => n.day);
  const places = new Map<string, number[]>();
  const sign = (s: Seen) => (times ? `${s.day} ${s.clock} ${s.text}` : s.text);
  now.forEach((n, j) => {
    const key = `${who?.now(j) ?? ""}\n${sign(n)}`;
    const there = places.get(key);
    if (there) there.push(j);
    else places.set(key, [j]);
  });
  const pairs: [number, number][] = [];
  let last = -1;
  old.forEach((o, i) => {
    const j = places.get(`${who?.old(i) ?? ""}\n${sign(o)}`)?.find((place) => place > last && (dated || place <= last + NEAR));
    if (j === undefined) return;
    pairs.push([i, j]);
    last = j;
  });
  return pairs;
}

/** One turn of both files put together, and its place in the old one, or null when it is new. */
type Item = { turn: Turn; old: number | null };
/** `added`: how many messages are new. `renamed`: the new file's name for somebody, and the old one's. `days`: how the old one's days are written, when only the new file says so. */
export type Again = { kind: "same" | "ask"; added: number; items: Item[]; renamed: Map<string, string>; days: "day" | "month" | null };

function compare(old: Draft, now: Draft, asked: boolean): Omit<Again, "days"> | null {
  const times = old.format === now.format;
  const [o, n] = [seen(old.turns), seen(now.turns)];
  let proof = shared(o, n, times);
  if (proof.length < 2) return null;
  // The same person must stand behind the same messages, under one name in each file.
  const renamed = new Map<string, string>();
  const pairsOf = new Map<string, { was: string; is: string; n: number }>();
  for (const [i, j] of proof) {
    const [was, is] = [old.turns[i].speaker, now.turns[j].speaker];
    const key = JSON.stringify([was, is]);
    pairsOf.set(key, { was, is, n: (pairsOf.get(key)?.n ?? 0) + 1 });
  }
  let against = 0;
  for (const { was, is, n } of [...pairsOf.values()].sort((a, b) => b.n - a.n)) {
    if (renamed.has(is) || [...renamed.values()].includes(was)) against += n;
    else renamed.set(is, was);
  }
  // Two people who wrote "ok" in the same minute, and one of them deleted it: now who said it counts too. More than that is another conversation.
  if (against * 4 > proof.length) return null;
  if (against > 0) proof = shared(o, n, times, { old: (i) => old.turns[i].speaker, now: (j) => renamed.get(now.turns[j].speaker) ?? `new ${now.turns[j].speaker}` });
  if (proof.length < 2) return null;
  // Only one side in common is one message sent to several customers.
  if (renamed.size < 2) return null;
  const dated = times && proof.every(([i, j]) => o[i].day && o[i].clock && n[j].day);
  const sameNames = [...renamed].every(([is, was]) => nameOf(is) === nameOf(was));
  // Without days, words alone say little: other names, or a few words that come again and again, are another conversation.
  if (!dated && (!sameNames || proof.length * 2 < Math.min(o.length, n.length) || new Set(proof.map(([i]) => o[i].text)).size < MIN_SHARED)) return null;

  const pairs: [number, number][] = dated ? withEdited(old, now, o, n, proof, renamed) : proof;
  const matched = new Set(pairs.map(([, j]) => j));
  const fresh = now.turns.filter((_, j) => !matched.has(j));
  const added = messagesIn(now.format, fresh);
  const last = pairs[pairs.length - 1][1];
  const atEnd = pairs[0][1] === 0 && last === pairs.length - 1;
  // Nothing new in it: every message is there already. Of a short text without days, only when it is the whole one.
  const inside = added === 0 && (dated || n.length === o.length || (n.length >= MIN_UNDATED && pairs[pairs.length - 1][0] - pairs[0][0] === n.length - 1));
  const longer = atEnd && (dated ? proof.length >= MIN_SHARED : pairs.length === o.length && times && pairs.length >= MIN_UNDATED);
  // "Customer" and "Speaker 2" are everybody's names: with them, short texts that are alike may be two customers'.
  const known = [...renamed.values()].every((name) => !isLabel(nameOf(name)));
  const differs = (a: string, b: string) => a !== "" && b !== "" && a !== b;
  const other = differs(old.date, now.date) || differs(customerKey(old.customer), customerKey(now.customer));
  const sure = sameNames && (inside || longer) && (known || (added === 0 && n.length === o.length && !other) || (!dated && pairs.length >= MIN_UNDATED && !other)) && (dated || !other || pairs.length >= MIN_UNDATED);
  // Nearly the same words, but another day or another customer: two calls that went alike. Once it was asked, a correction on the row takes nothing back.
  if (!sure && !dated && other && added > 0 && !asked) return null;

  const items: Item[] = [];
  let [i, j] = [0, 0];
  for (const [a, b] of [...pairs, [o.length, n.length] as const]) {
    for (; i < a; i++) items.push({ turn: old.turns[i], old: i });
    for (; j < b; j++) items.push({ turn: { ...now.turns[j], speaker: renamed.get(now.turns[j].speaker) ?? now.turns[j].speaker }, old: null });
    if (a < o.length) items.push({ turn: old.turns[a], old: a });
    [i, j] = [a + 1, b + 1];
  }
  return { kind: sure ? "same" : "ask", added, items, renamed };
}

/** Also as one: messages in the same place, from the same person at the same minute, whose words differ. It was edited since. The words that were read stay. */
function withEdited(old: Draft, now: Draft, o: readonly Seen[], n: readonly Seen[], proof: readonly [number, number][], renamed: ReadonlyMap<string, string>): [number, number][] {
  const all: [number, number][] = [];
  let [i, j] = [0, 0];
  for (const [a, b] of [...proof, [o.length, n.length] as const]) {
    for (; i < a; i++) {
      const at = n.findIndex((s, k) => k >= j && k < b && s.day === o[i].day && s.clock === o[i].clock && (renamed.get(now.turns[k].speaker) ?? now.turns[k].speaker) === old.turns[i].speaker);
      if (at === -1) continue;
      all.push([i, at]);
      j = at + 1;
    }
    if (a < o.length) all.push([a, b]);
    [i, j] = [a + 1, b + 1];
  }
  return all;
}

/**
 * What a new conversation has to do with one that is there, or null when nothing. A day that can mean two is tried as both: the other file may tell.
 * `asked`: the person was asked about these two already.
 * shortcut: the clock as each phone wrote it. A chat saved in another time zone is not noticed; compare the distances in time when real files show it matters.
 */
export function againOf(old: Draft, now: Draft, asked = false): Again | null {
  const both = (draft: Draft) => [{ draft, days: null }, ...(daysToAsk(draft) ? (["day", "month"] as const).map((days) => ({ draft: chooseDays(draft, days), days })) : [])];
  let ask: Again | null = null;
  for (const a of both(old))
    for (const b of both(now)) {
      const found = compare(a.draft, b.draft, asked);
      if (found?.kind === "same") return { ...found, days: a.days };
      if (found && !ask) ask = { ...found, days: a.days };
    }
  return ask;
}
