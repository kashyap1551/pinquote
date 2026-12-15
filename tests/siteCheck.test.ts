import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import sample from "../src/demo/sample.json";
import { typeSecret } from "../src/lib/day0/secret";
import { SITE, SITE_MAX_AUDIO_SECONDS, SITE_MAX_REQUESTS, SITE_MAX_USD, siteCheck, siteGuard, worstCase } from "../src/lib/day0/siteCheck";
import { CODE_HEADER, CONSENT_HEADER, SPEC_PATH, TRANSCRIBE_PATH } from "../src/lib/live/limits";
import { SAMPLE_RATE } from "../src/lib/audio/wav";
import { siteStandIn } from "./fixtures/siteStandIn";

const CODE = "owner-typed-code-123";
const recording = (seconds = 43) => () => new Int16Array(seconds * SAMPLE_RATE);

/** A site that keeps what it was sent. */
function recorder(inner: typeof fetch = siteStandIn) {
  const seen: { url: string; method?: string; headers: Record<string, string> }[] = [];
  const send: typeof fetch = async (input, init) => {
    seen.push({ url: String(input), method: init?.method, headers: init?.headers as Record<string, string> });
    return inner(input, init);
  };
  return { seen, send };
}

function run(options: { dry?: boolean; env?: Record<string, string>; seconds?: number; inner?: typeof fetch; code?: string | Error } = {}) {
  const lines: string[] = [];
  const { seen, send } = recorder(options.inner);
  const ask = vi.fn(async () => {
    if (options.code instanceof Error) throw options.code;
    return options.code ?? CODE;
  });
  const done = siteCheck({ dry: options.dry ?? false, env: options.env ?? { PINQUOTE_LIVE_GO: "yes" }, say: (line) => lines.push(line), send, ask, recording: recording(options.seconds) });
  return { done, lines, seen, ask };
}

describe("the live site check", () => {
  it("is one recording and one spec draft, and its worst case is far under the cap", () => {
    const worst = worstCase(43, "x".repeat(2_000));
    expect(worst.total).toBeLessThan(SITE_MAX_USD / 2);
    expect(SITE_MAX_USD).toBe(0.2);
  });

  it("on a dry run sends only to the site's two routes and never asks for the code", async () => {
    const { done, lines, seen, ask } = run({ dry: true, env: {} });
    expect(await done).toBe(0);
    expect(ask).not.toHaveBeenCalled();
    expect(seen.map((s) => new URL(s.url).pathname)).toEqual([TRANSCRIBE_PATH, SPEC_PATH]);
    expect(seen.every((s) => s.url.startsWith(SITE) && s.method === "POST")).toBe(true);
    expect(lines.join("\n")).toContain("Nothing reached the site");
  });

  it("refuses a live run without the go, and in CI, before asking for the code or sending anything", async () => {
    const refused: Record<string, string>[] = [{}, { PINQUOTE_LIVE_GO: "no" }, { PINQUOTE_LIVE_GO: "yes", CI: "true" }];
    for (const env of refused) {
      const { done, seen, ask } = run({ env });
      expect(await done).toBe(1);
      expect(seen).toEqual([]);
      expect(ask).not.toHaveBeenCalled();
    }
  });

  it("refuses a recording that is too long before asking for the code", async () => {
    const { done, seen, ask, lines } = run({ seconds: SITE_MAX_AUDIO_SECONDS + 5 });
    expect(await done).toBe(1);
    expect(seen).toEqual([]);
    expect(ask).not.toHaveBeenCalled();
    expect(lines.join("\n")).toContain("longer than");
  });

  it("with the go, sends the typed code in the header only, with the consent, and never says it", async () => {
    const { done, seen, lines } = run();
    expect(await done).toBe(0);
    expect(seen).toHaveLength(2);
    expect(seen.every((s) => s.headers[CODE_HEADER] === CODE)).toBe(true);
    expect(seen[0].headers[CONSENT_HEADER]).toBe("yes");
    expect(seen.some((s) => s.url.includes(CODE))).toBe(false);
    expect(lines.join("\n")).not.toContain(CODE);
    expect(lines.join("\n")).toContain("Site check: PASS");
  });

  it("stops with a failure when no code is typed or the typing is stopped", async () => {
    for (const code of ["   ", new Error("Stopped. Nothing was sent.")]) {
      const { done, seen } = run({ code });
      expect(await done).toBe(1);
      expect(seen).toEqual([]);
    }
  });

  it("fails without saying the code when the site refuses it", async () => {
    const refuse: typeof fetch = async () => Response.json({ message: `The code ${CODE} is wrong.` }, { status: 401 });
    const { done, lines } = run({ inner: refuse });
    expect(await done).toBe(1);
    const said = lines.join("\n");
    expect(said).not.toContain(CODE);
    expect(said).toContain("status 401");
    expect(said).toContain("Site check: FAIL");
  });

  it("fails without saying the code when a request throws its text", async () => {
    const broken: typeof fetch = async () => {
      throw new Error(`failed with ${CODE}`);
    };
    const { done, lines } = run({ inner: broken });
    expect(await done).toBe(1);
    expect(lines.join("\n")).not.toContain(CODE);
  });

  it("fails when the words come back below the bar, or with no speakers", async () => {
    const wrong: typeof fetch = async (input, init) =>
      new URL(String(input)).pathname === TRANSCRIBE_PATH ? Response.json({ units: sample.units.map((u) => ({ ...u, text: "nothing like it" })) }) : siteStandIn(input, init);
    const words = run({ inner: wrong });
    expect(await words.done).toBe(1);
    expect(words.lines.join("\n")).toContain("FAIL  words heard right");

    const bare: typeof fetch = async (input, init) =>
      new URL(String(input)).pathname === TRANSCRIBE_PATH ? Response.json({ units: sample.units.map(({ text }) => ({ text })) }) : siteStandIn(input, init);
    const speakers = run({ inner: bare });
    expect(await speakers.done).toBe(1);
    expect(speakers.lines.join("\n")).toContain("no speaker");
  });

  it("fails when the spec cites a quote that was not sent", async () => {
    const stray: typeof fetch = async (input, init) =>
      new URL(String(input)).pathname === SPEC_PATH
        ? Response.json({ sections: { problem: [{ text: "x", ids: ["F999"] }], stories: [], metric: [], risks: [], questions: [] }, dropped: 0 })
        : siteStandIn(input, init);
    const { done, lines } = run({ inner: stray });
    expect(await done).toBe(1);
    expect(lines.join("\n")).toContain("FAIL  spec drafted");
  });
});

