import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { EXPORTS, FEEDBACK, FOLLOWUP, GUIDE, OUR_RECORDING, RECORDING, REPORT, WORK } from "../src/app/wording";
import { accessible, watch } from "./helpers";

// The business report (PQ-60) in a real browser. The server's answers are made up here: nothing can reach an AI.

const talk = (us: string, them: string, days: number) => `${us}: Hello, you would be live tomorrow.\n${them}: Fine.\n${us}: Good.\n${them}: It took ${days} days.\n${`${us}: Right.\n${them}: Yes.\n`.repeat(4)}`;
const upload = (name: string, text: string | Buffer) => ({ name, mimeType: "text/plain", buffer: Buffer.isBuffer(text) ? text : Buffer.from(text) });
const DESCRIPTION = "We sell ovens. Setup takes three days.\n\nOur team: Ana Silva (sales), Bo Li (sales)";

/** A made-up server. `fail`: the status for a conversation, or "cut" for no answer at all. */
async function server(page: Page, fail: (id: string, n: number) => number | "cut" | null = () => null) {
  const read: string[] = [];
  let grouped = 0;
  await page.route("**/api/business/read", async (route) => {
    const { conversation } = route.request().postDataJSON() as { conversation: { id: string; lines: { role: string; text: string }[] } };
    read.push(conversation.id);
    const how = fail(conversation.id, read.length);
    if (how === "cut") return route.abort("internetdisconnected");
    if (how) return route.fulfill({ status: how, json: { error: "failed", message: "The AI service did not finish." } });
    return route.fulfill({ json: { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: conversation.lines[3].text, lines: ["L4"], summary: "Setup was late.", severity: "high" }] } });
  });
  await page.route("**/api/business/group", async (route) => {
    grouped++;
    const { moments } = route.request().postDataJSON() as { moments: { id: string }[] };
    return route.fulfill({ json: { groups: [{ title: "Setup takes longer than we say", fix: "promise", momentIds: moments.map((m) => m.id), question: "How long does setup take?", fact: "Setup takes three days." }] } });
  });
  return { read, grouped: () => grouped };
}

async function fill(page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) {
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill(DESCRIPTION);
  await page.getByLabel(WORK.add(60)).setInputFiles(files);
  await expect(page.locator("[data-file]")).toHaveCount(files.length);
}
async function ready(page: Page) {
  await page.getByLabel(WORK.consent).check();
  await page.getByLabel("Access code").fill("invented-code-0123456789");
}
const many = (n: number) => Array.from({ length: n }, (_, i) => upload(`2026-03-${String(i + 1).padStart(2, "0")} sales Firm ${String.fromCharCode(65 + i)} lost.txt`, talk(i % 2 ? "Ana Silva" : "Bo Li", "Dana", i + 4)));

test("the example opens finished, with nothing typed and nothing asked of another host", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/example");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT.exampleHeading);
  await expect(page.getByText(REPORT.exampleNote(60))).toBeVisible();
  await expect(page.locator("[data-problem]:visible")).toHaveCount(5);
  await expect(page.locator("[data-one-person]")).toBeHidden();
  await accessible(page);
  // A quote opens its conversation at the line, and Back closes it.
  const quote = page.locator("[data-quote]").first();
  const words = (await quote.locator("blockquote").first().textContent())!.replace(/[“”]/g, "");
  await quote.getByRole("button", { name: REPORT.open }).click();
  const line = page.locator("[data-line][data-marked=true]").first();
  await expect(line).toBeInViewport();
  expect((await page.locator("[data-marked=true]").allTextContents()).join(" ")).toContain(words);
  await accessible(page);
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL(/\/example$/);
  expect([seen.outside, seen.problems]).toEqual([[], []]);
});

