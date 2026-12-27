import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readEml } from "@/lib/transcript/eml";
import { addFiles } from "@/live/files";
import { needsOf } from "@/live/business";
import type { Member } from "@/lib/business/team";

// Saved emails (PQ-82). Everybody in them is invented.

const team: Member[] = [{ name: "Ana Silva", role: "service" }];
const bytes = (text: string) => new TextEncoder().encode(text);
const mail = (headers: string, body: string) => `From: Dana Kay <dana@example.org>\nDate: Mon, 3 Aug 2026 09:12:00 +0100\nSubject: Oven\n${headers}\n${body}`;
const textOf = (raw: string | Uint8Array) => readEml(typeof raw === "string" ? bytes(raw) : raw)?.text.split("\n\n").slice(1).join("\n\n").trim();

describe("a saved email", () => {
  it("is read in the usual encodings and character sets", () => {
    expect([
      textOf(mail("Content-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: quoted-printable\n", "It is caf=C3=A9 =\ntime.")),
      textOf(mail("Content-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: base64\n", Buffer.from("Größe falsch.").toString("base64"))),
      textOf(mail("Content-Type: text/plain; charset=iso-8859-1\nContent-Transfer-Encoding: quoted-printable\n", "Gr=F6=DFe.")),
      textOf(mail("", "Plain words.")),
      textOf(Uint8Array.from(Buffer.from(mail("Content-Type: text/plain; charset=windows-1252\nContent-Transfer-Encoding: 8bit\n", "It cost £40."), "latin1"))),
    ]).toEqual(["It is café time.", "Größe falsch.", "Größe.", "Plain words.", "It cost £40."]);
  });

  it("takes the plain text of a mail in parts, and names what is attached", () => {
    const raw = mail('Content-Type: multipart/mixed; boundary="outer"\n', '--outer\nContent-Type: multipart/alternative; boundary=inner\n\n--inner\nContent-Type: text/plain\n\nThe door stuck.\n--inner\nContent-Type: text/html\n\n<p>The door stuck.</p>\n--inner--\n--outer\nContent-Type: image/jpeg\nContent-Disposition: attachment; filename="door.jpg"\nContent-Transfer-Encoding: base64\n\n/9j/4AAQ\n--outer--\n');
    expect([textOf(raw), readEml(bytes(raw))!.attached]).toEqual(["The door stuck.", ["door.jpg"]]);
  });

  it("leaves out the older mails a reply quotes", () => {
    const quoted = ["On Mon, 3 Aug 2026, Ana Silva <a@example.org> wrote:\n> We will come.", "Am 03.08.2026 schrieb Ana Silva:\nWir kommen.", "-----Original Message-----\nFrom: Ana", "________________________________\nVon: Ana", "From: Ana Silva\nSent: Monday\nTo: Dana", "> We will come."];
    expect(quoted.map((tail) => textOf(mail("", `Still waiting.\n\n${tail}\n`)))).toEqual(quoted.map(() => "Still waiting."));
  });

  it("is not read without a sender, a date or plain text", () => {
    expect([
      readEml(bytes("Subject: Oven\nDate: Mon, 3 Aug 2026 09:12:00 +0100\n\nCold.")),
      readEml(bytes("From: Dana <d@example.org>\nSubject: Oven\n\nCold.")),
      readEml(bytes(mail("Content-Type: text/html\n", "<p>Cold.</p>"))),
      readEml(bytes(mail("", "> only a quote"))),
    ]).toEqual([null, null, null, null]);
  });

  it("is a conversation of its own: the sender is the customer, and nothing needs choosing", async () => {
    const { entries } = await addFiles([], [new File([mail("Content-Type: text/plain\n", "The oven is cold.\n\nPlease ring me.")], "Oven.eml")], team);
    expect([needsOf(entries[0]), entries[0].draft!.customer, entries[0].draft!.date]).toEqual([null, "Dana Kay", "2026-08-03"]);
  });

  it("reads the six saved mails of the walks", () => {
    const found = ["hotel", "property-manager"].flatMap((who) => readdirSync(`fixtures/night/${who}/conversations`).filter((name) => name.endsWith(".eml")).map((name) => readEml(readFileSync(`fixtures/night/${who}/conversations/${name}`))));
    expect(found.map((one) => one !== null && one.text.length > 80)).toEqual(Array(6).fill(true));
  });
});
