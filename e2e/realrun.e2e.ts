import { expect, test, type Page } from "@playwright/test";
import { ASK, FEEDBACK, LIVE } from "../src/app/wording";
import { FEEDBACK_KEY } from "../src/feedback/store";
import { handleAsk } from "../src/lib/ask/handler";
import { handleLive } from "../src/lib/live/handler";
import { ASK_PATH, CODE_HEADER, LIVE_PATH } from "../src/lib/live/limits";
import type { Provider } from "../src/lib/live/pipeline";
import { REFUSALS } from "../src/lib/transcript/gate";
import { SESSION_KEY } from "../src/live/store";
import { CALL_ONE, CALL_TWO, fakeProvider } from "../tests/fixtures/live";

// PQ-56, from a real run: the "Still needed" line names a call that is too short; the questions box uses the code already entered; a new set of
// calls can be started while the old results stay until the new run has succeeded. The browser's requests are answered here by the product's own
// handlers with a made-up AI: no AI call and no network.

const CODE = "invented-code-0123456789";
const env = { LIVE_MODE: "on", ACCESS_CODE: CODE, OPENROUTER_API_KEY: "invented-key", ANTHROPIC_API_KEY: "invented-key" };
const SHORT = "Sam: Hello.\nNoor: Hi.\nSam: How is it going?\nNoor: Fine, thanks.";

const call = (page: Page, n: number) => page.getByRole("group", { name: LIVE.call(n), exact: true });
const send = (page: Page) => page.getByRole("button", { name: LIVE.send });

async function fill(page: Page, n: number, name: string, text: string) {
  await call(page, n).getByLabel(LIVE.name).fill(name);
  await call(page, n).getByLabel(LIVE.transcript).fill(text);
}

