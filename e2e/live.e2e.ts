import { expect, test, type Page } from "@playwright/test";
import { ASK, DEMO, FOOTER, HOME, LIVE, PRIVACY, THEME } from "../src/app/wording";
import { handleLive } from "../src/lib/live/handler";
import { CODE_HEADER, LIVE_PATH, MAX_CALLS } from "../src/lib/live/limits";
import { REFUSALS } from "../src/lib/transcript/gate";
import { SESSION_KEY } from "../src/live/store";
import { CALL_ONE, CALL_TWO, fakeProvider, INTERVIEWERS, MADE_UP } from "../tests/fixtures/live";
import { accessible, watch } from "./helpers";

// Live mode end to end in a real browser, on invented calls. The server under test has no key and is switched off; so that the whole way can be
// walked, the browser's one request is answered here by the product's own handler with a made-up service. No AI call and no network.
// Screenshots go to screenshots/pq-09/ (not kept in git).

const CODE = "invented-code-0123456789";

/** Answers the page's request as a server with everything set would, and keeps what was sent. */
async function answerHere(page: Page) {
  const sent: string[] = [];
  const counter = { day: "", runs: 0 };
  await page.route(`**${LIVE_PATH}`, async (route) => {
    const asked = route.request();
    sent.push(asked.postData()!);
    const response = await handleLive(new Request(asked.url(), { method: "POST", headers: { [CODE_HEADER]: asked.headers()[CODE_HEADER] ?? "" }, body: asked.postData() }), {
      env: { LIVE_MODE: "on", ACCESS_CODE: CODE, OPENROUTER_API_KEY: "invented-key", ANTHROPIC_API_KEY: "invented-key" },
      provider: () => fakeProvider().provider,
      counter,
      log: () => {},
    });
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  return sent;
}

const call = (page: Page, n: number) => page.getByRole("group", { name: LIVE.call(n), exact: true });
const send = (page: Page) => page.getByRole("button", { name: LIVE.send });

async function fill(page: Page, n: number, name: string, text: string) {
  await call(page, n).getByLabel(LIVE.name).fill(name);
  await call(page, n).getByLabel(LIVE.transcript).fill(text);
}

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: add calls, see what is sent, agree, get ranked themes, then delete everything`, async ({ page, baseURL }, info) => {
    const shot = async (name: string) => {
      await accessible(page);
      await page.screenshot({ path: `screenshots/pq-09/${name}-${info.project.name}-${theme}.png`, fullPage: true, animations: "disabled" });
    };
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    const phone = info.project.name === "phone";
    await seen.start();
    const sent = await answerHere(page);

    await page.goto("/add", { waitUntil: "networkidle" });
    await expect(page).toHaveTitle(LIVE.pageTitle);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(LIVE.heading);
    await expect(send(page)).toBeDisabled();
    await fill(page, 1, "Northwind Traders", CALL_ONE);
    await call(page, 1).getByLabel(LIVE.plan).fill("Gold");

    // The second call comes from a file, into a call of its own.
    await page.getByLabel(LIVE.upload).setInputFiles({ name: "southbank.txt", mimeType: "text/plain", buffer: Buffer.from(CALL_TWO) });
    await expect(call(page, 2).getByLabel(LIVE.transcript)).toHaveValue(CALL_TWO);
    await call(page, 2).getByLabel(LIVE.name).fill("Southbank Studio");
    await shot("adding");

    // A refused call says why, nothing of it is in the preview, and nothing can be sent while it is there.
    await page.getByRole("button", { name: LIVE.add }).click();
    await fill(page, 3, "Some notes", "Remember to call the printer about the leaflets.");
    await expect(call(page, 3).getByRole("alert")).toHaveText(REFUSALS.too_few_speakers);
    await expect(page.locator("[data-sent]")).toHaveCount(2);
    await page.getByLabel(LIVE.code).fill(CODE);
    await page.getByRole("checkbox").check();
    await expect(send(page)).toBeDisabled();
    await shot("refused");
    await page.getByRole("button", { name: LIVE.remove(3) }).click();

    // The preview: numbered lines, with the removals marked.
    const first = page.locator("[data-sent]").first();
    await expect(first.locator("p")).toHaveCount(12);
    await expect(first.locator("p").nth(7)).toHaveText("L8 [customer] Noor: Write to [email removed] or ring [phone removed].");
    await expect(first.locator("mark")).toHaveText(["[email removed]", "[phone removed]"]);
    await expect(page.getByText(LIVE.removed(1, 1))).toBeVisible();

    // Removing a call took the agreement back; the button waits for the tick.
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await expect(send(page)).toBeDisabled();
    await page.getByRole("checkbox").check();
    await shot("preview");
    expect(sent, "nothing is sent before the button").toEqual([]);

    // A wrong code is answered in words, and the calls stay.
    await page.getByLabel(LIVE.code).fill(`${CODE}-wrong`);
    await send(page).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(LIVE.errors.access_code);
    await expect(call(page, 1).getByLabel(LIVE.transcript)).toHaveValue(CALL_ONE);

    await page.getByLabel(LIVE.code).fill(CODE);
    await send(page).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEMO.cameUp("Export fails", 2, 2));
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // Live results carry the top menu and the footer of every page (PQ-50), and the code fields on them say where a code is found.
    await expect(page.getByRole("navigation", { name: HOME.menu }).getByRole("link")).toHaveText([HOME.how, DEMO.nav.privacy, HOME.github]);
    await expect(page.getByRole("contentinfo")).toContainText(FOOTER.by);
    // The code entered for the run is used for questions: the questions box does not ask for it again (PQ-56).
    await expect(page.locator("#ask").getByLabel(ASK.question)).toBeVisible();
    await expect(page.locator("#ask").getByLabel(LIVE.code)).toHaveCount(0);
    await (phone ? page.getByRole("button", { name: DEMO.nav.menu }).click() : Promise.resolve());
    await page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name: DEMO.nav.spec }).click();
    await expect(page.locator("#spec-code-help")).toHaveText(LIVE.codeHelp);
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEMO.cameUp("Export fails", 2, 2));
    await expect(page.getByText(LIVE.label, { exact: true })).toBeVisible();
    await expect(page.getByText(LIVE.note(2, 2)).first()).toBeVisible();
    await expect(page.locator("[data-card] [data-figure]")).toHaveText([DEMO.customers(2), DEMO.callCount(2), DEMO.quoteCount(5), DEMO.findings(0)]);
    // "Add calls" is in the menu here as on every page (PQ-22). It opens the form with the two calls kept and an empty one, and the way back.
    const menu = async () => {
      if (phone) await page.getByRole("button", { name: DEMO.nav.menu }).click();
    };
    await menu();
    await expect(page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name: DEMO.nav.add })).toBeVisible();
    await page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name: DEMO.nav.add }).click();
    await expect(page).toHaveURL(/\/add\?add=1$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(LIVE.heading);
    await expect(call(page, 1).getByLabel(LIVE.name)).toHaveValue("Northwind Traders");
    await expect(call(page, 1).getByLabel(LIVE.plan)).toHaveValue("Gold");
    await expect(call(page, 2).getByLabel(LIVE.name)).toHaveValue("Southbank Studio");
    await expect(call(page, 3).getByLabel(LIVE.name)).toHaveValue("");
    await expect(call(page, 3).getByLabel(LIVE.transcript)).toHaveValue("");
    // The kept call is back as text, one turn to a line, where it can be changed.
    expect(await call(page, 1).getByLabel(LIVE.transcript).inputValue()).toMatch(/^[^\n:]+: .+\n[^\n:]+: /);
    await expect(send(page)).toBeDisabled();
    await page.getByRole("button", { name: LIVE.backToResults }).click();
    await expect(page).toHaveURL(/\/add$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEMO.cameUp("Export fails", 2, 2));
    await expect(page.locator("body")).not.toContainText(MADE_UP);
    await expect(page.locator("body")).not.toContainText(INTERVIEWERS);
    for (const body of sent) expect(body).not.toMatch(/Northwind|Southbank|Gold|noor@example\.com|7946/);
    await shot("results");

    await page.getByRole("button", { name: DEMO.showInCall }).first().click();
    await expect(page.getByRole("dialog").locator("mark")).toHaveCount(1);
    await page.getByRole("button", { name: DEMO.close }).click();

    // A theme of one's own calls opens in place, as in the demo (PQ-15). The address has its number only, nothing of a call.
    const row = page.locator("#themes li").getByRole("button", { name: "Export fails" });
    await row.click();
    await expect(page.getByRole("heading", { name: DEMO.saidAbout("Export fails"), exact: true }).filter({ visible: true }).last()).toBeFocused();
    await expect(page).toHaveURL(/\/add\?theme=1$/);
    if (phone) await page.getByRole("button", { name: DEMO.backToThemes }).click();
    else await page.goBack();
    await expect(page).toHaveURL(/\/add$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEMO.cameUp("Export fails", 2, 2));

    // The results stay in this browser, without the access code.
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEMO.cameUp("Export fails", 2, 2));
    const kept = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    expect(kept).toContain(SESSION_KEY);
    expect(kept).not.toMatch(new RegExp(`${CODE}|noor@example\\.com|7946`));

    // "Delete everything" asks first, and then leaves nothing.
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByRole("button", { name: LIVE.deleteAll }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEMO.cameUp("Export fails", 2, 2));
    await row.click();
    if (phone) await page.getByRole("button", { name: DEMO.backToThemes }).click();
    else await expect(page).toHaveURL(/\?theme=1$/);
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: LIVE.deleteAll }).click();
    await expect(page).toHaveURL(/\/add$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(LIVE.heading);
    expect(await page.evaluate((key) => localStorage.getItem(key), SESSION_KEY)).toBeNull();
    await expect(call(page, 1).getByLabel(LIVE.transcript)).toHaveValue("");

    expect(seen.outside, "requests to other hosts").toEqual([]);
    // The refused code is a 401, which the browser notes by itself.
    expect(seen.problems.filter((problem) => !problem.includes("401")), "console errors and page errors").toEqual([]);
  });

  test(`${theme}: the privacy page, from the demo`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();

    await page.goto("/demo", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: DEMO.nav.privacy, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(PRIVACY.heading);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText([PRIVACY.inShortTitle, ...PRIVACY.sections.map((section) => section.title)]);
    await expect(page.getByRole("group", { name: THEME.label })).toBeVisible();
    await accessible(page);
    await page.screenshot({ path: `screenshots/pq-09/privacy-${info.project.name}-${theme}.png`, fullPage: true, animations: "disabled" });

    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });
}

test("no more calls than the limit, and the page says what it left out", async ({ page }) => {
  await page.goto("/add", { waitUntil: "networkidle" });
  const files = Array.from({ length: MAX_CALLS + 1 }, (_, i) => ({ name: `call-${i}.txt`, mimeType: "text/plain", buffer: Buffer.from(CALL_ONE) }));
  await page.getByLabel(LIVE.upload).setInputFiles(files);
  await expect(page.locator("[data-call]")).toHaveCount(MAX_CALLS);
  await expect(page.getByText(LIVE.leftOut(1))).toBeVisible();
  await expect(page.getByRole("button", { name: LIVE.add })).toHaveCount(0);
});

// The server as it is under test: no switch, no key. The real route answers.
test("the server as built is switched off, and the page says so and keeps the calls", async ({ page, request }) => {
  const answer = await request.post(LIVE_PATH, { headers: { [CODE_HEADER]: CODE }, data: { calls: [] } });
  expect([answer.status(), await answer.json()]).toEqual([503, { error: "off", message: LIVE.errors.off }]);

  await page.goto("/add", { waitUntil: "networkidle" });
  await fill(page, 1, "Northwind Traders", CALL_ONE);
  await page.getByRole("checkbox").check();
  await page.getByLabel(LIVE.code).fill(CODE);
  await send(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(LIVE.errors.off);
  await expect(call(page, 1).getByLabel(LIVE.transcript)).toHaveValue(CALL_ONE);
});
