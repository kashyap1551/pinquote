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

test("customers' names can be hidden on one's own report, and are shown until then", async ({ page }) => {
  await page.route("**/api/business/read", (route) => {
    const { conversation } = route.request().postDataJSON() as { conversation: { lines: { text: string }[] } };
    return route.fulfill({ json: { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: conversation.lines[0].text, lines: ["L1"], summary: "Late.", severity: "high" }] } });
  });
  await page.route("**/api/business/group", (route) => {
    const { moments } = route.request().postDataJSON() as { moments: { id: string }[] };
    return route.fulfill({ json: { groups: [{ title: "Bikes are late", fix: "offer", momentIds: moments.map((m) => m.id), question: "", fact: "" }] } });
  });
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We repair bicycles.\n\nOur team: Ana Silva (service)");
  const chat = (who: string, day: string) => upload(`WhatsApp Chat with ${who}.txt`, `[${day}, 10:00] ${who}: My bike is late, ${who.length} days.\n[${day}, 10:05] Ana Silva: Sorry.\n[${day}, 10:09] ${who}: Again.`);
  await page.getByLabel(WORK.add(60)).setInputFiles([chat("Dana Kay", "2026-03-02"), chat("Mo Lindqvist", "2026-04-09")]);
  await page.getByLabel(WORK.consent).check();
  await page.getByLabel("Access code").first().fill("invented-code-0123456789");
  await page.locator('section[aria-labelledby="read"] button.k-btn').click();
  const report = page.locator("[data-report]");
  await expect(report.getByText("Dana Kay").first()).toBeVisible();
  await page.getByLabel(REPORT.hideNames).check();
  await expect(report.getByText("Dana Kay")).toHaveCount(0);
  await expect(report.getByText(REPORT.numbered(1)).first()).toBeVisible();
  await accessible(page);
});

test("a line can be left out before sending, a name that looks alike is asked about, and the consent's privacy page has no demo", async ({ page }) => {
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We teach driving.\n\nOur team: Ana Silva (service)");
  const chat = (who: string) => upload(`WhatsApp Chat with ${who}.txt`, `[2026-03-02, 10:00] ${who}: My card ends 4411.\n[2026-03-02, 10:05] Ana Silva: Noted.\n[2026-03-02, 10:09] ${who}: The lesson was late, ${who.length} times.`);
  await page.getByLabel(WORK.add(60)).setInputFiles([chat("GazP"), chat("Gareth Pollinger")]);
  const row = page.locator("[data-file]").filter({ hasText: "GazP.txt" });
  await row.getByRole("button", { name: `${WORK.useName}: WhatsApp Chat with GazP.txt` }).click();
  await expect(row).toContainText("Gareth Pollinger");
  await expect(page.locator("[data-alike]")).toHaveCount(0);
  // A chat this short is already open, for the person to read it as it is.
  await row.getByText(WORK.sent).click();
  await row.getByRole("button", { name: WORK.leaveOutLine(1), exact: true }).click();
  const sent = row.getByRole("list", { name: WORK.sent });
  await expect(sent).toContainText("[left out]");
  await expect(sent).not.toContainText("4411");
  await row.getByRole("button", { name: WORK.putBackLine(1), exact: true }).click();
  await expect(sent).toContainText("4411");
  await accessible(page);
  await page.goto("/report/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(PRIVACY.reportPageTitle);
  await expect(page.locator("main")).not.toContainText("Themes");
});

test("the headers are on every page", async ({ request }) => {
  const headers = (await request.get("/report")).headers();
  expect([headers["x-frame-options"], headers["x-content-type-options"], headers["x-powered-by"]]).toEqual(["DENY", "nosniff", undefined]);
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
});
