"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { WRONG, WRONG_QUOTE, type Wrong, type WrongReason } from "../../live/notes";
import { FEEDBACK, REPORT } from "../wording";

// "This is wrong", on a problem or a quote of the report (PQ-60).

export type Asked = { target: string; about: string; quote: boolean };

export function WrongForm({ asked, mark, keep, remove, close }: { asked: Asked | null; mark: Wrong | undefined; keep: (mark: Wrong) => void; remove: (target: string) => void; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (asked) dialog.current?.showModal();
  }, [asked]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    keep({ target: asked!.target, about: asked!.about, reason: fields.get("reason") as WrongReason, note: String(fields.get("note")).trim() });
    dialog.current?.close();
  }
  const title = asked?.quote ? REPORT.wrongQuote : REPORT.wrongProblem;

  return (
    <dialog ref={dialog} aria-labelledby="wrong-title" onClose={close} className="m-auto w-[min(32rem,calc(100%-1.5rem))] rounded-2xl border border-edge bg-raised p-0 text-ink shadow-(--shadow-lg) backdrop:bg-black/50">
      {asked && (
        <form key={asked.target} onSubmit={submit} className="space-y-4 p-5">
          <h2 id="wrong-title" className="k-h">
            {title}
          </h2>
          <p className="border-l-2 border-accent pl-3 text-ink-2">{asked.about}</p>
          <fieldset>
            <legend className="sr-only">{title}</legend>
            {(asked.quote ? WRONG_QUOTE : WRONG).map((reason) => (
              <label key={reason} className="flex min-h-10 items-center gap-2.5">
                <input type="radio" name="reason" value={reason} required defaultChecked={mark?.reason === reason} className="size-4 accent-(--accent)" />
                {REPORT.reasons[reason]}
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
                  remove(asked.target);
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
