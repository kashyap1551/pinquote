import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { EXPORTS, LIVE, WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// PQ-86: a help desk's files on the page. The files in fixtures/desk are invented, and the answers of the AI are written here: nothing is sent.

const NAMES = ["zendesk.json", "freshdesk.json", "intercom.json", "hubspot.json", "gorgias.json", "messages.csv", "tickets.csv"];
const files = NAMES.map((name) => ({ name, mimeType: name.endsWith(".json") ? "application/json" : "text/csv", buffer: readFileSync(`fixtures/desk/${name}`) }));

async function standIn(page: Page): Promise<string[]> {
  const sent: string[] = [];
  await page.route("**/api/business/read", (route) => {
    sent.push(route.request().postData()!);
    const { conversation } = route.request().postDataJSON() as { conversation: { lines: { text: string }[] } };
    return route.fulfill({ json: { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: conversation.lines[0].text, lines: ["L1"], summary: "A problem.", severity: "high" }] } });
  });
  await page.route("**/api/business/group", (route) => {
    sent.push(route.request().postData()!);
    const { moments } = route.request().postDataJSON() as { moments: { id: string }[] };
    return route.fulfill({ json: { groups: [{ title: "Things arrive wrong", fix: "promise", momentIds: moments.map((m) => m.id), question: "When will it come?", fact: "" }] } });
  });
  return sent;
}

test("help desk files go from the file picker to the report, and no internal note leaves the browser", async ({ page }) => {
  const sent = await standIn(page);
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We sell lamps by post.");
  await page.getByLabel(WORK.add(60)).setInputFiles(files);

  // What was read and what was left out, file by file and row by row.
  const desk = page.locator("[data-desk]");
  await expect(desk).toContainText(WORK.deskRead("zendesk.json", 2, 4));
  await expect(desk).toContainText("Left out: 1 internal note, 2 automatic messages.");
  await expect(desk).toContainText(WORK.deskNever);
  await expect(desk).toContainText(WORK.deskPerTicket);
  await expect(page.locator("[data-left-out]").first()).toBeVisible();
  await expect(page.locator("[data-file][data-needs='']")).toHaveCount(await page.locator("[data-file]").count());
  await expect(page.locator("body")).not.toContainText("INTERNAL-NOTE");
  await accessible(page);

  await page.getByText(EXPORTS.title).click();
  for (const name of ["Zendesk", "Freshdesk", "Intercom", "HubSpot Service", "Gorgias"]) await expect(page.locator("[data-exports] h3", { hasText: name })).toBeVisible();
  await accessible(page);

  await page.getByRole("checkbox", { name: WORK.consent }).check();
  await page.getByLabel(LIVE.code).fill("invented-code-0123456789");
  await page.getByRole("button", { name: /^Read / }).click();
  await expect(page.locator("[data-report] [data-problem]")).toHaveCount(1);
  expect(sent.length).toBeGreaterThan(8);
  expect(sent.join("\n")).not.toContain("INTERNAL-NOTE");
  await expect(page.locator("body")).not.toContainText("INTERNAL-NOTE");
});

test("a .json file that is none of these says what it reads", async ({ page }) => {
  await page.goto("/report");
  await page.getByLabel(WORK.add(60)).setInputFiles({ name: "settings.json", mimeType: "application/json", buffer: Buffer.from('{"theme":"dark"}') });
  await expect(page.locator("[data-file][data-needs='desk']")).toContainText(WORK.problems.desk);
});
