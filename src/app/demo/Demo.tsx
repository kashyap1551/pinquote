"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { brief, mixText, scoreLine, scoreText } from "../../demo/brief";
import { viewDemo, type DemoFinding, type DemoModel } from "../../demo/view";
import { DEMO, UI } from "../wording";

// The demo, in the browser: filtering recounts by code, the brief is made here and saved from here. Nothing is sent anywhere.

type Tag = "plan" | "country";
type Selected = Record<Tag, string[]>;

const NONE: Selected = { plan: [], country: [] };

const CARD = "rounded-xl border border-edge bg-surface shadow-card";
const BUTTON = "rounded-lg border border-edge bg-surface px-3 py-1.5 text-sm font-medium text-ink shadow-card hover:border-accent";

export function Demo({ model }: { model: DemoModel }) {
  const [filter, setFilter] = useState<Selected>(NONE);
  const [shown, setShown] = useState<DemoFinding | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const view = viewDemo(model, filter);
  const customers = new Map(model.customers.map((c) => [c.id, c]));
  const filtered = filter.plan.length + filter.country.length > 0;
  const empty = view.problems.length + view.praise.length + view.ungrouped.length === 0;
  const options: Record<Tag, { value: string; label: string }[]> = {
    plan: [...new Set(model.customers.map((c) => c.tags.plan))].map((value) => ({ value, label: value })),
    country: Object.entries(model.countries)
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "en")),
  };

  useEffect(() => {
    if (!shown) return;
    dialog.current?.showModal();
    dialog.current?.querySelector("mark")?.scrollIntoView({ block: "center" });
  }, [shown]);

  const toggle = (tag: Tag, value: string) =>
    setFilter((now) => ({ ...now, [tag]: now[tag].includes(value) ? now[tag].filter((v) => v !== value) : [...now[tag], value] }));

  function openTheme(id: string) {
    const theme = document.getElementById(id) as HTMLDetailsElement;
    theme.open = true;
    theme.querySelector("summary")?.focus();
    theme.scrollIntoView({ block: "start" });
  }

  function download() {
    const url = URL.createObjectURL(new Blob([brief(model, filter)], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = DEMO.brief.file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  const finding = (f: DemoFinding) => {
    const customer = customers.get(f.customerId)!;
    return (
      <li key={f.id} className="border-t border-edge px-4 py-5 sm:px-5">
        <p className="flex flex-wrap gap-2 text-xs font-medium text-muted">
          <span className="rounded-md border border-edge px-2 py-0.5">{DEMO.kinds[f.kind]}</span>
          {f.kind !== "praise" && <span className="rounded-md border border-edge px-2 py-0.5">{f.severity ? DEMO.severities[f.severity] : DEMO.notRated}</span>}
        </p>
        <p className="mt-2 text-sm text-muted">{f.summary}</p>
        <figure className="mt-3 border-l-2 border-accent pl-4">
          <blockquote className="text-lg leading-relaxed text-ink">“{f.quote}”</blockquote>
          <figcaption id={`who-${f.id}`} className="mt-2 text-sm text-muted">
            <span className="font-medium text-ink">{customer.name}</span> · {customer.tags.plan} · {model.countries[customer.tags.country]} · {DEMO.lines(f.lines)}
          </figcaption>
        </figure>
        <button type="button" className={`mt-3 ${BUTTON}`} aria-describedby={`who-${f.id}`} onClick={() => setShown(f)}>
          {DEMO.showInCall}
        </button>
      </li>
    );
  };

  /** One theme that opens to its findings. The browser's own disclosure: it works by keyboard with no code of ours. */
  const row = (id: string, title: ReactNode, facts: string, score: string | null, items: DemoFinding[], Heading: "h2" | "h3" = "h3") => (
    <details key={id} id={id} className={`group scroll-mt-4 ${CARD}`}>
      {/* A grid, so that the heading is the summary's own child: HTML does not allow one inside a span. */}
      <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl px-4 py-4 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="row-span-2 text-muted transition-transform group-open:rotate-90">
          ›
        </span>
        <Heading className="col-start-2 font-semibold text-ink">{title}</Heading>
        <span className="col-start-2 row-start-2 text-sm text-muted">{facts}</span>
        {score && <span className="col-start-3 row-span-2 row-start-1 text-sm font-semibold tabular-nums text-ink">{score}</span>}
      </summary>
      <ul>{items.map(finding)}</ul>
    </details>
  );

  const call = shown ? model.calls[shown.customerId] : [];

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <p>
        <Link href="/" prefetch={false} className="text-sm font-semibold text-accent">
          {UI.title}
        </Link>
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{DEMO.heading}</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">{DEMO.note(model.customers.length)}</p>

      <section aria-label={DEMO.filters} className="mt-6 space-y-2">
        {(["plan", "country"] as const).map((tag) => (
          <div key={tag} role="group" aria-labelledby={`filter-${tag}`} className="flex gap-3">
            <span id={`filter-${tag}`} className="w-16 shrink-0 py-1 text-sm text-muted">
              {DEMO[tag]}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {options[tag].map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter[tag].includes(value)}
                  onClick={() => toggle(tag, value)}
                  className="rounded-full border border-edge bg-surface px-3 py-1 text-sm text-ink hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-paper"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="flex min-h-9 flex-wrap items-center gap-3">
          <p role="status" className="text-sm text-muted">
            {DEMO.counting(view.calls, model.customers.length)}
          </p>
          {filtered && (
            <button type="button" className="text-sm font-medium text-accent underline underline-offset-2" onClick={() => setFilter(NONE)}>
              {DEMO.clear}
            </button>
          )}
        </div>
      </section>

      {empty ? (
        <p className={`mt-8 px-5 py-4 text-ink ${CARD}`}>{DEMO.empty}</p>
      ) : (
        <>
          <section aria-labelledby="top" className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="top" className="text-lg font-semibold text-ink">
                {DEMO.topThree}
              </h2>
              <button type="button" className={BUTTON} onClick={download}>
                {DEMO.download}
              </button>
            </div>
            {view.problems.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{DEMO.noProblems}</p>
            ) : (
              <>
                <ol className="mt-3 grid gap-3 md:grid-cols-3">
                  {view.problems.slice(0, 3).map((theme, i) => (
                    <li key={theme.key} className={`relative flex flex-col p-5 hover:border-accent ${CARD}`}>
                      <p aria-hidden="true" className="text-sm font-semibold text-accent">
                        {i + 1}
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-ink">
                        {/* The whole card is the target: the button's box is stretched over it. */}
                        <button type="button" className="text-left after:absolute after:inset-0 after:rounded-xl" onClick={() => openTheme(`theme-${theme.key}`)}>
                          {theme.name}
                        </button>
                      </h3>
                      <p className="mt-auto pt-4 text-2xl font-semibold tracking-tight text-ink">{DEMO.customers(theme.customers)}</p>
                      <p className="text-sm text-muted">{DEMO.findings(theme.findings)}</p>
                      <p className="mt-2 text-sm text-muted">{mixText(theme.mix)}</p>
                      <p className="mt-3 border-t border-edge pt-3 text-sm font-semibold tabular-nums text-ink">{DEMO.score(scoreText(theme.score))}</p>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-sm text-muted">{scoreLine()}</p>
              </>
            )}
          </section>

          {view.problems.length > 0 && (
            <section aria-labelledby="all" className="mt-10">
              <h2 id="all" className="text-lg font-semibold text-ink">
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
            <section aria-labelledby="praise" className="mt-10">
              <h2 id="praise" className="text-lg font-semibold text-ink">
                {DEMO.praise}
              </h2>
              <div className="mt-3 space-y-2">
                {view.praise.map((theme) => row(`praise-${theme.key}`, theme.name, `${DEMO.customers(theme.customers)} · ${DEMO.findings(theme.findings)}`, null, theme.items))}
              </div>
            </section>
          )}

          {/* A checked finding the model's grouping left out is still the customer's words: it is shown, not lost. */}
          {view.ungrouped.length > 0 && (
            <section className="mt-10">{row("ungrouped", DEMO.ungrouped, DEMO.findings(view.ungrouped.length), null, view.ungrouped, "h2")}</section>
          )}
        </>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="call-title"
        onClose={() => setShown(null)}
        className="m-auto w-[min(42rem,calc(100%-1.5rem))] rounded-xl border border-edge bg-surface p-0 text-ink shadow-card backdrop:bg-black/50"
      >
        {shown && (
          <div className="flex max-h-[85dvh] flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-edge px-4 py-3">
              <h2 id="call-title" className="font-semibold">
                {DEMO.callWith(customers.get(shown.customerId)!.name)}
              </h2>
              <form method="dialog">
                <button className={BUTTON}>{DEMO.close}</button>
              </form>
            </div>
            {/* The call scrolls, so it takes the keyboard too. "relative" keeps the hidden "Quoted line" words inside it: without it they make the whole dialog scroll. */}
            <div role="region" aria-labelledby="call-title" tabIndex={0} className="relative overflow-y-auto focus-visible:-outline-offset-3">
              <ol className="space-y-1 p-3">
                {call.map((line) => {
                  const marked = shown.lines.includes(line.id);
                  return (
                    <li key={line.id} data-line={line.id} className={marked ? "rounded-md border-l-4 border-accent bg-mark px-3 py-2 text-ink" : "border-l-4 border-transparent px-3 py-1 text-muted"}>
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
    </main>
  );
}
