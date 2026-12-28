import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { GUIDE, HOME, LIVE, REPORT, WORK } from "../src/app/wording";
import { GROUP_PATH, READ_PATH } from "../src/lib/business/limits";

// PQ-91: two invented owners walk from the home page to the example and to their own report, on a computer and a phone. Every step leaves a
// picture in screenshots/owners/<person>/<size>/ (not in git). Everything here is invented, and the AI's reading is written by hand: no AI is called.
// Run: npx playwright test -c playwright.pictures.config.ts e2e/owners.shot.ts

type Upload = { name: string; mimeType: string; buffer: Buffer };
type Owner = {
  description: string;
  people: [string, "sales" | "service"][];
  files: Upload[];
  /** Files a person tries first or adds by mistake: an export that is cut off, a table without its columns. */
  mistakes: Upload[];
  problems: { id: string; title: string; fix: string; question: string; fact: string; quotes: string[] }[];
};

const flat = (text: string) => text.replace(/\s+/g, " ");
const file = (name: string, text: string, mimeType = "text/plain"): Upload => ({ name, mimeType, buffer: Buffer.from(text) });
const cell = (text: string) => `"${text.replace(/"/g, '""')}"`;
const day = (i: number, from = Date.UTC(2026, 8, 1)) => new Date(from + i * 86_400_000).toISOString().slice(0, 10);

// The bakery: three shops, reviews saved as a table, and chats about orders.
const REVIEWS: [number, string, string, string][] = [
  [2, "Jonah P.", "Harbour Street", "The sourdough was sold out before nine, again. I came three times this month for nothing."],
  [5, "Meera S.", "Old Market", "Lovely cinnamon buns and a friendly welcome."],
  [1, "Carl D.", "Station Road", "I ordered a birthday cake and it was not there when I came to collect it."],
  [2, "Aylin K.", "Station Road", "Nobody could tell me if the walnut loaf has egg in it."],
  [3, "Peter W.", "Harbour Street", "Good bread but the sourdough is always gone when I finish work."],
  [1, "Noemi B.", "Old Market", "My cake order was written down for the wrong day. We had no cake at the party."],
  [4, "Ruth A.", "Old Market", "Best rye in town. I wish you took card payments for small amounts."],
  [2, "Sven O.", "Harbour Street", "The card machine refused four euros. I had no cash and went home without bread."],
  [2, "Lidia M.", "Station Road", "Is the walnut loaf nut free? Silly question, but the label says nothing about egg or milk."],
  [5, "Tariq H.", "Station Road", "Fresh, warm and worth the walk."],
];
const chat = (lines: [string, string][], at: string) => lines.map(([who, words], i) => `[${at}, 0${8 + Math.floor(i / 6)}:${String((i % 6) * 9 + 1).padStart(2, "0")}:00] ${who}: ${words}`).join("\n");
const BAKERY: Owner = {
  description: "Kornblume is a bakery with three shops: Harbour Street, Old Market and Station Road. We sell bread, buns and cakes to order. A cake is ordered two days ahead. We take card from ten euros.",
  people: [["Hanne Vogel", "service"], ["Marek Lis", "service"], ["Sofia Duarte", "service"]],
  files: [
    file("reviews.csv", ["Rating,Review date,Reviewer,Review,Shop", ...REVIEWS.map(([stars, who, shop, words], i) => [stars, day(i * 6), cell(who), cell(words), cell(shop)].join(","))].join("\n"), "text/csv"),
    file("WhatsApp Chat with Ines Roth.txt", chat([["Ines Roth", "Hello, I ordered a cake for Saturday. Is it ready?"], ["Hanne Vogel", "Which shop did you order it in?"], ["Ines Roth", "I told the lady at Station Road on Tuesday. She did not write me a slip."], ["Hanne Vogel", "I cannot find it in our book. I am so sorry."], ["Ines Roth", "The party is today. What do I do now?"], ["Hanne Vogel", "We can give you buns for free."]], "12.09.26")),
    file("WhatsApp Chat with Bruno Keil.txt", chat([["Bruno Keil", "Can you keep a sourdough for me today?"], ["Marek Lis", "We do not keep bread aside, sorry."], ["Bruno Keil", "Then I will not get one. It is gone by nine."], ["Marek Lis", "Come early."]], "15.09.26")),
  ],
  mistakes: [file("till.csv", "Product,Price\nRye,4.20\n", "text/csv"), file("old reviews.csv", 'Rating,Review date,Reviewer,Review\n1,2026-09-01,Kai,"The bread was', "text/csv")],
  problems: [
    { id: "out", title: "Bread is sold out early", fix: "offer", question: "Can you keep a loaf for me?", fact: "", quotes: ["The sourdough was sold out before nine, again.", "the sourdough is always gone when I finish work.", "Then I will not get one. It is gone by nine."] },
    { id: "cake", title: "Cake orders are lost or written down wrong", fix: "conversation", question: "Is my cake order in your book?", fact: "A cake is ordered two days ahead.", quotes: ["I ordered a birthday cake and it was not there when I came to collect it.", "My cake order was written down for the wrong day.", "She did not write me a slip."] },
    { id: "egg", title: "Customers cannot find out what is in the bread", fix: "missing_answer", question: "Is there egg or milk in it?", fact: "", quotes: ["Nobody could tell me if the walnut loaf has egg in it.", "the label says nothing about egg or milk."] },
    { id: "card", title: "Small card payments are refused", fix: "offer", question: "Can I pay by card?", fact: "We take card from ten euros.", quotes: ["I wish you took card payments for small amounts.", "The card machine refused four euros."] },
  ],
};

