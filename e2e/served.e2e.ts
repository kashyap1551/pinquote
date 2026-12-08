import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { ASK_PATH, CODE_HEADER, LIVE_PATH } from "../src/lib/live/limits";
import { CANARIES } from "./canaries";

// Nothing a visitor downloads holds a key or the access code. The server under test is built and started with invented values in their
// places; none of them may be in the build's files or in anything the server sends. (scripts/scanBundle.ts looks for names and key shapes.)

const found = (text: string) => Object.entries(CANARIES).filter(([, value]) => text.includes(value)).map(([name]) => name);

test("no file of the build holds the value of a secret setting", () => {
  const files = [".next/static", ".next/server/app", "public"]
    .filter((dir) => existsSync(dir))
    .flatMap((dir) => readdirSync(dir, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
  expect(files.length).toBeGreaterThan(20);
  expect(files.filter((file) => found(readFileSync(file, "latin1")).length > 0)).toEqual([]);
});

test("no page, script or answer the server sends holds the value of a secret setting", async ({ page, request }) => {
  const sent: Promise<string>[] = [];
  page.on("response", (response) => sent.push(Promise.all([response.text().catch(() => ""), response.allHeaders()]).then(([body, headers]) => body + JSON.stringify(headers))));
  for (const path of ["/", "/demo", "/add", "/privacy", "/no-such-page"]) await page.goto(path, { waitUntil: "networkidle" });
  for (const path of [LIVE_PATH, ASK_PATH]) {
    const refused = await request.post(path, { headers: { [CODE_HEADER]: "a-wrong-code" }, data: {} });
    sent.push(refused.text().then((body) => body + JSON.stringify(refused.headers())));
  }
  const all = await Promise.all(sent);
  expect(all.length).toBeGreaterThan(10);
  expect(all.flatMap(found)).toEqual([]);
});
