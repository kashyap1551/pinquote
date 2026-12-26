import { expect, test, type Page } from "@playwright/test";
import { EXPORTS, REPORT, WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// The search for faults (section 12 of the plan of 2026-12-25) once more, for what is new since PQ-66: the team's list, the help with exports,
// chats as WhatsApp saves them, and the new lines. No reading here: nothing is sent. Every name and word is
// invented.

const file = (name: string, text: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) });
const rows = (page: Page) => page.locator("[data-file]");
const add = (page: Page, files: ReturnType<typeof file>[]) => page.getByLabel(WORK.add(60)).setInputFiles(files);
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const chat = (us: string, them: string, words: string[], stamp: (i: number) => string) => words.map((text, i) => `${stamp(i)}${i % 2 ? us : them}: ${text}`).join("\n");

test("with the keyboard only: the team is typed and shortened, and the help opens", async ({ page }) => {
  await page.goto("/report");
  await page.getByLabel(WORK.personName(1)).focus();
  await page.keyboard.type("Ana Ruiz");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel(WORK.personName(2))).toBeFocused();
  await page.keyboard.type("Änne Müller");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel(WORK.personRole(2))).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: WORK.removePerson("Änne Müller") })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-people] li")).toHaveCount(1);
  await expect(page.getByRole("button", { name: WORK.addPerson })).toBeFocused();
  const help = page.locator("summary", { hasText: EXPORTS.title });
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details", { has: help })).toHaveAttribute("open", "");
});

test("at 200% zoom and on a narrow phone nothing of the new parts sticks out, in light and dark", async ({ page }) => {
  await page.goto("/report");
  await page.getByLabel(WORK.personName(1)).fill("Maximiliane Schwarzenberger-Montgomery");
  await page.locator("summary", { hasText: EXPORTS.title }).click();
  const calls = Array.from({ length: 12 }, (_, i) => `${i % 2 ? "Dana Reed" : "Maximiliane Schwarzenberger-Montgomery"}: Sentence ${i}.`).join("\n");
  await add(page, [file("averyveryverylongnamewithoutanyspaceinitthatneverends_2026-03-11_sales_Harbor.txt", calls), file("sales b.txt", calls.replaceAll("Sentence", "Word"))]);
  await expect(page.locator("[data-no-result]")).toHaveText(WORK.noResult(2));
  await expect(page.locator("[data-alone]")).toHaveText(REPORT.withOne.sales);
  // 640 px is a computer's 1280 at 200%.
  for (const width of [640, 320]) {
    await page.setViewportSize({ width, height: 700 });
    await fits(page);
  }
  await accessible(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await accessible(page);
});

test("chats in German, Hindi and Arabic, and a reload in the middle of a question", async ({ page }) => {
  await page.goto("/report");
  await page.getByLabel(WORK.personName(1)).fill("Änne Müller");
  for (const [i, name] of ["अनीता वर्मा", "ليلى حداد"].entries()) {
    await page.getByRole("button", { name: WORK.addPerson }).click();
    await page.getByLabel(WORK.personName(i + 2)).fill(name);
  }
  await add(page, [
    file("WhatsApp-Chat mit Jürgen Groß.txt", chat("Änne Müller", "Jürgen Groß", ["Hallo", "Guten Tag", "Wo ist mein Tisch?", "Morgen", "Danke 👍"], (i) => `14.05.26, 09:1${i} - `)),
    file("WhatsApp Chat with रवि शर्मा.txt", chat("अनीता वर्मा", "रवि शर्मा", ["नमस्ते", "नमस्ते", "मेरा ऑर्डर कहाँ है?", "कल", "धन्यवाद"], (i) => `14/05/26, 9:1${i} am - `)),
    file("_chat.txt", chat("ليلى حداد", "سامر", ["مرحبا", "أهلا", "أين طلبي؟", "غدا", "شكرا"], (i) => `[03/04/2026, 9:1${i}:00 AM] `)),
  ]);
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).nth(0).or(rows(page).nth(1)).or(rows(page).nth(2)).filter({ hasText: "Jürgen Groß" })).toContainText("2026-05-14, Jürgen Groß");
  await expect(rows(page).filter({ hasText: "रवि" })).toContainText("2026-05-14, रवि शर्मा");
  const asked = rows(page).filter({ hasText: "سامر" });
  await expect(asked).toHaveAttribute("data-needs", "date");
  await page.reload();
  await asked.getByRole("button", { name: WORK.means("03/04/2026", "3 April 2026") }).click();
  await expect(asked).toContainText("2026-04-03");
  await expect(page.locator("[data-count]")).toHaveText(WORK.count(3, 3));
  await fits(page);
});