// The software company: a help desk's export, one ticket on each line, in English and German.
type Said = { ask: string; reply: string; problem: string };
const SAID: Said[] = [
  { problem: "export", ask: "The export to our accounting tool fails with a red error and no reason.", reply: "Please try again tomorrow." },
  { problem: "export", ask: "Der Export in unsere Buchhaltung bricht ab, ohne eine Meldung, die uns hilft.", reply: "Bitte versuchen Sie es morgen noch einmal." },
  { problem: "invite", ask: "I invited two colleagues and neither of them got the email.", reply: "Ask them to look in the spam folder." },
  { problem: "invite", ask: "Die Einladung an meine Kollegin ist nie angekommen.", reply: "Bitte schauen Sie im Spam-Ordner nach." },
  { problem: "price", ask: "We were charged for five seats but we only use three.", reply: "Seats are billed for the whole month." },
  { problem: "none", ask: "Danke, das neue Dashboard gefällt uns sehr.", reply: "Das freut uns!" },
];
const tickets = Array.from({ length: 90 }, (_, i) => {
  const said = SAID[(i * 5 + (i % 4)) % SAID.length];
  const at = (hours: number) => new Date(Date.UTC(2026, 6, 1) + i * 43 * 3_600_000 + hours * 3_600_000).toISOString();
  const agent = 900 + (i % 2);
  return JSON.stringify({ ticket: { id: 4100 + i, requester_id: 20_000 + i, assignee_id: agent, comments: [
    { author_id: 20_000 + i, public: true, plain_body: said.ask, created_at: at(0) },
    ...(i % 3 === 0 ? [{ author_id: agent, public: false, plain_body: "INTERNAL-NOTE: known problem, do not promise a date.", created_at: at(1) }] : []),
    { author_id: agent, public: true, plain_body: `${said.reply}\n\nBest regards\nSupport`, created_at: at(9) },
  ] } });
}).join("\n");
const SOFTWARE: Owner = {
  description: "Ledgerly sells invoicing software to small firms in Germany and the United Kingdom. A seat costs 12 euros a month and is billed for the whole month. An invited person gets an email within a few minutes.",
  people: [["Dana Weber", "service"], ["Oliver Grant", "service"]],
  files: [file("tickets.json", tickets, "application/json")],
  mistakes: [file("half.json", tickets.slice(0, 900), "application/json")],
  problems: [
    { id: "export", title: "The export to accounting fails without saying why", fix: "offer", question: "Why does my export fail?", fact: "", quotes: [SAID[0].ask, SAID[1].ask] },
    { id: "invite", title: "Invitation emails do not arrive", fix: "missing_answer", question: "Where is my invitation?", fact: "An invited person gets an email within a few minutes.", quotes: [SAID[2].ask, SAID[3].ask] },
    { id: "price", title: "Customers pay for seats they do not use", fix: "promise", question: "Why was I charged for five seats?", fact: "A seat is billed for the whole month.", quotes: [SAID[4].ask] },
  ],
};