test("a mark says why, stays after a reload and is in the download; the page to print is open", async ({ page }) => {
  await page.goto("/example");
  const problem = page.locator("[data-problem]").first();
  const title = (await problem.getByRole("heading").textContent())!;
  await problem.getByRole("button", { name: REPORT.wrongAbout(title), exact: true }).click();
  await page.getByLabel(REPORT.reasons.fix).check();
  await accessible(page);
  await page.getByRole("button", { name: "Keep this mark" }).click();
  await expect(problem.getByText(REPORT.marked(REPORT.reasons.fix))).toBeVisible();
  await page.reload();
  await expect(problem.getByText(REPORT.marked(REPORT.reasons.fix))).toBeVisible();
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: REPORT.download }).click();
  const file = await saved;
  expect(file.suggestedFilename()).toBe(REPORT.file);
  const text = Buffer.concat(await (await file.createReadStream()).toArray()).toString();
  expect(text).toContain(REPORT.marked(REPORT.reasons.fix));
  await page.getByRole("button", { name: REPORT.print, exact: true }).click();
  expect(await page.locator("[data-problem]:visible").count()).toBeGreaterThan(5);
  await accessible(page);
  await page.getByRole("button", { name: REPORT.back }).click();
  await expect(page.getByRole("button", { name: REPORT.print, exact: true })).toBeVisible();
});

test("a quote is marked in its conversation, one button stands on each problem, and the first problem is on the first screen", async ({ page }) => {
  await page.goto("/example");
  await expect(page.locator("[data-problem]").first().getByRole("heading")).toBeInViewport({ ratio: 1 });
  expect(await page.locator("[data-problem]:visible").getByRole("button", { name: FEEDBACK.button }).count()).toBe(5);
  await expect(page.locator("[data-quote]").getByRole("button", { name: FEEDBACK.button })).toHaveCount(0);
  const quote = page.locator("[data-quote]").first();
  await quote.getByRole("button", { name: REPORT.open }).click();
  const drawer = page.locator("dialog[aria-labelledby=conversation-said]");
  await drawer.getByRole("button", { name: FEEDBACK.button }).click();
  await page.getByLabel(REPORT.reasons.quote).check();
  await accessible(page);
  await page.getByRole("button", { name: FEEDBACK.save }).click();
  const said = REPORT.marked(REPORT.reasons.quote);
  await expect(drawer.getByText(said)).toBeVisible();
  await page.goBack();
  await expect(quote.getByText(said)).toBeVisible();
  // A link from before the quote had a name of its own finds it by its lines.
  await quote.getByRole("button", { name: REPORT.open }).click();
  await page.goto(page.url().replace(/&quote=[^&]*/, ""));
  await expect(drawer.getByText(said)).toBeVisible();
});

test("files: a bad one says what to do and stops no other, and each can be corrected", async ({ page }) => {
  await server(page);
  await fill(page, [upload("2026-03-01 sales Dana Foods lost.txt", talk("Ana Silva", "Dana", 9)), upload("empty.txt", ""), upload("photo.txt", Buffer.from([0xff, 0xd8, 0, 1, 2])), upload("other.txt", talk("Zed", "Rio", 8))]);
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 4));
  await expect(page.getByText(WORK.problems.empty)).toBeVisible();
  await expect(page.getByText(WORK.problems.not_text)).toBeVisible();
  await expect(page.locator("[data-team]")).toContainText("Ana Silva, Bo Li");
  await expect(page.locator("[data-sides]").first()).toHaveText(WORK.sides("Ana Silva", "Dana"));
  await accessible(page);
  const other = page.locator("[data-needs=no_side]");
  await other.getByLabel("Zed").check();
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(2, 4));
  await page.getByRole("button", { name: WORK.removeBad }).click();
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(2, 2));
  await page.reload();
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(2, 2));
});

