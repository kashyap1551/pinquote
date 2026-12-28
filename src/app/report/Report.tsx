"use client";

import Link from "next/link";
import { dayOfLine } from "../../lib/business/conversation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { markOf, newSince, type FixMark } from "../../lib/business/followup";
import { inOrder, type Problem } from "../../lib/business/report";
import type { Moment } from "../../lib/business/types";
import type { Line } from "../../lib/transcript/parse";
import { modelOf, numbered, twoQuotes, type Model, type Study } from "../../live/business";
import { changeNotes, NO_NOTES, notesStore, parseNotes, type Owner } from "../../live/notes";
import { factsOf, headline, lostNote, noLost, noProblem, piecesOf, problemTarget, reportMarkdown, sourceOf, ticketsLine, withOneNotes, coverOf } from "../../live/reportText";
import { goTo, leave, useAddress } from "../demo/address";
import { Drawer } from "../demo/Drawer";
import { QuoteText } from "../QuoteText";
import { saveFile } from "../saveFile";
import { DEMO, FEEDBACK, FOLLOWUP, GUIDE, REPORT } from "../wording";
import { Fixed } from "./Fixed";
import { Guide } from "./Guide";
import { WrongForm, type Asked } from "./Wrong";

// The business report on the page (PQ-60): the example's and the visitor's own. Every number is counted here by code. Where the reader is
// stands in the address (?view=, ?call=, ?lines=), so that Back works and a quote's link opens the conversation at its line.

export type Lines = Record<string, Line[]>;

/** What each problem and quote needs from the page around it. */
export type On = { model: Model; flat: boolean; marked: ReadonlyMap<string, string>; wrong: (asked: Asked) => void; fixed: readonly FixMark[]; keepFixed: (mark: FixMark | null, old: FixMark | null) => void };

/** One for each problem. For a quote it stands in the conversation, where the words around it can be read (PQ-66). */
function WrongButton({ on, target, about, quote }: { on: On; target: string; about: string; quote: boolean }) {
  const mark = on.marked.get(target);
  if (on.flat) return mark ? <p className="k-meta">{REPORT.marked(mark)}</p> : null;
  return (
    <>
      {mark && <span className="k-meta">{REPORT.marked(mark)}</span>}
      <button type="button" className="ds-link" aria-label={REPORT.wrongAbout(about)} onClick={() => on.wrong({ target, about, quote })}>
        {FEEDBACK.button}
      </button>
    </>
  );
}

export function Quote({ on, moment }: { on: On; moment: Moment }) {
  const open = () => {
    const params = new URLSearchParams(window.location.search);
    params.set("call", moment.conversation);
    params.set("lines", moment.lines.join("."));
    params.set("quote", moment.id);
    goTo(params);
  };
  return (
    <figure data-quote={moment.id} data-who={moment.who} className={`border-l-2 pl-3 ${moment.who === "customer" ? "border-accent" : "border-(--border-control)"}`}>
      <QuoteText parts={piecesOf(moment.quote).map((quote) => ({ quote, lines: moment.lines }))} className="text-[15px] leading-[23px] text-ink" />
      <figcaption className="k-meta mt-1 flex flex-wrap items-center gap-x-4">
        {/* A file's name may be one long word. */}
        {/* A date stays on one line. */}
        <span className="min-w-0 wrap-anywhere">{sourceOf(on.model, moment).split(/(\d{4}-\d{2}-\d{2})$/).map((part, i) => (i === 1 ? <span key={i} className="whitespace-nowrap">{part}</span> : part))}</span>
        {!on.flat && (
          <button type="button" className="ds-link" onClick={open}>
            {REPORT.open}
          </button>
        )}
        {on.marked.has(moment.id) && <span>{REPORT.marked(on.marked.get(moment.id)!)}</span>}
      </figcaption>
    </figure>
  );
}

