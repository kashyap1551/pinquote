"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { brief, mixText, scoreText } from "../../demo/brief";
import { themeSlugs, viewDemo, type DemoFinding, type DemoModel } from "../../demo/view";
import type { Scope } from "../../feedback/store";
import { quoteParts } from "../../lib/evidence/verify";
import { matches } from "../../lib/insights/rank";
import { SiteMenu } from "../Chrome";
import { QuoteText } from "../QuoteText";
import { saveFile } from "../saveFile";
import { ThemeSwitch } from "../ThemeSwitch";
import { DEMO, FEEDBACK } from "../wording";
import { goTo, leave, subscribeAddress, useAddress } from "./address";
import { AskExamples, type Asked, type OnFinding } from "./Ask";
import { Drawer } from "./Drawer";
import { FeedbackCard, useFeedback, WrongDialog } from "./Feedback";
import { NONE, Overview, ThemePanel, type Actions, type Place, type Selected } from "./Overview";
import { RevenueView } from "./Revenue";
import { SpecView, useDrafts, type Access, type PreparedSpec } from "./Spec";

// The demo, in the browser: filtering recounts by code, the brief is made here and saved from here. Nothing is sent anywhere.
// Overview.tsx draws the main screen; here are its handlers, where the address says the visitor is, the Quotes view, the side panels and the call.

/** True where the chosen theme stands beside the list, as the style sheet lays it out; false where it follows the list. */
function useBeside() {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener("resize", changed);
      return () => window.removeEventListener("resize", changed);
    },
    () => {
      const panel = document.querySelector("[data-theme-panel]");
      return !panel || getComputedStyle(panel).getPropertyValue("--beside").trim() !== "0";
    },
    () => true,
  );
}

const PLACES = ["quotes", "brief", "revenue", "spec"] as const;

/** A call to show, and the lines to mark in it. */
type Shown = { customerId: string; lines: readonly string[] };

/**
 * `extra`: what stands beside the theme switch. Live results put "Delete everything" there. `scope`: whose findings the feedback is on.
 * "Ask your customers": the demo has `examples` with prepared answers; live results give `ask`, which calls the server.
 * The spec drafter: the demo has `specs`, prepared too; live results give `access`, the code that lets it call the server.
 */
