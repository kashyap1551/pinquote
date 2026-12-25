import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { brief, briefQuotes, mixText, noTheme, scoreLine, scoreText } from "../../demo/brief";
import { quoteParts } from "../../lib/evidence/verify";
import { planSplit, quoteCount, viewDemo, type DemoFinding, type DemoModel, type ProblemView } from "../../demo/view";
import { Footer } from "../Chrome";
import { Icon, type IconName } from "../icons";
import { QuoteText } from "../QuoteText";
import { DEMO, FEEDBACK, UI } from "../wording";

// The demo's main screen, as in the approved mockups: sidebar, answer, number cards, themes with the chosen one beside them, and the other
// views. The demo gives it handlers; the home page draws it with none, as a picture. It holds no state, so it can be drawn on the server too:
// a handler is made only when one was given.

export type Tag = "plan" | "country";
export type Selected = Record<Tag, string[]>;

export const NONE: Selected = { plan: [], country: [] };

/** The views of the main pane. */
export type Place = "themes" | "quotes" | "brief" | "revenue" | "spec";

export type Actions = {
  toggle: (tag: Tag, value: string) => void;
  clear: (tag?: Tag) => void;
  download: () => void;
  /** Open the call with these lines marked. */
  show: (shown: { customerId: string; lines: readonly string[] }) => void;
  wrong: (finding: DemoFinding) => void;
  menu: () => void;
  go: (place: Place) => void;
  /** Show this theme beside the list. */
  choose: (key: number) => void;
  /** Open every finding of the theme that is shown. */
  findings: () => void;
  /** Open the list of the calls. */
  calls: () => void;
  /** Open the form that adds calls, over the results that are kept (live mode). */
  add: () => void;
  /** Open the findings that are in no theme. */
  loose: () => void;
};

type Props = {
  model: DemoModel;
  filter: Selected;
  actions?: Actions;
  place?: Place;
  /** The chosen theme's key. Left out, or not among those shown: the top one. */
  chosen?: number;
  /** The sidebar is unfolded, on a narrow screen. */
  menuOpen?: boolean;
  /** Ids of findings the visitor marked as wrong. */
  marked?: ReadonlySet<string>;
  topBar?: ReactNode;
  /** Under the list of themes. */
  under?: ReactNode;
  /** The Quotes view. */
  quotes?: ReactNode;
  /** The Revenue view. */
  revenue?: ReactNode;
  /** The Spec view. */
  spec?: ReactNode;
  /** Under the view, whichever it is. */
  children?: ReactNode;
};

export function Brand() {
  return (
    <span className="flex items-center gap-2.5 text-base font-semibold tracking-[-0.01em] text-ink">
      <span className="k-logo">
        <Icon name="quote" />
      </span>
      {UI.title}
    </span>
  );
}

