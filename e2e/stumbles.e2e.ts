import { expect, test } from "@playwright/test";
import { LIVE, REPORT, WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// PQ-88. Every name and number is invented (the numbers are from the range kept for invented ones), and the answers of the AI are written here.

const chat = (number: string, days: string) => ({ name: `WhatsApp Chat with ${number}.txt`, mimeType: "text/plain", buffer: Buffer.from(`[${days}, 10:00] ${number}: My bike is late.\n[${days}, 10:05] Marnie Rusk: Sorry, tomorrow.\n[${days}, 10:09] ${number}: Again.`) });

test("a chat without a name shows its file, and the steps to mark a lost sale lead there", async ({ page }) => {
  let reads = 0;
  await page.route("**/api/business/read", (route) => {
    reads++;
    const { conversation } = route.request().postDataJSON() as { conversation: { lines: { text: string }[] } };
    return route.fulfill({ json: { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: conversation.lines[0].text, lines: ["L1"], summary: "Late.", severity: "high" }] } });
  });
  await page.route("**/api/business/group", (route) => {
    const { moments } = route.request().postDataJSON() as { moments: { id: string }[] };
    return route.fulfill({ json: { groups: [{ title: "Bikes are late", fix: "offer", momentIds: moments.map((m) => m.id), question: "", fact: "" }] } });
  });
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We repair bicycles.");
  await page.getByLabel(WORK.personName(1)).fill("Marnie Rusk");
  // What customers say the offer lacks is nobody's doing: it shows openly, also with one person.
  await page.getByLabel(WORK.add(60)).setInputFiles([chat("+44 7700 900418", "2026-03-02"), chat("+44 7700 900318", "2026-04-09")]);
  const read = async (waiting: number) => {
    await page.getByRole("checkbox", { name: WORK.consent }).check();
    await page.getByLabel(LIVE.code).fill("invented-code-0123456789");
    await page.getByRole("button", { name: waiting === 2 ? WORK.start(2) : WORK.goOn(waiting) }).click();
  };
  await read(2);

  const report = page.locator("[data-report]");
  await expect(report.locator("[data-no-lost]")).toHaveText(`${REPORT.noLost} ${REPORT.markLost}`);
  await expect(report.locator("[data-quote] figcaption", { hasText: REPORT.fromFile("WhatsApp Chat with …418.txt") })).toBeVisible();
  await expect(report).not.toContainText("7700");
  await accessible(page);

  // The steps, with the words that stand on the buttons.
  await page.getByRole("button", { name: WORK.change }).click();
  const row = page.locator("[data-file]").first();
  await row.getByRole("button", { name: new RegExp(`^${WORK.open}`) }).click();
  await row.getByLabel(WORK.type).selectOption({ label: REPORT.types.sales });
  await row.getByRole("combobox", { name: new RegExp(`^${WORK.result}`) }).selectOption({ label: REPORT.results.lost });
  await read(1);
  // The report again, now with a lost sale in it.
  await expect(report.locator("[data-problem]")).toBeVisible();
  await expect(report.locator("[data-no-lost]")).toHaveCount(0);
  // Only the conversation that was changed is read again.
  expect(reads).toBe(3);
});
