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

// PQ-92: a newer file when the list is full.
test("a newer file is offered in place of the oldest tickets, with one press, and back with one", async ({ page }) => {
  const some = (n: number, day: (i: number) => string, first = 1) =>
    Array.from({ length: n }, (_, at) => {
      const i = at + first;
      return JSON.stringify({ ticket: { id: i, requester_id: 1000 + i, comments: [{ author_id: 1000 + i, public: true, plain_body: `The lamp of order ${i} is broken.`, created_at: `${day(i)}T10:00:00Z` }] } });
    }).join("\n");
  const add = (name: string, text: string) => page.getByLabel(WORK.add(60)).setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(text) });
  const line = page.locator("[data-tickets]").first();
  const newer = page.locator("[data-newer]");

  await page.goto("/report");
  await add("march.json", some(60, (i) => `2026-03-${String(1 + Math.floor((i - 1) / 3)).padStart(2, "0")}`));
  await expect(line).toHaveText("All 60 tickets are read, from 1 to 20 March 2026.");
  await expect(newer).toBeEmpty();
  // PQ-94: the box still names what was chosen, and not "No file chosen".
  expect(await page.getByLabel(WORK.add(60)).evaluate((input: HTMLInputElement) => [...input.files!].map((f) => f.name))).toEqual(["march.json"]);
  await add("april.json", some(10, () => "2026-04-09", 61));
  await expect(newer).toContainText(WORK.newerAsk);
  await expect(newer).toContainText(WORK.newerGo(10, ", from 1 to 4 March 2026"));
  await expect(newer).toContainText(WORK.newerCome(10, ", all of 9 April 2026"));
  await accessible(page);

  const button = newer.getByRole("button", { name: WORK.newerYes });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(line).toHaveText("The newest 60 of 70 tickets are read, from 4 March to 9 April 2026.");
  await expect(newer).toContainText(WORK.swapped(10));
  await expect(newer.getByRole("button", { name: WORK.swapBack })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(line).toHaveText("60 of 70 tickets are read, from 1 to 20 March 2026. Some tickets that did not fit are newer.");
  await expect(newer).toContainText(WORK.newerAsk);
  await newer.getByRole("button", { name: WORK.newerNo }).click();
  await expect(newer).toBeEmpty();
});
