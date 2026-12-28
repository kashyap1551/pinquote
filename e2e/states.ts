import { expect, type Page } from "@playwright/test";
import { ASK, DEMO, EXPORTS, FEEDBACK, LIVE, RECORDING, REPORT, SAMPLE, WORK } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { themeSlugs, viewDemo } from "../src/demo/view";
import { handleAsk } from "../src/lib/ask/handler";
import { READ_PATH } from "../src/lib/business/limits";
import { handleLive } from "../src/lib/live/handler";
import { ASK_PATH, CODE_HEADER, LIVE_PATH, SPEC_PATH } from "../src/lib/live/limits";
import { readLive } from "../src/lib/live/pipeline";
import { handleSpec } from "../src/lib/spec/handler";
import { parseTranscript } from "../src/lib/transcript/parse";
import { redactTranscript } from "../src/lib/transcript/redact";
import { SESSION_KEY } from "../src/live/store";
import { CALL_ONE, CALL_TWO, fakeProvider } from "../tests/fixtures/live";

// Every page and state a visitor can reach, shared by the dead-click sweep (PQ-16) and the accessibility scan (PQ-34). No AI call: the
// routes are answered here by the product's own handlers with a made-up service.

const CODE = "invented-code-0123456789";
export const model = loadDemo();
// The themes that can be chosen: praise is not ranked, and has no address of its own.
const slugs = viewDemo(model).problems.map((theme) => themeSlugs(model.themes)[theme.key]);

export type State = { name: string; path: string; ready?: (page: Page) => Promise<void>; seeded?: boolean };

const modal = (page: Page) => expect(page.locator("dialog:modal").last()).toBeVisible();
const rowChosen = (page: Page) => expect(page.locator('#themes [aria-current="true"]')).toHaveCount(1);

/** A theme named in the address is beside the list on a computer and over it on a phone. */
async function themeShown(page: Page) {
  if (page.viewportSize()!.width < 876) await modal(page);
  else await rowChosen(page);
}

/** The report page with a description and two conversations, one of which still needs its customer's name (PQ-60). */
async function added(page: Page) {
  const talk = (them: string, days: number) => `Bo Li: Hello, you would be live tomorrow.\n${them}: Fine.\nBo Li: Good.\n${them}: It took ${days} days.\n${`Bo Li: Right.\n${them}: Yes.\n`.repeat(4)}`;
  const file = (name: string, text: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) });
  await page.getByLabel(WORK.description).fill("We sell ovens. Setup takes three days.\n\nOur team: Ana Silva (sales), Bo Li (sales)");
  await page.getByLabel(WORK.add(60)).setInputFiles([file("a sales Firm A lost.txt", talk("Dana", 9)), file("transcript.txt", talk("Speaker 2", 10)), file("empty.txt", ""), file("photo.txt", "\u0000")]);
  await expect(page.locator("[data-file]")).toHaveCount(4);
}