test("the team is a list: typed, pasted, corrected and removed, and it decides which side is ours", async ({ page }) => {
  await server(page);
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We sell ovens.");
  await expect(page.locator("[data-team]")).toHaveText(WORK.noTeam);
  await page.getByLabel(WORK.add(60)).setInputFiles([upload("sales Dana Foods lost.txt", talk("Ana Silva", "Dana", 9))]);
  await expect(page.locator("[data-needs=no_side]")).toHaveCount(1);
  await page.getByLabel(WORK.personName(1)).fill("Ana Silva");
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 1));
  // Enter goes on to the next line, and a pasted list fills one line for each name.
  await page.getByLabel(WORK.personName(1)).press("Enter");
  await expect(page.getByLabel(WORK.personName(2))).toBeFocused();
  await page.getByLabel(WORK.personName(2)).evaluate((field) => {
    const data = new DataTransfer();
    data.setData("text", "Bo Li\nMia Lund, Tom Berg");
    field.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(page.locator("[data-people] li")).toHaveCount(4);
  await page.getByLabel(WORK.personRole(3)).selectOption("service");
  await page.getByRole("button", { name: WORK.removePerson("Tom Berg") }).click();
  await expect(page.getByRole("button", { name: WORK.addPerson })).toBeFocused();
  await accessible(page);
  await page.reload();
  await expect(page.locator("[data-people] li")).toHaveCount(3);
  await expect(page.getByLabel(WORK.personRole(3))).toHaveValue("service");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test("what was saved in the old form moves into the team's list", async ({ page }) => {
  await page.goto("/report");
  await page.evaluate(() => localStorage.setItem("pinquote-report", JSON.stringify({ description: "We sell ovens.\n\nOur team: Sales: Ana Ruiz. Customer service: Mia Lund.", entries: [], read: {}, failed: [], groups: null })));
  await page.reload();
  await expect(page.getByLabel(WORK.description)).toHaveValue("We sell ovens.");
  await expect(page.getByLabel(WORK.personName(1))).toHaveValue("Ana Ruiz");
  await expect(page.getByLabel(WORK.personName(2))).toHaveValue("Mia Lund");
  await expect(page.getByLabel(WORK.personRole(2))).toHaveValue("service");
});

test("the help with exports, a chat of months and a day that can be read in two ways", async ({ page }) => {
  await page.goto("/report");
  const help = page.locator("[data-exports]");
  await expect(help.getByRole("heading").first()).toBeHidden();
  await page.getByText(EXPORTS.title).click();
  await expect(help.getByRole("heading")).toHaveText(EXPORTS.programs.map((program) => program.name));
  await accessible(page);
  await page.getByText(EXPORTS.title).click();

  await page.getByLabel(WORK.description).fill("We sell ovens.");
  await page.getByLabel(WORK.personName(1)).fill("Ana Silva");
  const chat = (days: string[]) => days.map((day, i) => `${day}, 10:1${i} - ${i % 2 ? "Ana Silva" : "Dana"}: words ${i}`).join("\n");
  await page.getByLabel(WORK.add(60)).setInputFiles([upload("WhatsApp Chat with Dana.txt", chat(["3/4/26", "3/4/26", "3/4/26", "3/6/26", "3/6/26", "3/6/26"]))]);
  const rows = page.locator("[data-file]");
  await expect(rows).toHaveAttribute("data-needs", "date");
  await accessible(page);
  // Month first: March 4 and March 6 are one conversation. Day first: 3 April and 3 June are two.
  await page.getByRole("button", { name: WORK.means("3/4/26", "3 April 2026") }).click();
  await expect(rows).toHaveCount(2);
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(2, 2));
  await expect(rows.nth(1)).toContainText(WORK.part(2, 2));
  await expect(rows.nth(1)).toContainText("2026-06-03");
  await rows.first().getByRole("button", { name: WORK.joinParts }).click();
  await expect(rows).toHaveCount(1);
  await expect(page.locator("[data-span]")).toHaveText(WORK.span("3 April 2026", "3 June 2026", "3 April 2026"));
  await expect(page.locator("[data-part]")).toHaveCount(0);
});

test("one's own report: a failure loses one, the internet stops, a reload goes on, and Delete everything clears it", async ({ page }) => {
  const made = await server(page, (id, n) => (n === 8 ? "cut" : id === "c3" ? 502 : null));
  await fill(page, many(12));
  await ready(page);
  await page.getByRole("button", { name: WORK.start(12) }).click();
  await expect(page.getByText(WORK.unreachable)).toBeVisible();
  await page.reload();
  const left = Number(/\d+/.exec((await page.getByRole("button", { name: /^Go on with/ }).textContent())!)![0]);
  expect(left).toBeLessThan(12);
  await ready(page);
  await page.getByRole("button", { name: /^Go on with/ }).click();
  await expect(page.getByText(WORK.failed(1)).first()).toBeVisible();
  expect(made.grouped()).toBe(0);
  await page.getByRole("button", { name: WORK.without }).click();
  await expect(page.locator("[data-headline]")).toContainText("11 customers, all of them lost");
  await expect(page.getByText(REPORT.notRead(1))).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Ana Silva");
  await accessible(page);
  await page.getByRole("button", { name: REPORT.allQuotes(11) }).click();
  await expect(page.locator("[data-quote]")).toHaveCount(11);
  await page.getByRole("button", { name: WORK.change }).click();
  await expect(page.getByLabel(WORK.description)).toHaveValue(DESCRIPTION);
  await page.goBack();
  await expect(page.locator("[data-headline]")).toBeVisible();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: WORK.deleteAll }).click();
  await expect(page.getByLabel(WORK.description)).toHaveValue("");
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("pinquote-")))).toEqual([]);
});

