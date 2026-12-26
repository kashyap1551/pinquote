// Who is on our side (PQ-58). The business description names the team; code compares the speakers with it. Never a silent guess: a match by
// first name only is marked, so that the page asks the person to check it, and no match means the person chooses.

export type Role = "sales" | "service" | "";
export type Member = { name: string; role: Role };

/** Letters without case or accents, so that "Zoë" and "ZOE" are one name. */
export const fold = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** A name without the company or the note in brackets after it. */
export const bare = (name: string): string => name.replace(/\s*\([^()]*\)\s*$/, "").trim() || name.trim();

/** "Sales: Ana Ruiz, Ben Cole. Customer service: Mia Lund." on one line: each part with its own label. */
const labelled = (text: string, role: Role): Member[] =>
  text.split(/[.;]\s*(?=[^.;:,]{2,30}:)/).flatMap((part) => {
    const [, label = "", names = part] = /^\s*([^.;:,]{2,30}):\s*(.*)$/u.exec(part) ?? [];
    return namesIn(names, roleOf(label) || role);
  });

const TEAM_HEADING = /^(?:(?:our|the|my|unser|notre|nuestro)\s+)?(?:(?:sales|service|support)\s+)?(?:team|people|équipe|equipo)(?:\s+(?:members|names))?$/iu;

const roleOf = (label: string): Role => (/sales|sell|vertrieb|verkauf|vente|ventas/i.test(label) ? "sales" : /service|support|success|kunden|client/i.test(label) ? "service" : "");

function namesIn(text: string, role: Role): Member[] {
  return text
    .split(/[,;•]|\s(?:and|und|et|y|&)\s/)
    .map((part) => ({ name: bare(part.replace(/[*_]/g, "").replace(/\s+[-–—:]\s.*$/, "").replace(/\.$/, "").trim()), role: roleOf(/\(([^()]*)\)/.exec(part)?.[1] ?? "") || role }))
    .filter(({ name }) => /^\p{L}/u.test(name) && !/^\p{Ll}/u.test(name) && name.length <= 60 && name.split(/\s+/).length <= 4);
}

/** The team in a business description: the line "Our team: A, B" or the lines below such a heading, each with or without "Sales:" in front. */
export const teamOf = (description: string): Member[] => teamAndRest(description).team;

