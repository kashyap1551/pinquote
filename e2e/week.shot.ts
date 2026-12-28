import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { COPY, EXPORTS, FEEDBACK, GUIDE, REPORT, WORK } from "../src/app/wording";
import { GROUP_PATH, READ_PATH } from "../src/lib/business/limits";

// PQ-87: three invented owners walk from the home page to the report, on a computer and a phone. Every step leaves a picture in
// screenshots/week/<walk>/<person>/<size>/ (not in git), with what the browser said beside them. The AI's reading is written by hand: no AI is called.
// Run: PINQUOTE_WALK=walk1 npx playwright test -c playwright.pictures.config.ts e2e/week.shot.ts

const WALK = process.env.PINQUOTE_WALK ?? "walk1";
const CODE = "invented-code-0123456789";

type Owner = {
  description: string;
  people: [string, "sales" | "service"][];
  results: Record<string, "won" | "lost">;
  problems: { id: string; title: string; fix: string; question: string; fact: string }[];
  moments: { quote: string; problem: string; kind: string; who: string; severity: string }[];
};

const folder = (business: string) => join("fixtures", business === "hotel" ? "week" : "night", business);
const ownerOf = (business: string) => JSON.parse(readFileSync(join(folder(business), "owner.json"), "utf8")) as Owner;
const filesOf = (business: string) => readdirSync(join(folder(business), "conversations")).map((name) => join(folder(business), "conversations", name));
const flat = (text: string) => text.replace(/\s+/g, " ");

/** The hand-written reading, in place of the AI. */
async function madeUp(page: Page, owner: Owner) {
  await page.route(`**${READ_PATH}`, async (route) => {
    const { conversation } = route.request().postDataJSON() as { conversation: { lines: { role: string; text: string }[] } };
    const moments = owner.moments.flatMap(({ quote, problem, kind, who, severity }) => {
      const at = conversation.lines.findIndex((line) => flat(line.text).includes(flat(quote)));
      return at < 0 ? [] : [{ kind, who, quote, lines: [`L${at + 1}`], summary: `About ${problem}.`, severity }];
    });
    return route.fulfill({ json: { dropped: 0, moments } });
  });
  await page.route(`**${GROUP_PATH}`, async (route) => {
    const { moments } = route.request().postDataJSON() as { moments: { id: string; summary: string }[] };
    return route.fulfill({ json: { groups: owner.problems.map(({ id, ...problem }) => ({ ...problem, momentIds: moments.filter((m) => m.summary === `About ${id}.`).map((m) => m.id) })) } });
  });
}

type Walk = { page: Page; look: (what: string, at?: Locator) => Promise<void>; note: (line: string) => void };

/** One walk: its pictures, and what the browser heard and sent. */
function walking(person: string, run: (walk: Walk) => Promise<void>) {
  test(person, async ({ page, baseURL }, info) => {
    test.setTimeout(240_000);
    page.setDefaultTimeout(30_000);
    const to = join("screenshots", "week", WALK, person, info.project.name);
    mkdirSync(to, { recursive: true });
    const told: string[] = [];
    const heard: string[] = [];
    const sent: string[] = [];
    page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && heard.push(`${m.type()}: ${m.text()}`));
    page.on("pageerror", (e) => heard.push(`page error: ${e.message}`));
    page.on("request", (r) => sent.push(`${r.method()} ${r.url().replace(baseURL!, "")}${r.method() === "POST" ? ` ${r.postData()?.slice(0, 2000)}` : ""}`));
    let step = 0;
    const look = async (what: string, at?: Locator) => {
      step++;
      if (at) await at.first().evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.waitForTimeout(350);
      const name = join(to, `${String(step).padStart(2, "0")}-${what.replace(/\W+/g, "-")}`);
      await page.screenshot({ path: `${name}.png`, animations: "disabled" });
      told.push(`${step}. ${what}`);
    };
    // PQ-88: "Is this your own name?" Yes.
    page.on("dialog", (dialog) => dialog.accept());
    await page.emulateMedia({ reducedMotion: "reduce" });
    try {
      await run({ page, look, note: (line) => told.push(line) });
    } finally {
      writeFileSync(join(to, "steps.txt"), told.join("\n") + "\n");
      writeFileSync(join(to, "console.txt"), heard.join("\n") + "\n");
      writeFileSync(join(to, "requests.txt"), sent.join("\n") + "\n");
    }
  });
}