function Sidebar({ actions, menuOpen, place, hasQuotes, live }: { actions?: Actions; menuOpen?: boolean; place: Place; hasQuotes: boolean; live: boolean }) {
  // The ways off this page, the same on every page. Over live results "Add calls" opens the form on this page, with the calls kept.
  const pages: { href: string; icon: IconName; label: string }[] = [
    { href: live ? "/add?add=1" : "/add", icon: "plus", label: DEMO.nav.add },
  ];
  const views: { to: Place; icon: IconName }[] = [
    { to: "themes", icon: "layers" },
    // A view is offered only when there is something in it.
    ...(hasQuotes
      ? [
          { to: "quotes" as const, icon: "quote" as const },
          { to: "brief" as const, icon: "file" as const },
          { to: "revenue" as const, icon: "bars" as const },
          { to: "spec" as const, icon: "pencil" as const },
        ]
      : []),
  ];
  function follow(event: MouseEvent, to: Place) {
    // A press that asks for a new tab or window is the browser's.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    actions!.go(to);
    if (menuOpen) actions!.menu();
  }
  return (
    <header
      className={`glass m-2.5 mb-0 flex flex-col gap-1 p-3 @4xl:m-3.5 @4xl:mr-0 @4xl:w-[220px] @4xl:shrink-0 @4xl:py-[18px] ${actions ? "@4xl:sticky @4xl:top-3.5 @4xl:h-[calc(100dvh-28px)] @4xl:self-start @4xl:overflow-y-auto" : "@4xl:h-[972px]"}`}
    >
      <div className="flex items-center justify-between gap-3 @4xl:px-2.5 @4xl:pb-[22px]">
        {actions ? (
          <Link href="/" prefetch={false} className="inline-flex min-h-10 items-center rounded-lg">
            <Brand />
          </Link>
        ) : (
          <Brand />
        )}
        {/* A toggle that stands on the glass, not on a card, takes the control border. */}
        <button type="button" className="k-btn2 border-control! @4xl:hidden!" aria-expanded={menuOpen ?? false} aria-controls="side" onClick={actions?.menu}>
          <Icon name="menu" />
          {DEMO.nav.menu}
        </button>
      </div>
      <div id="side" className={`${menuOpen ? "flex" : "hidden"} flex-1 flex-col gap-1 pt-3 @4xl:flex @4xl:pt-0`}>
        <nav aria-label={DEMO.nav.label} className="flex flex-col gap-1">
          {views.map(({ to, icon }) => {
            const inside = (
              <>
                <Icon name={icon} />
                {DEMO.nav[to]}
              </>
            );
            return actions ? (
              <a key={to} href={to === "themes" ? "?" : `?view=${to}`} className="k-navi" aria-current={to === place ? "page" : undefined} data-qa-skip={to === place ? "the view already shown" : undefined} onClick={(event) => follow(event, to)}>
                {inside}
              </a>
            ) : (
              <span key={to} className="k-navi" aria-current={to === place ? "page" : undefined}>
                {inside}
              </span>
            );
          })}
          {pages.map(({ href, icon, label }) =>
            actions && live && href.startsWith("/add") ? (
              <a
                key={href}
                href={href}
                className="k-navi"
                onClick={(event) => {
                  // A press that asks for a new tab or window is the browser's.
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  actions.add();
                  if (menuOpen) actions.menu();
                }}
              >
                <Icon name={icon} />
                {label}
              </a>
            ) : actions ? (
              <Link key={href} href={href} prefetch={false} className="k-navi">
                <Icon name={icon} />
                {label}
              </Link>
            ) : (
              <span key={href} className="k-navi">
                <Icon name={icon} />
                {label}
              </span>
            ),
          )}
        </nav>
        <div className="k-card mt-3 rounded-2xl! p-4! @4xl:mt-auto">
          <p className="font-semibold text-ink">{DEMO.exactTitle}</p>
          <p className="k-meta mt-1">{DEMO.exactText}</p>
        </div>
      </div>
    </header>
  );
}

