// Who is on our side (PQ-58). The business description names the team; code compares the speakers with it. Never a silent guess: a match by
// first name only is marked, so that the page asks the person to check it, and no match means the person chooses.

export type Role = "sales" | "service" | "";
/** `owner`: the person at this computer said that this is them and that the business is theirs (PQ-85). Code never sets it. */
export type Member = { name: string; role: Role; owner?: boolean };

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

/** A name as a person types it into a list or pastes it from a table, without what stands beside it: "Ana Ruiz (Sales)", "Ana Ruiz - Sales". */
export const typedName = (text: string): string => bare(text.split("\t")[0].replace(/[*_]/g, "").replace(/\s+[-–—:]\s.*$/, "").trim());

/** Names pasted from somewhere else, one on each line or with commas between, each with its place where one is named. */
export function pastedNames(text: string, role: Role): Member[] {
  const isRole = (word: string) => roleOf(word) !== "" && word.trim().split(/\s+/).length <= 3;
  return text.split(/\r?\n|;/).flatMap((row) => {
    const cells = row.split(/[\t,]/).map((cell) => cell.trim()).filter(Boolean);
    const named = cells.find(isRole) ?? "";
    return cells.filter((cell) => !isRole(cell)).map((cell) => ({ name: typedName(cell), role: roleOf(named) || roleOf(/[(\-–—]\s*([^()]*)\)?$/.exec(cell)?.[1] ?? "") || role }));
  });
}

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

/**
 * The team taken out of a description that still lists it, or null when that is not safe: when something else stands on its lines ("Returns: 30
 * days"), or when what is left would be read as a team again. Then the description stays as it is, and its names are found there as before.
 */
