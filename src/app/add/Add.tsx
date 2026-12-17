"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { z } from "zod";
import { deleteFeedback, deleteMarks } from "../../feedback/store";
import { deleteRevenue, resetTyped } from "../../revenue/store";
import { transcriptText, type Marked } from "../../lib/audio/units";
import { callsAsDrafts, liveModel, parseSession, prepareCall, previewPieces, requestBody, resultSchema, type LiveCall, type Prepared, type Session } from "../../live/model";
import { deleteSession, readSession, saveSession, subscribeSession } from "../../live/store";
import { CODE_HEADER, LIVE_PATH, MAX_CALLS } from "../../lib/live/limits";
import { MAX_CHARACTERS } from "../../lib/transcript/gate";
import { CodeHelp, CodeNote } from "../Chrome";
import { AskLive } from "../demo/Ask";
import { goTo, leave, useAddress } from "../demo/address";
import { Demo } from "../demo/Demo";
import { Shell } from "../Shell";
import { HOME, LIVE, RECORDING, SAMPLE } from "../wording";
import { consent } from "../zdrWords";
import sample from "../../demo/sample.json";
import { SpeakerCheck, Upload } from "./Recording";

// Live mode's page: add calls, see what would be sent, agree, send; then the results, in the demo's own components.

export function Add() {
  const saved = useSyncExternalStore(subscribeSession, readSession, () => null);
  const session = useMemo(() => (saved === null ? null : parseSession(saved)), [saved]);
  // The access code is held while the page is open, for the run and then for questions, and is never saved.
  const [code, setCode] = useState("");
  /** Set by a run on this visit; results read back from an earlier one have none. */
  const [done, setDone] = useState<{ kept: boolean } | null>(null);
  // ?add=1 opens the form over kept results with their calls and one more; ?add=new opens it empty (PQ-56).
  const mode = useAddress().get("add");
  const adding = mode === "1" || mode === "new";
  const fresh = mode === "new";

  function deleteEverything() {
    if (!window.confirm(LIVE.confirmDelete)) return;
    // Each is tried, whatever the ones before it say.
    // The access code was never saved; it is dropped from the page too.
    setCode("");
    // Where the results stood in the address goes too: the next run starts at its top.
    window.history.replaceState(null, "", window.location.pathname);
    const gone = [deleteSession(), deleteFeedback(), deleteRevenue()];
    if (gone.includes(false)) window.alert(LIVE.notDeleted);
  }

  const deleteButton = (
    <button type="button" className="k-btn2" onClick={deleteEverything}>
      {LIVE.deleteAll}
    </button>
  );

  const startNew = (
    <button type="button" className="k-btn2" onClick={() => goTo(new URLSearchParams({ add: "new" }))}>
      {LIVE.startNew}
    </button>
  );

  // "Add calls" in the menu over kept results puts ?add=1 in the address: the form comes back with the kept calls and one more, and Back leaves it.
  if (session && !adding) return <Results session={session} done={done} deleteButton={deleteButton} startNew={startNew} code={code} setCode={setCode} />;
  return (
    <Shell title={LIVE.heading} here="add">
      {saved === null || session ? (
        <Form
          key={fresh ? "new" : session ? "more" : "first"}
          code={code}
          setCode={setCode}
          initial={session && !fresh ? callsAsDrafts(session.calls) : undefined}
          back={session ? () => leave("add") : undefined}
          onDone={(next) => {
            const kept = saveSession(next);
            // The new results take the place of the old, and the old results' marks and revenue table go with them: their finding ids would
            // point at other findings. This runs only now, after the run succeeded. shortcut: a removal the browser refuses is not reported; say so when it matters.
            if (fresh && kept) {
              deleteMarks("live");
              resetTyped("live");
            }
            setDone({ kept });
            if (adding) leave("add");
          }}
        />
      ) : (
        <div className="k-card space-y-3">
          <p role="alert">{LIVE.broken}</p>
          {deleteButton}
        </div>
      )}
    </Shell>
  );
}

type Code = { code: string; setCode: (code: string) => void };

function Results({ session, done, deleteButton, startNew, code, setCode }: { session: Session; done: { kept: boolean } | null; deleteButton: React.ReactNode; startNew: React.ReactNode } & Code) {
  const model = useMemo(() => liveModel(session), [session]);
  // The results take the place of a long form: start at their top, with the keyboard and a screen reader on their heading.
  useEffect(() => {
    if (!done) return;
    window.scrollTo(0, 0);
    document.querySelector("h1")?.focus({ preventScroll: true });
  }, [done]);
  return (
    <Demo
      model={model}
      scope="live"
      access={{ code, setCode }}
      ask={model.findings.length > 0 ? (on) => <AskLive model={model} {...on} code={code} setCode={setCode} /> : undefined}
      extra={
        <>
          {done && !done.kept && (
            <p role="alert" className="mr-auto text-ink">
              {LIVE.notSaved}
            </p>
          )}
          {startNew}
          {deleteButton}
        </>
      }
    />
  );
}

