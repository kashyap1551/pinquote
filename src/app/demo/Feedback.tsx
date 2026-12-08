"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { DemoFinding, DemoModel } from "../../demo/view";
import { deleteMarks, exportText, parseFeedback, readFeedback, REASONS, removeMark, saveMark, subscribeFeedback, type Reason, type Saved, type Scope } from "../../feedback/store";
import { saveFile } from "../saveFile";
import { FEEDBACK } from "../wording";

// "This is wrong": the marks of this page's findings, the dialog that makes one, and the card that counts, exports and deletes them.

export function useFeedback(model: DemoModel, scope: Scope) {
  const text = useSyncExternalStore(subscribeFeedback, readFeedback, () => null);
  const all = useMemo(() => parseFeedback(text), [text]);
  const marks = useMemo(() => (all ?? []).filter((mark) => mark.scope === scope), [all, scope]);
  const [open, setOpen] = useState<DemoFinding | null>(null);
  const [saved, setSaved] = useState<Saved>("saved");
  const of = (id: string) => marks.find((mark) => mark.finding === id);

  function keep(finding: DemoFinding, reason: Reason, note: string) {
    setSaved(
      saveMark({
        scope,
        finding: finding.id,
        reason,
        note,
        at: new Date().toISOString(),
        customer: model.customers.find((c) => c.id === finding.customerId)!.name,
        theme: model.themes.find((theme) => theme.findingIds.includes(finding.id))?.name ?? null,
        kind: finding.kind,
        severity: finding.severity,
        summary: finding.summary,
        quote: finding.quote,
        lines: finding.lines,
      }),
    );
  }

  /** The marks of this page's findings. A warning about marks that are gone goes with them. */
  function deleteAll(): boolean {
    const gone = deleteMarks(scope);
    if (gone) setSaved("saved");
    return gone;
  }

  return {
    deleteAll,
    marks,
    of,
    marked: new Set(marks.map((mark) => mark.finding)),
    unreadable: all === null || saved === "unreadable",
    onlyInMemory: saved === "memory",
    open,
    ask: setOpen,
    keep,
    remove: (finding: DemoFinding) => setSaved(removeMark(scope, finding.id)),
  };
}

export type Feedback = ReturnType<typeof useFeedback>;

export function WrongDialog({ feedback }: { feedback: Feedback }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { open: finding, ask } = feedback;
  const mark = finding && feedback.of(finding.id);

  useEffect(() => {
    if (finding) dialog.current?.showModal();
  }, [finding]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    feedback.keep(finding!, fields.get("reason") as Reason, String(fields.get("note")).trim());
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} aria-labelledby="wrong-title" onClose={() => ask(null)} className="m-auto w-[min(32rem,calc(100%-1.5rem))] rounded-2xl border border-edge bg-raised p-0 text-ink shadow-(--shadow-lg) backdrop:bg-black/50">
      {finding && (
        <form key={finding.id} onSubmit={submit} className="space-y-4 p-5">
          <h2 id="wrong-title" className="k-h">
            {FEEDBACK.title}
          </h2>
          <p className="border-l-2 border-accent pl-3 text-ink-2">“{finding.quote}”</p>
          <fieldset className="space-y-2">
            <legend className="sr-only">{FEEDBACK.title}</legend>
            {REASONS.map((reason) => (
              <label key={reason} className="flex items-center gap-2.5">
                <input type="radio" name="reason" value={reason} required defaultChecked={mark?.reason === reason} className="size-4 accent-(--accent)" />
                {FEEDBACK.reasons[reason]}
              </label>
            ))}
          </fieldset>
          <label className="block font-medium">
            {FEEDBACK.note}
            <textarea name="note" rows={3} maxLength={500} defaultValue={mark?.note} className="k-input" />
          </label>
          <p className="k-meta">{FEEDBACK.stays}</p>
          <div className="flex flex-wrap justify-end gap-3">
            {mark && (
              <button
                type="button"
                className="ds-link mr-auto"
                onClick={() => {
                  feedback.remove(finding);
                  dialog.current?.close();
                }}
              >
                {FEEDBACK.remove}
              </button>
            )}
            <button type="button" className="k-btn2" onClick={() => dialog.current?.close()}>
              {FEEDBACK.cancel}
            </button>
            <button type="submit" className="k-btn">
              {FEEDBACK.save}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

export function FeedbackCard({ feedback }: { feedback: Feedback }) {
  const { marks, unreadable, onlyInMemory } = feedback;
  return (
    <section aria-labelledby="feedback" className="k-card mt-2 space-y-3">
      <h2 id="feedback" className="k-h">
        {FEEDBACK.heading}
      </h2>
      <p role="status" data-kept className="text-ink-2">
        {FEEDBACK.kept(marks.length)}
      </p>
      {onlyInMemory && (
        <p role="alert" className="k-problem">
          {FEEDBACK.notSaved}
        </p>
      )}
      {unreadable && (
        <p role="alert" className="k-problem">
          {FEEDBACK.unreadable}
        </p>
      )}
      {(marks.length > 0 || unreadable) && (
        <div className="flex flex-wrap gap-3">
          {marks.length > 0 && (
            <button type="button" className="k-btn2" onClick={() => saveFile(FEEDBACK.file, "application/json", exportText(marks, new Date().toISOString()))}>
              {FEEDBACK.export}
            </button>
          )}
          <button
            type="button"
            className="k-btn2"
            onClick={() => {
              if (window.confirm(FEEDBACK.confirmDelete) && !feedback.deleteAll()) window.alert(FEEDBACK.notDeleted);
            }}
          >
            {FEEDBACK.deleteAll}
          </button>
        </div>
      )}
    </section>
  );
}