export function Demo({ model, extra, scope = "demo", examples, ask, specs, access }: { model: DemoModel; extra?: ReactNode; scope?: Scope; examples?: readonly Asked[]; ask?: (on: OnFinding) => ReactNode; specs?: readonly PreparedSpec[]; access?: Access }) {
  const [filter, setFilter] = useState<Selected>(NONE);
  const [shown, setShown] = useState<Shown | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const view = viewDemo(model, filter);
  const customers = new Map(model.customers.map((c) => [c.id, c]));
  const feedback = useFeedback(model, scope);
  const onFinding: OnFinding = { show: setShown, wrong: feedback.ask, marked: feedback.marked };
  const drafts = useDrafts();

  const params = useAddress();
  const beside = useBeside();
  const slugs = themeSlugs(model.themes, scope === "live");
  const place: Place = PLACES.find((name) => name === params.get("view")) ?? "themes";
  const named = view.problems.find((theme) => slugs[theme.key] === params.get("theme"));
  const selected = named ?? view.problems[0];
  const panel = params.get("panel");
  // Where the theme follows the list, naming one opens it full screen.
  const themeOpen = place === "themes" && Boolean(named) && !beside;

  /** Set by a press that chooses a theme: the focus goes to its heading once it is drawn. */
  const toHeading = useRef(false);
  const focusTheme = () => document.getElementById(beside ? "panel-said" : "theme-said")?.focus();
  useEffect(() => {
    if (!toHeading.current) return;
    toHeading.current = false;
    focusTheme();
  });

  // Back must not drag the page to where it once was: what is shown changes in place.
  useEffect(() => {
    const was = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => void (window.history.scrollRestoration = was);
  }, []);

  function startOfView() {
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
  }
  // A page opened on ?view= first draws the default view for an instant and then the one in the address. That is not the visitor changing
  // view: only a step in the history is (a press, or Back), and the focus, with its ring, goes to the heading for that alone.
  const stepped = useRef(false);
  useEffect(() => subscribeAddress(() => void (stepped.current = true)), []);
  const drawn = useRef(place);
  useEffect(() => {
    if (drawn.current === place) return;
    drawn.current = place;
    if (!stepped.current) return;
    stepped.current = false;
    startOfView();
  }, [place]);

  useEffect(() => {
    if (!shown) return;
    dialog.current?.showModal();
    dialog.current?.querySelector("mark")?.scrollIntoView({ block: "center" });
  }, [shown]);

  /** One step on from here, with one part of the address set. */
  const open = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(name, value);
    goTo(next);
  };

  const actions: Actions = {
    toggle: (tag, value) => setFilter((now) => ({ ...now, [tag]: now[tag].includes(value) ? now[tag].filter((v) => v !== value) : [...now[tag], value] })),
    clear: (tag) => setFilter((now) => (tag ? { ...now, [tag]: [] } : NONE)),
    download: () => saveFile(DEMO.brief.file, "text/markdown", brief(model, filter)),
    show: setShown,
    wrong: feedback.ask,
    menu: () => setMenuOpen((now) => !now),
    go(to) {
      if (to === place) return startOfView();
      goTo(new URLSearchParams(to === "themes" ? {} : { view: to }));
    },
    choose(key) {
      if (params.get("theme") === slugs[key]) return focusTheme();
      toHeading.current = true;
      goTo(new URLSearchParams({ theme: slugs[key] }));
    },
    findings: () => open("panel", "findings"),
    calls: () => open("panel", "calls"),
    loose: () => open("panel", "loose"),
    add: () => goTo(new URLSearchParams({ add: "1" })),
  };

  const finding = (f: DemoFinding, where: string) => {
    const customer = customers.get(f.customerId)!;
    const who = `${where}-who-${f.id}`;
    const parts = quoteParts(model.calls[f.customerId], f);
    return (
      <li key={f.id} className="border-t border-edge px-4 py-5 sm:px-5">
        <p className="flex flex-wrap gap-2">
          <span className="k-pill k-neu">{DEMO.kinds[f.kind]}</span>
          {f.kind !== "praise" && <span className="k-pill k-neu">{f.severity ? DEMO.severities[f.severity] : DEMO.notRated}</span>}
        </p>
        <p className="mt-2 text-ink-2">{f.summary}</p>
        <figure className="mt-3 border-l-2 border-accent pl-4">
          <QuoteText
            parts={parts}
            className="text-base leading-[26px] text-ink"
            after={(part) => (
              <button type="button" className="ds-link" aria-describedby={who} onClick={() => setShown({ customerId: f.customerId, lines: part.lines })}>
                {DEMO.showInCall}
              </button>
            )}
          />
          <figcaption id={who} className="k-meta mt-2">
            <span data-who className="font-medium text-ink">
              {customer.name}
            </span>
            {[customer.tags.plan, model.countries[customer.tags.country], DEMO.lines(f.lines)].filter(Boolean).map((part) => ` · ${part}`)}
          </figcaption>
        </figure>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {parts.length === 1 && (
            <button type="button" className="k-btn2" aria-describedby={who} onClick={() => setShown(f)}>
              {DEMO.showInCall}
            </button>
          )}
          <button type="button" className="ds-link" aria-describedby={who} onClick={() => feedback.ask(f)}>
            {FEEDBACK.button}
          </button>
          {feedback.of(f.id) && <span className="k-pill k-neu">{FEEDBACK.marked(feedback.of(f.id)!.reason)}</span>}
        </div>
      </li>
    );
  };

  /** One theme that opens to its findings. The browser's own disclosure: it works by keyboard with no code of ours. */
  const row = (id: string, title: ReactNode, facts: string, score: string | null, items: DemoFinding[], open = false, Heading: "h2" | "h3" = "h3") => (
    <details key={id} id={id} open={open} className="group k-card scroll-mt-4 p-0!">
      {/* A grid, so that the heading is the summary's own child: HTML does not allow one inside a span. */}
      <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-3xl px-4 py-4 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="row-span-2 text-ink-3 transition-transform group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
        <Heading className="col-start-2 font-semibold text-ink">{title}</Heading>
        <span className="k-meta col-start-2 row-start-2">{facts}</span>
        {score && <span className="col-start-3 row-span-2 row-start-1 font-semibold tabular-nums text-ink">{score}</span>}
      </summary>
      <ul>{items.map((f) => finding(f, "all"))}</ul>
    </details>
  );

  const facts = (theme: (typeof view.problems)[number]) => `${DEMO.customers(theme.customers)} · ${DEMO.findings(theme.findings)} · ${mixText(theme.mix)}`;

  const quotes = (
    <>
      {view.problems.length > 0 && (
        <section aria-labelledby="all">
          <h2 id="all" className="k-h">
            {DEMO.allThemes}
          </h2>
          <div className="mt-3 space-y-2">{view.problems.map((theme, i) => row(`theme-${theme.key}`, `${i + 1}. ${theme.name}`, facts(theme), DEMO.score(scoreText(theme.score)), theme.items, i === 0))}</div>
        </section>
      )}

      {view.praise.length > 0 && (
        <section aria-labelledby="praise">
          <h2 id="praise" className="k-h">
            {DEMO.praise}
          </h2>
          <div className="mt-3 space-y-2">
            {view.praise.map((theme) => row(`praise-${theme.key}`, theme.name, `${DEMO.customers(theme.customers)} · ${DEMO.findings(theme.findings)}`, null, theme.items))}
          </div>
        </section>
      )}

      {/* A checked finding the model's grouping left out is still the customer's words: it is shown, not lost. */}
      {view.ungrouped.length > 0 && <section>{row("ungrouped", DEMO.ungrouped, DEMO.findings(view.ungrouped.length), null, view.ungrouped, view.problems.length === 0, "h2")}</section>}
    </>
  );

  const call = shown ? model.calls[shown.customerId] : [];

  return (
    <>
      <Overview
        model={model}
        filter={filter}
        actions={actions}
        place={place}
        chosen={selected?.key}
        menuOpen={menuOpen}
        marked={feedback.marked}
        topBar={
          <div className="flex flex-wrap items-center justify-end gap-3">
            {extra}
            <SiteMenu />
            <ThemeSwitch />
          </div>
        }
        under={
          (examples || ask) && (
            <>
              {examples && <AskExamples examples={examples} model={model} counted={filter.plan.length + filter.country.length > 0 ? { shown: view.calls, all: model.customers.length } : null} {...onFinding} />}
              {ask?.(onFinding)}
            </>
          )
        }
        quotes={quotes}
        revenue={<RevenueView model={model} themes={view.problems} scope={scope} />}
        spec={
          view.problems.length > 0 && (
            <SpecView
              model={model}
              filter={filter}
              themes={view.problems}
              drafts={drafts}
              prepared={specs}
              access={access}
              on={onFinding}
              wrongClaim={feedback.askClaim}
              claimMarked={(claim) => Boolean(feedback.ofClaim(claim))}
            />
          )
        }
      >
        <FeedbackCard feedback={feedback} />
      </Overview>

      <Drawer id="theme" open={themeOpen} title={themeOpen ? DEMO.saidAbout(selected.name) : ""} closeLabel={DEMO.backToThemes} onClose={() => leave("theme", "panel")}>
        {themeOpen && (
          <div className="px-4 pb-6">
            <ThemePanel model={model} theme={selected} actions={actions} marked={feedback.marked} id="theme" />
          </div>
        )}
      </Drawer>

      <Drawer id="findings" open={panel === "findings" && Boolean(selected)} title={selected?.name ?? ""} closeLabel={DEMO.close} onClose={() => leave("panel")}>
        {selected && (
          <>
            <p className="k-meta px-4 py-3 sm:px-5">{`${facts(selected)} · ${DEMO.score(scoreText(selected.score))}`}</p>
            <ul>{selected.items.map((f) => finding(f, "drawer"))}</ul>
          </>
        )}
      </Drawer>

      <Drawer id="loose" open={panel === "loose" && view.ungrouped.length > 0} title={DEMO.ungrouped} closeLabel={DEMO.close} onClose={() => leave("panel")}>
        <ul>{view.ungrouped.map((f) => finding(f, "loose"))}</ul>
      </Drawer>

      <Drawer id="calls" open={panel === "calls"} title={DEMO.callCount(view.calls)} closeLabel={DEMO.close} onClose={() => leave("panel")}>
        <ul className="px-4 py-2">
          {model.customers
            .filter((customer) => matches(customer, filter))
            .map((customer) => (
              <li key={customer.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-edge py-3 last:border-0">
                <button type="button" className="k-btn2" onClick={() => setShown({ customerId: customer.id, lines: [] })}>
                  {DEMO.callWith(customer.name)}
                </button>
                <span className="k-meta">{[customer.tags.plan, model.countries[customer.tags.country]].filter(Boolean).join(", ")}</span>
              </li>
            ))}
        </ul>
      </Drawer>

      <WrongDialog feedback={feedback} model={model} />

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