/** One number. With `open`, the whole card is a button that opens what it counts; with nothing to open, it is only a card. */
function NumberCard({ id, icon, aside, figure, label, hero, open }: { id: string; icon: IconName; aside: ReactNode; figure: string; label: string; hero?: boolean; open?: () => void }) {
  const [figureId, labelId] = [`card-${id}-figure`, `card-${id}-label`];
  return (
    <div data-card={id} className={`k-card relative p-4! @2xl:p-5! ${hero ? "k-hero k-gradient" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="k-tile">
          <Icon name={icon} />
        </span>
        <span className="flex items-center gap-2">
          {aside}
          {/* The card is a button: the arrow says so, on a phone too, where there is no hover (PQ-41, issue 9 of the walk). */}
          {open && (
            <span data-opens className={hero ? "" : "text-accent"}>
              <Icon name="arrow" />
            </span>
          )}
        </span>
      </div>
      <p id={figureId} data-figure className="mt-4 font-serif text-[28px] leading-8 tabular-nums @2xl:text-[40px] @2xl:leading-[44px]">
        {figure}
      </p>
      <p id={labelId} className={`text-[13px] leading-[18px] ${hero ? "" : "text-ink-2"}`}>
        {label}
      </p>
      {open && <button type="button" className="absolute inset-0 rounded-3xl focus-visible:-outline-offset-3" aria-labelledby={[figureId, labelId].join(" ")} onClick={open} />}
    </div>
  );
}

/** One tag's chips: "All" first, then each value. Every press recounts the whole page. */
function Chips({ tag, model, filter, actions }: { tag: Tag; model: DemoModel; filter: Selected; actions?: Actions }) {
  const options =
    tag === "plan"
      ? [...new Set(model.customers.map((c) => c.tags.plan))].map((value) => ({ value, label: value }))
      : Object.entries(model.countries)
          .map(([value, label]) => ({ value, label }))
          .sort((a, b) => a.label.localeCompare(b.label, "en"));
  // Live calls may leave out a plan or a country: then there is nothing to filter by.
  const named = options.filter(({ value }) => value);
  if (named.length === 0) return null;
  return (
    <div role="group" aria-label={DEMO[tag]} className="flex flex-wrap gap-1.5">
      <button type="button" className="ds-chip" aria-pressed={filter[tag].length === 0} data-qa-skip={filter[tag].length === 0 ? "already chosen" : undefined} onClick={actions && (() => actions.clear(tag))}>
        {tag === "plan" ? DEMO.allPlans : DEMO.allCountries}
      </button>
      {named.map(({ value, label }) => (
        <button key={value} type="button" className="ds-chip" aria-pressed={filter[tag].includes(value)} onClick={actions && (() => actions.toggle(tag, value))}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** How many calls are counted under the filters, and the way back to all of them. */
function Counting({ model, filter, calls, actions }: { model: DemoModel; filter: Selected; calls: number; actions?: Actions }) {
  return (
    <div className="flex min-h-5 flex-wrap items-center gap-3">
      <p role="status" className="k-meta">
        {DEMO.counting(calls, model.customers.length)}
      </p>
      {filter.plan.length + filter.country.length > 0 && (
        <button type="button" className="ds-link" onClick={actions && (() => actions.clear())}>
          {DEMO.clear}
        </button>
      )}
    </div>
  );
}

/** One theme: its name, a bar and the number of customers. The top three say more. A press shows the theme beside the list. */
function ThemeRow({ theme, topScore, first, detail, chosen, actions }: { theme: ProblemView; topScore: number; first: boolean; detail: boolean; chosen: boolean; actions?: Actions }) {
  return (
    // Each row is its own grid, so side by side no column may take its width from its words: every row's bar gets the same track. Long words wrap.
    <li className={`relative -mx-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 rounded-md px-2 py-1.5 @lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)_7.5em] ${chosen ? "bg-accent-soft" : "hover:bg-(--surface-hover)"}`}>
      <h3 className={`col-start-1 row-start-1 wrap-anywhere ${first ? "font-semibold" : ""} text-ink`}>
        {/* The whole row is the target: the button's box is stretched over it. */}
        <button type="button" className="text-left after:absolute after:inset-0" aria-current={chosen ? "true" : undefined} onClick={actions && (() => actions.choose(theme.key))}>
          {theme.name}
        </button>
      </h3>
      <span aria-hidden="true" className="col-span-2 row-start-2 @lg:col-span-1 @lg:col-start-2 @lg:row-start-1">
        <span data-bar={theme.name} className={`block h-3.5 rounded bg-accent ${first ? "" : "opacity-40"}`} style={{ width: `${(100 * theme.score) / topScore}%` }} />
      </span>
      <p className={`col-start-2 row-start-1 min-w-[84px] text-right tabular-nums @lg:col-start-3 ${first ? "font-semibold text-ink" : "text-ink-2"}`}>{DEMO.customers(theme.customers)}</p>
      {/* Every row says its score, the number its bar draws. */}
      <p className={`col-span-full flex flex-wrap gap-x-3 ${chosen ? "text-[13px] leading-[18px] tabular-nums text-ink" : "k-meta"}`}>
        {detail && (
          <>
            <span>{DEMO.findings(theme.findings)}</span>
            <span>{mixText(theme.mix)}</span>
          </>
        )}
        <span className="font-semibold text-ink tabular-nums">{DEMO.score(scoreText(theme.score))}</span>
      </p>
    </li>
  );
}

function PlanRing({ model, theme, id }: { model: DemoModel; theme: ProblemView; id: string }) {
  const split = planSplit(model, theme);
  // Three colours that stand out from the card. Live calls can bring more plans than that: then the third share is all the others together.
  const shares: { plan: string | null; customers: number }[] =
    split.length > 3 ? [...split.slice(0, 2), { plan: null, customers: split.slice(2).reduce((sum, share) => sum + share.customers, 0) }] : split;
  const round = 2 * Math.PI * 34;
  const colour = ["var(--accent)", "var(--ink-tertiary)", "var(--border-control)"];
  const gap = shares.length > 1 ? 2 : 0;
  return (
    <section aria-labelledby={id} className="flex flex-wrap items-center gap-5 border-t border-edge pt-4">
      {/* The list beside it says the same in words. */}
      <svg viewBox="0 0 84 84" className="size-[96px] shrink-0" aria-hidden="true">
        {shares.map((share, i) => {
          const length = (share.customers / theme.customers) * round;
          const before = (shares.slice(0, i).reduce((sum, s) => sum + s.customers, 0) / theme.customers) * round;
          return (
            <circle
              key={i}
              cx="42"
              cy="42"
              r="34"
              transform="rotate(-90 42 42)"
              fill="none"
              strokeWidth="12"
              stroke={colour[i]}
              strokeDasharray={`${length - gap} ${round - length + gap}`}
              strokeDashoffset={-before}
            />
          );
        })}
        <text x="42" y="47" textAnchor="middle" fill="var(--ink)" fontSize="16" fontWeight="600">
          {theme.customers}
        </text>
      </svg>
      <div className="min-w-0 flex-[1_1_150px]">
        <h2 id={id} className="k-h">
          {DEMO.whoRaised(theme.name)}
        </h2>
        <ul className="mt-2.5 space-y-2">
          {shares.map((share, i) => (
            <li key={i} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: colour[i] }} />
              {share.plan === null ? DEMO.otherPlans : DEMO.planName(share.plan)}
              <span className="ml-auto font-semibold tabular-nums">{share.customers}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** One theme under its heading: its two quotes, who raised it, and the way to all its findings. `id` keeps two of these apart on one page. */
export function ThemePanel({ model, theme, actions, marked, id }: { model: DemoModel; theme: ProblemView; actions?: Actions; marked?: ReadonlySet<string>; id: string }) {
  const customers = new Map(model.customers.map((c) => [c.id, c]));
  return (
    <>
      <ul>
        {briefQuotes(theme).map((finding) => {
          const customer = customers.get(finding.customerId)!;
          const who = `${id}-who-${finding.id}`;
          const parts = quoteParts(model.calls[finding.customerId], finding);
          return (
            <li key={finding.id} className="border-t border-edge py-3.5">
              <QuoteText
                parts={parts}
                className="text-[15px] leading-[23px] text-ink"
                after={(part) => (
                  <button type="button" className="ds-link" aria-describedby={who} onClick={actions && (() => actions.show({ customerId: finding.customerId, lines: part.lines }))}>
                    {DEMO.showInCall}
                  </button>
                )}
              >
                {(quote) => (
                  <>
                    <span aria-hidden="true" className="font-bold text-accent">
                      “
                    </span>
                    {quote}
                    {/* Parts are closed too, so that where one ends is plain. */}
                    {parts.length > 1 && "”"}
                  </>
                )}
              </QuoteText>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <p id={who} className="k-meta">
                  <span data-who className="font-medium text-ink">
                    {customer.name}
                  </span>
                  {[customer.tags.plan, model.countries[customer.tags.country]].filter(Boolean).map((tag) => `, ${tag}`)}
                </p>
                <span className="k-pill k-up h-5!">{DEMO.verified}</span>
                {marked?.has(finding.id) && <span className="k-pill k-neu h-5!">{FEEDBACK.markedShort}</span>}
                <span className="ml-auto flex gap-4">
                  {parts.length === 1 && (
                    <button type="button" className="ds-link" aria-describedby={who} onClick={actions && (() => actions.show(finding))}>
                      {DEMO.showInCall}
                    </button>
                  )}
                  <button type="button" className="ds-link" aria-describedby={who} onClick={actions && (() => actions.wrong(finding))}>
                    {FEEDBACK.button}
                  </button>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <PlanRing model={model} theme={theme} id={`${id}-ring`} />
      <button type="button" className="k-btn2 mt-4 w-full justify-center" onClick={actions && (() => actions.findings())}>
        {DEMO.seeAll(theme.items.length)}
      </button>
    </>
  );
}

/** What the brief's escapes (`md()` in brief.ts) stand for: the text as it was written. */
const unescape = (text: string) => text.replace(/\\([\\`*_[\]<>#|])/g, "$1");

// shortcut: reads only the Markdown that brief() writes (three heading levels, quotes, plain lines), not Markdown in general. Upgrade to a
// Markdown reader only if the brief gains lists, links or emphasis.
/** The brief as formatted text: the very words the file "Download the brief" saves, with its marks turned into headings and quotes. */
function BriefText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === "") continue;
    const heading = /^(#{1,3}) (.*)$/.exec(line);
    if (heading) {
      const Level = (["h3", "h4", "h5"] as const)[heading[1].length - 1];
      blocks.push(
        <Level key={i} className={heading[1].length === 1 ? "font-serif text-[28px] leading-[32px] text-ink" : "mt-3 font-semibold text-ink"}>
          {unescape(heading[2])}
        </Level>,
      );
    } else if (line.startsWith(">")) {
      // A quote runs until the first line that does not start with ">": its paragraphs are split by a bare ">".
      const run: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) run.push(lines[i++].replace(/^> ?/, ""));
      i--;
      // The last line says who; before it, the quote, or its parts with words between them (brief.ts).
      const said = run.filter((part) => part !== "");
      const who = said.pop()!;
      blocks.push(
        <blockquote key={i} className="border-l-2 border-accent pl-4">
          {said.map((part, j) =>
            part.startsWith('"') ? (
              <p key={j} className="text-ink">
                “{unescape(part.replace(/^"/, "").replace(/"$/, ""))}”
              </p>
            ) : (
              <p key={j} className="k-meta my-1">
                {unescape(part)}
              </p>
            ),
          )}
          <p className="k-meta mt-1">{unescape(who)}</p>
        </blockquote>,
      );
    } else {
      blocks.push(
        <p key={i} className="text-ink-2">
          {unescape(line)}
        </p>,
      );
    }
  }
  return <div data-preview className="space-y-2.5 rounded-lg bg-sunken px-4 py-4 text-[15px] leading-[23px]">{blocks}</div>;
}

