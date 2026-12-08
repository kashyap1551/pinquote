import { describe, expect, it, vi } from "vitest";
import { scanFiles, hitText } from "@/lib/build/scan";
import { MissingSettingError, optionalSetting, requireSetting } from "@/lib/config";

describe("the settings", () => {
  it("reads a value without the spaces around it", () => {
    vi.stubEnv("GROQ_API_KEY", "  invented-value  ");
    expect(requireSetting("GROQ_API_KEY")).toBe("invented-value");
  });

  it("treats an empty value as not set", () => {
    expect(optionalSetting("ACCESS_CODE", { ACCESS_CODE: "   " })).toBeUndefined();
  });

  it("says which setting is missing and where to put it", () => {
    expect(() => requireSetting("GROQ_API_KEY")).toThrow(MissingSettingError);
    expect(() => requireSetting("GROQ_API_KEY")).toThrow("GROQ_API_KEY is not set. Add it to .env.local");
  });
});

describe("the scan of the built site", () => {
  // Built from two halves, so that no file in the repository holds something shaped like a key.
  const fakeKey = "gsk" + "_" + "a".repeat(24);

  it("finds a setting name and a key shape, and never prints the value", () => {
    const hits = scanFiles([{ path: "a.js", text: `GROQ_API_KEY=${fakeKey}` }]);
    expect(hits.map(hitText)).toEqual(["a.js: the setting name GROQ_API_KEY", "a.js: the shape of a Groq key"]);
    expect(hits.map(hitText).join(" ")).not.toContain(fakeKey);
  });

  it("passes plain text", () => {
    expect(scanFiles([{ path: "a.js", text: "Pinquote" }])).toEqual([]);
  });
});