describe("the guard on every request", () => {
  const price = { [TRANSCRIBE_PATH]: 0.05, [SPEC_PATH]: 0.01 };
  const post = { method: "POST" };

  it("lets the two routes of the site through by POST and nothing else", async () => {
    const { send, seen } = recorder();
    const say = vi.fn();
    const { fetcher } = siteGuard(send, say, price);
    await expect(fetcher(`${SITE}${SPEC_PATH}`, { ...post, body: JSON.stringify({ quotes: [{ id: "F1" }] }) })).resolves.toBeInstanceOf(Response);
    await expect(fetcher("https://example.com/api/spec", post)).rejects.toThrow();
    await expect(fetcher(`${SITE}/api/other`, post)).rejects.toThrow();
    await expect(fetcher(`${SITE}${SPEC_PATH}`, { method: "GET" })).rejects.toThrow();
    await expect(fetcher(`${SITE}${SPEC_PATH}`)).rejects.toThrow();
    expect(seen).toHaveLength(1);
  });

  it("stops at the request limit", async () => {
    const { send, seen } = recorder();
    const { fetcher } = siteGuard(send, vi.fn(), { [SPEC_PATH]: 0.001 });
    for (let i = 0; i < SITE_MAX_REQUESTS; i++) await fetcher(`${SITE}${SPEC_PATH}`, { ...post, body: JSON.stringify({ quotes: [{ id: "F1" }] }) });
    await expect(fetcher(`${SITE}${SPEC_PATH}`, post)).rejects.toThrow(/limit/);
    expect(seen).toHaveLength(SITE_MAX_REQUESTS);
  });

  it("stops before the worst cases added up could pass the cap", async () => {
    const { send, seen } = recorder();
    const { fetcher } = siteGuard(send, vi.fn(), { [SPEC_PATH]: 0.09 });
    await fetcher(`${SITE}${SPEC_PATH}`, { ...post, body: JSON.stringify({ quotes: [{ id: "F1" }] }) });
    await fetcher(`${SITE}${SPEC_PATH}`, { ...post, body: JSON.stringify({ quotes: [{ id: "F1" }] }) });
    await expect(fetcher(`${SITE}${SPEC_PATH}`, post)).rejects.toThrow(/\$0\.20/);
    expect(seen).toHaveLength(2);
  });
});

describe("typing the access code", () => {
  function terminal(tty = true) {
    const stdin = Object.assign(new EventEmitter(), { isTTY: tty, raw: [] as boolean[], setRawMode(mode: boolean) { this.raw.push(mode); }, setEncoding() {}, resume() {}, pause() {} });
    const out: string[] = [];
    const stdout = { isTTY: tty, write: (text: string) => (out.push(text), true) };
    return { stdin, stdout, out };
  }
  const send = (stdin: EventEmitter, text: string) => stdin.emit("data", text);

  it("returns what was typed and shows none of it", async () => {
    const { stdin, stdout, out } = terminal();
    const typed = typeSecret("Code: ", stdin as never, stdout as never);
    send(stdin, "ab");
    send(stdin, "x\u007fcd\r");
    expect(await typed).toBe("abcd");
    expect(out.join("")).not.toContain("ab");
    expect(stdin.raw).toEqual([true, false]);
    expect(stdin.listenerCount("data")).toBe(0);
  });

  it("takes a pasted code in one piece and ends at the line's end", async () => {
    const { stdin, stdout } = terminal();
    const typed = typeSecret("Code: ", stdin as never, stdout as never);
    send(stdin, `${CODE}\nignored`);
    expect(await typed).toBe(CODE);
  });

  it("is stopped by Ctrl-C", async () => {
    const { stdin, stdout } = terminal();
    const typed = typeSecret("Code: ", stdin as never, stdout as never);
    send(stdin, "ab\u0003");
    await expect(typed).rejects.toThrow(/Nothing was sent/);
  });

  it("refuses when it is not a terminal", async () => {
    const { stdin, stdout } = terminal(false);
    await expect(typeSecret("Code: ", stdin as never, stdout as never)).rejects.toThrow(/terminal/);
  });
});
