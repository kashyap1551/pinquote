import Link from "next/link";
import type { ReactNode } from "react";
import { brief, briefQuotes, mixText, scoreLine, scoreText } from "../../demo/brief";
import { planSplit, quoteCount, viewDemo, type DemoFinding, type DemoModel, type ProblemView } from "../../demo/view";
import { Icon, type IconName } from "../icons";
import { DEMO, FEEDBACK, UI } from "../wording";

// The demo's first screen, as in the approved mockups: sidebar, answer, number cards, themes, quotes, plan ring and brief preview.
// The demo gives it handlers; the home page draws it with none, as a picture. It holds no state, so it can be drawn on the server too:
// a handler is made only when one was given.

export type Tag = "plan" | "country";
export type Selected = Record<Tag, string[]>;

export const NONE: Selected = { plan: [], country: [] };

export type Actions = {
  toggle: (tag: Tag, value: string) => void;
  clear: (tag?: Tag) => void;
  download: () => void;
  openTheme: (id: string) => void;
  show: (finding: DemoFinding) => void;
  wrong: (finding: DemoFinding) => void;
  menu: () => void;
};

type Props = {
  model: DemoModel;
  filter: Selected;
  actions?: Actions;
  /** The sidebar is unfolded, on a narrow screen. */
  menuOpen?: boolean;
  /** Ids of findings the visitor marked as wrong. */
  marked?: ReadonlySet<string>;
  topBar?: ReactNode;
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

function Sidebar({ actions, menuOpen, hasThemes, live }: { actions?: Actions; menuOpen?: boolean; hasThemes: boolean; live: boolean }) {
  // The ways off this page. Live results are already on the page that adds calls.
  const pages: { href: string; icon: IconName; label: string }[] = [
    ...(live ? [] : [{ href: "/add", icon: "plus" as const, label: DEMO.nav.add }]),
    { href: "/privacy", icon: "shield", label: DEMO.nav.privacy },
  ];
  const links: { href: string; icon: IconName; label: string }[] = [
    { href: "#themes", icon: "layers", label: DEMO.nav.themes },
    // A link is shown only when the place it leads to is on the page.
    ...(hasThemes
      ? [
          { href: "#all-themes", icon: "quote" as const, label: DEMO.nav.quotes },
          { href: "#brief", icon: "file" as const, label: DEMO.nav.brief },
        ]
      : []),
  ];
  return (
    <header
      className={`glass m-2.5 mb-0 flex flex-col gap-1 p-3 @4xl:m-3.5 @4xl:mr-0 @4xl:w-[220px] @4xl:shrink-0 @4xl:py-[18px] ${actions ? "@4xl:sticky @4xl:top-3.5 @4xl:h-[calc(100dvh-28px)] @4xl:self-start @4xl:overflow-y-auto" : "@4xl:h-[972px]"}`}
    >
      <div className="flex items-center justify-between gap-3 @4xl:px-2.5 @4xl:pb-[22px]">
        {actions ? (
          <Link href="/" prefetch={false} className="rounded-lg">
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
          {links.map(({ href, icon, label }, i) => {
            const inside = (
              <>
                <Icon name={icon} />
                {label}
              </>
            );
            return actions ? (
              <a key={href} href={href} className="k-navi" aria-current={i === 0 ? "page" : undefined} onClick={menuOpen ? actions.menu : undefined}>
                {inside}
              </a>
            ) : (
              <span key={href} className="k-navi" aria-current={i === 0 ? "page" : undefined}>
                {inside}
              </span>
            );
          })}
          {pages.map(({ href, icon, label }) =>
            actions ? (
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

function NumberCard({ id, icon, aside, figure, label, hero }: { id: string; icon: IconName; aside: ReactNode; figure: string; label: string; hero?: boolean }) {
  return (
    <div data-card={id} className={`k-card p-4! @2xl:p-5! ${hero ? "k-hero k-gradient" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="k-tile">
          <Icon name={icon} />
        </span>
        {aside}
      </div>
      <p data-figure className="mt-4 font-serif text-[28px] leading-8 tabular-nums @2xl:text-[40px] @2xl:leading-[44px]">
        {figure}
      </p>
      <p className={`text-[13px] leading-[18px] ${hero ? "" : "text-ink-2"}`}>{label}</p>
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
      <button type="button" className="ds-chip" aria-pressed={filter[tag].length === 0} onClick={actions && (() => actions.clear(tag))}>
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

/** One theme: its name, a bar and the number of customers. The top three say more. */
function ThemeRow({ theme, topScore, first, detail, actions }: { theme: ProblemView; topScore: number; first: boolean; detail: boolean; actions?: Actions }) {
  return (
    // Each row is its own grid, so side by side no column may take its width from its words: every row's bar gets the same track. Long words wrap.
    <li className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 rounded-md py-1.5 @lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)_7.5em]">
      <h3 className={`col-start-1 row-start-1 wrap-anywhere ${first ? "font-semibold" : ""} text-ink`}>
        {/* The whole row is the target: the button's box is stretched over it. */}
        <button type="button" className="text-left after:absolute after:inset-0" onClick={actions && (() => actions.openTheme(`theme-${theme.key}`))}>
          {theme.name}
        </button>
      </h3>
      <span aria-hidden="true" className="col-span-2 row-start-2 @lg:col-span-1 @lg:col-start-2 @lg:row-start-1">
        <span data-bar={theme.name} className={`block h-3.5 rounded bg-accent ${first ? "" : "opacity-40"}`} style={{ width: `${(100 * theme.score) / topScore}%` }} />
      </span>
      <p className={`col-start-2 row-start-1 min-w-[84px] text-right tabular-nums @lg:col-start-3 ${first ? "font-semibold text-ink" : "text-ink-2"}`}>{DEMO.customers(theme.customers)}</p>
      {/* Every row says its score, the number its bar draws. */}
      <p className="k-meta col-span-full flex flex-wrap gap-x-3">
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

function PlanRing({ model, theme }: { model: DemoModel; theme: ProblemView }) {
  const split = planSplit(model, theme);
  // Three colours that stand out from the card. Live calls can bring more plans than that: then the third share is all the others together.
  const shares: { plan: string | null; customers: number }[] =
    split.length > 3 ? [...split.slice(0, 2), { plan: null, customers: split.slice(2).reduce((sum, share) => sum + share.customers, 0) }] : split;
  const round = 2 * Math.PI * 34;
  const colour = ["var(--accent)", "var(--ink-tertiary)", "var(--border-control)"];
  const gap = shares.length > 1 ? 2 : 0;
  return (
    <section aria-labelledby="who" className="k-card flex flex-[1_1_300px] flex-wrap items-center gap-5">
      {/* The list beside it says the same in words. */}
      <svg viewBox="0 0 84 84" className="size-[110px] shrink-0" aria-hidden="true">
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
        <h2 id="who" className="k-h">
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

/** The start of the very file "Download the brief" saves: the first theme, and the next one's heading. Each line is cut to one line of the page. */
function BriefPreview({ text }: { text: string }) {
  const lines = text.split("\n");
  const from = lines.findIndex((line) => line.startsWith("### "));
  const next = lines.findIndex((line, i) => i > from && line.startsWith("### "));
  const shown = lines.slice(from, next < 0 ? undefined : next + 1).filter((line) => line !== "" && line !== ">");
  return (
    <section id="brief" aria-labelledby="preview" className="k-card flex-[2_1_480px] scroll-mt-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="preview" className="k-h">
          {DEMO.preview}
        </h2>
        <span className="k-pill k-neu">{DEMO.markdown}</span>
      </div>
      <div data-preview className="rounded-lg bg-sunken px-4 py-3.5 font-mono text-[13px] leading-[21px] text-ink-2">
        {shown.map((line, i) => (
          <p key={i} className={`truncate ${line.startsWith("#") ? "font-semibold text-ink not-first:mt-1.5" : ""}`}>
            {line}
          </p>
        ))}
      </div>
    </section>
  );
}

export function Overview({ model, filter, actions, menuOpen, marked, topBar, children }: Props) {
  const view = viewDemo(model, filter);
  const customers = new Map(model.customers.map((c) => [c.id, c]));
  const [top] = view.problems;
  const quotes = quoteCount(view);
  const empty = quotes === 0;
  // The home page's picture adds no second "main" landmark and no second first-level heading to that page.
  const Main = actions ? "main" : "div";
  const Title = actions ? "h1" : "p";
  const rows = (themes: ProblemView[], from: number) =>
    themes.map((theme, i) => <ThemeRow key={theme.key} theme={theme} topScore={top.score} first={from + i === 0} detail={from === 0} actions={actions} />);

  return (
    <div className="app-ground">
      <div className="@container">
        <div className="flex flex-col @4xl:min-h-dvh @4xl:flex-row">
          <Sidebar actions={actions} menuOpen={menuOpen} hasThemes={Boolean(top)} live={model.label !== undefined} />
          <Main className="@container flex min-w-0 flex-1 flex-col gap-[22px] px-4 pt-3 pb-8 @4xl:pt-[18px] @4xl:pr-7 @4xl:pl-5">
            {topBar}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0 flex-[1_1_420px]">
                {model.label && <p className="k-pill k-neu mb-2">{model.label}</p>}
                {/* Live mode moves the focus here when its results arrive. */}
                <Title tabIndex={actions ? -1 : undefined} className="font-serif text-[32px] leading-9 tracking-[-0.01em] text-ink @2xl:text-[40px] @2xl:leading-[44px]">
                  {top ? DEMO.cameUp(top.name, top.customers, view.calls) : DEMO.heading}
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

            <div className="grid grid-cols-2 gap-3 @4xl:grid-cols-4 @4xl:gap-4">
              <NumberCard
                hero
                id="top"
                icon="layers"
                aside={<span className="text-[13px] font-medium">{DEMO.topTheme}</span>}
                figure={DEMO.customers(top?.customers ?? 0)}
                label={top?.name ?? ""}
              />
              <NumberCard id="calls" icon="phone" aside={null} figure={DEMO.callCount(view.calls)} label={DEMO.callsNote} />
              <NumberCard
                id="quotes"
                icon="quote"
                aside={!empty && <span className="k-pill k-up">{DEMO.allVerified}</span>}
                figure={DEMO.quoteCount(quotes)}
                label={DEMO.quotesNote}
              />
              <NumberCard
                id="ungrouped"
                icon="minus"
                aside={view.ungrouped.length > 0 && <span className="k-pill k-neu">{DEMO.worthALook}</span>}
                figure={DEMO.findings(view.ungrouped.length)}
                label={DEMO.ungrouped}
              />
            </div>

            <div className="flex flex-wrap items-stretch gap-4">
              <div id="themes" className="k-card @container flex-[3_1_520px] scroll-mt-4">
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
                  {empty && filter.plan.length + filter.country.length > 0 ? (
                    <p className="mt-4 text-ink">{DEMO.empty}</p>
                  ) : !top ? (
                    <p className="mt-4 text-ink-2">{DEMO.noProblems}</p>
                  ) : (
                    <ol className="mt-4 space-y-1">{rows(view.problems.slice(0, 3), 0)}</ol>
                  )}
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
                {top && <p className="k-meta mt-3">{scoreLine()}</p>}
                <div className="mt-4 space-y-2 border-t border-edge pt-4">
                  <Chips tag="country" model={model} filter={filter} actions={actions} />
                  <div className="flex min-h-5 flex-wrap items-center gap-3">
                    <p role="status" className="k-meta">
                      {DEMO.counting(view.calls, model.customers.length)}
                    </p>
                    {filter.plan.length + filter.country.length > 0 && (
                      <button type="button" className="ds-link" onClick={actions && (() => actions.clear())}>
                        {DEMO.clear}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {top && (
                <section aria-labelledby="said" className="k-card flex-[2_1_340px]">
                  <div className="mb-1 flex items-start justify-between gap-3">
                    <h2 id="said" className="k-h">
                      {DEMO.saidAbout(top.name)}
                    </h2>
                    <button type="button" className="ds-link shrink-0 leading-6" aria-describedby="said" onClick={actions && (() => actions.openTheme(`theme-${top.key}`))}>
                      {DEMO.allOf(top.items.length)}
                    </button>
                  </div>
                  <ul>
                    {briefQuotes(top).map((finding) => {
                      const customer = customers.get(finding.customerId)!;
                      return (
                        <li key={finding.id} className="border-t border-edge py-3.5">
                          <blockquote className="text-[15px] leading-[23px] text-ink">
                            <span aria-hidden="true" className="font-bold text-accent">
                              “
                            </span>
                            {finding.quote}
                          </blockquote>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <p id={`said-${finding.id}`} className="k-meta">
                              <span className="font-medium text-ink">{customer.name}</span>
                              {[customer.tags.plan, model.countries[customer.tags.country]].filter(Boolean).map((tag) => `, ${tag}`)}
                            </p>
                            <span className="k-pill k-up h-5!">{DEMO.verified}</span>
                            {marked?.has(finding.id) && <span className="k-pill k-neu h-5!">{FEEDBACK.markedShort}</span>}
                            <button type="button" className="ds-link ml-auto" aria-describedby={`said-${finding.id}`} onClick={actions && (() => actions.show(finding))}>
                              {DEMO.showInCall}
                            </button>
                            <button type="button" className="ds-link" aria-describedby={`said-${finding.id}`} onClick={actions && (() => actions.wrong(finding))}>
                              {FEEDBACK.button}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>

            {top && (
              <div className="flex flex-wrap items-stretch gap-4">
                <PlanRing model={model} theme={top} />
                <BriefPreview text={brief(model, filter)} />
              </div>
            )}

            {children}
          </Main>
        </div>
      </div>
    </div>
  );
}
