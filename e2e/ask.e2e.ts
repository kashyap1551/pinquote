import { expect, test, type Page } from "@playwright/test";
import { ASK, DEMO, FEEDBACK, LIVE } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { quoteParts } from "../src/lib/evidence/verify";
import { handleAsk } from "../src/lib/ask/handler";
import { ASK_PATH, CODE_HEADER } from "../src/lib/live/limits";
import { readLive, type Provider } from "../src/lib/live/pipeline";
import { parseTranscript } from "../src/lib/transcript/parse";
import { redactTranscript } from "../src/lib/transcript/redact";
import { SESSION_KEY } from "../src/live/store";
import { FEEDBACK_KEY } from "../src/feedback/store";
import { CALL_ONE, CALL_TWO, fakeProvider } from "../tests/fixtures/live";
import { accessible, watch } from "./helpers";

// "Ask your customers" in a real browser. On the demo, prepared answers and no request. On live results, the browser's one request is answered
// here by the product's own handler with a made-up AI. No AI call and no network. Screenshots go to screenshots/pq-10/ (not kept in git).

const CODE = "invented-code-0123456789";
const NOTE = "invented-private-note-71";
const model = loadDemo();
const { examples } = model;
/** The quote elements one citation of this finding draws: one for each part (PQ-50). */
const partsOf = (id: string) => quoteParts(model.calls[model.findings.find((f) => f.id === id)!.customerId], model.findings.find((f) => f.id === id)!).length;

const ANSWER = [
  { text: "The export fails, and on Fridays it is redone by hand.", ids: ["F1"] },
  { text: "Large files break it too.", ids: ["F5", "F99"] },
  { text: "Every customer loves the product.", ids: ["F1"] },
  { text: "A sentence that stands on nothing.", ids: ["F99"] },
];

/** The results of a run over the two invented calls, put where a run would have left them. */
async function withResults(page: Page) {
  const transcripts = [CALL_ONE, CALL_TWO].map((text) => redactTranscript(parseTranscript(text)).transcript);
  const result = await readLive(transcripts, fakeProvider().provider);
  const calls = transcripts.map((t, i) => ({ name: `Customer ${i + 1}`, plan: "", country: "", lines: t.lines }));
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SESSION_KEY, JSON.stringify({ calls, result })] as const);
}

