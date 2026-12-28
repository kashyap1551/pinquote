import { expect, test, type Page } from "@playwright/test";
import { COPY, LIVE, REPORT, WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// PQ-85: the owner's own points. Every name is invented, and the answers of the AI are written here: nothing is sent.

const upload = (name: string, text: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) });
const chat = (who: string, us: string, day: string) => upload(`WhatsApp Chat with ${who}.txt`, `[${day}, 10:00] ${who}: My bike is late, ${who.length} days.\n[${day}, 10:05] ${us}: Sorry, tomorrow.\n[${day}, 10:09] ${who}: Again.`);

async function standIn(page: Page) {
  await page.route("**/api/business/read", (route) => {
    const { conversation } = route.request().postDataJSON() as { conversation: { lines: { text: string }[] } };
    return route.fulfill({ json: { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: conversation.lines[0].text, lines: ["L1"], summary: "Late.", severity: "high" }, { kind: "weak_answer", who: "us", quote: conversation.lines[1].text, lines: ["L2"], summary: "Unsure.", severity: "medium" }] } });
  });
  await page.route("**/api/business/group", (route) => {
    const { moments } = route.request().postDataJSON() as { moments: { id: string }[] };
    return route.fulfill({ json: { groups: [{ title: "Bikes are late", fix: "promise", momentIds: moments.map((m) => m.id), question: "When is my bike ready?", fact: "" }] } });
  });
}

async function makeReport(page: Page) {
  await page.getByRole("checkbox", { name: WORK.consent }).check();
  await page.getByLabel(LIVE.code).fill("invented-code-0123456789");
  await page.getByRole("button", { name: WORK.start(3) }).click();
}

test("a list with one name asks whether it is the owner, and then the report is open to them", async ({ page }) => {
  await standIn(page);
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We repair bicycles.");
  await expect(page.getByText(WORK.ownerAsk)).toHaveCount(0);
  await page.getByLabel(WORK.personName(1)).fill("Marnie Rusk");
  await expect(page.getByText(WORK.ownerAsk)).toBeVisible();
  const me = page.getByRole("checkbox", { name: WORK.ownerOf("Marnie Rusk") });
  await expect(me).not.toBeChecked();
  await page.getByLabel(WORK.add(60)).setInputFiles([chat("Dana Kay", "Marnie Rusk", "2026-03-02"), chat("Mo Lindqvist", "Marnie Rusk", "2026-04-09"), chat("Ruairi Fox", "Marnie Rusk", "2026-05-11")]);

  // Not said yet: the closed line, and a word on how to say it.
  await makeReport(page);
  const report = page.locator("[data-report]");
  await expect(report.locator("[data-problem]")).toHaveCount(0);
  await report.locator("summary", { hasText: REPORT.onePerson }).click();
  await expect(report.locator("[data-ask-owner]")).toHaveText(REPORT.askOwner);
  await expect(page.locator("[data-your-mistakes]")).toHaveCount(0);
  await accessible(page);

  await page.getByRole("button", { name: WORK.change }).click();
  // PQ-88: the question first. Without a yes nothing is ticked.
  const asked: string[] = [];
  page.once("dialog", (dialog) => {
    asked.push(dialog.message());
    return dialog.dismiss();
  });
  await me.click();
  await expect(me).not.toBeChecked();
  await expect(page.locator("[data-owner-said]")).toHaveCount(0);
  page.once("dialog", (dialog) => {
    asked.push(dialog.message());
    return dialog.accept();
  });
  await me.check();
  expect(asked).toEqual([WORK.ownerConfirm, WORK.ownerConfirm]);
  await expect(page.locator("[data-owner-said]")).toHaveText(WORK.ownerSaid);
  await accessible(page);
  await page.getByRole("button", { name: WORK.toReport }).click();
  await expect(report.locator("[data-problem]")).toHaveCount(1);
  await expect(report.locator("[data-problem]")).toContainText(REPORT.yours);
  await expect(report.locator("[data-problem] [data-quote]").first()).toBeVisible();
  await expect(page.getByText(REPORT.onePerson)).toHaveCount(0);
  await expect(page.locator("p[data-your-mistakes]")).toHaveText(REPORT.yourMistakes);
  await expect(page.locator("#copy-warning")).toContainText(REPORT.yourMistakes);
  await expect(page.getByRole("button", { name: COPY.save })).toBeVisible();
  await accessible(page);

  await report.getByRole("button", { name: /^Answer guide$/ }).click();
  await expect(report.getByRole("heading", { level: 4, name: "You said" })).toBeVisible();
  await report.getByRole("button", { name: REPORT.report, exact: true }).click();
  await report.getByRole("button", { name: REPORT.print }).click();
  await expect(page.locator("p[data-your-mistakes]")).toHaveText(REPORT.yourMistakes);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("p[data-your-mistakes]")).toBeHidden();
  await page.emulateMedia({ media: "screen" });

  // PQ-88: taken back where the points are, with nothing read again.
  await page.getByRole("button", { name: REPORT.back }).click();
  await page.getByRole("button", { name: REPORT.notOwner }).click();
  await expect(report.locator("[data-problem]")).toHaveCount(0);
  await expect(page.locator("[data-your-mistakes]")).toHaveCount(0);
  await expect(report).not.toContainText(REPORT.yours);
  await expect(report).toBeFocused();
  await page.getByRole("button", { name: WORK.change }).click();
  await expect(me).not.toBeChecked();
});

test("an owner with one colleague keeps the closed line, and the page says why", async ({ page }) => {
  await standIn(page);
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We repair bicycles.");
  await page.getByLabel(WORK.personName(1)).fill("Marnie Rusk");
  await page.getByRole("button", { name: WORK.addPerson }).click();
  await page.getByLabel(WORK.personName(2)).fill("Deniz Aydin");
  await expect(page.getByText(WORK.ownerAsk)).toHaveCount(0);
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("checkbox", { name: WORK.ownerOf("Deniz Aydin") }).check();
  // One owner at most.
  await page.getByRole("checkbox", { name: WORK.ownerOf("Marnie Rusk") }).check();
  await expect(page.getByRole("checkbox", { name: WORK.ownerOf("Deniz Aydin") })).not.toBeChecked();
  await page.getByLabel(WORK.add(60)).setInputFiles([
    chat("Dana Kay", "Marnie Rusk", "2026-03-02"),
    chat("Mo Lindqvist", "Marnie Rusk", "2026-04-09"),
    chat("Ruairi Fox", "Marnie Rusk", "2026-05-11"),
    chat("Hattie Crewe", "Deniz Aydin", "2026-05-14"),
    chat("Ade Balogun", "Deniz Aydin", "2026-05-20"),
  ]);
  await page.getByRole("checkbox", { name: WORK.consent }).check();
  await page.getByLabel(LIVE.code).fill("invented-code-0123456789");
  await page.getByRole("button", { name: WORK.start(5) }).click();
  const report = page.locator("[data-report]");
  await expect(report).toBeVisible();
  await expect(page.locator("[data-your-mistakes]")).toHaveCount(0);
  await expect(report).not.toContainText(REPORT.yours);
});
