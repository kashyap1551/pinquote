import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as wording from "@/app/wording";
import prepared from "@/demo/ask.json";
import drafted from "@/demo/specs.json";
import { SECTIONS } from "@/lib/spec/gate";
import { REFUSALS } from "@/lib/transcript/gate";
import { defaultCustomerWarning, parseTranscript, promptLine } from "@/lib/transcript/parse";
import { EMAIL_REMOVED, PHONE_REMOVED, redactTranscript } from "@/lib/transcript/redact";
import { COLLEAGUE } from "@/lib/business/team";
import approvedWords from "./fixtures/approved-words.json";

// Every sentence a visitor can see is either approved by the owner or listed in docs/WORDS-TO-APPROVE.md (CLAUDE.md, rule 9). A new or
// changed sentence is in neither, and fails here.

/** What each sentence with a blank in it is called with, to write it out. A new one without an entry fails the first test. */
const SAMPLES: Record<string, unknown[][]> = {
  "WORK.allAsTheyAre": [["{n}"]],
  "REPORT.onlyPart": [["{n}", "{all}"]],
  "REPORT.numbered": [["{n}"]],
  "WORK.leaveOutLine": [["{n}"]],
  "WORK.putBackLine": [["{n}"]],
  "WORK.alike": [["{name}"]],
  "WORK.ownerOf": [["{name}"]],
  "REPORT.ticket": [["{number}"]],
  "REPORT.fromFile": [["{file}"]],
  "REPORT.ticketsAll": [[1, ""], ["{n}", "{days}"]],
  "REPORT.ticketsNewest": [["{read}", "{n}", "{days}"]],
  "REPORT.ticketsSome": [[1, "{n}", "{days}"], ["{read}", "{n}", "{days}"]],
  "REPORT.fromTo": [["{day}", "{day}"]],
  "REPORT.onDay": [["{day}"]],
  "WORK.readyTickets": [["{n}"]],
  "WORK.newerGo": [[1, "{days}"], ["{n}", "{days}"]],
  "WORK.newerCome": [[1, "{days}"], ["{n}", "{days}"]],
  "WORK.swapped": [[1], ["{n}"]],
  "REPORT.held": [[1], ["{n}"]],
  "WORK.leftAtButton": [[1], ["{n}"]],
  "WORK.deskRead": [["{file}", 1, 1], ["{file}", "{n}", "{n}"]],
  "WORK.deskLeft": [["{what}"]],
  "WORK.deskNotes": [[1], ["{n}"]],
  "WORK.deskAuto": [[1], ["{n}"]],
  "WORK.deskUnknown": [[1], ["{n}"]],
  "WORK.deskNothing": [[1], ["{n}"]],
  "WORK.deskNoCustomer": [[1], ["{n}"]],
  "WORK.attached": [["{names}"]],
  "REPORT.period": [["{date}", "{date}"]],
  "REPORT.over": [[1], ["{n}"]],
  "REPORT.unusable": [[1], ["{n}"]],
  "REPORT.noResult": [["{n}"]],
  "REPORT.firstLook": [[1], ["{n}"]],
  "DEMO.note": [["{n}"]],
  "DEMO.counting": [["{n}", 1], ["{n}", "{all}"]],
  "DEMO.scoreLine": [[3, 2, 1]],
  "DEMO.customers": [[1], ["{n}"]],
  "DEMO.findings": [[1], ["{n}"]],
  "DEMO.score": [["{score}"]],
  "DEMO.lines": [[["{line}"]], [["{line}", "{line}"]]],
  "DEMO.callWith": [["{name}"]],
  "DEMO.cameUp": [["{theme}", "{n}", 1], ["{theme}", "{n}", "{all}"]],
  "DEMO.callCount": [[1], ["{n}"]],
  "DEMO.quoteCount": [[1], ["{n}"]],
  "DEMO.counted": [[[], []]],
  "DEMO.saidAbout": [["{theme}"]],
  "DEMO.onlyLoose": [[1], ["{n}"]],
  "DEMO.seeAll": [[1], ["{n}"]],
  "DEMO.whoRaised": [["{theme}"]],
  "DEMO.planName": [["{plan}"], [""]],
  "DEMO.brief.filters": [[[]], [["{filters}"]]],
  "REVENUE.perYear": [["{total}"]],
  "REVENUE.noValue": [[["{names}"]]],
  "REVENUE.reach": [["{n}"]],
  "REVENUE.impact": [["{weight}"]],
  "REVENUE.confidence": [["{n}"]],
  "REVENUE.effortFor": [["{theme}"]],
  "REVENUE.score": [["{score}"]],
  "REVENUE.riceLine": [[3, 2, 1]],
  "REVENUE.matched": [[1, 1], ["{n}", "{all}"]],
  "REVENUE.problems.no_name": [["{line}"]],
  "REVENUE.problems.bad_value": [["{line}"]],
  "REVENUE.problems.repeated": [["{line}"]],
  "REVENUE.unmatched": [[["{names}"]]],
  "SPEC.title": [["{theme}"]],
  "SPEC.asked": [[1], ["{n}"]],
  "SPEC.dropped": [[1], ["{n}"]],
  "ASK.dropped": [[1], ["{n}"]],
  "ASK.allCalls": [["{n}", "{all}"]],
  "FEEDBACK.marked": [["quote"], ["theme"], ["severity"], ["not_real"]],
  "FEEDBACK.claimsKept": [[1], ["{n}"]],
  "FEEDBACK.kept": [[0], [1], ["{n}"]],
  "RECORDING.progress": [["{n}", "{all}"]],
  "RECORDING.added": [["{n}"]],
  "RECORDING.who": [["{n}"]],
  "LIVE.call": [["{n}"]],
  "LIVE.tooShort": [["{n}"]],
  "LIVE.remove": [["{n}"]],
  "LIVE.leftOut": [[1], ["{n}"]],
  "LIVE.removed": [[1, 1], ["{n}", "{n}"]],
  "REPORT.exampleNote": [["{n}"]],
  "REPORT.ownNote": [[1], ["{n}"]],
  "REPORT.leftOut": [[1], ["{n}"]],
  "REPORT.notRead": [[1], ["{n}"]],
  "REPORT.first": [["{problem}", "{customers}"]],
  "REPORT.tied": [["{problem}", "{customers}", 1], ["{problem}", "{customers}", "{n}"]],
  "REPORT.toTry": [["{fix}"]],
  "REPORT.answeredCalls": [[1], ["{n}"]],
  "REPORT.shopRead": [[36, 78], ["{n}", "{n}"]],
  "REPORT.none": [[1], ["{n}"]],
  "REPORT.customers": [[1, 0], [1, 1], ["{n}", 0], ["{n}", "{n}"], ["{n}", "{lost}"]],
  "REPORT.salesCalls": [[1, 1], ["{n}", "{n}"]],
  "REPORT.answered": [[{ won: "{n}", lost: "{n}" }, { won: "{n}", lost: "{n}" }]],
  "REPORT.seenWith.sales": [["{n}", 1], ["{n}", "{all}"]],
  "REPORT.seenWith.service": [["{n}", "{all}"]],
  "REPORT.with": [["{customer}"]],
  "REPORT.allQuotes": [["{n}"]],
  "REPORT.conversation": [["{customer}"]],
  "REPORT.more": [[1], ["{n}"]],
  "REPORT.once": [["{n}"]],
  "REPORT.marked": [["{reason}"]],
  "REPORT.wrongAbout": [["{words}"]],
  "HOME.count": [[1], ["{n}"]],
  "FOLLOWUP.about": [["{problem}"]],
  "FOLLOWUP.fixedOn": [["{date}"]],
  "FOLLOWUP.before": [[1, 1], ["{n}", "{n}"]],
  "FOLLOWUP.after": [[1, 1], ["{n}", "{n}"]],
  "FOLLOWUP.undated": [[1], ["{n}"]],
  "REPORT.onePersonOnly": [[1], ["{n}"]],
  "WORK.sides": [["", ""], ["{names}", "{names}"]],
  "FOLLOWUP.newSince": [["{date}"]],
  "WORK.maybeSame": [["{file}", 0], ["{file}", 1], ["{file}", "{n}"]],
  "WORK.grown": [[1], ["{n}"]],
  "COPY.opened": [[1], ["{n}"]],
  "REPORT.partNotRead": [[1], ["{n}"]],
  "WORK.descriptionLong": [["{n}"]],
  "WORK.team": [["{names}"]],
  "WORK.personName": [["{n}"]],
  "WORK.personRole": [["{n}"]],
  "WORK.removePerson": [["{name}"]],
  "WORK.means": [["{written}", "{day}"]],
  "WORK.noResult": [[1], ["{n}"]],
  "REPORT.unnamed": [["{n}"]],
  "WORK.span": [["{day}", "{day}", "{day}"], ["{day}", "{day}", ""]],
  "WORK.part": [["{n}", "{n}"]],
  "EXPORTS.help": [["{program}"]],
  "WORK.add": [["{n}"]],
  "WORK.leftOut": [[1, "{all}"], ["{n}", "{all}"]],
  "WORK.count": [["{n}", 1], ["{n}", "{all}"]],
  "WORK.removeOne": [["{file}"]],
  "WORK.start": [[1], ["{n}"]],
  "WORK.goOn": [[1], ["{n}"]],
  "WORK.about": [[1], ["{n}"]],
  "WORK.skips": [[1], ["{n}"]],
  "WORK.progress": [["{n}", "{all}"]],
  "WORK.left": [[1], ["{n}"]],
  "WORK.failed": [[1], ["{n}"]],
  "LIVE.note": [[1, 0], [2, 1], [2, 2]],
};

