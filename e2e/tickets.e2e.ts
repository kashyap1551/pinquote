import { expect, test } from "@playwright/test";
import { LIVE, REPORT, WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// PQ-90: which tickets are read is said before anything is paid, and beside the counts. Every ticket is invented; the AI's answers are written here.

const tickets = Array.from({ length: 412 }, (_, at) => {
  const i = at + 1;
  const day = i > 352 ? `2026-12-${String(3 + Math.floor(((i - 353) * 19) / 60)).padStart(2, "0")}` : new Date(Date.UTC(2026, 0, 1) + i * 77_000_000).toISOString().slice(0, 10);
  return JSON.stringify({ ticket: { id: i, requester_id: 1000 + i, comments: [{ author_id: 1000 + i, public: true, plain_body: `The lamp of order ${i} is broken.`, created_at: `${day}T10:00:00Z` }] } });
}).join("\n");

const LINE = "The newest 60 of 412 tickets are read, from 3 to 21 December 2026.";

test("a long export says which tickets are read, before the button and beside the counts", async ({ page }) => {
  test.setTimeout(120_000);
  let sent = 0;
  await page.route("**/api/business/read", (route) => {
    sent++;
    const { conversation } = route.request().postDataJSON() as { conversation: { lines: { text: string }[] } };
    return route.fulfill({ json: { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: conversation.lines[0].text, lines: ["L1"], summary: "Broken.", severity: "high" }] } });
  });
  await page.route("**/api/business/group", (route) => {
    const { moments } = route.request().postDataJSON() as { moments: { id: string }[] };
    return route.fulfill({ json: { groups: [{ title: "Lamps arrive broken", fix: "offer", momentIds: moments.map((m) => m.id), question: "", fact: "" }] } });
  });
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We sell lamps by post.");
  await page.getByLabel(WORK.add(60)).setInputFiles({ name: "tickets.json", mimeType: "application/json", buffer: Buffer.from(tickets) });
  // Under the files, and again above the button.
  await expect(page.locator("[data-tickets]")).toHaveText([LINE, LINE]);
  expect(sent).toBe(0);
  // PQ-91: sixty rows that need nothing are one line, and it opens.
  const fold = page.locator("[data-ready]");
  await expect(fold.locator("summary")).toHaveText(WORK.readyTickets(60));
  await expect(page.locator("[data-file]").first()).toBeHidden();
  await fold.locator("summary").click();
  await expect(fold.locator("[data-file]")).toHaveCount(60);
  await expect(fold.locator("[data-file]").first()).toBeVisible();
  await accessible(page);

  await page.getByRole("checkbox", { name: WORK.consent }).check();
  await page.getByLabel(LIVE.code).fill("invented-code-0123456789");
  await page.getByRole("button", { name: WORK.start(60) }).click();
  const report = page.locator("[data-report]");
  await expect(report.locator("[data-tickets]")).toHaveText(LINE, { timeout: 60_000 });
  await expect(report.locator("[data-headline]")).toContainText(REPORT.customers(60, 0));
  expect(sent).toBe(60);
  await accessible(page);
});
