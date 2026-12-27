import { expect, test } from "@playwright/test";
import { PRIVACY, REPORT, WORK } from "../src/app/wording";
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

test("the headers are on every page", async ({ request }) => {
  const headers = (await request.get("/report")).headers();
  expect([headers["x-frame-options"], headers["x-content-type-options"], headers["x-powered-by"]]).toEqual(["DENY", "nosniff", undefined]);
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
});
