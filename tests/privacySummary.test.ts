import { describe, expect, it } from "vitest";
import { PRIVACY } from "../src/app/wording";

// PQ-41: the short version at the head of the privacy page says no more than the sections below it. Each of its lines holds to a phrase the
// sections already say, so that a change to a section that no longer matches the summary shows here.

const sections = PRIVACY.sections.flatMap((section) => section.text).join("\n");

describe("the privacy summary", () => {
  it("has six lines, and each rests on what a section says", () => {
    expect(PRIVACY.inShort).toHaveLength(6);
    const rests: [number, string[]][] = [
      [0, ["no accounts and no database", "held in this browser"]],
      [1, ["removes email addresses and phone numbers", "can miss some", "Names and other details are sent as written", "its sound is sent as it is"]],
      [2, ["through OpenRouter to an AI model", "to Anthropic", "up to 30 days", "and longer in some cases"]],
      [3, ["No call, result or name is saved", "Delete everything", "cannot delete what Anthropic has"]],
      [4, [PRIVACY.inShort[4]]],
      [5, ["Your description of the business goes with it", "sends this to Anthropic", "for up to 30 days, and longer in some cases"]],
    ];
    for (const [line, phrases] of rests) for (const phrase of phrases) expect(sections, `line ${line + 1}: ${phrase}`).toContain(phrase);
  });
});
