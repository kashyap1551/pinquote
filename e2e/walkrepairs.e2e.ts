import { expect, test } from "@playwright/test";
import { EXPORTS, PRIVACY, REPORT, WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// What the walks of PQ-78 found, seen in a browser (PQ-81). Every name is invented. Nothing is sent: no button that reads is pressed.

const upload = (name: string, text: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) });

test("the privacy page has a way straight to the report's part", async ({ page }) => {
  await page.goto("/privacy");
  await page.getByRole("link", { name: PRIVACY.reportWay }).click();
  await expect(page.getByRole("heading", { level: 2, name: PRIVACY.reportPart })).toBeInViewport();
});

test("a message nobody answered can be read as it is; on a phone its names and buttons have room", async ({ page }, info) => {
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We repair bicycles.\n\nOur team: Ana Silva (service)");
  await page.getByLabel(WORK.add(60)).setInputFiles([upload("WhatsApp Chat with Dana Kay.txt", "[2026-03-02, 10:00] Dana Kay: Is my bike ready? I need it tomorrow.")]);
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(0, 1));
  await page.getByRole("button", { name: WORK.asItIs }).click();
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 1));
  await accessible(page);
  if (info.project.name === "phone") {
    const short = await page.locator(".k-btn:visible, .k-btn2:visible").evaluateAll((all) => all.filter((one) => one.getBoundingClientRect().height < 44).map((one) => one.textContent));
    expect(short).toEqual([]);
  }
});

test("the example says what it covers, under the problems", async ({ page }) => {
  await page.goto("/example");
  await expect(page.getByText(REPORT.order)).toBeVisible();
  await expect(page.locator("[data-cover]").first()).toBeVisible();
});

test("a saved email is read, names what was attached, and the steps to get one are on the page", async ({ page }) => {
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We repair bicycles.\n\nOur team: Ana Silva (service)");
  const mail = 'MIME-Version: 1.0\nFrom: Dana Kay <dana@example.org>\nDate: Mon, 3 Aug 2026 09:12:00 +0100\nSubject: Brakes\nContent-Type: multipart/mixed; boundary=b\n\n--b\nContent-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: quoted-printable\n\nThe brakes still squeak =E2=80=93 second time.\n--b\nContent-Type: image/jpeg\nContent-Disposition: attachment; filename="brake.jpg"\n\nx\n--b--\n';
  await page.getByLabel(WORK.add(60)).setInputFiles([upload("Brakes.eml", mail), upload("No date.eml", "MIME-Version: 1.0\nFrom: Dan <d@example.org>\nSubject: Oven\n\nCold.")]);
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(1, 2));
  await expect(page.locator("[data-attached]")).toHaveText(WORK.attached("brake.jpg"));
  await expect(page.getByText(WORK.problems.mail)).toBeVisible();
  await page.locator("summary", { hasText: EXPORTS.title }).click();
  for (const name of ["Gmail on a computer", "Outlook on the web", "Apple Mail on a Mac"]) await expect(page.locator("[data-exports]").getByText(name, { exact: true })).toBeVisible();
  await accessible(page);
});

test("the headers are on every page", async ({ request }) => {
  const headers = (await request.get("/report")).headers();
  expect([headers["x-frame-options"], headers["x-content-type-options"], headers["x-powered-by"]]).toEqual(["DENY", "nosniff", undefined]);
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
});