export const STATES: State[] = [
  { name: "home", path: "/" },
  { name: "demo, themes", path: "/demo", ready: rowChosen },
  ...slugs.map((slug, i) => ({ name: `demo, theme ${i + 1}`, path: `/demo?theme=${slug}`, ready: themeShown })),
  { name: "demo, quotes", path: "/demo?view=quotes" },
  { name: "demo, brief", path: "/demo?view=brief" },
  { name: "demo, revenue", path: "/demo?view=revenue" },
  { name: "demo, a spec draft", path: "/demo?view=spec" },
  {
    // A phone folds the side menu away: its links are reached by opening it.
    name: "demo, the menu",
    path: "/demo",
    ready: async (page) => {
      const menu = page.getByRole("button", { name: DEMO.nav.menu });
      if (await menu.isVisible()) await menu.click();
      await expect(page.getByRole("navigation", { name: DEMO.nav.label })).toBeVisible();
    },
  },
  { name: "demo, a theme's findings", path: `/demo?theme=${slugs[0]}&panel=findings`, ready: modal },
  { name: "demo, the list of calls", path: "/demo?panel=calls", ready: modal },
  { name: "demo, the finding in no theme", path: "/demo?panel=loose", ready: modal },
  {
    name: "demo, a call",
    path: "/demo?panel=calls",
    ready: async (page) => {
      await page.getByRole("button", { name: DEMO.callWith(model.customers[0].name) }).click();
      await expect(page.getByRole("dialog", { name: DEMO.callWith(model.customers[0].name), exact: true })).toBeVisible();
    },
  },
  {
    name: "demo, \"This is wrong\"",
    path: "/demo?view=quotes",
    ready: async (page) => {
      await page.getByRole("button", { name: FEEDBACK.button }).first().click();
      await modal(page);
    },
  },
  {
    name: "demo, \"This is wrong\" with a reason chosen",
    path: "/demo?view=quotes",
    ready: async (page) => {
      await page.getByRole("button", { name: FEEDBACK.button }).first().click();
      await page.getByRole("radio", { name: FEEDBACK.reasons.quote }).check();
    },
  },
  {
    name: "demo, an answer and a filter",
    path: "/demo",
    ready: async (page) => {
      await page.getByRole("button", { name: model.examples[0].question }).click();
      await page.getByRole("button", { name: "Free", exact: true }).click();
      await expect(page.getByRole("button", { name: DEMO.clear })).toBeVisible();
    },
  },
  { name: "add calls, empty", path: "/add" },
  {
    name: "add calls, the sample recording",
    path: "/add",
    ready: async (page) => {
      await page.getByRole("button", { name: SAMPLE.open }).click();
      await expect(page.getByRole("heading", { name: RECORDING.heading })).toBeFocused();
    },
  },
  {
    name: "add calls, ready to send",
    path: "/add",
    ready: async (page) => {
      await page.getByLabel(LIVE.name).fill("Northwind Traders");
      await page.getByLabel(LIVE.transcript).fill(CALL_ONE);
      await page.getByLabel(LIVE.code).fill(CODE);
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: LIVE.add }).click();
      await page.getByRole("button", { name: LIVE.remove(2) }).click();
      await page.getByRole("checkbox").check();
      await expect(page.getByRole("button", { name: LIVE.send })).toBeEnabled();
    },
  },
  { name: "add calls, the results", path: "/add", seeded: true, ready: rowChosen },
  {
    name: "add calls, a question filled in",
    path: "/add",
    seeded: true,
    ready: async (page) => {
      await page.locator("#ask").getByLabel(ASK.question).fill("Why does the export fail?");
      await page.locator("#ask").getByLabel(LIVE.code).fill(CODE);
    },
  },
  {
    name: "add calls, a spec to be drafted",
    path: "/add?view=spec",
    seeded: true,
    ready: async (page) => {
      await page.locator('section[aria-labelledby="spec"]').getByLabel(LIVE.code).fill(CODE);
    },
  },
  { name: "the example report", path: "/example" },
  { name: "the example report, the answer guide", path: "/example?view=guide" },
  { name: "the example report, the page to print", path: "/example?view=print" },
  {
    name: "the example report, a conversation",
    path: "/example",
    ready: async (page) => {
      await page.getByRole("button", { name: REPORT.open }).first().click();
      await modal(page);
    },
  },
  {
    name: "the example report, \"This is wrong\"",
    path: "/example",
    ready: async (page) => {
      await page.getByRole("button", { name: FEEDBACK.button }).first().click();
      await modal(page);
    },
  },
  { name: "the example of a shop", path: "/example/shop" },
  { name: "the example of a shop, the answer guide", path: "/example/shop?view=guide" },
  { name: "the example of a shop, the page to print", path: "/example/shop?view=print" },
  { name: "your report, empty", path: "/report" },
  { name: "your report, conversations added", path: "/report", ready: added },
  {
    name: "your report, a divided chat, an unclear day and the help with exports",
    path: "/report",
    ready: async (page) => {
      const chat = (first: string, later: string) => [first, first, first, later, later, later].map((day, i) => `${day}, 10:1${i} - ${i % 2 ? "Ana Silva" : "Dana"}: words ${i}`).join("\n");
      await page.getByLabel(WORK.personName(1)).fill("Ana Silva");
      await page.getByLabel(WORK.add(60)).setInputFiles([
        { name: "WhatsApp Chat with Dana.txt", mimeType: "text/plain", buffer: Buffer.from(chat("3/14/26", "5/14/26")) },
        { name: "WhatsApp Chat with Rio.txt", mimeType: "text/plain", buffer: Buffer.from(chat("3/4/26", "3/5/26").replaceAll("Dana", "Rio")) },
      ]);
      await expect(page.locator("[data-file]")).toHaveCount(3);
      await page.getByText(EXPORTS.title).click();
    },
  },
  {
    name: "your report, ready to read",
    path: "/report",
    ready: async (page) => {
      await added(page);
      await page.getByLabel(WORK.consent).check();
      await page.getByLabel(LIVE.code, { exact: true }).fill(CODE);
      await expect(page.getByRole("button", { name: WORK.start(1) })).toBeEnabled();
    },
  },
  { name: "privacy", path: "/privacy" },
  { name: "privacy of your report", path: "/report/privacy" },
  { name: "a page that is not there", path: "/no-such-page" },
];