/** The run and the questions, answered here. `fail`: while true, the run is refused as if the service were off. `codes`: the code sent with each question. */
async function answerHere(page: Page) {
  const state = { fail: false, refuse: false, codes: [] as string[] };
  const counter = { day: "", runs: 0 };
  await page.route(`**${LIVE_PATH}`, async (route) => {
    const asked = route.request();
    const response = await handleLive(new Request(asked.url(), { method: "POST", headers: { [CODE_HEADER]: asked.headers()[CODE_HEADER] ?? "" }, body: asked.postData() }), {
      env: state.fail ? { ...env, LIVE_MODE: "" } : env,
      provider: () => fakeProvider().provider,
      counter,
      log: () => {},
    });
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  await page.route(`**${ASK_PATH}`, async (route) => {
    const asked = route.request();
    state.codes.push(asked.headers()[CODE_HEADER] ?? "");
    const provider: Provider = { chat: async (r) => ({ data: r.schema.parse({ sentences: [] }), log: {} as never }) };
    const response = await handleAsk(new Request(asked.url(), { method: "POST", headers: { [CODE_HEADER]: asked.headers()[CODE_HEADER] ?? "" }, body: asked.postData() }), { env: state.refuse ? { ...env, ACCESS_CODE: "another-code-0123456789" } : env, provider: () => provider, counter, log: () => {} });
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  return state;
}

async function firstRun(page: Page) {
  await page.goto("/add", { waitUntil: "networkidle" });
  await fill(page, 1, "Northwind Traders", CALL_ONE);
  await page.getByRole("checkbox").check();
  await page.getByLabel(LIVE.code).fill(CODE);
  await send(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("came up in 1 of 1 call");
}

test("a call that is too short is named, with the real problem, in the line that says what is still needed", async ({ page }) => {
  await page.goto("/add", { waitUntil: "networkidle" });
  await fill(page, 1, "Northwind Traders", CALL_ONE);
  await page.getByRole("button", { name: LIVE.add }).click();
  await fill(page, 2, "Southbank Studio", SHORT);
  await page.getByRole("button", { name: LIVE.add }).click();
  await fill(page, 3, "Harbour Cafe", "Remember to call the printer about the leaflets.");
  await page.getByRole("checkbox").check();
  await page.getByLabel(LIVE.code).fill(CODE);
  await expect(send(page)).toBeDisabled();
  const line = page.locator("#send-needs");
  await expect(line).toHaveText(`${LIVE.tooShort(2)} ${LIVE.call(3)}: ${REFUSALS.too_few_speakers}`);
  await expect(line).not.toContainText(LIVE.needs.calls);
  // With a name missing as well, the general line comes back for that, and the short call is still named.
  await call(page, 2).getByLabel(LIVE.name).fill("");
  await expect(line).toContainText(LIVE.needs.calls);
  await expect(line).toContainText(LIVE.tooShort(2));
});

test("the questions box uses the code entered for the run, and asks again only when the server refused it", async ({ page }) => {
  const state = await answerHere(page);
  await firstRun(page);
  const ask = page.locator("#ask");
  await expect(ask.getByLabel(LIVE.code)).toHaveCount(0);
  await ask.getByLabel(ASK.question).fill("Why does the export fail?");
  await ask.getByRole("button", { name: ASK.send, exact: true }).click();
  await expect(ask.locator("[data-answer]")).toHaveCount(1);
  expect(state.codes).toEqual([CODE]);

  // A code the server refuses is dropped, and the box comes back with the reason.
  state.refuse = true;
  await ask.getByLabel(ASK.followUp).fill("Does anyone use a tablet?");
  await ask.getByRole("button", { name: ASK.send, exact: true }).click();
  await expect(ask.getByRole("alert")).toHaveText(LIVE.errors.access_code);
  await expect(ask.getByLabel(LIVE.code)).toBeVisible();
  await expect(ask.getByLabel(LIVE.code)).toHaveValue("");
  state.refuse = false;
  await ask.getByLabel(LIVE.code).fill(CODE);
  await ask.getByRole("button", { name: ASK.send, exact: true }).click();
  await expect(ask.locator("[data-answer]")).toHaveCount(2);
});

test("start new calls: the old results stay until the new run has succeeded, and then go, with their marks", async ({ page }) => {
  const state = await answerHere(page);
  await firstRun(page);
  const old = await page.evaluate((key) => localStorage.getItem(key), SESSION_KEY);
  expect(old).toContain("Northwind Traders");
  // A mark on the old results.
  await page.getByRole("button", { name: FEEDBACK.button }).first().click();
  await page.getByRole("radio", { name: FEEDBACK.reasons.theme }).check();
  await page.getByRole("button", { name: FEEDBACK.save }).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), FEEDBACK_KEY)).not.toBeNull();

  await page.getByRole("button", { name: LIVE.startNew }).click();
  await expect(page).toHaveURL(/\/add\?add=new$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(LIVE.heading);
  // An empty form, not the kept calls, and a way back to the results.
  await expect(page.locator("[data-call]")).toHaveCount(1);
  await expect(call(page, 1).getByLabel(LIVE.name)).toHaveValue("");
  await expect(page.getByRole("button", { name: LIVE.backToResults })).toBeVisible();
  await expect(page.getByLabel(LIVE.code)).toHaveValue(CODE);

  // A run that fails leaves the old results as they were.
  state.fail = true;
  await fill(page, 1, "Harbour Cafe", CALL_TWO);
  await page.getByRole("checkbox").check();
  await send(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(LIVE.errors.off);
  expect(await page.evaluate((key) => localStorage.getItem(key), SESSION_KEY)).toBe(old);
  expect(await page.evaluate((key) => localStorage.getItem(key), FEEDBACK_KEY)).not.toBeNull();

  // And the way back shows them.
  await page.getByRole("button", { name: LIVE.backToResults }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("came up in 1 of 1 call");
  await page.getByRole("button", { name: LIVE.startNew }).click();
  await expect(call(page, 1).getByLabel(LIVE.name)).toHaveValue("");

  // A run that succeeds takes their place.
  state.fail = false;
  await fill(page, 1, "Harbour Cafe", CALL_TWO);
  await page.getByRole("checkbox").check();
  await send(page).click();
  await expect(page.getByRole("button", { name: LIVE.startNew })).toBeVisible();
  const now = await page.evaluate((key) => localStorage.getItem(key), SESSION_KEY);
  expect(now).toContain("Harbour Cafe");
  expect(now).not.toContain("Northwind Traders");
  expect(await page.evaluate((key) => localStorage.getItem(key), FEEDBACK_KEY)).toBeNull();
});
