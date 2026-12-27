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

  it("names the sender as the customer, whatever the file is called", async () => {
    const names = ["Reçu parking.eml", "Lift still out - Ashdown House.eml", "Re_ Your test on Friday.eml", "AW_ Rückzahlung.eml", "Photo of the car.eml"];
    const { entries } = await addFiles([], names.map((name, i) => new File([mail("MIME-Version: 1.0\n", `The car park was full, ${i}.`)], name)), team);
    expect(entries.map((entry) => entry.draft!.customer)).toEqual(names.map(() => "Dana Kay"));
  });

  it("knows the business's own reply: it holds no customer's words", async () => {
    const one = (from: string, to: string, name: string, extra = "") => new File([`${extra}MIME-Version: 1.0\nFrom: ${from}\nTo: ${to}\nDate: Mon, 3 Aug 2026 09:12:00 +0100\nSubject: Oven\n\nWords from ${name}.`], `${name}.eml`);
    const shop = "Kettle & Oak <hello@kettle.example.com>";
    const read = async (files: File[]) => (await addFiles([], files, team)).entries.map((entry) => entry.bad);
    expect(await read([one("Dana <dana@example.org>", "hello@kettle.example.com", "a"), one("Mo <mo@example.org>", "hello@kettle.example.com", "b"), one("Front desk <hello@kettle.example.com>", "dana@example.org", "c")])).toEqual([null, null, "sent"]);
    expect(await read([one("Dana <dana@example.org>", "info@kettle.example.com", "a", "Delivered-To: info@kettle.example.com\n"), one("Info <info@kettle.example.com>", "dana@example.org", "b")])).toEqual([null, "sent"]);
    expect(await read([one(shop, "dana@example.org", "a"), one("Ana Silva <ana@kettle.example.com>", "mo@example.org", "b")])).toEqual(["sent", "sent"]);
  });
});
