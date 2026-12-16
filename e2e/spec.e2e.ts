import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { DEMO, FEEDBACK, LIVE, SPEC } from "../src/app/wording";
import { brief } from "../src/demo/brief";
import { loadDemo } from "../src/demo/load";
import { specMarkdown } from "../src/demo/specText";
import { viewDemo } from "../src/demo/view";
import { quoteParts } from "../src/lib/evidence/verify";
import { CODE_HEADER, SPEC_PATH } from "../src/lib/live/limits";
import { readLive, type Provider } from "../src/lib/live/pipeline";
import { SECTIONS } from "../src/lib/spec/gate";
import { handleSpec } from "../src/lib/spec/handler";
import { parseTranscript } from "../src/lib/transcript/parse";
import { redactTranscript } from "../src/lib/transcript/redact";
import { SESSION_KEY } from "../src/live/store";
import { CALL_ONE, CALL_TWO, fakeProvider } from "../tests/fixtures/live";
import { accessible, watch } from "./helpers";

// The spec drafter in a real browser. On the demo, a prepared draft and no request. On live results, the browser's one request is answered
// here by the product's own handler with a made-up AI. No AI call and no network. Screenshots go to screenshots/pq-27/ (not kept in git).

const CODE = "invented-code-0123456789";
const NOTE = "invented-private-note-27";
const model = loadDemo();
const view = viewDemo(model);
const [top] = view.problems;
const prepared = model.specs.find((s) => s.theme === top.name)!;
const claims = SECTIONS.flatMap((section) => prepared.spec.sections[section]);

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the demo drafts a spec for the top theme, takes a mark on a claim and saves it with the brief`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    await page.goto("/demo?view=spec", { waitUntil: "networkidle" });
    const asked: string[] = [];
    page.on("request", (request) => {
      if (!request.url().startsWith("blob:")) asked.push(request.url());
    });

    await expect(page.getByRole("heading", { level: 1, name: DEMO.nav.spec })).toBeVisible();
    const spec = page.locator("[data-spec]");
    await expect(spec).toHaveAttribute("data-spec", top.name);
    await expect(spec.locator("[data-claim]")).toHaveCount(claims.length);
    // One quote element for each citation, and for each part of a quote in parts (PQ-50).
    const cited = claims.flatMap((c) => c.ids).map((id) => model.findings.find((f) => f.id === id)!);
    await expect(spec.locator("blockquote")).toHaveCount(cited.flatMap((f) => quoteParts(model.calls[f.customerId], f)).length);
    await expect(spec.locator('[data-section="who"]')).toContainText(SPEC.asked(top.customers));
    await accessible(page);
    await page.screenshot({ path: `screenshots/pq-27/spec-${info.project.name}-${theme}.png`, fullPage: true });

    await spec.getByRole("button", { name: DEMO.showInCall }).first().click();
    await expect(page.getByRole("dialog").locator("mark").first()).toBeVisible();
    await page.getByRole("button", { name: DEMO.close }).click();

    await spec.getByRole("button", { name: FEEDBACK.claimButton }).first().click();
    const dialog = page.getByRole("dialog", { name: FEEDBACK.claimTitle });
    await expect(dialog).toContainText(claims[0].text);
    await dialog.getByLabel(FEEDBACK.note).fill(NOTE);
    await accessible(page);
    await dialog.getByRole("button", { name: FEEDBACK.save }).click();
    await expect(spec.getByText(FEEDBACK.markedShort, { exact: true })).toHaveCount(1);
    await expect(page.getByText(FEEDBACK.claimsKept(1))).toBeVisible();

    const waiting = page.waitForEvent("download");
    await spec.getByRole("button", { name: SPEC.download }).click();
    const file = await waiting;
    expect(file.suggestedFilename()).toBe(SPEC.file);
    expect(readFileSync(await file.path(), "utf8")).toBe(`${brief(model)}\n${specMarkdown(model, top, prepared.spec, SPEC.byHand)}`);

    // A theme with no prepared draft says so.
    const without = view.problems.find((t) => !model.specs.some((s) => s.theme === t.name))!;
    await page.getByRole("group", { name: SPEC.choose }).getByRole("button", { name: without.name }).click();
    await expect(page.getByText(SPEC.notPrepared)).toBeVisible();

    expect(asked, "requests after the page was loaded").toEqual([]);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("[data-spec]").getByText(FEEDBACK.markedShort, { exact: true })).toHaveCount(1);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });

  test(`${theme}: on live results one press sends one theme, and a claim with no quote is not shown`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const sent: string[] = [];
    const counter = { day: "", runs: 0 };
    await page.route(`**${SPEC_PATH}`, async (route) => {
      const asked = route.request();
      sent.push(asked.postData()!);
      const provider: Provider = {
        chat: async (r) => {
          const [first] = (JSON.parse(r.user) as { quotes: { id: string }[] }).quotes;
          const draft = { problem: [{ text: "The export breaks and has to be redone.", ids: [first.id] }, { text: "A claim that stands on nothing.", ids: ["F99"] }], stories: [], metric: [], risks: [], questions: [] };
          return { data: r.schema.parse(draft), log: {} as never };
        },
      };
      const response = await handleSpec(new Request(asked.url(), { method: "POST", headers: { [CODE_HEADER]: asked.headers()[CODE_HEADER] ?? "" }, body: asked.postData() }), {
        env: { LIVE_MODE: "on", ACCESS_CODE: CODE, OPENROUTER_API_KEY: "invented-key", ANTHROPIC_API_KEY: "invented-key" },
        provider: () => provider,
        counter,
        log: () => {},
      });
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
    });
    const transcripts = [CALL_ONE, CALL_TWO].map((text) => redactTranscript(parseTranscript(text)).transcript);
    const result = await readLive(transcripts, fakeProvider().provider);
    const calls = transcripts.map((t, i) => ({ name: `Customer ${i + 1}`, plan: "", country: "", lines: t.lines }));
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SESSION_KEY, JSON.stringify({ calls, result })] as const);

    await page.goto("/add?view=spec", { waitUntil: "networkidle" });
    await expect(page.getByText(SPEC.liveNote)).toBeVisible();
    const button = page.getByRole("button", { name: SPEC.button });
    await expect(button).toBeDisabled();
    // The Ask card, on the themes view, has a box of the same name.
    await page.locator('section[aria-labelledby="spec"]').getByLabel(LIVE.code).fill(CODE);
    await button.click();
    const spec = page.locator("[data-spec]");
    await expect(spec.locator("[data-claim]")).toHaveCount(1);
    await expect(spec.getByText(SPEC.dropped(1))).toBeVisible();
    await expect(page.locator("body")).not.toContainText("stands on nothing");
    await accessible(page);
    await page.screenshot({ path: `screenshots/pq-27/spec-live-${info.project.name}-${theme}.png`, fullPage: true });

    // Looking elsewhere and coming back keeps the draft, and sends nothing again.
    const go = async (name: string) => {
      const menu = page.getByRole("button", { name: DEMO.nav.menu });
      if (await menu.isVisible()) await menu.click();
      await page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name, exact: true }).click();
    };
    await go(DEMO.nav.themes);
    await expect(spec).toHaveCount(0);
    await go(DEMO.nav.spec);
    await expect(spec.locator("[data-claim]")).toHaveCount(1);
    expect(sent).toHaveLength(1);
    expect(sent[0]).not.toMatch(/Customer 1|Customer 2|noor@example/);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });
}

// The server as it is under test: no switch. The real route answers.
test("the built route for drafts is switched off", async ({ request }) => {
  const answer = await request.post(SPEC_PATH, { headers: { [CODE_HEADER]: CODE }, data: { theme: "x", quotes: [{ id: "F1", kind: "pain", severity: null, text: "x" }] } });
  expect([answer.status(), await answer.json()]).toEqual([503, { error: "off", message: LIVE.errors.off }]);
});
