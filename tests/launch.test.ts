import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { metadata, SITE } from "@/app/metadata";
import { FOOTER, HOME, LIVE, RECORDING, UI } from "@/app/wording";
import { prepareCall } from "@/live/model";

// PQ-21, from the walk over the live site: a pasted link had no preview and the tab had no icon, and the page that adds calls said nothing of
// the access code until its last field. No call to the network: these read the files and the wording.

/** The width and height written in a JPEG file's first "start of frame" marker. */
function jpegSize(file: Buffer): { width: number; height: number } {
  expect(file.subarray(0, 2).toString("hex"), "starts like a JPEG").toBe("ffd8");
  for (let at = 2; at < file.length; ) {
    const kind = file[at + 1];
    if (kind >= 0xc0 && kind <= 0xc3) return { height: file.readUInt16BE(at + 5), width: file.readUInt16BE(at + 7) };
    at += 2 + file.readUInt16BE(at + 2);
  }
  throw new Error("no frame header in the picture");
}

describe("what a pasted link shows", () => {
  it("names the site, says what it does, and asks for a large picture", () => {
    expect(String(metadata.metadataBase)).toBe(`${SITE}/`);
    expect(metadata.openGraph).toMatchObject({ type: "website", siteName: UI.title, title: UI.title, description: HOME.headline });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image", title: UI.title, description: HOME.headline });
  });

  it("has a picture of 1200 by 630 that is small, and its words for those who cannot see it", () => {
    const file = "src/app/opengraph-image.jpg";
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(300_000);
    expect(jpegSize(readFileSync(file))).toEqual({ width: 1200, height: 630 });
    expect(readFileSync("src/app/opengraph-image.alt.txt", "utf8").trim().length).toBeGreaterThan(20);
  });

  it("has an icon for the tab", () => {
    expect(readFileSync("src/app/icon.svg", "utf8")).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /);
  });
});

describe("the page that adds calls", () => {
  it("says up front that an access code is needed, and where the demo is", () => {
    expect(LIVE.codeNote).toMatch(/needs an access code/);
    expect(LIVE.codeNote).toMatch(/demo needs no code/);
    const source = readFileSync("src/app/add/Add.tsx", "utf8");
    expect(source.indexOf("<CodeNote />"), "there").toBeGreaterThan(-1);
    expect(source.indexOf("<CodeNote />"), "said before the first call's fields").toBeLessThan(source.indexOf("<fieldset"));
    expect(source).toMatch(/href="\/demo"/);
  });
});

// PQ-53: the words every visitor meets before an access code, and the one place each is made.
describe("the access code, said the same everywhere", () => {
  it("has one note for the landing and the page that adds calls, and one line under every code field", () => {
    expect(HOME.codeNote).toBe("The demo needs no code. Finding themes in your own calls needs an access code. Ask for one at contact@chinmaykashyap.com.");
    expect(LIVE.codeNote).toBe(HOME.codeNote);
    expect(LIVE.codeHelp).toBe("Needs an access code. Ask for one at contact@chinmaykashyap.com.");
    for (const file of ["src/app/add/Add.tsx", "src/app/add/Recording.tsx", "src/app/demo/Ask.tsx", "src/app/demo/Spec.tsx"]) {
      const source = readFileSync(file, "utf8");
      expect(source.match(/type="password"/g)?.length, `${file}: a code field`).toBe(1);
      expect(source.match(/<CodeHelp /g)?.length, `${file}: its line`).toBe(1);
    }
  });

  it("puts the early-version line in the shared footer and under the landing's button", () => {
    expect(FOOTER.early).toBe("Still being built: this is an early version, and more features are on the way.");
    expect(readFileSync("src/app/Chrome.tsx", "utf8")).toMatch(/\{FOOTER\.early\}/);
    expect(readFileSync("src/app/Site.tsx", "utf8")).toMatch(/\{FOOTER\.early\}/);
  });

  // UX-1 (PQ-57): the CV is not how a code is got. No text about the access code names it, and nothing in the code or the README does.
  it("says nothing of a CV in any text about the access code, in the code or in the README", () => {
    const aboutTheCode = [LIVE.codeNote, HOME.codeNote, LIVE.codeHelp, LIVE.errors.access_code, LIVE.needs.code, LIVE.code, RECORDING.code];
    for (const text of aboutTheCode) expect(text, text).not.toMatch(/\bCV\b/i);
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : /\.(tsx?|css|json|txt)$/.test(e.name) ? [`${dir}/${e.name}`] : []));
    for (const file of [...files("src"), "README.md"]) expect(readFileSync(file, "utf8"), file).not.toMatch(/\bCV\b/);
  });
});

// PQ-56: a call that is too short is named for what it is, which the page needs to know.
describe("a call that is too short", () => {
  it("is refused with its reason, and the line that names it says so in the owner's words", () => {
    const call = prepareCall("Sam: Hello.\nNoor: Hi.\nSam: How is it going?\nNoor: Fine, thanks.");
    expect(call).toMatchObject({ ok: false, reason: "too_few_turns" });
    expect(LIVE.tooShort(3)).toBe("Call 3 is too short: at least 10 turns.");
    expect(prepareCall("Remember the printer.")).toMatchObject({ ok: false, reason: "too_few_speakers" });
  });
});