function ProblemCard({ on, problem, level: Heading }: { on: On; problem: Problem; level: "h2" | "h3" }) {
  const [all, setAll] = useState(false);
  const best = twoQuotes(on.model, problem);
  const since = newSince(problem, on.model.study.conversations);
  const quotes = all || on.flat ? [...best, ...inOrder(problem.moments).filter((m) => !best.includes(m))] : best;
  return (
    <article data-problem className="k-card break-inside-avoid">
      <Heading className="font-serif text-2xl leading-[29px] text-ink">{problem.title}</Heading>
      <p className="mt-2 flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink">{REPORT.customers(problem.customers.length, problem.lostCustomers)}</span>
        <span data-fix className="k-pill k-neu h-auto min-h-6 py-0.5 whitespace-normal">
          {REPORT.toTry(REPORT.fixes[problem.fix])}
        </span>
        {since && problem.customers.length > 1 && (
          <span data-new className="k-pill k-neu">
            {FOLLOWUP.newSince(since)}
          </span>
        )}
      </p>
      {factsOf(on.model, problem).map((fact) => (
        <p key={fact} className="k-meta mt-1">
          {fact}
        </p>
      ))}
      <div className="mt-4 space-y-4">
        {quotes.map((moment) => (
          <Quote key={moment.id} on={on} moment={moment} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {!on.flat && problem.moments.length > best.length && (
          <button type="button" className="k-btn2" aria-expanded={all} onClick={() => setAll(!all)}>
            {REPORT.allQuotes(problem.moments.length)}
          </button>
        )}
        <WrongButton on={on} target={problemTarget(problem)} about={problem.title} quote={false} />
      </div>
      {problem.customers.length > 1 && <Fixed model={on.model} problem={problem} mark={markOf(problem, on.fixed)} flat={on.flat} keep={on.keepFixed} />}
    </article>
  );
}

/** A part that is closed until it is asked for. On the page to print it is open, for nobody can press it on paper. */
function Closed({ title, count, flat, children }: { title: string; /** How many it holds, where the title does not say. */ count?: string; flat: boolean; children: ReactNode }) {
  if (flat)
    return (
      <section className="space-y-3">
        <h2 className="k-h">{title}</h2>
        {children}
      </section>
    );
  return (
    <details className="k-card">
      <summary className="k-h -my-2 py-2">
        {title}
        {count && <span className="k-meta"> {count}</span>}
      </summary>
      <div className="mt-3 space-y-3">{children}</div>
    </details>
  );
}

/** One conversation, with the lines of a quote marked and in view, and under them the way to say that the quote is wrong. */
function Conversation({ on, id, marked, quote, load }: { on: On; id: string; marked: readonly string[]; quote: string; load: () => Promise<Lines> }) {
  const { model } = on;
  // An older link names the lines only.
  const here = model.study.moments.filter((m) => m.conversation === id);
  const moment = here.find((m) => m.id === quote) ?? here.find((m) => m.lines.join() === marked.join());
  const last = moment?.lines.at(-1);
  const [lines, setLines] = useState<Line[] | null | "failed">(null);
  useEffect(() => {
    let gone = false;
    load().then(
      (all) => !gone && setLines(all[id] ?? "failed"),
      () => !gone && setLines("failed"),
    );
    return () => {
      gone = true;
    };
  }, [id, load]);
  useEffect(() => {
    if (Array.isArray(lines)) document.querySelector("[data-line][data-marked=true]")?.scrollIntoView({ block: "center" });
  }, [lines]);
  const { type, date, result, ticket, file } = model.byId.get(id)!;
  return (
    <div className="px-4 py-4">
      <p className="k-meta wrap-anywhere">{[REPORT.types[type], ...(file ? [REPORT.fromFile(file)] : []), ...(ticket ? [REPORT.ticket(ticket)] : []), date || REPORT.noDate, ...(type === "sales" ? [REPORT.results[result]] : [])].join(", ")}</p>
      {lines === null && <p role="status">{REPORT.loading}</p>}
      {lines === "failed" && <p role="alert">{REPORT.notLoaded}</p>}
      {Array.isArray(lines) && (
        <ol className="mt-3 space-y-2">
          {lines.map((line) => (
            <li key={line.id} data-line={line.id} data-marked={marked.includes(line.id)} className={`rounded-lg px-3 py-2 ${marked.includes(line.id) ? "bg-accent-soft outline-2 outline-accent" : line.role === "customer" ? "" : "bg-sunken"}`}>
              <p className="k-meta">
                {marked.includes(line.id) && <span className="sr-only">{DEMO.quoted} </span>}
                {line.role === "customer" ? line.speaker : REPORT.who[type]}
                {model.byId.get(id)!.days && `, ${dayOfLine(model.byId.get(id)!, line.id)}`}
              </p>
              <p dir="auto">{line.text}</p>
              {moment && line.id === last && (
                <p className="k-meta flex flex-wrap items-center gap-x-4">
                  <WrongButton on={on} target={moment.id} about={moment.quote} quote />
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function useNotes(owner: Owner) {
  const store = notesStore[owner];
  const text = useSyncExternalStore(store.subscribe, store.read, () => null);
  const notes = useMemo(() => parseNotes(text), [text]);
  return { notes: notes ?? NO_NOTES, unreadable: notes === null };
}

export function Report({ study, owner, heading, note, intro = false, load, notOwner, read, made = false, children }: { study: Study; /** It was finished just now: a screen reader is brought to it. */ made?: boolean; owner: Owner; heading: string; note: string; /** Says above the note what Pinquote is and for whom (PQ-94). */ intro?: boolean; load?: () => Promise<Lines>; /** Takes "This is me, I'm the owner" back (PQ-88). */ notOwner?: () => void; /** What was read, under the note (PQ-89). */ read?: ReactNode; children?: ReactNode }) {
  // Off until ticked: the report, its download and its page to print show customers by number instead of by name.
  const [hidden, setHidden] = useState(false);
  const seen = useMemo(() => (hidden ? numbered(study) : study), [study, hidden]);
  const model = useMemo(() => modelOf(seen), [seen]);
  const own = useMemo(() => () => Promise.resolve(Object.fromEntries(seen.conversations.map((c) => [c.id, c.lines]))), [seen]);
  const address = useAddress();
  const { notes, unreadable } = useNotes(owner);
  const [saved, setSaved] = useState(true);
  const [asked, setAsked] = useState<Asked | null>(null);
  const flat = address.get("view") === "print";
  const call = address.get("call") ?? "";
  const { report } = model;
  const marked = useMemo(() => new Map(notes.wrong.map((mark) => [mark.target, REPORT.reasons[mark.reason]])), [notes]);
  const on: On = { model, flat, marked, wrong: setAsked, fixed: notes.fixed, keepFixed: (mark, old) => setSaved(changeNotes(owner, (now) => ({ ...now, fixed: [...now.fixed.filter((other) => JSON.stringify(other) !== JSON.stringify(old)), ...(mark ? [mark] : [])] }))) };
  const guide = address.get("view") === "guide";

  // The button that was pressed is gone with its view: the keyboard goes on at the top of the new one.
  const top = useRef<HTMLDivElement>(null);
  const shown = `${flat} ${guide} ${made}`;
  const before = useRef(made ? "" : shown);
  useEffect(() => {
    if (before.current !== shown) top.current?.focus({ preventScroll: true });
    before.current = shown;
  }, [shown]);

  const view = (name: string) => {
    const params = new URLSearchParams(window.location.search);
    if (name) params.set("view", name);
    else params.delete("view");
    goTo(params);
    window.scrollTo(0, 0);
  };
  const quotesOf = (problems: readonly Problem[], level: "h2" | "h3") => problems.map((problem) => <ProblemCard key={problemTarget(problem) + problem.title} on={on} problem={problem} level={level} />);

  return (
    <div ref={top} tabIndex={-1} role="group" aria-label={heading} className="space-y-5 outline-none" data-report={owner}>
      {flat && (
        <div className="flex flex-wrap gap-3 print:hidden">
          <button type="button" className="k-btn" data-qa-skip="the browser's own print window" onClick={() => window.print()}>
            {REPORT.printNow}
          </button>
          <button type="button" className="k-btn2" onClick={() => leave("view")}>
            {REPORT.back}
          </button>
        </div>
      )}
      {flat && model.yours.size > 0 && (
        <p data-your-mistakes className="font-semibold text-ink print:hidden">
          {REPORT.yourMistakes}
        </p>
      )}
      {/* PQ-94: somebody who was sent the link to the shop's example learns first what this is and for whom, and where to start.
          Not on the other example: there it pushes the first problem off a phone's first screen. */}
      {intro && !flat && (
        <p className="font-medium text-ink">
          {REPORT.whatIsIt}{" "}
          <Link href="/report" prefetch={false} className="ds-link">
            {REPORT.startOwn}
          </Link>
        </p>
      )}
      <p className="text-ink-2">{note}</p>
      {read}
      {owner === "own" && !flat && (
        <label className="flex items-start gap-3 print:hidden">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-(--accent)" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
          <span>
            {REPORT.hideNames} <span className="k-meta">{REPORT.hideNamesHint}</span>
          </span>
        </label>
      )}
      {/* A long table: said at the top too, so that nobody takes the part for the whole. */}
      {(study.outside?.over ?? 0) > 0 && <p className="k-problem">{REPORT.onlyPart(study.conversations.length, study.conversations.length + study.outside!.over)}</p>}
      {study.failed > 0 && <p className="k-problem">{REPORT.notRead(study.failed)}</p>}
      {(study.partly ?? 0) > 0 && <p className="k-problem">{REPORT.partNotRead(study.partly!)}</p>}

      {!flat && (
        <nav aria-label={REPORT.views} className="flex flex-wrap gap-2">
          {(["", "guide"] as const).map((name) => (
            <button key={name} type="button" className="ds-chip" aria-pressed={guide === (name === "guide")} data-qa-skip={guide === (name === "guide") ? "the view already shown" : undefined} onClick={() => guide !== (name === "guide") && view(name)}>
              {name ? GUIDE.view : REPORT.report}
            </button>
          ))}
        </nav>
      )}

      {guide && <Guide on={on} />}
      {!guide && (
        <>
          <section className="k-card k-gradient k-hero">
            <p data-headline className="font-serif text-[28px] leading-[34px] max-sm:text-[23px] max-sm:leading-[28px]">
              {headline(model)}
            </p>
            {model.top.length === 0 && <p className="mt-2">{noProblem(model)}</p>}
            {/* Beside the counts, so that nobody takes them for the whole year (PQ-90). */}
            {study.outside?.tickets && (
              <p data-tickets className="mt-2">
                {ticketsLine(study.outside.tickets)}
              </p>
            )}
            {study.conversations.length < 10 && <p className="mt-2">{REPORT.firstLook(study.conversations.length)}</p>}
          </section>

          <div className="space-y-4">{quotesOf(model.top, "h2")}</div>
          {lostNote(model) && <p className="k-meta">{REPORT.lostNote}</p>}
          {/* Under the problems, so that the first one stays on a phone's first screen. */}
          {model.top.length > 1 && <p className="k-meta">{REPORT.order}</p>}
          {noLost(model) && (
            <p data-no-lost className="k-meta">
              {REPORT.noLost} {owner === "own" && !flat && REPORT.markLost}
            </p>
          )}
          {coverOf(model).map((line) => (
            <p key={line} data-cover className="k-meta">
              {line}
            </p>
          ))}
          {model.more.length > 0 && (
            <Closed title={REPORT.more(model.more.length)} flat={flat}>
              {quotesOf(model.more, "h3")}
            </Closed>
          )}
          {report.once.length > 0 && (
            <Closed title={REPORT.once(report.once.length)} flat={flat}>
              <p className="text-ink-2">{REPORT.onceNote}</p>
              {quotesOf(report.once, "h3")}
            </Closed>
          )}
          {report.onePerson.length > 0 && (
            <Closed title={REPORT.onePerson} count={REPORT.held(report.onePerson.length)} flat={flat}>
              <ul data-one-person className="list-disc space-y-1 pl-5">
                {report.onePerson.map((problem) => (
                  <li key={problem.title}>
                    {problem.title} <span className="k-meta">{REPORT.customers(problem.customers.length, problem.lostCustomers)}</span>
                  </li>
                ))}
              </ul>
              {report.ownerKept && <p data-owner-kept className="text-ink-2">{REPORT.ownerKept}</p>}
              {withOneNotes(model).map((note) => (
                <p key={note} data-alone className="text-ink-2">
                  {note}
                </p>
              ))}
            </Closed>
          )}
          {/* In sight without opening the line: it may be the reader's own (PQ-87). */}
          {report.onePerson.length > 0 && owner === "own" && !flat && !study.team.some((member) => member.owner) && <p data-ask-owner className="k-meta">{REPORT.askOwner}</p>}
        </>
      )}
      {flat && <Guide on={on} />}
      {study.dropped > 0 && <p className="k-meta">{REPORT.leftOut(study.dropped)}</p>}
      {unreadable && (
        <p role="alert" className="k-problem">
          {REPORT.unreadable}
        </p>
      )}
      {!saved && !unreadable && (
        <p role="alert" className="k-problem">
          {REPORT.marksNotSaved}
        </p>
      )}

      {!flat && model.yours.size > 0 && (
        <div className="flex flex-wrap items-center gap-x-4">
          <p data-your-mistakes id="your-mistakes" className="font-semibold text-ink">
            {REPORT.yourMistakes}
          </p>
          {notOwner && (
            <button
              type="button"
              className="ds-link"
              onClick={() => {
                notOwner();
                // The button goes with the points: the keyboard goes on at the top of the report.
                top.current?.focus();
              }}
            >
              {REPORT.notOwner}
            </button>
          )}
        </div>
      )}
      {!flat && (
        <div className="flex flex-wrap items-center gap-3">
          {/* On an example the next step is one's own conversations, not saving an invented report (PQ-94). */}
          <button type="button" className={owner === "example" ? "k-btn2" : "k-btn"} aria-describedby={model.yours.size > 0 ? "your-mistakes" : undefined} onClick={() => saveFile(REPORT.file, "text/markdown", reportMarkdown(model, notes, heading, note))}>
            {REPORT.download}
          </button>
          <button type="button" className="k-btn2" aria-describedby={model.yours.size > 0 ? "your-mistakes" : undefined} onClick={() => view("print")}>
            {REPORT.print}
          </button>
          {(notes.wrong.length > 0 || notes.fixed.length > 0 || unreadable) && (
            <button type="button" className="k-btn2" onClick={() => window.confirm(REPORT.confirmMarks) && notesStore[owner].remove()}>
              {REPORT.deleteMarks}
            </button>
          )}
          {children}
        </div>
      )}

      <Drawer id="conversation" open={model.byId.has(call)} title={REPORT.conversation(model.byId.get(call)?.customer ?? "")} closeLabel={DEMO.close} onClose={() => leave("call", "lines", "quote")}>
        {model.byId.has(call) && <Conversation key={call} on={on} id={call} marked={(address.get("lines") ?? "").split(".")} quote={address.get("quote") ?? ""} load={load ?? own} />}
      </Drawer>
      <WrongForm
        asked={asked}
        mark={notes.wrong.find((mark) => mark.target === asked?.target)}
        keep={(mark) => setSaved(changeNotes(owner, (now) => ({ ...now, wrong: [...now.wrong.filter((other) => other.target !== mark.target), mark] })))}
        remove={(target) => setSaved(changeNotes(owner, (now) => ({ ...now, wrong: now.wrong.filter((other) => other.target !== target) })))}
        close={() => setAsked(null)}
      />
    </div>
  );
}
