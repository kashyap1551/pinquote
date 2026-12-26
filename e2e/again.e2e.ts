import { expect, test, type Page } from "@playwright/test";
import { REPORT, WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// The same chat, saved again a month later (PQ-72). The server's answers are made up here. Every name and word is invented.

const file = (name: string, text: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) });
const rows = (page: Page) => page.locator("[data-file]");
const add = (page: Page, ...files: ReturnType<typeof file>[]) => page.getByLabel(WORK.add(60)).setInputFiles(files);
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

const chat = (rows: [string, string, string][], them = "Dana Reed") => rows.map(([at, who, text]) => `[${at}:07] ${who === "us" ? "Ana Ruiz" : them}: ${text}`).join("\n");
const MARCH: [string, string, string][] = [["20.03.2026, 09:10", "them", "Hi, are you open today?"], ["20.03.2026, 09:12", "us", "Yes, until six."], ["20.03.2026, 14:05", "them", "My oven is still not here."], ["21.03.2026, 08:30", "us", "It comes on Monday."]];
const APRIL: [string, string, string][] = [...MARCH, ["30.03.2026, 10:00", "them", "The oven came with a broken door."], ["30.03.2026, 10:20", "us", "We send a new one."]];

async function read(page: Page) {
  await page.getByLabel(WORK.consent).check();
  await page.getByLabel("Access code").fill("invented-code-0123456789");
  await page.getByRole("button", { name: /^(Read|Go on with) 1 conversation$/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT.heading);
}

test("last month's and this month's file of one chat are one customer and one conversation, and only the new messages are read", async ({ page }) => {
  const sent: string[][] = [];
  await page.route("**/api/business/read", (route) => {
    const { lines } = (route.request().postDataJSON() as { conversation: { lines: { role: string; text: string }[] } }).conversation;
    sent.push(lines.map((line) => line.text));
    const at = lines.map((line) => /oven/.test(line.text)).lastIndexOf(true);
    return route.fulfill({ json: { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: lines[at].text, lines: [`L${at + 1}`], summary: "Trouble with the oven.", severity: "high" }] } });
  });
  await page.route("**/api/business/group", (route) => {
    const { moments } = route.request().postDataJSON() as { moments: { id: string }[] };
    return route.fulfill({ json: { groups: [{ title: "Ovens come late or broken", fix: "offer", momentIds: moments.map((m) => m.id), question: "", fact: "" }] } });
  });
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We sell ovens.");
  await page.getByLabel(WORK.personName(1)).fill("Ana Ruiz");
  await add(page, file("chat march.txt", chat(MARCH)));
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 1));
  await read(page);

  await page.getByRole("button", { name: WORK.change }).click();
  await add(page, file("chat april.txt", chat(APRIL)));
  await expect(page.locator("[data-grown]")).toContainText(WORK.grown(2));
  await expect(page.locator("[data-grown]")).toContainText(WORK.onlyNew);
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 1));
  await fits(page);
  await accessible(page);
  await read(page);
  expect(sent).toHaveLength(2);
  await expect(page.getByText(REPORT.ownNote(1))).toBeVisible();
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: REPORT.download }).click();
  const text = Buffer.concat(await (await (await saved).createReadStream()).toArray()).toString();
  expect([text.includes("My oven is still not here."), text.includes("The oven came with a broken door.")]).toEqual([true, true]);

  // Taken back, the newer file stands beside it.
  await page.getByRole("button", { name: WORK.change }).click();
  await page.locator("[data-grown]").getByRole("button").click();
  await expect(rows(page)).toHaveCount(2);
  await expect(page.locator("[data-grown]")).toHaveCount(0);
});

test("a chat whose names changed is asked about, and the same file twice is named", async ({ page }) => {
  await page.goto("/report");
  await page.getByLabel(WORK.personName(1)).fill("Ana Ruiz");
  await add(page, file("chat march.txt", chat(MARCH)));
  await add(page, file("chat april.txt", chat(APRIL, "Dana Oven Shop")));
  await expect(page.locator("[data-same]")).toContainText(WORK.maybeSame("chat march.txt", 2));
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 2));
  await fits(page);
  await accessible(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await accessible(page);
  await page.reload();
  await page.getByRole("button", { name: WORK.isSame, exact: true }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 1));
  await add(page, file("chat again.txt", chat(MARCH)));
  await expect(rows(page).nth(1)).toContainText(WORK.problems.twice);
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 2));
});