function BriefPreview({ text }: { text: string }) {
  return (
    <section id="brief" aria-labelledby="preview" className="k-card">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="preview" className="k-h">
          {DEMO.preview}
        </h2>
        <span className="k-pill k-neu">{DEMO.markdown}</span>
      </div>
      <p data-markdown-note className="k-meta mb-3">
        {DEMO.markdownNote}
      </p>
      <BriefText text={text} />
    </section>
  );
}

export function Overview({ model, filter, actions, place = "themes", chosen, menuOpen, marked, topBar, under, quotes: quotesView, revenue, spec, children }: Props) {
  const view = viewDemo(model, filter);
  const [top] = view.problems;
  const selected = view.problems.find((theme) => theme.key === chosen) ?? top;
  const quotes = quoteCount(view);
  const empty = quotes === 0;
  const filtered = filter.plan.length + filter.country.length > 0;
  // The home page's picture adds no second "main" landmark and no second first-level heading to that page.
  const Main = actions ? "main" : "div";
  const Title = actions ? "h1" : "p";
  const rows = (themes: ProblemView[], from: number) =>
    themes.map((theme, i) => (
      <ThemeRow key={theme.key} theme={theme} topScore={top.score} first={from + i === 0} detail={from === 0} chosen={theme.key === selected.key} actions={actions} />
    ));
  const heading = place !== "themes" ? DEMO.nav[place] : top ? DEMO.cameUp(top.name, top.customers, view.calls) : DEMO.heading;
  // What a view with nothing to show says.
  const nothing = <p className="text-ink">{filtered && view.ungrouped.length === 0 ? DEMO.empty : noTheme(model, view)}</p>;

  return (
    <div className="app-ground">
      <div className="@container">
        <div className="flex flex-col @4xl:min-h-dvh @4xl:flex-row">
          <Sidebar actions={actions} menuOpen={menuOpen} place={place} hasQuotes={!empty} live={model.label !== undefined} />
          <Main className="@container flex min-w-0 flex-1 flex-col gap-[22px] px-4 pt-3 pb-8 @4xl:pt-[18px] @4xl:pr-7 @4xl:pl-5">
            {topBar}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0 flex-[1_1_420px]">
                {model.label && <p className="k-pill k-neu mb-2">{model.label}</p>}
                {/* Live mode moves the focus here when its results arrive, and so does each change of view. */}
                <Title tabIndex={actions ? -1 : undefined} className="font-serif text-[32px] leading-9 tracking-[-0.01em] text-ink @2xl:text-[40px] @2xl:leading-[44px]">
                  {heading}
                </Title>
                <p className="mt-1 text-ink-2">{model.note ?? DEMO.note(model.customers.length)}</p>
              </div>
              {!empty && (
                <button type="button" className="k-btn" onClick={actions?.download}>
                  <Icon name="download" />
                  {DEMO.download}
                </button>
              )}
            </div>

            <div hidden={place !== "themes"} className="flex flex-col gap-[22px]">
              <div className="grid grid-cols-2 gap-3 @4xl:grid-cols-4 @4xl:gap-4">
                <NumberCard
                  hero
                  id="top"
                  icon="layers"
                  aside={<span className="text-[13px] font-medium">{DEMO.topTheme}</span>}
                  figure={DEMO.customers(top?.customers ?? 0)}
                  label={top?.name ?? ""}
                  open={actions && top ? () => actions.choose(top.key) : undefined}
                />
                <NumberCard id="calls" icon="phone" aside={null} figure={DEMO.callCount(view.calls)} label={DEMO.callsNote} open={actions && view.calls > 0 ? actions.calls : undefined} />
                <NumberCard
                  id="quotes"
                  icon="quote"
                  aside={!empty && <span className="k-pill k-up">{DEMO.allVerified}</span>}
                  figure={DEMO.quoteCount(quotes)}
                  label={DEMO.quotesNote}
                  open={actions && !empty ? () => actions.go("quotes") : undefined}
                />
                <NumberCard
                  id="ungrouped"
                  icon="minus"
                  aside={view.ungrouped.length > 0 && <span className="k-pill k-neu">{DEMO.worthALook}</span>}
                  figure={DEMO.findings(view.ungrouped.length)}
                  label={DEMO.ungrouped}
                  open={actions && view.ungrouped.length > 0 ? actions.loose : undefined}
                />
              </div>

              {/* Wide enough, the chosen theme stands beside the list and stays in sight while the page scrolls. Narrower, it follows the list. */}
              <div className="grid items-start gap-4 @min-[876px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @min-[876px]:grid-rows-[auto_1fr]">
                <div id="themes" className="k-card @container">
                  <section aria-labelledby="top">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 id="top" className="k-h">
                          {DEMO.topThree}
                        </h2>
                        <p className="k-meta">
                          {DEMO.counted(
                            filter.plan,
                            filter.country.map((code) => model.countries[code]),
                          )}
                        </p>
                      </div>
                      <Chips tag="plan" model={model} filter={filter} actions={actions} />
                    </div>
                    {empty && filtered ? (
                      <p className="mt-4 text-ink">{DEMO.empty}</p>
                    ) : !top ? (
                      <p className="mt-4 text-ink-2">{noTheme(model, view)}</p>
                    ) : (
                      <ol className="mt-4 space-y-1">{rows(view.problems.slice(0, 3), 0)}</ol>
                    )}
                    {/* Under the first scores a visitor reads, not under the last row of a long list. */}
                    {top && <p className="k-meta mt-3">{scoreLine()}</p>}
                  </section>
                  {view.problems.length > 3 && (
                    <section aria-labelledby="more" className="mt-3 border-t border-edge pt-3">
                      <h2 id="more" className="k-meta font-medium">
                        {DEMO.moreThemes}
                      </h2>
                      <ol start={4} className="mt-1 space-y-1">
                        {rows(view.problems.slice(3), 3)}
                      </ol>
                    </section>
                  )}
                  <div className="mt-4 space-y-2 border-t border-edge pt-4">
                    <Chips tag="country" model={model} filter={filter} actions={actions} />
                    <Counting model={model} filter={filter} calls={view.calls} actions={actions} />
                  </div>
                </div>

                {selected && (
                  <section
                    // A new theme starts at the panel's top.
                    key={selected.key}
                    data-theme-panel
                    data-scrolls
                    aria-labelledby="panel-said"
                    className={`k-card [--beside:0] @min-[876px]:col-start-2 @min-[876px]:row-span-2 @min-[876px]:row-start-1 @min-[876px]:[--beside:1] ${actions ? "@min-[876px]:sticky @min-[876px]:top-3.5 @min-[876px]:max-h-[calc(100dvh-28px)] @min-[876px]:overflow-y-auto" : ""}`}
                  >
                    <h2 id="panel-said" tabIndex={-1} className="k-h mb-1">
                      {DEMO.saidAbout(selected.name)}
                    </h2>
                    <ThemePanel model={model} theme={selected} actions={actions} marked={marked} id="panel" />
                  </section>
                )}

                {under && <div className="min-w-0 @min-[876px]:col-start-1 @min-[876px]:row-start-2">{under}</div>}
              </div>
            </div>

            {place !== "themes" && <Counting model={model} filter={filter} calls={view.calls} actions={actions} />}
            {place === "quotes" && (empty ? nothing : quotesView)}
            {place === "brief" && (top ? <BriefPreview text={brief(model, filter)} /> : nothing)}
            {place === "revenue" && (top ? revenue : nothing)}
            {place === "spec" && (top ? spec : nothing)}

            {place !== "brief" && children}
          </Main>
        </div>
        {actions && <Footer onDemo className="px-4 pb-6 @4xl:pl-[254px]" />}
      </div>
    </div>
  );
}
