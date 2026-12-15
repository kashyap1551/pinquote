"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { scoreText } from "../../demo/brief";
import demo from "../../demo/revenue.json";
import type { DemoModel, ProblemView } from "../../demo/view";
import type { Scope } from "../../feedback/store";
import { WEIGHTS } from "../../lib/insights/rank";
import { effortOf, MAX_TABLE_CHARACTERS, nameKey, parseTable, rice, stake, unmatchedRows } from "../../lib/insights/revenue";
import { parseRevenue, readRevenue, resetTyped, saveTyped, subscribeRevenue, type Typed } from "../../revenue/store";
import { LIVE, REVENUE } from "../wording";

// Revenue at stake and RICE (PQ-27): the visitor's table, and what code adds up from it. No AI, and nothing is sent anywhere.

export const money = (value: number): string => value.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** The table as it starts: the demo's invented values, or the visitor's customers with the values still to be typed. */
export function startTable(model: DemoModel, scope: Scope): string {
  const rows =
    scope === "demo"
      ? demo.rows.map((row) => row.join(", "))
      : // A name with a comma in it would be cut in two by commas.
        model.customers.map((c) => [c.name, c.tags.plan, ""].join(c.name.includes(",") ? "; " : ", "));
  return [REVENUE.columns, ...rows].join("\n");
}

export function RevenueView({ model, themes, scope }: { model: DemoModel; themes: readonly ProblemView[]; scope: Scope }) {
  const text = useSyncExternalStore(subscribeRevenue, readRevenue, () => null);
  const saved = useMemo(() => parseRevenue(text), [text]);
  const [kept, setKept] = useState(true);
  const typed: Typed = saved?.[scope] ?? { table: startTable(model, scope), effort: {} };
  const { rows, problems } = parseTable(typed.table);
  const change = (next: Typed) => setKept(saveTyped(scope, next));
  const named = new Set(rows.map((row) => nameKey(row.name)));
  const unmatched = unmatchedRows(model.customers, rows);
  // The most money first; themes with the same amount stay in score order.
  const ranked = themes.map((theme) => ({ theme, at: stake(theme.customerIds, model.customers, rows) })).sort((a, b) => b.at.total - a.at.total);

  return (
    <>
      <section aria-labelledby="stake" className="k-card space-y-3">
        <h2 id="stake" className="k-h">
          {REVENUE.heading}
        </h2>
        <p className="text-ink-2">{REVENUE.how}</p>
        <p data-effort-hint className="text-ink-2">
          {REVENUE.effortHint}
        </p>
        <ol className="space-y-1">
          {ranked.map(({ theme, at }) => {
            const effort = typed.effort[theme.name] ?? "";
            const score = rice(theme, effortOf(effort));
            const id = `effort-${theme.key}`;
            return (
              <li key={theme.key} data-stake={theme.name} className="border-t border-edge py-3.5">
                {/* The value stays at the right on the name's first line; a long name wraps beside it, not under it. */}
                <div className="flex items-baseline justify-between gap-x-3">
                  <h3 className="min-w-0 break-words font-semibold text-ink">{theme.name}</h3>
                  <p data-total className="shrink-0 font-semibold whitespace-nowrap tabular-nums text-ink">
                    {REVENUE.perYear(money(at.total))}
                  </p>
                </div>
                {at.parts.length > 0 && <p className="k-meta mt-1 tabular-nums">{at.parts.map((part) => `${part.name} ${money(part.value)}`).join(" + ")}</p>}
                {at.missing.length > 0 && <p className="k-meta mt-1">{REVENUE.noValue(at.missing)}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <p className="k-meta tabular-nums">
                    {[REVENUE.reach(theme.customers), REVENUE.impact(scoreText(theme.meanWeight)), REVENUE.confidence(theme.findings)].join(" · ")}
                  </p>
                  {/* From a tablet up the box and the score stand at the right in two columns of their own, so that the boxes line up from row to row. */}
                  <label htmlFor={id} className="k-meta flex items-center gap-2 sm:ml-auto">
                    {REVENUE.effort}
                    <input
                      id={id}
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      aria-label={REVENUE.effortFor(theme.name)}
                      className="k-input mt-0! w-24!"
                      value={effort}
                      readOnly={saved === null}
                      onChange={(event) => change({ ...typed, effort: { ...typed.effort, [theme.name]: event.target.value } })}
                    />
                  </label>
                  <p data-rice className="font-semibold tabular-nums text-ink sm:w-28 sm:text-right">
                    {score === null ? "" : REVENUE.score(scoreText(score))}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="k-meta">{REVENUE.riceLine(WEIGHTS.blocker, WEIGHTS.major, WEIGHTS.minor)}</p>
      </section>

      <section aria-labelledby="table" className="k-card space-y-3">
        <h2 id="table" className="k-h">
          {REVENUE.tableTitle}
        </h2>
        <p className="text-ink-2">{scope === "demo" ? REVENUE.demoNote : REVENUE.liveNote}</p>
        <label className="block font-medium">
          {REVENUE.label}
          <textarea
            rows={Math.min(16, model.customers.length + 2)}
            maxLength={MAX_TABLE_CHARACTERS}
            spellCheck={false}
            className="k-input font-mono text-[13px]"
            value={typed.table}
            readOnly={saved === null}
            onChange={(event) => change({ ...typed, table: event.target.value })}
          />
        </label>
        <p role="status" data-matched className="k-meta">
          {REVENUE.matched(model.customers.filter((c) => named.has(nameKey(c.name))).length, model.customers.length)}
        </p>
        {(problems.length > 0 || unmatched.length > 0) && (
          <ul data-table-problems className="k-meta space-y-1">
            {problems.map((problem) => (
              <li key={problem.line}>{REVENUE.problems[problem.reason](problem.line)}</li>
            ))}
            {unmatched.length > 0 && <li>{REVENUE.unmatched(unmatched)}</li>}
          </ul>
        )}
        {saved === null && (
          <p role="alert" className="k-problem">
            {REVENUE.unreadable}
          </p>
        )}
        {!kept && saved !== null && (
          <p role="alert" className="k-problem">
            {REVENUE.notSaved}
          </p>
        )}
        {text !== null && (
          <button
            type="button"
            className="k-btn2"
            onClick={() => {
              if (!window.confirm(REVENUE.confirmReset)) return;
              if (resetTyped(scope)) setKept(true);
              else window.alert(LIVE.notDeleted);
            }}
          >
            {REVENUE.reset}
          </button>
        )}
      </section>
    </>
  );
}