for (const theme of ["light", "dark"] as const) {
  const shooter = (page: Page, project: string) => async (name: string) => {
    await accessible(page);
    await page.locator("#ask").screenshot({ path: `screenshots/pq-10/${name}-${project}-${theme}.png`, animations: "disabled" });
  };

  test(`${theme}: the demo's three example questions answer from its quotes, and ask no server`, async ({ page, baseURL }, info) => {
    const shot = shooter(page, info.project.name);
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const posts: string[] = [];
    page.on("request", (request) => request.method() !== "GET" && posts.push(request.url()));

    await page.goto("/demo", { waitUntil: "networkidle" });
    const ask = page.locator("#ask");
    await ask.getByRole("button", { name: examples[0].question }).click();
    await expect(ask.locator("[data-answer] ol > li")).toHaveCount(examples[0].answer.sentences.length);
    await expect(ask.locator("[data-answer] blockquote")).toHaveCount(examples[0].answer.sentences.flatMap((s) => s.ids).reduce((sum, id) => sum + partsOf(id), 0));
    await ask.getByRole("button", { name: DEMO.showInCall }).first().click();
    await expect(page.getByRole("dialog").locator("mark").first()).toBeVisible();
    await page.getByRole("button", { name: DEMO.close }).click();
    // A cited finding can be marked like any other, and shows that it is.
    await expect(ask.getByRole("button", { name: FEEDBACK.button })).toHaveCount(examples[0].answer.sentences.flatMap((s) => s.ids).length);
    await ask.getByRole("button", { name: FEEDBACK.button }).first().click();
    await page.getByRole("radio", { name: FEEDBACK.reasons.quote }).check();
    await page.getByRole("button", { name: FEEDBACK.save }).click();
    await expect(ask.getByText(FEEDBACK.markedShort, { exact: true }).first()).toBeVisible();
    await shot("demo-answer");

    await ask.getByRole("button", { name: examples[2].question }).click();
    await expect(ask.getByText(ASK.none)).toBeVisible();
    await shot("demo-not-in-calls");

    expect(posts).toEqual([]);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });

  test(`${theme}: a question and one follow-up on live results, with nothing of the feedback sent`, async ({ page, baseURL }, info) => {
    const shot = shooter(page, info.project.name);
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const sent: string[] = [];
    const counter = { day: "", runs: 0 };
    await page.route(`**${ASK_PATH}`, async (route) => {
      const asked = route.request();
      sent.push(asked.postData()!);
      // The first question gets an answer that tries to break the rules; the follow-up gets nothing the calls can say.
      const provider: Provider = { chat: async (r) => ({ data: r.schema.parse({ sentences: sent.length === 1 ? ANSWER : [] }), log: {} as never }) };
      const response = await handleAsk(new Request(asked.url(), { method: "POST", headers: { [CODE_HEADER]: asked.headers()[CODE_HEADER] ?? "" }, body: asked.postData() }), {
        env: { LIVE_MODE: "on", ACCESS_CODE: CODE, OPENROUTER_API_KEY: "invented-key", ANTHROPIC_API_KEY: "invented-key" },
        provider: () => provider,
        counter,
        log: () => {},
      });
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
    });
    await withResults(page);
    await page.goto("/add", { waitUntil: "networkidle" });

    // A mark with a note, made before asking.
    await page.getByRole("button", { name: FEEDBACK.button }).first().click();
    await page.getByRole("radio", { name: FEEDBACK.reasons.theme }).check();
    await page.getByLabel(FEEDBACK.note).fill(NOTE);
    await page.getByRole("button", { name: FEEDBACK.save }).click();

    const ask = page.locator("#ask");
    await expect(ask.getByText(ASK.note)).toBeVisible();
    await ask.getByLabel(ASK.question).fill("Why does the export fail?");
    // Results read back from an earlier visit have no code with them: the box is there, with where the code is found.
    await expect(ask.locator("[data-code-help]")).toHaveText(LIVE.codeHelp);
    await ask.getByLabel(LIVE.code).fill(CODE);
    await ask.getByRole("button", { name: ASK.send, exact: true }).click();
    const answer = ask.locator("[data-answer]").first();
    await expect(answer.locator("ol > li > p")).toHaveText([ANSWER[0].text, ANSWER[1].text]);
    await expect(answer.locator("blockquote")).toHaveText(["“The export keeps failing every Friday”", "“The export breaks for me too, mostly on large files.”"]);
    await expect(answer.getByText(ASK.dropped(2))).toBeVisible();
    await expect(page.locator("body")).not.toContainText("loves the product");
    await shot("answer");

    await ask.getByLabel(ASK.followUp).fill("Does anyone use a tablet?");
    await ask.getByRole("button", { name: ASK.send, exact: true }).click();
    await expect(ask.locator("[data-answer]").nth(1).getByText(ASK.none)).toBeVisible();
    // No third box: only a new question.
    await expect(ask.getByRole("textbox")).toHaveCount(0);
    await expect(ask.getByRole("button", { name: ASK.again })).toBeVisible();
    await shot("not-in-calls");

    expect(sent).toHaveLength(2);
    expect(JSON.parse(sent[1]).previous).toBe("Why does the export fail?");
    for (const body of sent) {
      expect(body).not.toContain(NOTE);
      expect(body).not.toMatch(/Customer 1|Customer 2|"reason"|noor@example/);
    }

    // "Delete everything" takes the feedback with it.
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: LIVE.deleteAll }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(LIVE.heading);
    expect(await page.evaluate((key) => localStorage.getItem(key), FEEDBACK_KEY)).toBeNull();

    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });
}

// The server as it is under test: no switch. The real route answers.
test("the built route for questions is switched off", async ({ request }) => {
  const answer = await request.post(ASK_PATH, { headers: { [CODE_HEADER]: CODE }, data: { question: "x", quotes: [{ id: "F1", text: "x" }] } });
  expect([answer.status(), await answer.json()]).toEqual([503, { error: "off", message: LIVE.errors.off }]);
});