test("the answer guide shows what was asked, said and a clear answer with how its call ended, and opens a conversation", async ({ page }) => {
  await page.goto("/example");
  await page.getByRole("button", { name: GUIDE.view }).click();
  await expect(page).toHaveURL(/view=guide/);
  expect(await page.locator("[data-card]").count()).toBeGreaterThan(5);
  await expect(page.getByText(GUIDE.nothing).first()).toBeVisible();
  await expect(page.locator("[data-fact]").first()).toBeVisible();
  await expect(page.locator("[data-end]").first()).toHaveText(GUIDE.ends.won);
  await accessible(page);
  await page.getByRole("button", { name: REPORT.open }).first().click();
  await expect(page.locator("[data-line][data-marked=true]").first()).toBeInViewport();
  await page.goBack();
  await page.goBack();
  await expect(page.locator("[data-headline]")).toBeVisible();
});

test("a fix with a date shows customers before and after, stays, and can be taken back", async ({ page }) => {
  await page.goto("/example");
  const problem = page.locator("[data-problem]").first();
  await expect(page.locator("[data-fixed]")).toHaveCount(0);
  await problem.getByRole("button", { name: FOLLOWUP.button }).click();
  await page.getByLabel(FOLLOWUP.date).fill("2027-01-01");
  await page.getByRole("button", { name: FOLLOWUP.save }).click();
  await expect(problem.locator("[data-fixed=too_early]")).toContainText(FOLLOWUP.after(0, 0));
  expect(await problem.evaluate((card) => card.contains(document.activeElement))).toBe(true);
  await accessible(page);
  await page.reload();
  await expect(problem.locator("[data-fixed=too_early]")).toBeVisible();
  await problem.getByRole("button", { name: FOLLOWUP.remove }).click();
  await expect(page.locator("[data-fixed]")).toHaveCount(0);
});

test("Delete everything during a run stops it, and nothing comes back", async ({ page }) => {
  let read = 0;
  await page.route("**/api/business/read", async (route) => {
    read++;
    await new Promise((go) => setTimeout(go, 400));
    await route.fulfill({ json: { dropped: 0, moments: [] } }).catch(() => {});
  });
  await fill(page, many(12));
  await ready(page);
  await page.getByRole("button", { name: WORK.start(12) }).click();
  await expect.poll(() => read).toBeGreaterThan(0);
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: WORK.deleteAll }).click();
  await expect(page.getByLabel(WORK.description)).toHaveValue("");
  const sent = read;
  await page.waitForTimeout(1_200);
  expect(read).toBe(sent);
  await expect(page.locator("[data-file]")).toHaveCount(0);
});

test("a second tab does not read the same conversations again, and the keyboard stays where it was", async ({ page, context }) => {
  const slow = async (tab: Page) => tab.route("**/api/business/read", async (route) => void setTimeout(() => route.fulfill({ json: { dropped: 0, moments: [] } }).catch(() => {}), 1_500));
  await slow(page);
  await fill(page, many(3));
  const other = await context.newPage();
  await slow(other);
  await other.goto("/report");
  await ready(page);
  await ready(other);
  await page.getByRole("button", { name: WORK.start(3) }).click();
  await expect(page.locator("progress")).toBeVisible();
  await other.getByRole("button", { name: WORK.start(3) }).click();
  await expect(other.getByText(WORK.otherTab)).toBeVisible();
  // The finished report takes the place of the form, and the keyboard goes with it.
  await expect(page.locator("[data-headline]")).toBeVisible();
  await expect(page.locator("[data-report]")).toBeFocused();
});