type Draft = { key: number; name: string; plan: string; country: string; text: string; speaker: string };

const blank = (key: number): Draft => ({ key, name: "", plan: "", country: "", text: "", speaker: "" });

const refusalSchema = z.object({ message: z.string(), call: z.number().optional() });

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function Form({ onDone, code, setCode, initial, back }: { onDone: (session: Session) => void; initial?: Omit<Draft, "key">[]; back?: () => void } & Code) {
  const [drafts, setDrafts] = useState<Draft[]>(() => {
    if (!initial) return [blank(1)];
    // The calls already read, then an empty one to add, up to the most there can be.
    const kept = initial.map((draft, i) => ({ ...draft, key: i + 1 }));
    return initial.length < MAX_CALLS ? [...kept, blank(kept.length + 1)] : kept;
  });
  const [agreed, setAgreed] = useState(false);
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState("");
  const [fileNote, setFileNote] = useState("");
  /** A recording's sentences, while their speakers are being checked: the visitor's own, or the sample's. */
  const [recording, setRecording] = useState<{ units: Marked[]; sample?: boolean } | null>(null);
  const [recordingNote, setRecordingNote] = useState("");
  const noteRef = useRef<HTMLParagraphElement>(null);
  // "Use this transcript" is at the foot of a long list: without this the visitor is left far below the line that says where it went.
  useEffect(() => {
    if (!recording && recordingNote) noteRef.current?.focus();
  }, [recording, recordingNote]);

  const prepared = useMemo(() => drafts.map((draft) => (draft.text.trim() ? prepareCall(draft.text, draft.speaker) : null)), [drafts]);
  // shortcut: one call for each customer, since the ranking counts every call's customer once; join calls by name when someone has two.
  const taken = drafts.map((draft) => draft.name.trim() !== "" && drafts.some((other) => other !== draft && same(other.name, draft.name)));
  const ready = drafts.every((draft, i) => prepared[i]?.ok && draft.name.trim() && !taken[i]);
  /** What the greyed-out button is waiting for, so that a visitor is not left to guess. */
  // A call the gate refused is named with its real problem; "a name and a transcript" is said only when one is missing (PQ-56).
  const lacking = drafts.some((draft, i) => !prepared[i] || !draft.name.trim() || taken[i]);
  const refused = prepared.flatMap((call, i) => (call && !call.ok ? [call.reason === "too_few_turns" ? LIVE.tooShort(i + 1) : `${LIVE.call(i + 1)}: ${call.message}`] : []));
  const needs = [lacking && LIVE.needs.calls, !agreed && LIVE.needs.tick, !code && LIVE.needs.code].filter(Boolean);
  const stillNeeded = [needs.length > 0 ? `${LIVE.stillNeeded} ${needs.join(", ")}.` : "", ...refused].filter(Boolean).join(" ");

  /** Any change to the calls takes the agreement back: it was given for the lines as they stood. */
  function change(next: (now: Draft[]) => Draft[]) {
    setDrafts(next);
    setAgreed(false);
    setProblem("");
  }
  const set = (key: number, values: Partial<Draft>) => change((now) => now.map((draft) => (draft.key === key ? { ...draft, ...values } : draft)));
  const keyAfter = (list: readonly Draft[]) => Math.max(0, ...list.map((draft) => draft.key)) + 1;

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const files = [...(input.files ?? [])];
    // So that the same file can be chosen again.
    input.value = "";
    setFileNote("");
    let texts: string[];
    try {
      // No more of a file is read than the gate needs to refuse it.
      texts = await Promise.all(files.map((file) => file.slice(0, MAX_CHARACTERS * 4 + 1).text()));
    } catch {
      setFileNote(LIVE.unreadable);
      return;
    }
    const empty = drafts.filter((draft) => !draft.text).length;
    const leftOut = texts.length - empty - (MAX_CALLS - drafts.length);
    if (leftOut > 0) setFileNote(LIVE.leftOut(leftOut));
    change((now) => {
      const queue = [...texts];
      const filled = now.map((draft) => (!draft.text && queue.length > 0 ? { ...draft, text: queue.shift()! } : draft));
      const first = keyAfter(filled);
      return [...filled, ...queue.slice(0, MAX_CALLS - filled.length).map((text, i) => ({ ...blank(first + i), text }))];
    });
  }

  /** The checked transcript goes into the first empty call, as if it had been pasted; from there on nothing is different. */
  function takeTranscript({ units, sample }: { units: Marked[]; sample?: boolean }) {
    const empty = drafts.findIndex((draft) => !draft.text.trim());
    if (empty < 0 && drafts.length >= MAX_CALLS) {
      setRecordingNote(RECORDING.full);
      return;
    }
    const filled = { text: transcriptText(units, RECORDING.roles), speaker: RECORDING.roles.customer };
    change((now) => (empty < 0 ? [...now, { ...blank(keyAfter(now)), ...filled }] : now.map((draft, i) => (i === empty ? { ...draft, ...filled } : draft))));
    setRecording(null);
    const added = RECORDING.added((empty < 0 ? drafts.length : empty) + 1);
    setRecordingNote(sample ? `${added} ${SAMPLE.added}` : added);
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!ready || !agreed || !code || running) return;
    const calls: LiveCall[] = drafts.map((draft, i) => {
      const call = prepared[i] as Extract<Prepared, { ok: true }>;
      return { name: draft.name.trim(), plan: draft.plan.trim(), country: draft.country.trim(), lines: call.lines };
    });
    setRunning(true);
    setProblem("");
    try {
      const response = await fetch(LIVE_PATH, { method: "POST", headers: { "Content-Type": "application/json", [CODE_HEADER]: code }, body: requestBody(calls) });
      const body: unknown = await response.json();
      if (!response.ok) {
        const refusal = refusalSchema.parse(body);
        setProblem(refusal.call ? `${LIVE.call(refusal.call)}: ${refusal.message}` : refusal.message);
        return;
      }
      onDone({ calls, result: resultSchema.parse(body) });
    } catch {
      // No network, or an answer that is not ours. The calls stay in the form.
      setProblem(LIVE.unreachable);
    } finally {
      setRunning(false);
    }
  }

  const suggestions = (id: string, values: string[]) => (
    <datalist id={id}>
      {[...new Set(values.map((v) => v.trim()).filter(Boolean))].map((value) => (
        <option key={value} value={value} />
      ))}
    </datalist>
  );

  if (recording) {
    return (
      <SpeakerCheck
        units={recording.units}
        sample={recording.sample}
        change={(units) => setRecording({ ...recording, units })}
        use={() => takeTranscript(recording)}
        discard={() => {
          setRecording(null);
          setRecordingNote("");
        }}
        problem={recordingNote}
      />
    );
  }

  return (
    <form onSubmit={send} noValidate>
      {back && (
        <p>
          <button type="button" className="ds-link" onClick={back}>
            {LIVE.backToResults}
          </button>
        </p>
      )}
      <p className="text-ink-2">{LIVE.intro}</p>
      {/* Said before anything is typed: the access code is asked for last, and a visitor without one would have typed for nothing. */}
      <p className="mt-2 flex flex-wrap items-center gap-x-3 text-ink-2">
        <CodeNote />
        <Link href="/demo" prefetch={false} className="ds-link">
          {HOME.demo}
        </Link>
      </p>
      <fieldset disabled={running} className="mt-4 min-w-0 space-y-4">
        <Upload
          code={code}
          setCode={setCode}
          onDone={(units) => {
            setRecordingNote("");
            setRecording({ units });
          }}
        />
        {/* The whole path of a recording for a visitor with no access code: nothing is sent, and no AI is called (PQ-31). */}
        <button
          type="button"
          className="k-btn2"
          onClick={() => {
            setRecordingNote("");
            setRecording({ units: sample.units as Marked[], sample: true });
          }}
        >
          {SAMPLE.open}
        </button>
        <p role="status" ref={noteRef} tabIndex={-1} className="k-meta">
          {recordingNote}
        </p>
        {drafts.map((draft, i) => {
          const call = prepared[i];
          const id = (field: string) => `${field}-${draft.key}`;
          return (
            <div key={draft.key} data-call role="group" aria-labelledby={id("title")} className="k-card space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 id={id("title")} className="k-h">
                  {LIVE.call(i + 1)}
                </h2>
                {drafts.length > 1 && (
                  <button type="button" className="ds-link" onClick={() => change((now) => now.filter((d) => d.key !== draft.key))}>
                    {LIVE.remove(i + 1)}
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block font-medium">
                  {LIVE.name}
                  <input className="k-input" value={draft.name} maxLength={100} required aria-invalid={taken[i]} aria-describedby={taken[i] ? id("taken") : undefined} onChange={(e) => set(draft.key, { name: e.target.value })} />
                </label>
                <label className="block font-medium">
                  {LIVE.plan}
                  <input className="k-input" value={draft.plan} maxLength={40} list="plans" onChange={(e) => set(draft.key, { plan: e.target.value })} />
                </label>
                <label className="block font-medium">
                  {LIVE.country}
                  <input className="k-input" value={draft.country} maxLength={60} list="countries" onChange={(e) => set(draft.key, { country: e.target.value })} />
                </label>
              </div>
              {taken[i] && (
                <p id={id("taken")} className="k-problem">
                  {LIVE.nameTaken}
                </p>
              )}
              <div>
                <label htmlFor={id("text")} className="font-medium">
                  {LIVE.transcript}
                </label>
                <p id={id("hint")} className="k-meta">
                  {LIVE.transcriptHint}
                </p>
                <textarea
                  id={id("text")}
                  className="k-input font-mono text-[13px] leading-[20px]"
                  rows={7}
                  value={draft.text}
                  aria-describedby={id("hint")}
                  spellCheck={false}
                  onChange={(e) => set(draft.key, { text: e.target.value })}
                />
              </div>
              {call && !call.ok && (
                <p role="alert" className="k-problem">
                  {call.message}
                </p>
              )}
              {call?.ok && (
                <div>
                  <label className="block font-medium">
                    {LIVE.speaker}
                    <select className="k-input sm:w-auto!" value={call.speaker} onChange={(e) => set(draft.key, { speaker: e.target.value })}>
                      {call.speakers.map((speaker) => (
                        <option key={speaker}>{speaker}</option>
                      ))}
                    </select>
                  </label>
                  <p className="k-meta mt-1">{call.guessed ?? LIVE.speakerNote}</p>
                </div>
              )}
            </div>
          );
        })}
        {suggestions("plans", drafts.map((draft) => draft.plan))}
        {suggestions("countries", drafts.map((draft) => draft.country))}

        <div className="flex flex-wrap items-center gap-3">
          {drafts.length < MAX_CALLS && (
            <button type="button" className="k-btn2" onClick={() => change((now) => [...now, blank(keyAfter(now))])}>
              {LIVE.add}
            </button>
          )}
          {/* The input itself is hidden from sight but not from the keyboard; its label is the button. */}
          <label className="k-btn2 relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus-ring)">
            {LIVE.upload}
            <input type="file" accept=".txt,text/plain" multiple className="absolute inset-0 cursor-pointer opacity-0" onChange={upload} />
          </label>
          <p role="status" className="k-meta">
            {fileNote}
          </p>
        </div>

        {prepared.some((call) => call?.ok) && (
          <section aria-labelledby="preview-title" className="k-card space-y-3">
            <h2 id="preview-title" className="k-h">
              {LIVE.preview}
            </h2>
            <p className="text-ink-2">{LIVE.previewNote}</p>
            {prepared.map(
              (call, i) =>
                call?.ok && (
                  <div key={drafts[i].key}>
                    <h3 id={`sent-${drafts[i].key}`} className="font-semibold">
                      {[LIVE.call(i + 1), drafts[i].name.trim()].filter(Boolean).join(": ")}
                    </h3>
                    <p className="k-meta">{LIVE.removed(call.emails, call.phones)}</p>
                    {/* It scrolls, so it takes the keyboard too. */}
                    <div data-sent role="region" aria-labelledby={`sent-${drafts[i].key}`} tabIndex={0} className="mt-2 max-h-72 overflow-auto rounded-lg bg-sunken px-4 py-3 font-mono text-[13px] leading-[21px] text-ink-2">
                      {call.lines.map((line) => (
                        <p key={line.id} className="wrap-anywhere">
                          {previewPieces(line, call.renamed).map((piece, j) =>
                            j % 2 ? (
                              <mark key={j} className="rounded bg-accent-soft px-1 font-semibold text-accent">
                                {piece}
                              </mark>
                            ) : (
                              piece
                            ),
                          )}
                        </p>
                      ))}
                    </div>
                  </div>
                ),
            )}
          </section>
        )}

        <div className="k-card space-y-3">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-(--accent)" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>{consent()}</span>
          </label>
          <p>
            {/* A new tab, so that what is typed here is not lost. */}
            <a href="/privacy" target="_blank" rel="noopener" className="ds-link">
              {LIVE.privacyLink}
            </a>
          </p>
          <label className="block font-medium">
            {LIVE.code}
            <input type="password" className="k-input sm:w-80!" value={code} autoComplete="off" aria-describedby="send-code-help" onChange={(e) => setCode(e.target.value)} />
          </label>
          <CodeHelp id="send-code-help" />
          <button type="submit" className="k-btn" disabled={!ready || !agreed || !code || running} aria-describedby={stillNeeded ? "send-needs" : undefined}>
            {LIVE.send}
          </button>
          {stillNeeded && !running && (
            <p id="send-needs" className="k-meta">
              {stillNeeded}
            </p>
          )}
        </div>
      </fieldset>
      <p role="status" className="mt-3 text-ink">
        {running ? LIVE.running : ""}
      </p>
      {problem && (
        <p role="alert" className="k-problem mt-2">
          {problem}
        </p>
      )}
    </form>
  );
}
