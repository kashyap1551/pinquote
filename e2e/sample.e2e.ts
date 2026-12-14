import { expect, test } from "@playwright/test";
import { LIVE, RECORDING, SAMPLE } from "../src/app/wording";
import sample from "../src/demo/sample.json";
import { accessible, watch } from "./helpers";

// The sample recording (PQ-31): a visitor with no access code hears it, checks the speakers and sees the transcript in a call. Every
// request the page makes on the way is kept, and none may reach a route that calls an AI, or another host. Screenshots go to
// screenshots/pq-31/ (not in git).

const said = sample.units.filter((unit) => unit.role === "customer");
// A line of the call is one speaker's stretch of sentences.
const TURNS = sample.units.filter((unit, i) => unit.role !== sample.units[i - 1]?.role).length;

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the sample recording, with no access code and no call to an AI`, async ({ page, baseURL }, info) => {
    const shot = async (name: string, fullPage = true) => {
      await accessible(page);
      await page.screenshot({ path: `screenshots/pq-31/${name}-${info.project.name}-${theme}.png`, fullPage, animations: "disabled" });
    };
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const requests: { method: string; path: string }[] = [];
    page.on("request", (request) => requests.push({ method: request.method(), path: new URL(request.url()).pathname }));
    await page.goto("/add", { waitUntil: "networkidle" });

    const open = page.getByRole("button", { name: SAMPLE.open });
    await shot("add");
    await open.click();

    await expect(page.getByRole("heading", { name: RECORDING.heading })).toBeFocused();
    await expect(page.getByText(SAMPLE.label)).toBeVisible();
    await expect(page.getByText(SAMPLE.earlier)).toBeVisible();
    // Nothing on this screen says that a model marked these speakers, or that a recording of the visitor's was thrown away.
    await expect(page.getByText(RECORDING.check)).toHaveCount(0);
    await expect(page.getByText(RECORDING.kept)).toHaveCount(0);

    // The recording is one this browser can read, and it plays.
    const player = page.getByLabel(SAMPLE.player);
    await expect.poll(() => player.evaluate((audio: HTMLAudioElement) => audio.duration || 0)).toBeGreaterThan(20);
    await player.evaluate((audio: HTMLAudioElement) => audio.play());
    await expect.poll(() => player.evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);

    for (const [i, unit] of sample.units.entries()) await expect(page.getByLabel(RECORDING.who(i + 1), { exact: true })).toHaveValue(unit.role);
    await shot("speakers");
    // Swapping turns every speaker over, and swapping again puts them back.
    const swap = page.getByRole("button", { name: RECORDING.swap });
    await swap.click();
    for (const [i, unit] of sample.units.entries()) await expect(page.getByLabel(RECORDING.who(i + 1), { exact: true })).not.toHaveValue(unit.role);
    await swap.click();
    for (const [i, unit] of sample.units.entries()) await expect(page.getByLabel(RECORDING.who(i + 1), { exact: true })).toHaveValue(unit.role);

    await page.getByRole("button", { name: RECORDING.use }).click();
    const call = page.getByRole("group", { name: LIVE.call(1), exact: true });
    await expect(call.getByLabel(LIVE.speaker)).toHaveValue(RECORDING.roles.customer);
    await expect(page.locator("[data-sent] p")).toHaveCount(TURNS);
    for (const unit of said) await expect(page.locator("[data-sent]")).toContainText(unit.text);
    const note = page.getByRole("status").filter({ hasText: SAMPLE.added });
    await expect(note).toBeInViewport();
    await shot("added", false);

    // Without a code there is nothing to press that would send it.
    await expect(page.getByRole("button", { name: LIVE.send })).toBeDisabled();

    expect(requests.some((r) => r.path === "/sample-recording.m4a")).toBe(true);
    expect(requests.filter((r) => r.method !== "GET" || r.path.startsWith("/api/"))).toEqual([]);
    expect(seen.outside).toEqual([]);
    expect(seen.problems).toEqual([]);
  });
}