test("a .mov becomes a conversation: the speakers are checked, then type, customer and our person are asked", async ({ page }) => {
  await server(page);
  const turns = Array.from({ length: 12 }, (_, i) => ({ text: i === 3 ? "Setup took ten days." : `Sentence ${i}.`, role: i % 2 ? "customer" : "interviewer" }));
  await page.route("**/api/transcribe", (route) => route.fulfill({ json: { units: turns } }));
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill(DESCRIPTION);
  await page.getByText(RECORDING.open).click();
  await page.getByLabel(RECORDING.file).setInputFiles({ name: "recording 1.mov", mimeType: "video/quicktime", buffer: readFileSync("tests/fixtures/tone.mov") });
  await page.getByLabel(RECORDING.consent).check();
  await page.getByLabel(RECORDING.code).fill("invented-code-0123456789");
  await page.getByRole("button", { name: RECORDING.send }).click();
  await expect(page.getByRole("heading", { name: RECORDING.heading })).toBeFocused();
  await expect(page.getByLabel(RECORDING.who(1), { exact: true })).toHaveValue("interviewer");
  await expect(page.getByText(OUR_RECORDING.check)).toBeVisible();
  await accessible(page);
  // Words that can't be used stay on the screen, where they can be corrected and saved: they are paid for.
  for (let i = 1; i <= 12; i += 2) await page.getByLabel(RECORDING.who(i), { exact: true }).selectOption("customer");
  await page.getByRole("button", { name: RECORDING.use }).click();
  await expect(page.getByText(OUR_RECORDING.oneSide)).toBeVisible();
  const [saved] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: OUR_RECORDING.save }).click()]);
  expect(saved.suggestedFilename()).toBe("recording 1.txt");
  expect(readFileSync(await saved.path(), "utf8")).toContain("Setup took ten days.");
  for (let i = 1; i <= 12; i += 2) await page.getByLabel(RECORDING.who(i), { exact: true }).selectOption("interviewer");
  await expect(page.getByText(OUR_RECORDING.oneSide)).toBeHidden();
  await page.getByRole("button", { name: RECORDING.use }).click();
  await expect(page.getByText(OUR_RECORDING.added)).toBeVisible();
  const row = page.locator("[data-file]");
  await expect(row).toHaveAttribute("data-needs", "customer");
  await expect(row.locator("[data-sides]")).toHaveText(WORK.sides(OUR_RECORDING.roles.interviewer, OUR_RECORDING.roles.customer));
  await row.getByRole("textbox", { name: WORK.customer }).fill("Dana Foods");
  await row.getByLabel(WORK.result).selectOption("lost");
  await row.getByLabel(OUR_RECORDING.person).selectOption("Ana Silva");
  await expect(row).toHaveAttribute("data-needs", "");
  await accessible(page);
});

test("a recording that is being checked stays when another tab finishes a report, and goes when another tab deletes everything", async ({ page, context }) => {
  await server(page);
  const turns = Array.from({ length: 12 }, (_, i) => ({ text: `Sentence ${i}.`, role: i % 2 ? "customer" : "interviewer" }));
  await page.route("**/api/transcribe", (route) => route.fulfill({ json: { units: turns } }));
  await fill(page, many(3));
  await page.getByText(RECORDING.open).click();
  await page.getByLabel(RECORDING.file).setInputFiles({ name: "recording 1.mov", mimeType: "video/quicktime", buffer: readFileSync("tests/fixtures/tone.mov") });
  await page.getByLabel(RECORDING.consent).check();
  await page.getByLabel(RECORDING.code).fill("invented-code-0123456789");
  await page.getByRole("button", { name: RECORDING.send }).click();
  const heading = page.getByRole("heading", { name: RECORDING.heading });
  await expect(heading).toBeVisible();

  const other = await context.newPage();
  await server(other);
  await other.goto("/report");
  await ready(other);
  await other.getByRole("button", { name: WORK.start(3) }).click();
  await expect(other.locator("[data-report]")).toBeVisible();
  await expect(heading).toBeVisible();
  other.on("dialog", (dialog) => dialog.accept());
  await other.getByRole("button", { name: WORK.deleteAll }).click();
  await expect(heading).toBeHidden();
  await expect(page.getByLabel(WORK.description)).toHaveValue("");
});