/** The hand-written reading, in place of the AI. */
async function madeUp(page: Page, owner: Owner) {
  await page.route(`**${READ_PATH}`, async (route) => {
    const { conversation } = route.request().postDataJSON() as { conversation: { lines: { role: string; text: string }[] } };
    const moments = owner.problems.flatMap(({ id, quotes }) =>
      quotes.flatMap((quote) => {
        const at = conversation.lines.findIndex((line) => flat(line.text).includes(flat(quote)));
        return at < 0 ? [] : [{ kind: "problem", who: "customer", quote, lines: [`L${at + 1}`], summary: `About ${id}.`, severity: "high" }];
      }),
    );
    return route.fulfill({ json: { dropped: 0, moments } });
  });
  await page.route(`**${GROUP_PATH}`, async (route) => {
    const { moments } = route.request().postDataJSON() as { moments: { id: string; summary: string }[] };
    const groups = owner.problems.map(({ id, title, fix, question, fact }) => ({ title, fix, question, fact, momentIds: moments.filter((m) => m.summary === `About ${id}.`).map((m) => m.id) }));
    return route.fulfill({ json: { groups: groups.filter((group) => group.momentIds.length > 0) } });
  });
}

const hydrated = (page: Page) => page.waitForFunction(() => Object.keys(document.querySelector("main") ?? {}).some((key) => key.startsWith("__react")));