function written(value: unknown, path: string): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") {
    if (!SAMPLES[path]) throw new Error(`${path} has a blank: say in SAMPLES what to call it with.`);
    return SAMPLES[path].map((args) => (value as (...a: unknown[]) => string)(...args));
  }
  return Object.entries(value as object).flatMap(([key, inner]) => written(inner, Array.isArray(value) ? path : `${path}.${key}`));
}

const renamed = redactTranscript(parseTranscript("sam@example.com: hello\nDana: hello")).transcript.speakers[0];

const inCode = new Set([
  ...Object.entries(wording).flatMap(([name, value]) => written(value, name)),
  ...Object.values(REFUSALS),
  defaultCustomerWarning("{name}"),
  EMAIL_REMOVED,
  PHONE_REMOVED,
  COLLEAGUE,
  renamed,
  // The word in brackets before each line of "What will be sent".
  ...(["customer", "interviewer"] as const).map((role) => /\[\w+\]/.exec(promptLine({ id: "L1", speaker: "x", role, text: "y" }))![0]),
  ...prepared.examples.flatMap((example) => [example.question, ...example.sentences.map((s) => s.text)]),
  ...drafted.specs.flatMap((spec) => SECTIONS.flatMap((section) => spec[section].map((claim) => claim.text))),
]);