/** The whole page as one picture, cut off where it gets too long to be read. */
async function whole({ page }: Walk, what: string, look: Walk["look"]) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await look(`${what}, top`);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const screen = page.viewportSize()!.height;
  for (let i = 1; i < 4 && i * screen < height; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), i * screen);
    await look(`${what}, further down ${i}`);
  }
}

// After a press that stays in the site, a full load is not waited for: the page's own heading says that it is there.
const hydrated = (page: Page) => page.waitForFunction(() => Object.keys(document.querySelector("main") ?? {}).some((key) => key.startsWith("__react")));

async function toOwnReport(walk: Walk) {
  const { page, look } = walk;
  await page.goto("/");
  await look("front page");
  await page.getByRole("link", { name: REPORT.tryOwn }).first().click();
  await hydrated(page);
  await look("your report, empty");
}

async function describe({ page, look }: Walk, owner: Owner) {
  await page.getByLabel(WORK.description).fill(owner.description);
  await page.getByLabel(WORK.personName(1)).fill(owner.people[0][0]);
  await page.getByLabel(WORK.personRole(1)).selectOption(owner.people[0][1]);
  for (const [i, [name, role]] of owner.people.entries()) {
    if (i === 0) continue;
    await page.getByRole("button", { name: WORK.addPerson }).click();
    await page.getByLabel(WORK.personName(i + 1)).fill(name);
    await page.getByLabel(WORK.personRole(i + 1)).selectOption(role);
  }
  await look("business described", page.getByRole("heading", { name: WORK.steps.business }));
}

async function add(walk: Walk, files: string[], what = "files added") {
  const { page, look, note } = walk;
  await page.getByLabel(WORK.add(60)).setInputFiles(files);
  await expect(page.getByLabel(WORK.add(60))).toBeEnabled({ timeout: 60_000 });
  await expect(page.locator("[data-file]").first()).toBeVisible({ timeout: 60_000 });
  await look(what, page.getByRole("heading", { name: WORK.steps.files }));
  const count = await page.locator("[data-count]").textContent();
  note(`   after adding ${files.length} files: ${count}`);
  const needs = await page.locator("[data-file]").evaluateAll((rows) => rows.map((row) => `${row.querySelector("p")?.textContent}: ${row.getAttribute("data-needs") || "ready"} | ${row.querySelectorAll("p")[1]?.textContent} | ${row.querySelector("[data-sides]")?.textContent ?? ""}`));
  needs.forEach((line) => note(`   ${line}`));
}

/** What a person would do with each row that needs something, one press each, and a picture of each kind the first time. */
async function settle(walk: Walk, owner: Owner) {
  const { page, look, note } = walk;
  const seen = new Set<string>();
  const all = page.getByRole("button", { name: /^Read all \d+ short ones/ });
  if ((await all.count()) > 0) {
    await look("one button for the short ones", all);
    note(`   pressed: ${await all.textContent()}`);
    await all.click();
  }
  for (let round = 0; round < 100; round++) {
    const row = page.locator('[data-file]:not([data-needs=""])').nth(round === 0 ? 0 : 0);
    const left = await page.locator('[data-file]:not([data-needs=""])').count();
    if (left === 0) break;
    const needs = (await row.getAttribute("data-needs"))!;
    if (!seen.has(needs)) {
      seen.add(needs);
      await look(`a row that needs ${needs}`, row);
    }
    const before = await row.evaluate((el) => `${el.getAttribute("data-file")} ${el.getAttribute("data-needs")}`);
    if (needs === "check") await row.getByRole("button", { name: WORK.sideRight }).click().catch(() => {});
    else if (needs === "several") await row.getByRole("button", { name: WORK.oneTalk }).click().catch(() => {});
    else if (needs === "date") await row.locator("[data-days] button").first().click();
    else if (needs === "same") await row.getByRole("button", { name: WORK.notSame }).click();
    else if (needs === "customer") await row.getByLabel(WORK.customer).fill((await row.locator("p").first().textContent())!.replace(/\.[a-z]+$/i, "").slice(0, 60));
    else if ((needs === "short_chat" || needs === "one_speaker" || needs === "short_call") && (await row.getByRole("button", { name: WORK.asItIs }).count()) > 0) await row.getByRole("button", { name: WORK.asItIs }).click();
    else if (needs === "no_side") {
      const boxes = row.getByRole("checkbox");
      const names = owner.people.flatMap(([name]) => [name, name.split(" ")[0]]);
      const labels = await row.locator("fieldset label").allTextContents();
      const at = labels.findIndex((label) => names.some((name) => label.includes(name)) || owner.description.includes(label.trim()));
      if ((await boxes.count()) > 0) await boxes.nth(Math.max(0, at)).check();
    }
    const after = await page.locator(`[data-file="${before.split(" ")[0]}"]`).getAttribute("data-needs").catch(() => "gone");
    if (after === needs) {
      note(`   removed, as it could not be set right: ${await row.locator("p").first().textContent()} (${needs})`);
      await row.getByRole("button", { name: /^Remove / }).click();
    }
  }
  for (const item of await page.locator("[data-file]").all()) {
    const name = (await item.locator("p").first().textContent())!.trim();
    const result = owner.results[name];
    if (result && (await item.getByLabel(WORK.result).count()) > 0) await item.getByLabel(WORK.result).selectOption(result);
  }
  await look("all rows settled", page.getByRole("heading", { name: WORK.steps.files }));
}

