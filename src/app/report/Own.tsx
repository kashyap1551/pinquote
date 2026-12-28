"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import { MAX_FILES } from "../../lib/business/conversation";
import type { Totals } from "../../lib/transcript/desk";
import { MAX_DESCRIPTION, TRY_CONVERSATIONS } from "../../lib/business/limits";
import { alikeOf, businessFor, conversationsIn, isUsable, needsOf, NO_WORK, parseWork, studyOf, teamIn, ticketsOf, waitingOf, withOneOnly, withBusiness, withEntries, withLeft, type Entry, type Work, alsoOurs, asItIs, canReadAsIs, isFirm, isRead, newerOf, swapBack, swapTickets, type Swapped } from "../../live/business";
import { joinParts, lastGrowth, maybeAdded, notTheSame, partOf, place, readFiles, readRecording, recordingText, removeOne, settleDays, theSame, type Found } from "../../live/files";
import { notesStore, type Notes } from "../../live/notes";
import { minutesLeft, runWork, type Ended, type Progress } from "../../live/run";
import { changeWork, WORK_KEY, workStore } from "../../live/workStore";
import { teamOf } from "../../lib/business/team";
import { daysOf, ticketsLine } from "../../live/reportText";
import type { Marked } from "../../lib/audio/units";
import { SpeakerCheck, Upload } from "../add/Recording";
import { CodeHelp } from "../Chrome";
import { goTo, leave, useAddress } from "../demo/address";
import { saveFile } from "../saveFile";
import { Shell } from "../Shell";
import { LIVE, OUR_RECORDING, REPORT, WORK } from "../wording";
import { Copy } from "./Copy";
import { Exports } from "./Exports";
import { FileRow, leftOutWords } from "./Files";
import { Report } from "./Report";
import { Team } from "./Team";

// The visitor's own report (PQ-60): describe the business, add conversations, read the report. All of it is kept in this browser.

/** PQ-64: whether visitors may try it without a code, fixed when the site is built (next.config.ts). */
const FREE = process.env.PINQUOTE_FREE === "on";

/** A row the person takes out because it cannot be used. One that is there twice is not lost. shortcut: added again after a repair, it is still counted as left out. */
const unusable = (entry: Entry) => ![null, "twice", "same"].includes(needsOf(entry));

/** So many ready tickets stay in sight; more are folded (PQ-91). */
const MAX_IN_SIGHT = 12;

export function Own() {
  const text = useSyncExternalStore(workStore.subscribe, workStore.read, () => null);
  const work = useMemo(() => parseWork(text), [text]);
  const address = useAddress();
  // The code is held while the page is open, and never saved.
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState(true);
  // A new number makes the form anew: what runs in the old one stops with it.
  const [round, setRound] = useState(0);
  // The report was made while this page was open.
  const [made, setMade] = useState(false);
  // A recording is being transcribed or checked: a report finished in another tab does not take its place.
  const [holding, setHolding] = useState(false);
  // Deleted here or in another tab: what runs stops.
  const [had, setHad] = useState(text !== null);
  if (had !== (text !== null)) {
    setHad(text !== null);
    if (text === null) {
      setRound(round + 1);
      setHolding(false);
    }
  }
  const change = (next: (work: Work) => Work) => {
    const kept = changeWork(next);
    setSaved(kept);
    return kept;
  };

  // What was opened, as it is saved: after a change nothing more is said about it.
  const [copied, setCopied] = useState<string | null>(null);
  const opened = work && copied !== null && copied === text ? work.entries.filter((entry) => entry.draft).length : null;
  /** False: this browser would not keep it, and what was there is there again. */
  function replace(next: Work, notes: Notes): boolean {
    const stores = [workStore, notesStore.own];
    const before = stores.map((store) => store.read());
    const kept = [workStore.save(next), notesStore.own.save(notes)].every(Boolean);
    if (!kept && before[0] !== null) {
      stores.forEach((store, i) => (before[i] === null ? store.remove() : store.put(before[i])));
      return false;
    }
    setSaved(kept);
    setCopied(workStore.read());
    setMade(false);
    // The form begins anew with what is there now.
    setRound(round + 1);
    if (window.location.search) leave("edit", "view", "call", "lines", "quote");
    return true;
  }

  function deleteAll() {
    if (!window.confirm(WORK.confirmDelete)) return;
    const gone = [workStore.remove(), notesStore.own.remove()].every(Boolean);
    setSaved(true);
    setMade(false);
    setRound(round + 1);
    if (!gone) window.alert(WORK.notDeleted);
    else if (window.location.search) leave("edit", "view", "call", "lines");
  }
  const deleteButton = (
    <button type="button" className="k-btn2" onClick={deleteAll}>
      {WORK.deleteAll}
    </button>
  );
  const notSaved = !saved && (
    <p role="alert" className="k-problem">
      {WORK.notSaved}
    </p>
  );

  if (!work)
    return (
      <Shell title={WORK.heading} here="report">
        <div className="k-card space-y-3">
          <p role="alert">{WORK.broken}</p>
          {deleteButton}
        </div>
      </Shell>
    );
  // PQ-88. Who the owner is changes only what is counted openly: nothing is read again.
  const notOwner = () => change((now) => withBusiness(now, { people: now.people.map(({ name, role }) => ({ name, role })) }));
  if (work.groups && !address.has("edit") && !holding) return <Finished work={work} made={made} notOwner={notOwner} notSaved={notSaved} deleteButton={deleteButton} copy={<Copy work={work} empty={false} replace={replace} saidOpen={opened} />} />;
  return (
    <Shell title={WORK.heading} here="report">
      <Form key={round} hold={setHolding} done={() => setMade(true)} work={work} change={change} code={code} setCode={setCode} notSaved={notSaved} deleteButton={work === NO_WORK ? null : deleteButton} copy={(busy) => <Copy work={work} empty={work === NO_WORK} disabled={busy} replace={replace} saidOpen={opened} />} />
    </Shell>
  );
}

