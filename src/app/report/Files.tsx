"use client";

import { useState } from "react";
import { bare, type Member } from "../../lib/business/team";
import { daysToAsk, isLabel, linesOf, spanOf, type ConversationType, type Draft, type Order, type SalesResult } from "../../lib/business/conversation";
import { asItIs, canReadAsIs, choose, needsOf, type Entry } from "../../live/business";
import { OUR_RECORDING, REPORT, WORK } from "../wording";

// The list of conversations (PQ-58 item 5, PQ-60): each shows its type, date, customer, our side and result, and each can be corrected.

const PICK = "k-input h-11";

/** "Left out: 2 internal notes, 1 automatic message.", or nothing when nothing was. */
export function leftOutWords(left: { notes: number; auto: number; unknown: number; empty: number; noCustomer?: number }): string {
  const parts = ([[left.notes, WORK.deskNotes], [left.auto, WORK.deskAuto], [left.unknown, WORK.deskUnknown], [left.empty, WORK.deskNothing], [left.noCustomer ?? 0, WORK.deskNoCustomer]] as const).flatMap(([n, words]) => (n > 0 ? [words(n)] : []));
  return parts.length > 0 ? WORK.deskLeft(parts.join(", ")) : "";
}

/** "3 April 2026": a day that can be read in one way only. */
const inWords = (day: string) => new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Fields({ entry, team, set }: { entry: Entry; team: readonly Member[]; set: (entry: Entry) => void }) {
  const draft = entry.draft!;
  const change = (values: Partial<Draft>) => set({ ...entry, draft: { ...draft, ...values } });
  const [sent, setSent] = useState(false);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="font-medium">
          {WORK.type}
          <select className={PICK} value={draft.type} onChange={(e) => change({ type: e.target.value as ConversationType, guessed: false })}>
            {(["sales", "service"] as const).map((type) => (
              <option key={type} value={type}>
                {REPORT.types[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="font-medium">
          {WORK.customer}
          <input className={PICK} value={draft.customer} maxLength={200} onChange={(e) => change({ customer: e.target.value })} />
        </label>
        <label className="font-medium">
          {WORK.date}
          <input type="date" min="1990-01-01" max="2099-12-31" className={PICK} value={draft.date} onChange={(e) => change({ date: e.target.value })} />
        </label>
      </div>
      {draft.speakers.length > 1 && (
        <fieldset>
          <legend className="font-medium">{WORK.ours}</legend>
          {needsOf(entry) === "no_side" && <p className="k-meta">{WORK.sameSide}</p>}
          <div className="mt-1 flex flex-wrap gap-x-5">
            {draft.speakers.map((speaker) => (
              <label key={speaker} className="flex min-h-10 items-center gap-2.5">
                <input
                  type="checkbox"
                  className="size-4 accent-(--accent)"
                  checked={draft.ours.includes(speaker)}
                  onChange={(e) => set(choose(entry, e.target.checked ? [...draft.ours, speaker] : draft.ours.filter((other) => other !== speaker), team))}
                />
                {speaker}
              </label>
            ))}
          </div>
          {/* "Speaker 1" and "Our side" name nobody: who it is counts for what was seen with one person only. */}
          {team.length > 0 && draft.ours.length > 0 && draft.ours.every((speaker) => isLabel(bare(speaker))) && (
            <label className="mt-1 block font-medium">
              {OUR_RECORDING.person}
              <select className={PICK} value={draft.person} onChange={(e) => change({ person: e.target.value })}>
                <option value="">{OUR_RECORDING.personUnknown}</option>
                {team.map(({ name }) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {needsOf(entry) === "several" && (
            <button type="button" className="k-btn2 mt-2" onClick={() => set({ ...entry, draft: { ...draft, several: undefined } })}>
              {WORK.oneTalk}
            </button>
          )}
          {needsOf(entry) === "check" && (
            <button type="button" className="k-btn2 mt-2" onClick={() => set({ ...entry, checked: true })}>
              {WORK.sideRight}
            </button>
          )}
        </fieldset>
      )}
      <details onToggle={(e) => setSent(e.currentTarget.open)}>
        <summary className="ds-link">{WORK.sent}</summary>
        {sent && <p className="k-meta">{WORK.leaveHint}</p>}
        {sent && (
          <ol tabIndex={0} aria-label={WORK.sent} className="max-h-80 space-y-1 overflow-y-auto rounded-lg bg-sunken p-3">
            {linesOf(draft).map((line, i) => (
              <li key={line.id} dir="auto">
                <span className="k-meta">{line.role === "customer" ? REPORT.who.customer : REPORT.who[draft.type]}: </span>
                {line.text}{" "}
                <button
                  type="button"
                  className="ds-link inline-block min-h-8 px-1"
                  aria-label={draft.turns[i].left ? WORK.putBackLine(i + 1) : WORK.leaveOutLine(i + 1)}
                  onClick={() => change({ turns: draft.turns.map((turn, j) => (j === i ? { ...turn, left: !turn.left || undefined } : turn)) })}
                >
                  {draft.turns[i].left ? WORK.putBack : WORK.leaveOut}
                </button>
              </li>
            ))}
          </ol>
        )}
      </details>
    </div>
  );
}

type RowProps = { /** A fuller name that this customer may stand for. */ alike?: string; entry: Entry; team: readonly Member[]; set: (entry: Entry) => void; remove: () => void; /** Which part of a divided chat it is. */ part: { n: number; of: number } | null; join: () => void; /** How much longer a newer file made it, and whether that can be taken back. */ grown: { added: number; undo: boolean } | null; /** What stood there before is read and counts. */ onlyNew: boolean; /** The conversation it may be. */ asked: { file: string; added: number } | null; same: (yes: boolean) => void; settle: (order: Order) => void };

export function FileRow({ entry, team, set, remove, part, join, grown, onlyNew, asked, same, settle, alike }: RowProps) {
  const needs = needsOf(entry);
  const { draft } = entry;
  const said = draft ? [REPORT.types[draft.type], draft.date || REPORT.noDate, bare(draft.customer)].filter(Boolean).join(", ") : "";
  const span = draft && spanOf(draft);
  const days = needs === "date" ? daysToAsk(draft!)! : null;
  // Open while it needs something, and it stays as the person leaves it.
  const [open, setOpen] = useState(needs !== null);
  return (
    <li data-file={entry.key} data-needs={needs ?? ""} className="k-card p-4!">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium break-words text-ink">{entry.file}</p>
          <p className="k-meta">{said}</p>
          {draft?.attached && <p data-attached className="k-meta break-words">{WORK.attached(draft.attached.join(", "))}</p>}
          {draft?.desk && leftOutWords(draft.desk.left) && <p data-left-out className="k-meta">{leftOutWords(draft.desk.left)}</p>}
          {draft && draft.speakers.length > 1 && <p data-sides className="k-meta">{WORK.sides(draft.ours.join(", "), draft.speakers.filter((speaker) => !draft.ours.includes(speaker)).join(", "))}</p>}
          {span && <p data-span className="k-meta">{WORK.span(inWords(span.from), inWords(span.to), draft.date && inWords(draft.date))}</p>}
          {part && (
            <p data-part className="k-meta flex flex-wrap items-center gap-x-4">
              {WORK.part(part.n, part.of)}
              <button type="button" className="ds-link" onClick={join}>
                {WORK.joinParts}
              </button>
            </p>
          )}
          {grown && (
            <p data-grown className="flex flex-wrap items-center gap-x-4">
              {WORK.grown(grown.added)}
              {onlyNew && entry.grown!.at(-1)!.apart && ` ${WORK.onlyNew}`}
              {grown.undo && (
                <button type="button" className="ds-link" aria-label={`${WORK.notSame}: ${entry.file}`} onClick={() => same(false)}>
                  {WORK.notSame}
                </button>
              )}
            </p>
          )}
        </div>
        <span className={`k-pill ${needs ? "k-neu" : "k-up"}`}>{needs ? WORK.needsYou : WORK.ready}</span>
      </div>
      {needs && <p className="k-problem mt-3">{WORK.problems[needs]}</p>}
      {draft && canReadAsIs(entry, team) && (
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" className="k-btn2" aria-label={`${WORK.asItIs}: ${entry.file}`} onClick={() => set(asItIs(entry))}>
            {WORK.asItIs}
          </button>
          <span className="k-meta">{WORK.asItIsHint}</span>
        </p>
      )}
      {draft && alike && (
        <p data-alike className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          {WORK.alike(alike)}
          <button type="button" className="k-btn2" aria-label={`${WORK.useName}: ${entry.file}`} onClick={() => set({ ...entry, draft: { ...draft, customer: alike } })}>
            {WORK.useName}
          </button>
        </p>
      )}
      {asked && (
        <div data-same className="mt-2 space-y-2">
          <p>{WORK.maybeSame(asked.file, asked.added)}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="k-btn2" onClick={() => same(true)}>
              {WORK.isSame}
            </button>
            <button type="button" className="k-btn2" onClick={() => same(false)}>
              {WORK.notSame}
            </button>
          </div>
        </div>
      )}
      {days && (
        <div data-days className="mt-2 flex flex-wrap gap-2">
          {(["day", "month"] as const).map((order) => (
            <button key={order} type="button" className="k-btn2" onClick={() => settle(order)}>
              {WORK.means(days.written, inWords(days[order]))}
            </button>
          ))}
        </div>
      )}
      {draft?.type === "sales" && (
        <label className="mt-2 flex flex-wrap items-center gap-x-3 font-medium">
          {WORK.result}
          <select aria-label={`${WORK.result}: ${entry.file}`} className="k-input mt-0! h-11 w-auto!" value={draft.result} onChange={(e) => set({ ...entry, draft: { ...draft, result: e.target.value as SalesResult } })}>
            {(["", "won", "lost", "open"] as const).map((result) => (
              <option key={result} value={result}>
                {REPORT.results[result]}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-x-5">
        {draft && (
          <button type="button" className="ds-link min-w-10 text-left" aria-expanded={open} aria-label={`${open ? WORK.closeOne : WORK.open}: ${entry.file}`} onClick={() => setOpen(!open)}>
            {open ? WORK.closeOne : WORK.open}
          </button>
        )}
        <button type="button" className="ds-link" aria-label={WORK.removeOne(entry.file)} onClick={remove}>
          {WORK.remove}
        </button>
      </div>
      {draft && open && (
        <div className="mt-3">
          <Fields entry={entry} team={team} set={set} />
        </div>
      )}
    </li>
  );
}