async function read(walk: Walk) {
  const { page, look } = walk;
  await page.getByLabel(WORK.consent).check();
  await page.getByLabel("Access code").first().fill(CODE);
  await look("ready to read", page.getByRole("heading", { name: WORK.steps.read }));
  await page.locator('section[aria-labelledby="read"] button.k-btn').click();
  await expect(page.locator("[data-headline]")).toBeVisible({ timeout: 120_000 });
  await whole(walk, "the report", look);
}

async function proof(walk: Walk) {
  const { page, look } = walk;
  const quote = page.locator("[data-problem] [data-quote]:visible").first();
  if ((await quote.count()) === 0) {
    // Nothing is in sight: a person would open what is closed, the last part first.
    for (const part of (await page.locator("[data-report] details > summary").all()).reverse()) {
      await part.click();
      await look(`opened ${(await part.textContent())!.slice(0, 30)}`, part);
    }
  } else {
    await quote.getByRole("button", { name: REPORT.open }).click();
    await expect(page.locator("[data-line][data-marked=true]").first()).toBeVisible();
    await look("a quote in its conversation");
    await page.goBack();
  }
  await page.getByRole("button", { name: GUIDE.view }).click();
  await look("answer guide");
  await page.goBack();
  const wrong = page.locator("[data-problem]:visible").first().getByRole("button", { name: FEEDBACK.button }).first();
  if ((await wrong.count()) === 0) return;
  await wrong.click();
  await look("this is wrong");
  await page.keyboard.press("Escape");
}