function walking(person: string, owner: Owner, examples: readonly string[]) {
  test(person, async ({ page }, info) => {
    test.setTimeout(240_000);
    page.setDefaultTimeout(30_000);
    const to = join("screenshots", "owners", person, info.project.name);
    mkdirSync(to, { recursive: true });
    const told: string[] = [];
    const heard: string[] = [];
    let step = 0;
    const look = async (what: string, at?: Locator) => {
      step++;
      if (at) await at.first().evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.waitForTimeout(350);
      await page.screenshot({ path: join(to, `${String(step).padStart(2, "0")}-${what.replace(/\W+/g, "-")}.png`), animations: "disabled" });
      told.push(`${step}. ${what}`);
    };
    const whole = async (what: string) => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await look(`${what}, top`);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      const screen = page.viewportSize()!.height;
      for (let i = 1; i < 4 && i * screen < height; i++) {
        await page.evaluate((y) => window.scrollTo(0, y), i * screen);
        await look(`${what}, further down ${i}`);
      }
    };
    page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && heard.push(`${m.type()}: ${m.text()}`));
    page.on("pageerror", (e) => heard.push(`page error: ${e.message}`));
    page.on("dialog", (dialog) => dialog.accept());
    await page.emulateMedia({ reducedMotion: "reduce" });
    await madeUp(page, owner);
    try {
      await page.goto("/");
      await look("front page");
      for (const example of examples) {
        await page.goto("/");
        await page.getByRole("link", { name: example }).first().click();
        await hydrated(page);
        await whole(`the example, ${example.slice(0, 40)}`);
      }
      await page.goto("/");
      await page.getByRole("link", { name: REPORT.tryOwn }).first().click();
      await hydrated(page);
      await look("your report, empty");

      await page.getByLabel(WORK.description).fill(owner.description);
      for (const [i, [name, role]] of owner.people.entries()) {
        if (i > 0) await page.getByRole("button", { name: WORK.addPerson }).click();
        await page.getByLabel(WORK.personName(i + 1)).fill(name);
        await page.getByLabel(WORK.personRole(i + 1)).selectOption(role);
      }
      await look("business described", page.getByRole("heading", { name: WORK.steps.business }));

      const input = page.getByLabel(WORK.add(60));
      await input.setInputFiles(owner.mistakes);
      await expect(page.locator("[data-file]").first()).toBeVisible({ timeout: 60_000 });
      await look("after wrong files", page.locator("[data-file]").first());
      for (let n = await page.locator("[data-file]").count(); n > 0; n--) await page.locator("[data-file]").first().getByRole("button", { name: /^Remove / }).click();

      await input.setInputFiles(owner.files);
      await expect(input).toBeEnabled({ timeout: 60_000 });
      // More than a dozen ready tickets are folded into one line (PQ-91).
      await expect(page.locator("[data-file]").first()).toBeAttached({ timeout: 60_000 });
      await look("files added", page.getByRole("heading", { name: WORK.steps.files }));
      const fold = page.locator("[data-ready] > summary");
      if ((await fold.count()) > 0) {
        await look("the folded tickets", fold);
        await fold.click();
      }
      await look("the list", page.locator("[data-file]").first());
      if ((await fold.count()) > 0) await fold.click();
      const needs = await page.locator("[data-file]").evaluateAll((rows) => rows.map((row) => `${row.querySelector("p")?.textContent}: ${row.getAttribute("data-needs") || "ready"}`));
      told.push(...needs.map((line) => `   ${line}`));
      // What a person would do with a row that needs something, one press each.
      const all = page.getByRole("button", { name: /^Read all \d+ short ones/ });
      if ((await all.count()) > 0) await all.click();
      for (let round = 0; round < 60; round++) {
        const row = page.locator('[data-file]:not([data-needs=""])').first();
        if ((await row.count()) === 0) break;
        const need = (await row.getAttribute("data-needs"))!;
        await look(`a row that needs ${need}`, row);
        const press = need === "check" ? WORK.sideRight : need === "several" ? WORK.oneTalk : need === "same" ? WORK.notSame : ["short_chat", "one_speaker", "short_call"].includes(need) ? WORK.asItIs : null;
        if (need === "date") await row.locator("[data-days] button").first().click();
        else if (press && (await row.getByRole("button", { name: press }).count()) > 0) await row.getByRole("button", { name: press }).click();
        else {
          told.push(`   removed, as one press could not set it right: ${await row.locator("p").first().textContent()} (${need})`);
          await row.getByRole("button", { name: /^Remove / }).click();
        }
      }

      await page.getByLabel(WORK.consent).check();
      await page.getByLabel(LIVE.code).first().fill("invented-code-0123456789");
      await look("ready to read", page.getByRole("heading", { name: WORK.steps.read }));
      await page.locator('section[aria-labelledby="read"] button.k-btn').click();
      await expect(page.locator("[data-headline]")).toBeVisible({ timeout: 120_000 });
      await whole("the report");
      const quote = page.locator("[data-problem] [data-quote]:visible").first();
      if ((await quote.count()) > 0) {
        await quote.getByRole("button", { name: REPORT.open }).click();
        await look("a quote in its conversation");
        await page.goBack();
      }
      await page.getByRole("button", { name: GUIDE.view }).click();
      await look("answer guide");
    } finally {
      writeFileSync(join(to, "steps.txt"), told.join("\n") + "\n");
      writeFileSync(join(to, "console.txt"), heard.join("\n") + "\n");
    }
  });
}

walking("bakery-three-shops", BAKERY, [REPORT.shopExample]);
walking("software-english-german", SOFTWARE, [HOME.example, REPORT.shopExample]);
