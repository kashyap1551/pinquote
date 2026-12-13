import { expect, test, type Page } from "@playwright/test";
import { LIVE, RECORDING } from "../src/app/wording";
import { handleSpeakers, handleTranscribe, type AudioDeps } from "../src/lib/audio/handler";
import { encodeWav, SAMPLE_RATE } from "../src/lib/audio/wav";
import { CODE_HEADER, CONSENT_HEADER, SPEAKERS_PATH, TRANSCRIBE_PATH } from "../src/lib/live/limits";
import { accessible, watch } from "./helpers";

// A call recording from end to end in a real browser (PQ-29): the browser decodes a real WAV file, and its two requests are answered here
// by the product's own handlers with stand-in services. No AI call and no network. Screenshots go to screenshots/pq-29/ (not in git).

const CODE = "invented-code-0123456789";
const SENTENCES = [
  "Thanks for joining, how is the export?",
  "It fails every Friday.",
  "What do you do then?",
  "I redo it by hand.",
  "How long does that take?",
  "About two hours.",
  "Is anything else missing?",
  "A dark mode would help.",
  "How is the pricing?",
  "The renewal price is high.",
  "Anything you like?",
  "Your support answers fast.",
];

async function answerHere(page: Page) {
  const asked: { path: string; consent: string; bytes: number }[] = [];
  const env = { LIVE_MODE: "on", ACCESS_CODE: CODE, GROQ_API_KEY: "invented-key", ANTHROPIC_API_KEY: "invented-key" };
  const deps: AudioDeps = {
    env,
    log: () => {},
    counter: { day: "", runs: 0 },
    audio: { day: "", seconds: 0 },
    send: (async () => Response.json({ text: SENTENCES.join(" ") })) as typeof fetch,
    // Every other sentence is the customer's, but for the fourth, which the visitor will have to put right.
    provider: () => ({ chat: async (request) => ({ data: request.schema.parse({ turns: SENTENCES.map((_, i) => ({ from: i + 1, speaker: i % 2 && i !== 3 ? "customer" : "interviewer" })) }), log: undefined as never }) }),
  };
  for (const [path, handle] of [
    [TRANSCRIBE_PATH, handleTranscribe],
    [SPEAKERS_PATH, handleSpeakers],
  ] as const) {
    await page.route(`**${path}`, async (route) => {
      const request = route.request();
      const body = request.postDataBuffer()!;
      const headers = { [CODE_HEADER]: request.headers()[CODE_HEADER] ?? "", [CONSENT_HEADER]: request.headers()[CONSENT_HEADER] ?? "" };
      asked.push({ path, consent: headers[CONSENT_HEADER], bytes: body.length });
      const response = await handle(new Request(request.url(), { method: "POST", headers, body: new Uint8Array(body) }), deps);
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
    });
  }
  return asked;
}

const recording = { name: "call.wav", mimeType: "audio/wav", buffer: Buffer.from(encodeWav(Int16Array.from({ length: SAMPLE_RATE * 2 }, (_, i) => (i % 40 < 20 ? 4000 : -4000)))) };

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: upload a recording, check the speakers, and the transcript goes into a call`, async ({ page, baseURL }, info) => {
    const shot = async (name: string) => {
      await accessible(page);
      await page.screenshot({ path: `screenshots/pq-29/${name}-${info.project.name}-${theme}.png`, fullPage: true, animations: "disabled" });
    };
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const asked = await answerHere(page);
    await page.goto("/add", { waitUntil: "networkidle" });

    await page.getByText(RECORDING.open, { exact: true }).click();
    const file = page.getByLabel(RECORDING.file);
    const box = page.getByLabel(RECORDING.consent);
    const code = page.getByLabel(RECORDING.code);
    const send = page.getByRole("button", { name: RECORDING.send });

    await file.setInputFiles({ name: "notes.ogg", mimeType: "audio/ogg", buffer: Buffer.from("x") });
    await expect(page.getByRole("alert").filter({ hasText: RECORDING.wrongType })).toBeVisible();

    // Nothing can be sent before there is a file, the box is ticked and the code is typed.
    await file.setInputFiles(recording);
    await code.fill("not-the-code");
    await expect(send).toBeDisabled();
    await box.check();
    await shot("upload");
    await send.click();
    await expect(page.getByRole("alert").filter({ hasText: LIVE.errors.access_code })).toBeVisible();
    await code.fill(CODE);
    await code.press("Enter");

    const heading = page.getByRole("heading", { name: RECORDING.heading });
    await expect(heading).toBeFocused();
    expect(asked.map((a) => [a.path, a.consent])).toEqual([
      [TRANSCRIBE_PATH, "yes"],
      [TRANSCRIBE_PATH, "yes"],
      [SPEAKERS_PATH, "yes"],
    ]);
    const fourth = page.getByLabel(RECORDING.who(4), { exact: true });
    await expect(fourth).toHaveValue("interviewer");
    await fourth.selectOption("customer");
    await shot("speakers");
    await page.getByRole("button", { name: RECORDING.use }).click();

    // From here on it is a call like any other: its text, the customer chosen, and the lines that will be sent.
    const call = page.getByRole("group", { name: LIVE.call(1), exact: true });
    await expect(call.getByLabel(LIVE.transcript)).toHaveValue(new RegExp(`^Interviewer: ${SENTENCES[0].replace("?", "\\?")}\nCustomer: It fails every Friday\\.\nInterviewer: `));
    await expect(call.getByLabel(LIVE.speaker)).toHaveValue(RECORDING.roles.customer);
    await expect(page.locator("[data-sent] p")).toHaveCount(SENTENCES.length);
    await expect(page.locator("[data-sent] p").nth(3)).toContainText("[customer] Customer: I redo it by hand.");
    await expect(page.getByRole("status").filter({ hasText: RECORDING.added(1) })).toBeVisible();
    await shot("added");

    expect(seen.outside).toEqual([]);
    // The one refused request is the browser's own note of the wrong code.
    expect(seen.problems.filter((p) => !p.includes("401"))).toEqual([]);
  });
}