// An invented online shop with 400 tickets, as Zendesk's JSON export writes them: one on each line, no names.
const KINDS = [
  { id: "shade", ask: "The glass shade arrived cracked, the second time this month.", reply: "I am sorry. A new shade goes out this week." },
  { id: "tracking", ask: "It says sent but there is no tracking number anywhere.", reply: "Please wait, it should arrive." },
  { id: "label", ask: "The return label you sent does not work at the post office.", reply: "Here is a new label." },
  { id: "plug", ask: "Does this lamp work with a smart plug?", reply: "Yes, it works with any plug." },
  { id: "thanks", ask: "Where can I order a spare cable?", reply: "Under Spare parts on our site, two euros." },
];
const SHOP: Owner = {
  description: "Fernleaf Lamps sells glass table lamps by post across Europe. A lamp costs 40 to 180 euros. We promise to send within two working days and to take returns for 30 days.",
  people: [["Noor Haddad", "service"], ["Femi Ade", "service"], ["Ola Brink", "service"]],
  results: {},
  problems: [
    { id: "shade", title: "Glass shades arrive cracked", fix: "promise", question: "What happens if my shade arrives broken?", fact: "" },
    { id: "tracking", title: "No tracking number after sending", fix: "missing_answer", question: "Where is my parcel?", fact: "" },
    { id: "label", title: "Return labels do not work", fix: "conversation", question: "How do I send it back?", fact: "We take returns for 30 days." },
  ],
  moments: [
    ...KINDS.slice(0, 3).map(({ id, ask }) => ({ quote: ask, problem: id, kind: "problem", who: "customer", severity: "high" })),
    { quote: KINDS[1].reply, problem: "tracking", kind: "weak_answer", who: "us", severity: "medium" },
  ],
};
function shopExport(tickets: number): string {
  return Array.from({ length: tickets }, (_, i) => {
    const kind = KINDS[(i * 7 + (i % 3)) % KINDS.length];
    const at = (hours: number) => new Date(Date.UTC(2026, 0, 2, 0) + i * 18 * 3_600_000 + hours * 3_600_000).toISOString();
    const agent = 900 + (i % 3);
    const comments = [
      { author_id: 10_000 + i, public: true, plain_body: kind.ask, created_at: at(0) },
      { author_id: 1, public: true, plain_body: "Thank you for your message. We have opened a ticket.", created_at: at(0.01), metadata: { flags: [4] } },
      ...(i % 4 === 0 ? [{ author_id: agent, public: false, plain_body: "Checked the batch number.", created_at: at(1) }] : []),
      { author_id: agent, public: true, plain_body: `${kind.reply}\n\nKind regards\nFernleaf Lamps`, created_at: at(20) },
    ];
    return JSON.stringify({ ticket: { id: 3000 + i, requester_id: 10_000 + i, assignee_id: agent, comments } });
  }).join("\n");
}

/** The person says on the team list that they are the owner. */
async function owns({ page, look }: Walk, name: string) {
  await page.getByRole("checkbox", { name: WORK.ownerOf(name) }).check();
  await look("says they are the owner", page.getByRole("heading", { name: WORK.steps.business }));
}

async function takeAway(walk: Walk) {
  const { page, look } = walk;
  await look("copy and warning", page.getByRole("heading", { name: COPY.title }));
  await page.getByRole("button", { name: REPORT.print, exact: true }).click();
  await look("page to print");
}

walking("1-bicycle-shop-owner", async (walk) => {
  const owner = ownerOf("bicycle-workshop");
  await madeUp(walk.page, owner);
  await toOwnReport(walk);
  await describe(walk, owner);
  await owns(walk, owner.people[0][0]);
  await add(walk, filesOf("bicycle-workshop"));
  await settle(walk, owner);
  await read(walk);
  await proof(walk);
  await takeAway(walk);
});

walking("2-online-shop-400-tickets", async (walk) => {
  const owner = SHOP;
  await madeUp(walk.page, owner);
  await toOwnReport(walk);
  await describe(walk, owner);
  await walk.page.locator("summary", { hasText: EXPORTS.title }).click();
  await walk.look("where do I find them", walk.page.locator("[data-exports] h3", { hasText: "Zendesk" }));
  await walk.page.getByLabel(WORK.add(60)).setInputFiles({ name: "tickets.json", mimeType: "application/json", buffer: Buffer.from(shopExport(400)) });
  await expect(walk.page.locator("[data-file]").first()).toBeAttached({ timeout: 60_000 });
  await walk.look("what was read and left out", walk.page.locator("[data-desk]"));
  // PQ-91: the ready tickets are folded.
  await walk.page.locator("[data-ready] > summary").click();
  await walk.look("the list", walk.page.locator("[data-file]").first());
  await walk.page.locator("[data-file]").first().getByRole("button", { name: /^Look and correct/ }).click();
  await walk.page.locator("[data-file]").first().getByText(WORK.sent).click();
  await walk.look("what will be sent", walk.page.locator("[data-file]").first());
  await read(walk);
  await proof(walk);
  await takeAway(walk);
});

walking("3-hotel-owner", async (walk) => {
  const owner = ownerOf("hotel");
  await madeUp(walk.page, owner);
  await toOwnReport(walk);
  await describe(walk, owner);
  await add(walk, filesOf("hotel"), "chats added");
  await settle(walk, owner);
  await read(walk);
  await proof(walk);
  await walk.page.getByRole("button", { name: WORK.change }).click();
  await owns(walk, owner.people[0][0]);
  await walk.page.getByRole("button", { name: WORK.toReport }).click();
  await whole(walk, "the report as the owner", walk.look);
  await proof(walk);
  await takeAway(walk);
});
