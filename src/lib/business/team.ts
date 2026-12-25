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

const TEAM_HEADING = /^(?:(?:our|the|my|unser|notre|nuestro)\s+)?(?:(?:sales|service|support)\s+)?(?:team|people|équipe|equipo)(?:\s+(?:members|names))?$/iu;

const roleOf = (label: string): Role => (/sales|sell|vertrieb|verkauf|vente|ventas/i.test(label) ? "sales" : /service|support|success|kunden|client/i.test(label) ? "service" : "");

function namesIn(text: string, role: Role): Member[] {
  return text
    .split(/[,;•]|\s(?:and|und|et|y|&)\s/)
    .map((part) => ({ name: bare(part.replace(/[*_]/g, "").replace(/\s+[-–—:]\s.*$/, "").replace(/\.$/, "").trim()), role: roleOf(/\(([^()]*)\)/.exec(part)?.[1] ?? "") || role }))
    .filter(({ name }) => /^\p{L}/u.test(name) && !/^\p{Ll}/u.test(name) && name.length <= 60 && name.split(/\s+/).length <= 4);
}

/** The team in a business description: the line "Our team: A, B" or the lines below such a heading, each with or without "Sales:" in front. */
export function teamOf(description: string): Member[] {
  const team: Member[] = [];
  let inside = false;
  let heading = false;
  for (const raw of description.split(/\r\n?|\n/)) {
    const isHeading = /^\s*#/.test(raw);
    const row = raw.replace(/^\s*(?:#+|[-*•]\s)\s*/, "").trim();
    if (!row) {
      // Without a "#" the list ends at the first empty line after a name.
      if (inside && !heading && team.length > 0) inside = false;
      continue;
    }
    const [, label = "", rest = ""] = /^([^:]*?):(?!\/)(.*)$/u.exec(row.replace(/\*\*/g, "")) ?? [];
    const title = (label || row).replace(/[*_]/g, "").trim();
    if (TEAM_HEADING.test(title)) {
      inside = true;
      heading = isHeading;
      team.push(...namesIn(rest, roleOf(title)));
    } else if (isHeading) inside = false;
    else if (inside) team.push(...(label ? namesIn(rest, roleOf(label)) : namesIn(row, roleOf(/\s[-–—]\s(.*)$/.exec(row)?.[1] ?? ""))));
  }
  return team.filter((member, i) => team.findIndex((other) => fold(other.name) === fold(member.name)) === i);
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

/** DRAFT wording: what stands in place of an employee's name. */
export const COLLEAGUE = "[our colleague]";

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * A text without the names of our people: whole names, and first names written with a capital. `others`: the customer's people in this
 * conversation, whose first names stay.
 * shortcut: a first name that is also a word ("Will", "Mark") is hidden where the word opens a sentence; ask for initials if real teams show it matters.
 */
export function hideTeam(text: string, team: readonly Member[], others: readonly string[] = []): string {
  const theirs = new Set(others.map((name) => fold(bare(name)).split(" ")[0]));
  const names = team.flatMap(({ name }) => {
    const parts = name.split(/\s+/);
    const first = theirs.has(fold(parts[0])) ? [] : [parts[0]];
    return parts.length > 1 ? [parts.join(" "), ...first, ...(parts[parts.length - 1].length > 2 && !theirs.has(fold(parts[parts.length - 1])) ? [parts[parts.length - 1]] : [])] : first;
  });
  if (names.length === 0) return text;
  // The longest first, so that "Tom Keller" is not left as "[our colleague] Keller". NFC on both sides, so that an accent is one character.
  const pattern = [...new Set(names.flatMap((name) => [name.normalize("NFC"), name.toUpperCase().normalize("NFC")]))].sort((a, b) => b.length - a.length).map(escaped).join("|");
  return text.normalize("NFC").replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, "gu"), COLLEAGUE);
}

/** The description without the part that names the team: what the AI is given. */
export function withoutTeam(description: string, team: readonly Member[]): string {
  return hideTeam(
    description
      .split(/\r\n?|\n/)
      .filter((row) => !team.some(({ name }) => row.includes(name)))
      .join("\n"),
    team,
  );
}
