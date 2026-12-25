"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { Marked, Unit } from "../../lib/audio/units";
import { AUDIO_EXTENSIONS } from "../../lib/live/limits";
import type { Role } from "../../lib/transcript/parse";
import { decodeRecording, fileProblem, RecordingProblem, swapRoles, transcribeRecording } from "../../live/recording";
import { CodeHelp } from "../Chrome";
import { LIVE, RECORDING, SAMPLE } from "../wording";

// The two screens of a recording (PQ-29): the upload, and "Check the speakers". The file is never saved: once it is transcribed, the
// only thing left is its text, on this page. The sample (PQ-31) is the second screen over a recording and a transcript kept in the site.

type UploadProps = { code: string; setCode: (code: string) => void; onDone: (units: Marked[], fileName: string) => void; /** Told when the sending starts and ends. */ onBusy?: (busy: boolean) => void; /** Why no recording can be added now. */ full?: string };

export function Upload({ code, setCode, onDone, onBusy, full = "" }: UploadProps) {
  // The fields are made only while the panel is open: closed, the page has one access code field, its own.
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [progress, setProgress] = useState("");
  const [problem, setProblem] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const stop = useRef<AbortController | null>(null);
  /** The parts of the chosen file that are transcribed already. */
  const kept = useRef<Unit[][]>([]);
  // A page that is left behind, or emptied, sends no more.
  useEffect(() => () => stop.current?.abort(), []);

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0] ?? null;
    const wrong = chosen && fileProblem(chosen);
    setProblem(wrong ?? "");
    setFile(wrong ? null : chosen);
    kept.current = [];
    // The permission was given for the file as it was chosen.
    setAllowed(false);
  }

  async function send() {
    if (!file || !allowed || !code || progress || full) return;
    setProblem("");
    setProgress(RECORDING.reading);
    onBusy?.(true);
    const { signal } = (stop.current = new AbortController());
    try {
      const units = await transcribeRecording(await decodeRecording(file), { code, say: setProgress, signal, kept: kept.current });
      // The page lets go of the file.
      if (picker.current) picker.current.value = "";
      setFile(null);
      setAllowed(false);
      onDone(units, file.name);
    } catch (error) {
      setProblem(`${error instanceof RecordingProblem ? error.message : RECORDING.unreadable}${kept.current.length > 0 ? ` ${RECORDING.goesOn}` : ""}`);
    } finally {
      setProgress("");
      onBusy?.(false);
    }
  }

  return (
    <details
      className="k-card"
      onToggle={(e) => {
        setOpen(e.currentTarget.open);
        setFile(null);
        kept.current = [];
        setAllowed(false);
        setProblem("");
      }}
    >
      {/* At least 40 px to tap; the margin takes the padding back. */}
      <summary className="k-h -my-2 cursor-pointer py-2">{RECORDING.open}</summary>
      {(open || progress) && (
        <div className="mt-3 space-y-3">
          <p className="text-ink-2">{RECORDING.limits}</p>
          <p className="text-ink-2">{RECORDING.where}</p>
          <p className="text-ink-2">{RECORDING.unredacted}</p>
          <p>
            <a href="/privacy" target="_blank" rel="noopener" className="ds-link">
              {LIVE.privacyLink}
            </a>
          </p>
          <fieldset disabled={progress !== ""} className="min-w-0 space-y-3">
            <label className="block font-medium">
              {RECORDING.file}
              <input ref={picker} type="file" accept={AUDIO_EXTENSIONS.map((extension) => `.${extension}`).join(",")} className="k-input" onChange={choose} />
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-(--accent)" checked={allowed} onChange={(e) => setAllowed(e.target.checked)} />
              <span>{RECORDING.consent}</span>
            </label>
            <label className="block font-medium">
              {RECORDING.code}
              {/* Enter here sends the recording, not the calls below. */}
              <input
                type="password"
                className="k-input sm:w-80!"
                value={code}
                autoComplete="off"
                aria-describedby="recording-code-help"
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  void send();
                }}
              />
            </label>
            <CodeHelp id="recording-code-help" />
            <button type="button" className="k-btn2" disabled={!file || !allowed || !code || full !== ""} onClick={() => void send()}>
              {RECORDING.send}
            </button>
          </fieldset>
          {full && <p className="k-problem">{full}</p>}
          <p role="status">{progress}</p>
          {problem && (
            <p role="alert" className="k-problem">
              {problem}
            </p>
          )}
        </div>
      )}
    </details>
  );
}

export function SpeakerCheck({ units, change, use, discard, problem, sample, words = RECORDING, children }: { /** More buttons. */ children?: React.ReactNode; /** What the page calls the two sides, and why they matter there. */ words?: { check: string; roles: Record<Role, string> }; units: Marked[]; change: (units: Marked[]) => void; use: () => void; discard: () => void; problem: string; sample?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // This screen takes the place of the form: start at its top, with the keyboard and a screen reader on its heading.
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section aria-labelledby="speakers-title" className="space-y-4">
      <div className="k-card space-y-3">
        <h2 id="speakers-title" ref={heading} tabIndex={-1} className="k-h">
          {RECORDING.heading}
        </h2>
        {sample ? (
          <>
            <p className="font-semibold">{SAMPLE.label}</p>
            <p className="text-ink-2">{SAMPLE.earlier}</p>
            {/* It starts when the visitor asks for the sample; where a browser holds it back, the play button is there. Its words are the list below. */}
            <audio controls autoPlay src="/sample-recording.m4a" aria-label={SAMPLE.player} className="w-full" />
            <p className="text-ink-2">{SAMPLE.check}</p>
          </>
        ) : (
          <>
            <p className="text-ink-2">{words.check}</p>
            <p className="k-meta">{RECORDING.kept}</p>
          </>
        )}
        <button type="button" className="k-btn2" onClick={() => change(swapRoles(units))}>
          {RECORDING.swap}
        </button>
      </div>
      <ol className="k-card space-y-3">
        {units.map((unit, i) => (
          <li key={i} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
            <select
              aria-label={RECORDING.who(i + 1)}
              className="k-input mt-0! w-40! shrink-0"
              value={unit.role}
              onChange={(e) => change(units.map((other, j) => (j === i ? { ...other, role: e.target.value as Role } : other)))}
            >
              {Object.entries(words.roles).map(([role, name]) => (
                <option key={role} value={role}>
                  {name}
                </option>
              ))}
            </select>
            <p dir="auto" className={`wrap-anywhere ${unit.role === "customer" ? "font-medium" : "text-ink-2"}`}>{unit.text}</p>
          </li>
        ))}
      </ol>
      {problem && (
        <p role="alert" className="k-problem">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="k-btn" onClick={use}>
          {RECORDING.use}
        </button>
        <button type="button" className="k-btn2" onClick={discard}>
          {RECORDING.discard}
        </button>
        {children}
      </div>
    </section>
  );
}
