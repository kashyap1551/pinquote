"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { brief, mixText, scoreText } from "../../demo/brief";
import { viewDemo, type DemoFinding, type DemoModel } from "../../demo/view";
import type { Scope } from "../../feedback/store";
import { saveFile } from "../saveFile";
import { ThemeSwitch } from "../ThemeSwitch";
import { DEMO, FEEDBACK } from "../wording";
import { AskExamples, type Asked, type OnFinding } from "./Ask";
import { FeedbackCard, useFeedback, WrongDialog } from "./Feedback";
import { NONE, Overview, type Actions, type Selected } from "./Overview";

// The demo, in the browser: filtering recounts by code, the brief is made here and saved from here. Nothing is sent anywhere.
// Overview.tsx draws the first screen; here are its handlers, every theme with all its findings, and the call.

/**
 * `extra`: what stands beside the theme switch. Live results put "Delete everything" there. `scope`: whose findings the feedback is on.
 * "Ask your customers": the demo has `examples` with prepared answers; live results give `ask`, which calls the server.
 */
export function Demo({ model, extra, scope = "demo", examples, ask }: { model: DemoModel; extra?: ReactNode; scope?: Scope; examples?: readonly Asked[]; ask?: (on: OnFinding) => ReactNode }) {
  const [filter, setFilter] = useState<Selected>(NONE);
  const [shown, setShown] = useState<DemoFinding | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const view = viewDemo(model, filter);
  const customers = new Map(model.customers.map((c) => [c.id, c]));
  const feedback = useFeedback(model, scope);
  const onFinding: OnFinding = { show: setShown, wrong: feedback.ask, marked: feedback.marked };

  useEffect(() => {
    if (!shown) return;
    dialog.current?.showModal();
    dialog.current?.querySelector("mark")?.scrollIntoView({ block: "center" });
  }, [shown]);

  const actions: Actions = {
    toggle: (tag, value) => setFilter((now) => ({ ...now, [tag]: now[tag].includes(value) ? now[tag].filter((v) => v !== value) : [...now[tag], value] })),
    clear: (tag) => setFilter((now) => (tag ? { ...now, [tag]: [] } : NONE)),
    openTheme(id) {
      const theme = document.getElementById(id) as HTMLDetailsElement;
      theme.open = true;
      theme.querySelector("summary")?.focus();
      theme.scrollIntoView({ block: "start" });
    },
    download: () => saveFile(DEMO.brief.file, "text/markdown", brief(model, filter)),
    show: setShown,
    wrong: feedback.ask,
    menu: () => setMenuOpen((open) => !open),
  };

  const finding = (f: DemoFinding) => {
    const customer = customers.get(f.customerId)!;
    return (
      <li key={f.id} className="border-t border-edge px-4 py-5 sm:px-5">
        <p className="flex flex-wrap gap-2">
          <span className="k-pill k-neu">{DEMO.kinds[f.kind]}</span>
          {f.kind !== "praise" && <span className="k-pill k-neu">{f.severity ? DEMO.severities[f.severity] : DEMO.notRated}</span>}
        </p>
        <p className="mt-2 text-ink-2">{f.summary}</p>
        <figure className="mt-3 border-l-2 border-accent pl-4">
          <blockquote className="text-base leading-[26px] text-ink">“{f.quote}”</blockquote>
          <figcaption id={`who-${f.id}`} className="k-meta mt-2">
            <span className="font-medium text-ink">{customer.name}</span>
            {[customer.tags.plan, model.countries[customer.tags.country], DEMO.lines(f.lines)].filter(Boolean).map((part) => ` · ${part}`)}
          </figcaption>
        </figure>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className="k-btn2" aria-describedby={`who-${f.id}`} onClick={() => setShown(f)}>
            {DEMO.showInCall}
          </button>
          <button type="button" className="ds-link" aria-describedby={`who-${f.id}`} onClick={() => feedback.ask(f)}>
            {FEEDBACK.button}
          </button>
          {feedback.of(f.id) && <span className="k-pill k-neu">{FEEDBACK.marked(feedback.of(f.id)!.reason)}</span>}
        </div>
      </li>
    );
  };

  /** One theme that opens to its findings. The browser's own disclosure: it works by keyboard with no code of ours. */
  const row = (id: string, title: ReactNode, facts: string, score: string | null, items: DemoFinding[], Heading: "h2" | "h3" = "h3") => (
    <details key={id} id={id} className="group k-card scroll-mt-4 p-0!">
      {/* A grid, so that the heading is the summary's own child: HTML does not allow one inside a span. */}
      <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-3xl px-4 py-4 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="row-span-2 text-ink-3 transition-transform group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
        <Heading className="col-start-2 font-semibold text-ink">{title}</Heading>
        <span className="k-meta col-start-2 row-start-2">{facts}</span>
        {score && <span className="col-start-3 row-span-2 row-start-1 font-semibold tabular-nums text-ink">{score}</span>}
      </summary>
      <ul>{items.map(finding)}</ul>
    </details>
  );

  const call = shown ? model.calls[shown.customerId] : [];

  return (
    <>
      <Overview
        model={model}
        filter={filter}
        actions={actions}
        menuOpen={menuOpen}
        marked={feedback.marked}
        topBar={
          <div className="flex flex-wrap items-center justify-end gap-3">
            {extra}
            <ThemeSwitch />
          </div>
        }
      >
        {examples && <AskExamples examples={examples} model={model} {...onFinding} />}
        {ask?.(onFinding)}

        {view.problems.length > 0 && (
          <section id="all-themes" aria-labelledby="all" className="mt-2 scroll-mt-4">
            <h2 id="all" className="k-h">
              {DEMO.allThemes}
            </h2>
            <div className="mt-3 space-y-2">
              {view.problems.map((theme, i) =>
                row(
                  `theme-${theme.key}`,
                  `${i + 1}. ${theme.name}`,
                  `${DEMO.customers(theme.customers)} · ${DEMO.findings(theme.findings)} · ${mixText(theme.mix)}`,
                  DEMO.score(scoreText(theme.score)),
                  theme.items,
                ),
              )}
            </div>
          </section>
        )}

        {view.praise.length > 0 && (
          <section aria-labelledby="praise" className="mt-2">
            <h2 id="praise" className="k-h">
              {DEMO.praise}
            </h2>
            <div className="mt-3 space-y-2">
              {view.praise.map((theme) => row(`praise-${theme.key}`, theme.name, `${DEMO.customers(theme.customers)} · ${DEMO.findings(theme.findings)}`, null, theme.items))}
            </div>
          </section>
        )}

        {/* A checked finding the model's grouping left out is still the customer's words: it is shown, not lost. */}
        {view.ungrouped.length > 0 && <section className="mt-2">{row("ungrouped", DEMO.ungrouped, DEMO.findings(view.ungrouped.length), null, view.ungrouped, "h2")}</section>}

        <FeedbackCard feedback={feedback} />
      </Overview>

      <WrongDialog feedback={feedback} />

      <dialog
        ref={dialog}
        aria-labelledby="call-title"
        onClose={() => setShown(null)}
        className="m-auto w-[min(42rem,calc(100%-1.5rem))] rounded-2xl border border-edge bg-raised p-0 text-ink shadow-(--shadow-lg) backdrop:bg-black/50"
      >
        {shown && (
          <div className="flex max-h-[85dvh] flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-edge px-4 py-3">
              <h2 id="call-title" className="font-semibold">
                {DEMO.callWith(customers.get(shown.customerId)!.name)}
              </h2>
              <form method="dialog">
                <button className="k-btn2">{DEMO.close}</button>
              </form>
            </div>
            {/* The call scrolls, so it takes the keyboard too. "relative" keeps the hidden "Quoted line" words inside it: without it they make the whole dialog scroll. */}
            <div role="region" aria-labelledby="call-title" tabIndex={0} className="relative overflow-y-auto focus-visible:-outline-offset-3">
              <ol className="space-y-1 p-3">
                {call.map((line) => {
                  const marked = shown.lines.includes(line.id);
                  return (
                    <li key={line.id} data-line={line.id} className={marked ? "rounded-md border-l-4 border-accent bg-accent-soft px-3 py-2 text-ink" : "border-l-4 border-transparent px-3 py-1 text-ink-2"}>
                      <p className="text-xs font-medium">
                        {line.id} · {line.speaker}
                      </p>
                      <p>
                        {marked ? (
                          <>
                            <span className="sr-only">{DEMO.quoted} </span>
                            <mark className="bg-transparent text-inherit">{line.text}</mark>
                          </>
                        ) : (
                          line.text
                        )}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
