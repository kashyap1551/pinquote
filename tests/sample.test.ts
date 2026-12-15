import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RECORDING } from "@/app/wording";
import sample from "@/demo/sample.json";
import { transcriptText, type Marked } from "@/lib/audio/units";
import { prepareCall } from "@/live/model";

// The sample recording (PQ-31): its saved transcript says it is invented, goes into a call as an upload's would, and its sound is small.

describe("the sample recording", () => {
  it("says it is invented", () => {
    expect(sample.note).toContain("Invented for testing. No real person or company.");
  });

  it("is a transcript a call accepts, with the customer chosen", () => {
    const call = prepareCall(transcriptText(sample.units as Marked[], RECORDING.roles), RECORDING.roles.customer);
    expect(call).toMatchObject({ ok: true, speaker: RECORDING.roles.customer });
  });

  it("is an MP4 sound file under 300 KB", () => {
    expect(readFileSync("public/sample-recording.m4a").toString("latin1", 4, 8)).toBe("ftyp");
    expect(statSync("public/sample-recording.m4a").size).toBeLessThan(300 * 1024);
  });
});