/** The team, and the rows of the description that do not list it. */
export function teamAndRest(description: string): { team: Member[]; rest: string[] } {
  const team: Member[] = [];
  const others: string[] = [];
  let inside = false;
  let heading = false;
  for (const raw of description.split(/\r\n?|\n/)) {
    const before = team.length;
    const isHeading = /^\s*#/.test(raw);
    const row = raw.replace(/^\s*(?:#+|[-*•]\s)\s*/, "").trim();
    if (!row) {
      // Without a "#" the list ends at the first empty line after a name.
      if (inside && !heading && team.length > 0) inside = false;
      others.push(raw);
      continue;
    }
    const [, label = "", rest = ""] = /^([^:]*?):(?!\/)(.*)$/u.exec(row.replace(/\*\*/g, "")) ?? [];
    const title = (label || row).replace(/[*_]/g, "").trim();
    if (TEAM_HEADING.test(title)) {
      inside = true;
      heading = isHeading;
      team.push(...labelled(rest, roleOf(title)));
    } else if (isHeading) inside = false;
    else if (inside) team.push(...(label ? namesIn(rest, roleOf(label)) : namesIn(row, roleOf(/\s[-–—]\s(.*)$/.exec(row)?.[1] ?? ""))));
    if (team.length === before) others.push(raw);
  }
  return { team: team.filter((member, i) => team.findIndex((other) => fold(other.name) === fold(member.name)) === i), rest: others };
}

export type Match = { member: Member; by: "full" | "first" };

/** The team member a speaker is, by the whole name, or by a first name that only one member has. */
export function memberOf(speaker: string, team: readonly Member[]): Match | null {
  const name = fold(bare(speaker));
  const full = team.find((member) => fold(member.name) === name);
  if (full) return { member: full, by: "full" };
  const first = team.filter((member) => {
    const theirs = fold(member.name).split(" ");
    const parts = name.split(" ");
    return theirs[0] === parts[0] && (theirs.length === 1 || parts.length === 1);
  });
  return first.length === 1 ? { member: first[0], by: "first" } : null;
}

/** A speaker who shares a name with one of our people, such as "Aisha R.", "Rahman, Aisha" or "Aisha from Rotaplum": the person is asked. */
export const mayBeOurs = (speaker: string, team: readonly Member[]): boolean => {
  const parts = (name: string) => fold(name).split(/[^\p{L}\p{M}']+/u).filter((part) => part.length >= 3 && !["the", "von", "van", "del", "der"].includes(part));
  const theirs = new Set(parts(bare(speaker)));
  return team.some((member) => parts(member.name).some((part) => theirs.has(part)));
};

/** A customer's name without one of our people beside it: "Ana Silva - Dana Foods" and "Dana Foods with Ana Silva" are Dana Foods. */
export function customerOnly(customer: string, team: readonly Member[]): string {
  const parts = customer.split(/(\s+[-–—|]\s+|\s*,\s+|\s+(?:with|and|und|et|y|&)\s+)/i);
  const kept = parts.filter((part, i) => i % 2 === 0 && part.trim() && !memberOf(part, team));
  // Nobody of ours in it: as it was written, its "and" and commas with it.
  return kept.length === Math.ceil(parts.length / 2) ? customer : kept.join(" ").trim();
}

/** DRAFT wording: what stands in place of an employee's name. */
export const COLLEAGUE = "[our colleague]";

/** Each letter without its accent, one for one, so that a place in this text is the same place in the text it was made from. */
const letterwise = (text: string) => [...text.normalize("NFC")].map((letter) => (/^.[\u0300-\u036f]+$/.test(letter.normalize("NFD")) ? letter.normalize("NFD")[0] : letter)).join("");

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** First and last names that are words too: in small letters they are left alone. */
const ALSO_WORDS = new Set("will mark may june april august grace rose bill art rich sue pat hope faith joy frank drew chase grant miles dale lane young long short brown white black green gray grey king price cook baker butler carter miller smith page field fields hill wood woods stone rivers marsh banks best good rush sharp wise wells an de la le".split(" "));

/**
 * A text without the names of our people: whole names, and each part of them, also in small letters unless it is a word. `others`: the customer's people in this
 * conversation, whose first names stay.
 * shortcut: a name that is also a word ("Will", "Mark") is hidden where the word opens a sentence, and stays in small letters ("thanks will"); ask
 * for initials if real teams show it matters. The list of such words is English.
 */
export function hideTeam(text: string, team: readonly Member[], others: readonly string[] = []): string {
  const theirs = new Set(others.map((name) => fold(bare(name)).split(" ")[0]));
  const names = team.flatMap(({ name }) => {
    const parts = name.split(/\s+/);
    const first = theirs.has(fold(parts[0])) ? [] : [parts[0]];
    return parts.length > 1 ? [parts.join(" "), ...first, ...(!theirs.has(fold(parts[parts.length - 1])) ? [parts[parts.length - 1]] : [])] : first;
  });
  if (names.length === 0) return text;
  // The longest first, so that "Tom Keller" is not left as "[our colleague] Keller". NFC on both sides, so that an accent is one character.
  const pattern = [...new Set(names.flatMap((name) => [name, name.toUpperCase(), ...(ALSO_WORDS.has(name.toLowerCase()) ? [] : [name.toLowerCase()])].map(letterwise)))].sort((a, b) => b.length - a.length).map(escaped).join("|");
  // "Zoe" for "Zoë": the text is searched without its accents, letter for letter, and cut where the name stands.
  const written = text.normalize("NFC");
  const letters = letterwise(written);
  let out = "";
  let at = 0;
  for (const found of letters.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, "gu"))) {
    out += written.slice(at, found.index) + COLLEAGUE;
    at = found.index + found[0].length;
  }
  return out + written.slice(at);
}

/** The description without the rows that list the team, and without its names elsewhere: what the AI is given. A fact that names someone stays. */
export function withoutTeam(description: string, team: readonly Member[]): string {
  return hideTeam(teamAndRest(description).rest.join("\n"), team);
}