/** The routes, answered as a server with everything set would, with a made-up service. */
export async function stubRoutes(page: Page) {
  await page.route(`**${READ_PATH}`, (route) => route.fulfill({ json: { moments: [], dropped: 0 } }));
  const env = { LIVE_MODE: "on", ACCESS_CODE: CODE, OPENROUTER_API_KEY: "invented-key", ANTHROPIC_API_KEY: "invented-key" };
  for (const [path, handle, provider] of [
    [LIVE_PATH, handleLive, () => fakeProvider().provider],
    [ASK_PATH, handleAsk, () => ({ chat: async (r: { schema: { parse: (v: unknown) => unknown } }) => ({ data: r.schema.parse({ sentences: [] }), log: {} }) })],
    [SPEC_PATH, handleSpec, () => ({ chat: async (r: { schema: { parse: (v: unknown) => unknown } }) => ({ data: r.schema.parse({ problem: [], stories: [], metric: [], risks: [], questions: [] }), log: {} }) })],
  ] as const) {
    await page.route(`**${path}`, async (route) => {
      const asked = route.request();
      const request = new Request(asked.url(), { method: "POST", headers: { [CODE_HEADER]: asked.headers()[CODE_HEADER] ?? "" }, body: asked.postData() });
      const response = await handle(request, { env, provider: provider as never, counter: { day: "", runs: 0 }, log: () => {} });
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
    });
  }
}

export async function arrive(page: Page, state: State) {
  await page.goto(state.path, { waitUntil: "load" });
  // Pressed before the page's own code is on it, a button would do nothing.
  await page.waitForFunction(() => Object.keys(document.querySelector("body > *:not(script)")!).some((key) => key.startsWith("__react")));
  await state.ready?.(page);
  await page.evaluate(() => document.fonts.ready);
}

/** Each load starts with nothing kept, but for the results a run would have left. */
export async function seed(page: Page, state: State) {
  const transcripts = [CALL_ONE, CALL_TWO].map((text) => redactTranscript(parseTranscript(text)).transcript);
  const session = state.seeded
    ? JSON.stringify({ calls: transcripts.map((t, i) => ({ name: `Customer ${i + 1}`, plan: "", country: "", lines: t.lines })), result: await readLive(transcripts, fakeProvider().provider) })
    : "";
  await page.addInitScript(
    ([key, value]) => {
      localStorage.clear();
      if (value) localStorage.setItem(key, value);
    },
    [SESSION_KEY, session] as const,
  );
}