function Finished({ work, made, notOwner, notSaved, deleteButton, copy }: { work: Work; made: boolean; notOwner: () => void; notSaved: React.ReactNode; deleteButton: React.ReactNode; copy: React.ReactNode }) {
  const study = useMemo(() => studyOf(work), [work]);
  const flat = useAddress().get("view") === "print";
  return (
    <Shell title={REPORT.heading} here="report">
      {notSaved}
      <Report study={study} made={made} notOwner={notOwner} owner="own" heading={REPORT.heading} note={REPORT.ownNote(study.conversations.length)}>
        <button type="button" className="k-btn2" onClick={() => goTo(new URLSearchParams({ edit: "1" }))}>
          {WORK.change}
        </button>
        {deleteButton}
      </Report>
      {!flat && <div className="mt-5">{copy}</div>}
    </Shell>
  );
}

type FormProps = { work: Work; done: () => void; hold: (holding: boolean) => void; change: (next: (work: Work) => Work) => boolean; code: string; setCode: (code: string) => void; notSaved: React.ReactNode; deleteButton: React.ReactNode; copy: (busy: boolean) => React.ReactNode };

function Form({ work, done, hold, change, code, setCode, notSaved, deleteButton, copy }: FormProps) {
  const [agreed, setAgreed] = useState(false);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [note, setNote] = useState("");
  // What the help desk's files added last held, and what was not taken (PQ-86).
  const [desks, setDesks] = useState<{ file: string; totals: Totals }[]>([]);
  // PQ-92: the tickets that did not fit, held while the page is open and never saved, and the last swap.
  const [spare, setSpare] = useState<Entry[]>([]);
  const [swapped, setSwapped] = useState<Swapped | null>(null);
  const [adding, setAdding] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [ended, setEnded] = useState<Ended | null>(null);
  const [elsewhere, setElsewhere] = useState(false);
  const [heard, setHeard] = useState<{ units: Marked[]; name: string } | null>(null);
  const [recordingNote, setRecordingNote] = useState("");
  const [recordingProblem, setRecordingProblem] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const stop = useRef<AbortController | null>(null);
  // A page that is left behind sends no more.
  useEffect(() => () => stop.current?.abort(), []);
  // The words of a recording are paid for and not saved yet: the browser asks before the page goes.
  const unsaved = transcribing || heard !== null;
  useEffect(() => {
    hold(unsaved);
    if (!unsaved) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [unsaved, hold]);

  const team = useMemo(() => teamIn(work), [work]);
  // Somebody may still write the names into the description, as the page once asked for.
  const inText = useMemo(() => teamOf(work.description).length > 0, [work.description]);
  const usable = work.entries.filter(isUsable);
  const waiting = waitingOf(work);
  const tickets = useMemo(() => ticketsOf(work, work.entries.filter(isUsable)), [work]);
  const offer = useMemo(() => newerOf(work.entries, spare), [work.entries, spare]);
  // Once one of the newer ones is read, it was paid for: taking it back would throw that away.
  const back = swapped && swapped.come.every((entry) => work.entries.some((other) => other.key === entry.key) && !isRead(work, entry)) ? swapped : null;
  function swap() {
    setAgreed(false);
    if (offer) {
      setSwapped({ ...offer, was: work });
      change((now) => swapTickets(now, offer.gone, offer.come));
    } else if (back) {
      setSwapped(null);
      change((now) => swapBack(now, back));
    }
  }
  const open = work.entries.length - usable.length;
  const bad = work.entries.filter((entry) => entry.bad).length;
  // A hidden name can be longer than the name: what is sent must fit too.
  const over = Math.max(work.description.length, businessFor(work).length) - MAX_DESCRIPTION;
  const running = progress !== null;
  const noResult = usable.filter(({ draft }) => draft!.type === "sales" && !draft!.result).length;
  const alone = withOneOnly(usable.map(({ draft }) => ({ type: draft!.type, person: isFirm(draft!.person, work.description, team) ? "" : draft!.person, ours: draft!.ours.length })));
  const needs = [(!businessFor(work) || over > 0) && WORK.needs.description, usable.length === 0 && WORK.needs.files, transcribing && WORK.needs.recording, !agreed && WORK.needs.tick, !code && !FREE && WORK.needs.code, !code && FREE && waiting.length > TRY_CONVERSATIONS && WORK.freeMost].filter(Boolean);
  const short = work.entries.filter((entry) => canReadAsIs(entry, team)).length;
  const shown = onlyOpen ? work.entries.filter((entry) => !isUsable(entry)) : work.entries;
  // PQ-91: a help desk gives sixty rows that need nothing. They are folded into one line, so that reading stays within reach.
  const settled = shown.filter((entry) => entry.draft?.desk && needsOf(entry) === null && !entry.grown);
  const folded = settled.length > MAX_IN_SIGHT ? new Set(settled) : null;
  const fileRow = (entry: Entry) => (
    <FileRow
      key={entry.key}
      entry={entry}
      alike={alikeOf(work.entries, entry)}
      team={team}
      part={partOf(work.entries, entry)}
      grown={lastGrowth(work.entries, entry)}
      onlyNew={entry.key in work.read}
      asked={maybeAdded(work.entries, entry)}
      same={(yes) => {
        setAgreed(false);
        change((now) => withEntries(now, (list) => (yes ? theSame(list, entry.key, wasRead(now)) : notTheSame(list, entry.key))));
      }}
      join={() => {
        setAgreed(false);
        change((now) => withEntries(now, (list) => joinParts(list, entry.chat!)));
      }}
      settle={(order) => {
        setAgreed(false);
        change((now) => withEntries(now, (list) => settleDays(list, entry.key, order)));
      }}
      set={(next) => {
        setAgreed(false);
        change((now) => withEntries(now, (list) => alsoOurs(list, next, teamIn(now))));
      }}
      remove={() => change((now) => ({ ...withEntries(now, (list) => removeOne(list, entry.key)), unused: (now.unused ?? 0) + (unusable(entry) ? 1 : 0) }))}
    />
  );

  function describe(changed: Partial<Pick<Work, "description" | "people">>) {
    // Who the owner is is never sent (PQ-85): saying it does not take back the tick.
    const sent = ({ description, people }: Pick<Work, "description" | "people">) => JSON.stringify([description, people.map(({ name, role }) => [name, role])]);
    if (sent(work) !== sent({ ...work, ...changed })) setAgreed(false);
    // Those that wait are matched with the team like those in the list (PQ-92).
    if (spare.length > 0) setSpare(withBusiness({ ...work, entries: spare }, changed).entries);
    change((now) => withBusiness(now, changed));
  }

  async function add(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const files = [...(input.files ?? [])].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
    setAgreed(false);
    // Two choices at once would take the same places in the list.
    setAdding(true);
    const found = await readFiles(files, team).finally(() => setAdding(false));
    setDesks(found.flatMap(({ file, totals }) => (totals ? [{ file, totals }] : [])));
    put(found);
  }

  /** Only what counts now: after a change of the description the whole chat is read again, and in one piece. */
  const wasRead = (now: Work) => (key: string) => key in now.read;

  function put(found: Found[]) {
    let leftOut = 0;
    let spared: Entry[] = [];
    // Those of an export that was taken out of the list wait no longer.
    const kept = work.entries.some((entry) => entry.draft?.desk) ? spare : [];
    change((now) => {
      const placed = place(now.entries, found, wasRead(now));
      // Of the tickets that did not fit, the line that counts them speaks (PQ-94).
      leftOut = placed.leftOut - placed.gone.length;
      spared = placed.spare;
      return withLeft(now, withEntries(now, () => placed.entries), placed);
    });
    setNote(leftOut > 0 ? WORK.leftOut(leftOut, MAX_FILES) : "");
    setSpare([...kept, ...spared]);
    setSwapped(null);
  }

  async function start(without = false) {
    if (needs.length > 0 || running) return;
    const { signal } = (stop.current = new AbortController());
    setEnded(null);
    const go = () => runWork({ read: () => parseWork(workStore.read()) ?? NO_WORK, change, code, say: setProgress, signal }, without);
    // Two tabs would pay for every conversation twice. A browser without locks reads as it is.
    const result = navigator.locks ? await navigator.locks.request(WORK_KEY, { ifAvailable: true }, (lock) => (lock ? go() : null)) : await go();
    setElsewhere(result === null);
    setProgress(null);
    setEnded(result);
    // The form itself is gone by now. Left meanwhile for another page: that one is not touched.
    if (result?.kind === "report" && window.location.pathname === "/report") {
      done();
      if (window.location.search) leave("edit");
      window.scrollTo(0, 0);
    }
  }

  if (heard)
    return (
      <SpeakerCheck
        words={OUR_RECORDING}
        units={heard.units}
        change={(units) => {
          setRecordingProblem("");
          setHeard({ ...heard, units });
        }}
        use={async () => {
          const found = await readRecording(heard.units, heard.name, team);
          const added = place(work.entries, found, wasRead(work));
          const last = added.entries.at(-1)!;
          const needs = added.leftOut > 0 || work.entries.some((entry) => entry.key === last.key) ? null : needsOf(last);
          // The words are paid for: what can't be used stays here, where the sides can be corrected and the text saved.
          const wrong = added.leftOut > 0 ? OUR_RECORDING.fullNow : needs === "one_speaker" ? OUR_RECORDING.oneSide : needs && needs !== "customer" && needs !== "check" && needs !== "same" ? `${WORK.problems[needs]} ${OUR_RECORDING.saveFirst}` : "";
          setRecordingProblem(wrong);
          if (wrong) return;
          setAgreed(false);
          setHeard(null);
          setRecordingNote(OUR_RECORDING.added);
          put(found);
        }}
        discard={() => setHeard(null)}
        problem={recordingProblem}
      >
        <button type="button" className="k-btn2" onClick={() => saveFile(`${heard.name.replace(/\.\w+$/, "")}.txt`, "text/plain", recordingText(heard.units))}>
          {OUR_RECORDING.save}
        </button>
      </SpeakerCheck>
    );

  return (
    <div className="space-y-5">
      <p className="text-ink-2">{WORK.intro}</p>
      <p className="flex flex-wrap items-center gap-x-5">
        <Link href="/example" prefetch={false} className="ds-link">
          {WORK.example}
        </Link>
        <Link href="/example/shop" prefetch={false} className="ds-link">
          {REPORT.shopExample}
        </Link>
      </p>
      {work.groups && (
        <button type="button" className="k-btn2" onClick={() => leave("edit")}>
          {WORK.toReport}
        </button>
      )}
      {notSaved}
      <fieldset disabled={running} className="min-w-0 space-y-5">
        <section aria-labelledby="business" className="k-card space-y-3">
          <h2 id="business" className="k-h">
            {WORK.steps.business}
          </h2>
          <label className="block font-medium">
            {WORK.description}
            <textarea
              dir="auto"
              rows={9}
              className="k-input"
              aria-describedby={over > 0 ? "description-long" : "description-hint"}
              aria-invalid={over > 0}
              value={work.description}
              onChange={(e) => {
                describe({ description: e.target.value });
              }}
            />
          </label>
          <p id="description-hint" className="k-meta">
            {WORK.descriptionHint}
            <span className="mt-1 block">{WORK.descriptionExample}</span>
          </p>
          {over > 0 && <p id="description-long" className="k-problem">{WORK.descriptionLong(over)}</p>}
          <Team
            people={work.people}
            set={(people) => describe({ people })}
          />
          {(team.length === 0 ? work.description.trim() : inText) && <p data-team className="text-ink-2">{team.length > 0 ? WORK.team(team.map((member) => member.name).join(", ")) : WORK.noTeam}</p>}
        </section>

        <section aria-labelledby="files" className="space-y-3">
          <div className="k-card space-y-3">
            <h2 id="files" className="k-h">
              {WORK.steps.files}
            </h2>
            <Exports />
            {/* Emptied on the press, not after adding: else the box says that no file was chosen (PQ-94). */}
            <label className="block font-medium">
              {WORK.add(MAX_FILES)}
              <input type="file" multiple accept=".txt,.vtt,.srt,.eml,.md,.csv,.tsv,.json,.jsonl,.ndjson,.zip,text/plain,text/csv,application/json,application/zip" className="k-input" aria-describedby="files-hint" disabled={adding} onClick={(e) => (e.currentTarget.value = "")} onChange={add} />
            </label>
            <p id="files-hint" className="k-meta">
              {WORK.addHint}
            </p>
            {note && (
              <p role="alert" className="k-problem">
                {note}
              </p>
            )}
            <div role="status" data-desk className="space-y-2">
              {desks.map(({ file, totals }) => (
                <div key={file}>
                  <p className="break-words">{WORK.deskRead(file, totals.tickets, totals.messages)}</p>
                  {leftOutWords(totals.left) && <p>{leftOutWords(totals.left)}</p>}
                  {totals.left.notes > 0 && <p className="k-meta">{WORK.deskNever}</p>}
                  {totals.unmarked && <p className="k-meta">{WORK.deskUnmarked}</p>}
                  {totals.perTicket && <p className="k-meta">{WORK.deskPerTicket}</p>}
                  {totals.unnamed && <p className="k-meta">{WORK.deskUnnamed}</p>}
                </div>
              ))}
            </div>
            {work.entries.length > 0 && (
              <p role="status" data-count className="font-medium">
                {WORK.count(usable.length, work.entries.length)}
              </p>
            )}
            {tickets && <p data-tickets className="font-medium">{ticketsLine(tickets)}</p>}
            {/* PQ-92. One button that changes its word, so that the keyboard stays on it. */}
            <div role="status" data-newer>
              {(offer || back) && (
                <div className="space-y-2">
                  <p className="font-medium">{offer ? WORK.newerAsk : WORK.swapped(back!.come.length)}</p>
                  {offer && (
                    <>
                      <p>{WORK.newerGo(offer.gone.length, daysOf(offer.gone))}</p>
                      <p>{WORK.newerCome(offer.come.length, daysOf(offer.come))}</p>
                    </>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <button type="button" className="k-btn2" onClick={swap}>
                      {offer ? WORK.newerYes : WORK.swapBack}
                    </button>
                    {offer && (
                      <button type="button" className="ds-link" onClick={() => setSpare([])}>
                        {WORK.newerNo}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
            {noResult > 0 && <p data-no-result>{WORK.noResult(noResult)}</p>}
            {alone.map((type) => (
              <p key={type} data-alone>
                {REPORT.withOne[type]}
              </p>
            ))}
            <div className="flex flex-wrap items-center gap-3">
              {(open > 0 || onlyOpen) && (
                <button type="button" className="ds-chip" aria-pressed={onlyOpen} onClick={() => setOnlyOpen(!onlyOpen)}>
                  {WORK.onlyOpen}
                </button>
              )}
              {short > 1 && (
                <button
                  type="button"
                  className="k-btn2"
                  onClick={() => {
                    setAgreed(false);
                    change((now) => withEntries(now, (list) => list.map((entry) => (canReadAsIs(entry, teamIn(now)) ? asItIs(entry) : entry))));
                  }}
                >
                  {WORK.allAsTheyAre(short)}
                </button>
              )}
              {bad > 1 && (
                <button type="button" className="ds-link" onClick={() => change((now) => ({ ...withEntries(now, (list) => list.filter((entry) => !entry.bad)), unused: (now.unused ?? 0) + now.entries.filter((entry) => entry.bad && unusable(entry)).length }))}>
                  {WORK.removeBad}
                </button>
              )}
            </div>
          </div>
          <Upload
            code={code}
            setCode={setCode}
            onBusy={setTranscribing}
            full={work.entries.length >= MAX_FILES ? OUR_RECORDING.full : ""}
            onDone={(units, name) => {
              setRecordingNote("");
              setRecordingProblem("");
              setHeard({ units, name });
            }}
          />
          <p role="status">{recordingNote}</p>
          <ul className="space-y-3">
            {(folded ? shown.filter((entry) => !folded.has(entry)) : shown).map((entry) => fileRow(entry))}
          </ul>
          {folded && (
            <details data-ready>
              <summary className="ds-link">{WORK.readyTickets(folded.size)}</summary>
              <ul className="mt-3 space-y-3">{settled.map((entry) => fileRow(entry))}</ul>
            </details>
          )}
        </section>

        <section aria-labelledby="read" className="k-card space-y-3">
          <h2 id="read" className="k-h">
            {WORK.steps.read}
          </h2>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-(--accent)" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>{WORK.consent}</span>
          </label>
          <p className="k-meta">{WORK.consentNote}</p>
          <p className="k-meta">{WORK.consentRest}</p>
          <p>
            <a href="/report/privacy" target="_blank" rel="noopener" className="ds-link">
              {LIVE.privacyLink}
            </a>
          </p>
          <label className="block font-medium">
            {LIVE.code}
            <input type="password" autoComplete="off" className="k-input" aria-describedby="code-help" value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          {FREE && <p>{WORK.free}</p>}
          <CodeHelp id="code-help" />
          {needs.length > 0 && !running && (
            <p id="needs" className="k-meta">
              {WORK.stillNeeded} {needs.join(", ")}.
            </p>
          )}
          {open > 0 && usable.length > 0 && <p className="k-meta">{WORK.skips(open)}</p>}
          {/* PQ-87: said where the button is, so that nobody takes the part for the whole. */}
          {(work.leftOut ?? 0) > 0 && <p data-left-count className="font-medium">{WORK.leftAtButton(work.leftOut!)}</p>}
          {/* PQ-90: before anything costs money, which tickets will be read. */}
          {tickets && <p data-tickets className="font-medium">{ticketsLine(tickets)}</p>}
          {!running && (
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="k-btn" disabled={needs.length > 0} aria-describedby={needs.length > 0 ? "needs" : undefined} onClick={() => start()}>
                {waiting.length === 0 ? WORK.finish : Object.keys(work.read).length > 0 ? WORK.goOn(conversationsIn(waiting)) : WORK.start(conversationsIn(waiting))}
              </button>
              {waiting.length > 0 && <span className="k-meta">{WORK.about(minutesLeft(waiting.length, 0) + 1)}</span>}
            </div>
          )}
        </section>
      </fieldset>

      {/* Always there, so that a screen reader hears what changes in it. */}
      <div role="status" data-progress>
        {progress && (
          <div className="k-card space-y-3">
            <p className="font-medium">{progress.grouping ? WORK.grouping : WORK.progress(progress.done, progress.all)}</p>
            {!progress.grouping && (
              <>
                <progress className="w-full accent-(--accent)" aria-label={WORK.progress(progress.done, progress.all)} max={progress.all} value={progress.done} />
                <p className="k-meta">{progress.all - progress.done > 0 && minutesLeft(progress.all - progress.done, progress.seconds) > 1 ? WORK.left(minutesLeft(progress.all - progress.done, progress.seconds)) : WORK.leftLess}</p>
              </>
            )}
          </div>
        )}
        {elsewhere && <p className="k-problem">{WORK.otherTab}</p>}
        {ended && ended.kind !== "report" && ended.kind !== "failed" && <p className="k-problem">{ended.kind === "stopped" ? ended.message : ended.kind === "unreachable" ? WORK.unreachable : ended.kind === "changed" ? WORK.changed : WORK.stopped}</p>}
      </div>
      {/* The last request is one, and paid once it is sent: there is nothing to stop. */}
      {progress && !progress.grouping && (
        <button type="button" className="k-btn2" onClick={() => stop.current?.abort()}>
          {WORK.stop}
        </button>
      )}
      {!running && work.failed.length > 0 && (
        <div className="k-card space-y-3">
          <p role="alert">
            {WORK.failed(work.failed.length)} {WORK.failedNext}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="k-btn2" disabled={needs.length > 0} onClick={() => start()}>
              {WORK.retry}
            </button>
            {Object.keys(work.read).length > 0 && (
              <button type="button" className="k-btn2" disabled={needs.length > 0} onClick={() => start(true)}>
                {WORK.without}
              </button>
            )}
          </div>
        </div>
      )}
      {copy(running || adding || unsaved)}
      {deleteButton}
    </div>
  );
}