/** The AI's instructions, the checks run on the owner's computer, the build's scan, the settings and the theme's script: no visitor reads them. */
const NEVER_SHOWN = /^(lib[\\/](ai|day0|build)[\\/]|lib[\\/](ask|spec)[\\/]prompt\.ts|lib[\\/]config\.ts|app[\\/]theme\.ts|app[\\/]wording\.ts)/;

const bytesOf437 = /const CP437 = "(.*)";/.exec(readFileSync("src/lib/business/conversation.ts", "utf8"))![1].trim();
/** What else looks like words in the site's code. Add to it only what a visitor never reads, or a piece of a sentence already listed above. */
const NOT_A_SENTENCE = new Set([
  "use client",
  // The header names a saved email is put together with for the reader (PQ-82).
  "From:",
  "Date:",
  "Subject:",
  "Content-Type",
  // Which page the shell stands on, and what takes a left-out line's place, beside "[email]" (PQ-83).
  "reportPrivacy",
  "[left out]",
  "Cache-Control",
  "live outcome=failed kind=",
  // Server log lines (PQ-16).
  "live outcome=no_theme findings=",
  "ask outcome=nothing_held dropped=",
  "spec outcome=claims_dropped dropped=",
  // And of the business report (PQ-74).
  "business step=",
  "outcome=refused kind=",
  "business step=moments kept=",
  "Pinquote",
  // A key's name, and a recording's server log line and inner error, which the visitor is told as "failed" (PQ-29).
  "Enter",
  "is not set, so nothing was sent.",
  "no turn",
  // An error no page can raise: every quote shown has passed the quote check (PQ-50).
  "a kept quote is not in its lines",
  // Word lists of the pronoun gate.
  "and or but nor so yet than that if when whenever because since until while as",
  "to for with about at by from in into on onto over through after before up out off back",
  "a an the this these those some any no more",
  "again too now then here there once",
  "The",
  // Word lists of the reader (PQ-58): sentence openers that are not names, and the small words inside a name.
  "note notes ps p.s. update edit question answer example reminder warning important total price cost hint summary todo action agenda topic link address phone tel email so well look listen honestly okay ok yes no right anyway but and because also first second third then now meaning result problem issue deal basically",
  "de da di del della der den van von la le el al bin ibn du dos das y e of and the",
  // Names that are words too (PQ-60).
  "will mark may june april august grace rose bill art rich sue pat hope faith joy frank drew chase grant miles dale lane young long short brown white black green gray grey king price cook baker butler carter miller smith page field fields hill wood woods stone rivers marsh banks best good rush sharp wise wells an de la le do does don so no to in on my he we be go me us as at by it up am can but not day sun bell",
  // Titles and the small words of a name, and what people put in brackets behind a name (PQ-76).
  "dr prof mr mrs ms miss sir herr frau von van der den del della di da do dos das du y e bin ibn",
  "(?:she|her|hers|he|him|his|they|them|theirs|ze|zir|xe|xem|sie|ihr|er|ihm|elle|il|ella|él|any|all pronouns)",
  // The old character set that a damaged file name is put right with (PQ-58).
  bytesOf437,
  // Pieces of the speaker warning and of "Speaker 1".
  'We took "',
  '" to be the customer, because they did not speak first. Check this before reading the findings.',
  "Speaker",
  // An error no page can raise: a visitor chooses the customer from the call's own speakers.
  "UnknownSpeakerError",
  'No one called "',
  '" speaks in this call. The speakers are:',
]);