export function moveTeam(description: string): { team: Member[]; rest: string } | null {
  const { team, rest } = teamAndRest(description);
  if (team.length === 0) return null;
  const left = [...rest];
  const listed = description.split(/\r\n?|\n/).filter((row) => (left[0] === row ? (left.shift(), false) : true));
  const other = listed.join("\n").replace(/[^.;:,\n]{2,30}:/g, (label) => (TEAM_HEADING.test(label.slice(0, -1).replace(/[*_#•-]/g, "").trim()) || roleOf(label) ? " " : label));
  const names = [...team].sort((a, b) => b.name.length - a.name.length).reduce((text, { name }) => text.replaceAll(name, " "), other);
  const words = names.replace(/\(([^()]*)\)|\s[-–—]\s([^,;\n]*)/g, (all, a?: string, b?: string) => (roleOf(a ?? b ?? "") ? " " : all)).replace(/\b(and|und|et|y)\b/g, " ");
  if (/[\p{L}\p{N}]/u.test(words)) return null;
  // The heading goes with its list.
  const kept = rest.filter((row) => !TEAM_HEADING.test(row.replace(/[#*_:•-]/g, "").trim())).join("\n").trim();
  return teamOf(kept).length > 0 ? null : { team, rest: kept };
}

export type Match = { member: Member; by: "full" | "first" };

/** The team member a speaker is, by the whole name, or by a first name that only one member has. */
export function memberOf(speaker: string, team: readonly Member[]): Match | null {
  const name = fold(bare(speaker));
  // "Berg, Ana" and "Ana Berg - Acme" are Ana Berg, when that whole name is in the list.
  const [, last, before] = /^([^,]+), ([^,]+)$/.exec(name) ?? [];
  const written = [name, last ? `${before} ${last}` : name, name.replace(/\s+[-–—|]\s.*$/, "")];
  // A first name alone proves little: "Maria - Dana Foods" may be a customer.
  const full = team.find((member) => fold(member.name) === name || (/\s/.test(member.name.trim()) && written.includes(fold(member.name))));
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
  const rest = kept.length === Math.ceil(parts.length / 2) ? customer : kept.join(" ").trim();
  // "Ana Silva Dana Foods", with nothing between the two: every whole name of ours is cut out, letter for letter as in hideTeam.
  // shortcut: a customer called "Ana Silva Santos" becomes "Santos"; the person can correct it on the row.
  const names = team.map(({ name }) => letterwise(name.trim())).filter((name) => /\s/.test(name)).sort((a, b) => b.length - a.length);
  if (names.length === 0) return rest;
  const written = [...rest.normalize("NFC")];
  const cut = letterwise(rest).replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.map(escaped).join("|")})(?:['’]s)?(?![\\p{L}\\p{N}])`, "giu"), (name) => "\u0000".repeat([...name].length));
  if (!cut.includes("\u0000")) return rest;
  return [...cut].map((letter, i) => (letter === "\u0000" ? " " : written[i])).join("").replace(/\(\s*\)|\[\s*\]/g, " ").replace(/\s+/g, " ").replace(/^[\s\-–,./|&]+|[\s\-–,./|&]+$/g, "");
}

/** DRAFT wording: what stands in place of an employee's name. */
export const COLLEAGUE = "[our colleague]";

/** Each letter without its accent, one for one, so that a place in this text is the same place in the text it was made from. */
const letterwise = (text: string) => [...text.normalize("NFC")].map((letter) => (/^.[\u0300-\u036f]+$/.test(letter.normalize("NFD")) ? letter.normalize("NFD")[0] : letter)).join("");

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** First and last names that are words too: in small letters they are left alone. */
const ALSO_WORDS = new Set("will mark may june april august grace rose bill art rich sue pat hope faith joy frank drew chase grant miles dale lane young long short brown white black green gray grey king price cook baker butler carter miller smith page field fields hill wood woods stone rivers marsh banks best good rush sharp wise wells an de la le do does don so no to in on my he we be go me us as at by it up am can but not day sun bell".split(" "));

/** In front of a name or inside it, and no name by itself. */
const NOT_A_NAME = new Set("dr prof mr mrs ms miss sir herr frau von van der den del della di da do dos das du y e bin ibn".split(" "));

/**
 * A text without the names of our people: whole names, and each part of them, also in small letters unless it is a word. `others`: the customer's people in this
 * conversation, whose first names stay.
 * shortcut: a name that is also a word ("Will", "Mark") is hidden where the word opens a sentence, and stays in small letters ("thanks will"); ask
 * for initials if real teams show it matters. The list of such words is English.
 */
export function hideTeam(text: string, team: readonly Member[], others: readonly string[] = []): string {
  const theirs = new Set(others.map((name) => fold(bare(name)).split(" ")[0]));
  const middle = new Set<string>();
  const names = team.flatMap(({ name }) => {
    // "Berg, Ana" and "Dr. Ana Berg" are Ana and Berg. An initial alone is a letter of other words: "can't" holds the T of "Sam T".
    const all = name.split(/[\s,]+/).filter(Boolean);
    const isTitle = (part: string, i: number) => all.length > 1 && NOT_A_NAME.has(fold(part).replace(/\.$/, "")) && (i > 0 ? i < all.length - 1 : /^(dr|prof|mr|mrs|ms|miss|sir|herr|frau)\.?$/i.test(part));
    const parts = all.filter((part, i) => !isTitle(part, i));
    const alone = parts.filter((part) => !theirs.has(fold(part)) && (all.length === 1 || part.replace(/[^\p{L}]/gu, "").length > 1));
    // A part in the middle is hidden only with a capital: "Rotaplum Support Team" takes no "support" out of a sentence.
    parts.slice(1, -1).forEach((part) => middle.add(part));
    return all.length > 1 ? [name.replace(/\s+/g, " "), all.join(" "), ...(parts.length > 1 ? [parts.join(" "), `${parts[0]} ${parts[parts.length - 1]}`] : []), ...alone.filter((part) => !middle.has(part) || /^\p{Lu}/u.test(part))] : alone;
  });
  if (names.length === 0) return text;
  // The longest first, so that "Tom Keller" is not left as "[our colleague] Keller". NFC on both sides, so that an accent is one character.
  const pattern = [...new Set(names.flatMap((name) => [name, name.toUpperCase(), ...(ALSO_WORDS.has(name.toLowerCase()) || NOT_A_NAME.has(name.toLowerCase()) || middle.has(name) ? [] : [name.toLowerCase()])].map(letterwise)))].sort((a, b) => b.length - a.length).map(escaped).join("|");
  // "Zoe" for "Zoë": the text is searched without its accents, letter for letter, and cut where the name stands.
  const written = text.normalize("NFC");
  const letters = letterwise(written);
  let out = "";
  let at = 0;
  for (const found of letters.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])(?!['’][tT](?!\\p{L}))`, "gu"))) {
    out += written.slice(at, found.index) + COLLEAGUE;
    at = found.index + found[0].length;
  }
  return out + written.slice(at);
}

/** The description without the rows that list the team, and without its names elsewhere: what the AI is given. A fact that names someone stays. */
export function withoutTeam(description: string, team: readonly Member[]): string {
  return hideTeam(teamAndRest(description).rest.join("\n"), team);
}
