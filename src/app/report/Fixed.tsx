"use client";

import { useRef, useState, type FormEvent } from "react";
import { followUp, markFor, type FixMark } from "../../lib/business/followup";
import type { Problem } from "../../lib/business/report";
import type { Model } from "../../live/business";
import { FOLLOWUP } from "../wording";

// "We fixed this" (PQ-62): a date, and then whether customers still raise the problem. Only a problem that was marked says anything of it.

type FixedProps = { model: Model; problem: Problem; mark: FixMark | null; flat: boolean; keep: (mark: FixMark | null, old: FixMark | null) => void };

export function Fixed(props: FixedProps) {
  const { flat, mark } = props;
  const place = useRef<HTMLDivElement>(null);
  if (flat && !mark) return null;
  // The pressed button is gone after each step: the keyboard stays at this place.
  return (
    <div ref={place} tabIndex={-1} className="mt-4 outline-none">
      <Steps {...props} stay={() => place.current?.focus({ preventScroll: true })} />
    </div>
  );
}

function Steps({ model, problem, mark, flat, keep, stay }: FixedProps & { stay: () => void }) {
  const [asking, setAsking] = useState(false);
  if (mark) {
    const { before, after, undated, state } = followUp(problem, model.study.conversations, mark.date);
    return (
      <div data-fixed={state} className="rounded-lg bg-sunken p-3">
        <p className="font-semibold text-ink">{FOLLOWUP.states[state]}</p>
        <p>{FOLLOWUP.fixedOn(mark.date)}</p>
        <p className="k-meta">
          {FOLLOWUP.before(before.customers, before.conversations)} {FOLLOWUP.after(after.customers, after.conversations)} {undated > 0 && FOLLOWUP.undated(undated)}
        </p>
        {!flat && (
          <button
            type="button"
            className="ds-link"
            onClick={() => {
              keep(null, mark);
              stay();
            }}
          >
            {FOLLOWUP.remove}
          </button>
        )}
      </div>
    );
  }
  if (!asking)
    return (
      <button type="button" className="k-btn2" aria-label={FOLLOWUP.about(problem.title)} onClick={() => setAsking(true)}>
        {FOLLOWUP.button}
      </button>
    );
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    keep(markFor(problem, String(new FormData(event.currentTarget).get("date"))), null);
    setAsking(false);
    stay();
  }
  return (
    <form onSubmit={save} className="flex flex-wrap items-end gap-3">
      <label className="font-medium">
        {FOLLOWUP.date}
        <input type="date" name="date" required autoFocus min="1990-01-01" max="2099-12-31" className="k-input" />
      </label>
      <button type="submit" className="k-btn">
        {FOLLOWUP.save}
      </button>
      <button
        type="button"
        className="k-btn2"
        onClick={() => {
          setAsking(false);
          stay();
        }}
      >
        {FOLLOWUP.cancel}
      </button>
    </form>
  );
}