const rows = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8")
  .split("\n")
  .filter((line) => /^\| \d/.test(line))
  .map((line) => line.slice(2, -2).split(" | "));
const listed = rows.map((row) => row[1]);
const approved: string[] = approvedWords.approved;

describe("the words a visitor can see", () => {
  it("are each approved, or listed to be approved", () => {
    expect([...inCode].filter((words) => !listed.includes(words) && !approved.includes(words))).toEqual([]);
  });

  it("are listed exactly, once each, with where they show and the round", () => {
    for (const row of rows) {
      expect(row, row[0]).toHaveLength(4);
      expect(row[2].length, row[0]).toBeGreaterThan(0);
      expect(row[3], row[0]).toMatch(/^PQ-\d\d/);
    }
    expect(rows.map((row) => Number(row[0]))).toEqual(rows.map((_, i) => i + 1));
    expect(listed.filter((words) => !inCode.has(words) || approved.includes(words) || listed.indexOf(words) !== listed.lastIndexOf(words))).toEqual([]);
    expect(approved.filter((words) => !inCode.has(words))).toEqual([]);
  });

  // A sentence written outside wording.ts, in a page, an alert, a title or a plain file, is seen where it is written.
  it("are not written anywhere else in the site's code", () => {
    const found: string[] = [];
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((file) => /\.tsx?$/.test(file) && !NEVER_SHOWN.test(file));
    for (const file of files) {
      const source = ts.createSourceFile(file, readFileSync(join("src", file), "utf8"), ts.ScriptTarget.Latest, true);
      const visit = (node: ts.Node) => {
        if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return;
        if (ts.isJsxAttribute(node) && /^(className|d|viewBox|href|id|accept|rel|data-qa-skip)$/.test(node.name.getText())) return;
        const text = ts.isJsxText(node) || ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) ? node.text.trim() : "";
        // Sentence case or two words in a row. A text with "\\b" or "\\s" in it is a pattern the code searches with.
        if (/\p{Lu}\p{Ll}+|\p{Ll}{2,} \p{Ll}{2,}/u.test(text) && !/\\[bs]/.test(text) && !inCode.has(text) && !NOT_A_SENTENCE.has(text)) found.push(`${file}: ${text}`);
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    expect(files.length).toBeGreaterThan(30);
    expect(found).toEqual([]);
  });
});
