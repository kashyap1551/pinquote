"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { COPY_FILE, copyText, MAX_COPY_BYTES, openCopy } from "../../live/copy";
import { NO_NOTES, notesStore, parseNotes, type Notes } from "../../live/notes";
import { modelOf, studyOf, teamIn, type Work } from "../../live/business";
import { saveFile } from "../saveFile";
import { WORK_KEY } from "../../live/workStore";
import { COPY, REPORT, WORK } from "../wording";

// The report as one file, to take to another device (PQ-73). Made and read in the browser: no server sees it.

/** `empty`: there is nothing here yet to save or to replace. */
export function Copy({ work, empty, disabled = false, replace, saidOpen }: { work: Work; empty: boolean; disabled?: boolean; replace: (work: Work, notes: Notes) => boolean; saidOpen: number | null }) {
  const [problem, setProblem] = useState("");
  // PQ-85: a copy that holds the owner's own points says so before it is saved.
  const yours = useMemo(() => !empty && teamIn(work).some((member) => member.owner) && modelOf(studyOf(work)).yours.size > 0, [work, empty]);

  async function open(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setProblem("");
    const text = file.size > MAX_COPY_BYTES ? null : await file.text().catch(() => undefined);
    // So that the same file can be chosen again.
    input.value = "";
    const opened = text === null ? "too_big" : text === undefined ? "unread" : openCopy(text);
    if (typeof opened === "string") return setProblem(COPY.wrong[opened]);
    const go = () => {
      if (!empty && !window.confirm(COPY.confirm)) return;
      if (!replace(opened.work, opened.notes)) setProblem(COPY.wrong.no_room);
    };
    // Another tab may be reading: what it has paid for is not replaced under it.
    if (!navigator.locks) return go();
    await navigator.locks.request(WORK_KEY, { ifAvailable: true }, (lock) => (lock ? go() : setProblem(WORK.otherTab)));
  }

  function save() {
    const notes = parseNotes(notesStore.own.read());
    setProblem(notes ? "" : COPY.marksMissing);
    saveFile(COPY_FILE, "application/json", copyText(work, notes ?? NO_NOTES));
  }

  return (
    <section aria-labelledby="copy" className="k-card space-y-3 print:hidden">
      <h2 id="copy" className="k-h">
        {COPY.title}
      </h2>
      <p>{COPY.about}</p>
      <p id="copy-warning" className="font-medium">
        {COPY.warning}
        {yours && <span data-your-mistakes className="block">{REPORT.yourMistakes}</span>}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        {!empty && (
          <button type="button" className="k-btn2" disabled={disabled} aria-describedby="copy-warning" onClick={save}>
            {COPY.save}
          </button>
        )}
        <label className="block min-w-0 font-medium">
          {COPY.open}
          <input type="file" accept=".json,application/json" className="k-input" disabled={disabled} onChange={open} />
        </label>
      </div>
      {problem && (
        <p role="alert" className="k-problem">
          {problem}
        </p>
      )}
      <p role="status" data-opened>
        {!problem && saidOpen !== null && COPY.opened(saidOpen)}
      </p>
    </section>
  );
}
