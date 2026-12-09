import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { metadata, SITE } from "@/app/metadata";
import { HOME, LIVE, UI } from "@/app/wording";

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
    expect(LIVE.codeNote).toMatch(/access code/);
    expect(LIVE.codeNote).toMatch(/demo needs none/);
    const source = readFileSync("src/app/add/Add.tsx", "utf8");
    expect(source.indexOf("LIVE.codeNote"), "said before the first call's fields").toBeLessThan(source.indexOf("<fieldset"));
    expect(source).toMatch(/href="\/demo"/);
  });
});
