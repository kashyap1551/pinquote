"use client";

import { useState, type FormEvent } from "react";
import { followUp, markFor, type FixMark } from "../../lib/business/followup";
import type { Problem } from "../../lib/business/report";
import type { Model } from "../../live/business";
import { FOLLOWUP } from "../wording";

// "We fixed this" (PQ-62): a date, and then whether customers still raise the problem. Only a problem that was marked says anything of it.

export function Fixed({ model, problem, mark, flat, keep }: { model: Model; problem: Problem; mark: FixMark | null; flat: boolean; keep: (mark: FixMark | null, old: FixMark | null) => void }) {
  const [asking, setAsking] = useState(false);
  if (mark) {
    const { before, after, state } = followUp(problem, model.study.conversations, mark.date);
    return (
      <div data-fixed={state} className="mt-4 rounded-lg bg-sunken p-3">
        <p className="font-semibold text-ink">{FOLLOWUP.states[state]}</p>
        <p>{FOLLOWUP.fixedOn(mark.date)}</p>
        <p className="k-meta">
          {FOLLOWUP.before(before.customers, before.conversations)} {FOLLOWUP.after(after.customers, after.conversations)}
        </p>
        {!flat && (
          <button type="button" className="ds-link" onClick={() => keep(null, mark)}>
            {FOLLOWUP.remove}
          </button>
        )}
      </div>
    );
  }
  if (flat) return null;
  if (!asking)
    return (
      <button type="button" className="k-btn2 mt-4" aria-label={FOLLOWUP.about(problem.title)} onClick={() => setAsking(true)}>
        {FOLLOWUP.button}
      </button>
    );
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    keep(markFor(problem, String(new FormData(event.currentTarget).get("date"))), null);
    setAsking(false);
  }
  return (
    <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="font-medium">
        {FOLLOWUP.date}
        <input type="date" name="date" required autoFocus min="1990-01-01" max="2099-12-31" className="k-input" />
      </label>
      <button type="submit" className="k-btn">
        {FOLLOWUP.save}
      </button>
      <button type="button" className="k-btn2" onClick={() => setAsking(false)}>
        {FOLLOWUP.cancel}
      </button>
    </form>
  );
}
