import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { FEEDBACK, FOLLOWUP, GUIDE, HOME, REPORT, WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// PQ-69: three invented owners go all the way, from the home page to the finished report and back the next day (fixtures/walk). The AI is made
// up. The clicks and the typed words up to the report are counted. With PINQUOTE_WALK=yes each step leaves a picture and a line in screenshots/walk/.

const FOLDER = join("fixtures", "walk");
type Owner = {
  name: string;
  description: string;
  people: [string, "sales" | "service"][];
  /** Clicks and typed words from the home page to the report. */
  cost: { clicks: number; words: number };
  /** What the page must read from a file by itself: the kind, the date and the customer. By the file's name. */
  read: Record<string, ["sales" | "service", string, string]>;
  /** How each sales call ended. */
  results: Record<string, "won" | "lost">;
  problems: { id: string; title: string; fix: string; question: string; fact: string }[];
  moments: { quote: string; problem: string; kind: string; who: string; severity: string }[];
};
const flat = (text: string) => text.replace(/\s+/g, " ");

async function madeUp(page: Page, owner: Owner) {
  await page.route("**/api/business/read", async (route) => {
    const { conversation } = route.request().postDataJSON() as { conversation: { lines: { role: string; text: string }[] } };
    const moments = owner.moments.flatMap(({ quote, problem, kind, who, severity }) => {
      const at = conversation.lines.findIndex((line) => flat(line.text).includes(quote));
      return at < 0 ? [] : [{ kind, who, quote, lines: [`L${at + 1}`], summary: `About ${problem}.`, severity }];
    });
    return route.fulfill({ json: { dropped: 0, moments } });
  });
  await page.route("**/api/business/group", async (route) => {
    const { moments } = route.request().postDataJSON() as { moments: { id: string; summary: string }[] };
    return route.fulfill({ json: { groups: owner.problems.map(({ id, ...problem }) => ({ ...problem, momentIds: moments.filter((m) => m.summary === `About ${id}.`).map((m) => m.id) })) } });
  });
}

for (const folder of readdirSync(FOLDER).filter((name) => !name.includes("."))) {
  const owner = JSON.parse(readFileSync(join(FOLDER, folder, "owner.json"), "utf8")) as Owner;
  test(`an owner goes all the way: ${owner.name}`, async ({ page }, info) => {
    test.setTimeout(120_000);
    await madeUp(page, owner);
    const told: string[] = [];
    let [clicks, words, step] = [0, 0, 0];
    const click = async (what: Locator) => {
      clicks++;
      await what.click();
    };
    const type = async (where: Locator, text: string) => {
      words += text.trim().split(/\s+/).length;
      await where.fill(text);
    };
    const look = async (what: string) => {
      step++;
      if (process.env.PINQUOTE_WALK !== "yes") return;
      const to = join("screenshots", "walk", folder, info.project.name);
      mkdirSync(to, { recursive: true });
      const name = join(to, `${String(step).padStart(2, "0")}-${what.replace(/\W+/g, "-")}`);
      await page.screenshot({ path: `${name}.png`, fullPage: true });
      await page.emulateMedia({ colorScheme: "dark" });
      await page.screenshot({ path: `${name}-dark.png`, fullPage: true });
      await page.emulateMedia({ colorScheme: "light" });
      told.push(`${step}. ${what}: ${clicks} clicks, ${words} words`);
      writeFileSync(join(to, "steps.txt"), told.join("\n"));
    };

    await page.goto("/");
    await look("home");
    await click(page.getByRole("link", { name: HOME.example }).first());
    await expect(page.locator("[data-headline]")).toBeVisible();
    await look("example");
    await click(page.getByRole("link", { name: REPORT.tryOwn }));
    await look("own report, empty");
    await type(page.getByLabel(WORK.description), owner.description);
    for (const [i, [name, role]] of owner.people.entries()) {
      if (i > 0) await click(page.getByRole("button", { name: WORK.addPerson }));
      await type(page.getByLabel(WORK.personName(i + 1)), name);
      const place = page.getByLabel(WORK.personRole(i + 1));
      if ((await place.inputValue()) !== role) {
        clicks++;
        await place.selectOption(role);
      }
    }
    await look("described");
    clicks++;
    const files = join(FOLDER, folder, "conversations");
    await page.getByLabel(WORK.add(60)).setInputFiles(readdirSync(files).map((name) => join(files, name)));
    const rows = page.locator("[data-file]");
    await expect(rows).toHaveCount(6);
    await look("files added");
    for (const [name, [type, date, customer]] of Object.entries(owner.read)) {
      await expect(rows.filter({ hasText: name })).toContainText([REPORT.types[type], date || REPORT.noDate, customer].join(", "));
    }
    // The owner says how the sales calls ended.
    for (const row of await rows.all()) {
      const name = (await row.locator("p").first().textContent())!.trim();
      const result = owner.results[name];
      if (result && (await row.getByLabel(WORK.result).inputValue()) !== result) {
        clicks++;
        await row.getByLabel(WORK.result).selectOption(result);
      }
    }
    await expect(page.locator("[data-count]")).toHaveText(WORK.count(6, 6));
    await expect(page.locator("[data-no-result]")).toHaveCount(0);
    await look("corrected");
    await click(page.getByLabel(WORK.consent));
    await type(page.getByLabel("Access code"), "invented-code-0123456789");
    await look("ready to read");
    await click(page.getByRole("button", { name: WORK.start(6) }));
    await expect(page.locator("[data-headline]")).toBeVisible();
    await look("report");
    expect({ clicks, words }).toEqual(owner.cost);
    await accessible(page);
    const title = (await page.locator("[data-problem]:visible").first().getByRole("heading").textContent())!;
    expect(owner.problems.map((p) => p.title)).toContain(title);

    await click(page.locator("[data-quote]").first().getByRole("button", { name: REPORT.open }));
    await expect(page.locator("[data-line][data-marked=true]").first()).toBeInViewport();
    await look("a quote in its conversation");
    await page.goBack();
    await click(page.getByRole("button", { name: GUIDE.view }));
    await expect(page.locator("[data-card]").first().or(page.getByText(GUIDE.none))).toBeVisible();
    await look("answer guide");
    await page.goBack();
    const problem = page.locator("[data-problem]").first();
    await click(problem.getByRole("button", { name: FEEDBACK.button }).first());
    await page.getByLabel(REPORT.reasons.fix).check();
    await click(page.getByRole("button", { name: FEEDBACK.save }));
    await look("marked as wrong");
    await click(problem.getByRole("button", { name: FOLLOWUP.button }));
    await page.getByLabel(FOLLOWUP.date).fill("2026-06-20");
    await click(page.getByRole("button", { name: FOLLOWUP.save }));
    await look("marked as fixed");
    const saved = page.waitForEvent("download");
    await click(page.getByRole("button", { name: REPORT.download }));
    const text = Buffer.concat(await (await (await saved).createReadStream()).toArray()).toString();
    expect(text).toContain(title);
    // Nobody of the team is named in it, by no part of the name.
    const names = owner.people.flatMap(([name]) => name.split(" "));
    for (const name of names) expect(text).not.toContain(name);
    await click(page.getByRole("button", { name: REPORT.print, exact: true }));
    const printed = await page.locator("main").innerText();
    for (const name of names) expect(printed).not.toContain(name);
    await look("page to print");
    await click(page.getByRole("button", { name: REPORT.back }));
    // The next day: the site is opened anew in the same browser.
    await page.goto("/");
    await page.goto("/report");
    await expect(problem.locator("[data-fixed]")).toBeVisible();
    await look("the next day");
    page.once("dialog", (dialog) => void dialog.accept());
    await click(page.getByRole("button", { name: WORK.deleteAll }));
    await expect(page.getByLabel(WORK.description)).toHaveValue("");
    await look("everything deleted");
  });
}
