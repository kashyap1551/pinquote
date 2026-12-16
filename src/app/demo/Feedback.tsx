"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { DemoFinding, DemoModel } from "../../demo/view";
import { quoteParts } from "../../lib/evidence/verify";
import { deleteMarks, exportText, parseFeedback, readFeedback, REASONS, removeMark, saveMark, subscribeFeedback, type Reason, type Saved, type Scope } from "../../feedback/store";
import { QuoteText } from "../QuoteText";
import { saveFile } from "../saveFile";
import { FEEDBACK } from "../wording";

// "This is wrong": the marks of this page's findings, the dialog that makes one, and the card that counts, exports and deletes them.

/** What the dialog is marking: a finding, or a claim of a draft spec. */
type Marking = { finding: DemoFinding; claim?: string };

export function useFeedback(model: DemoModel, scope: Scope) {
  const text = useSyncExternalStore(subscribeFeedback, readFeedback, () => null);
  const all = useMemo(() => parseFeedback(text), [text]);
  const marks = useMemo(() => (all ?? []).filter((mark) => mark.scope === scope), [all, scope]);
  const [open, setOpen] = useState<Marking | null>(null);
  const [saved, setSaved] = useState<Saved>("saved");
  const onFindings = marks.filter((mark) => mark.claim === undefined);
  const of = (id: string) => onFindings.find((mark) => mark.finding === id);
  const ofClaim = (claim: string) => marks.find((mark) => mark.claim === claim);

  function keep({ finding, claim }: Marking, reason: Reason | "claim", note: string) {
    setSaved(
      saveMark({
        scope,
        finding: finding.id,
        ...(claim === undefined ? {} : { claim }),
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
    ofClaim,
    marked: new Set(onFindings.map((mark) => mark.finding)),
    unreadable: all === null || saved === "unreadable",
    onlyInMemory: saved === "memory",
    open,
    ask: (finding: DemoFinding) => setOpen({ finding }),
    /** A claim of a draft spec; `finding` is the first one it cites. */
    askClaim: (finding: DemoFinding, claim: string) => setOpen({ finding, claim }),
    close: () => setOpen(null),
    keep,
    remove: ({ finding, claim }: Marking) => setSaved(removeMark(scope, finding.id, claim)),
  };
}

export type Feedback = ReturnType<typeof useFeedback>;

export function WrongDialog({ feedback, model }: { feedback: Feedback; model: DemoModel }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { open, close } = feedback;
  const claim = open?.claim;
  const mark = open && (claim === undefined ? feedback.of(open.finding.id) : feedback.ofClaim(claim));
  const title = claim === undefined ? FEEDBACK.title : FEEDBACK.claimTitle;

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    feedback.keep(open!, claim === undefined ? (fields.get("reason") as Reason) : "claim", String(fields.get("note")).trim());
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} aria-labelledby="wrong-title" onClose={close} className="m-auto w-[min(32rem,calc(100%-1.5rem))] rounded-2xl border border-edge bg-raised p-0 text-ink shadow-(--shadow-lg) backdrop:bg-black/50">
      {open && (
        <form key={claim ?? open.finding.id} onSubmit={submit} className="space-y-4 p-5">
          <h2 id="wrong-title" className="k-h">
            {title}
          </h2>
          <div className="border-l-2 border-accent pl-3 text-ink-2">
            {claim === undefined ? <QuoteText parts={quoteParts(model.calls[open.finding.customerId], open.finding)} className="text-ink-2" /> : <p>{claim}</p>}
          </div>
          {claim === undefined && (
            <fieldset className="space-y-2">
              <legend className="sr-only">{title}</legend>
              {REASONS.map((reason) => (
                <label key={reason} className="flex items-center gap-2.5">
                  <input type="radio" name="reason" value={reason} required defaultChecked={mark?.reason === reason} className="size-4 accent-(--accent)" />
                  {FEEDBACK.reasons[reason]}
                </label>
              ))}
            </fieldset>
          )}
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
                  feedback.remove(open);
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
  const claims = marks.filter((mark) => mark.claim !== undefined).length;
  return (
    <section aria-labelledby="feedback" className="k-card mt-2 space-y-3">
      <h2 id="feedback" className="k-h">
        {FEEDBACK.heading}
      </h2>
      <p role="status" data-kept className="text-ink-2">
        {FEEDBACK.kept(marks.length - claims)}
      </p>
      {claims > 0 && <p className="text-ink-2">{FEEDBACK.claimsKept(claims)}</p>}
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
