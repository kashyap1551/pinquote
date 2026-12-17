import Link from "next/link";
import { briefQuotes, scoreLine } from "../demo/brief";
import { quoteCount, viewDemo, type DemoFinding, type DemoModel } from "../demo/view";
import { quoteParts } from "../lib/evidence/verify";
import { CodeNote, Footer, HeroLinks, SiteMenu } from "./Chrome";
import { Brand, NONE, Overview } from "./demo/Overview";
import { QuoteText } from "./QuoteText";
import { DEMO, FOOTER, HOME, LIVE } from "./wording";

// The home page, in the "Editorial" look (docs/design/own-look/): always dark. Every number and quote on it is read from the model it is
// given; tests/home.test.ts holds it to that.

export function Site({ model }: { model: DemoModel }) {
  const view = viewDemo(model);
  const [top] = view.problems;
  const customers = new Map(model.customers.map((c) => [c.id, c]));
  const lit = new Set(top.customerIds);
  // The shortest quote of the top theme fits the card over the gradient.
  const first = [...top.items].sort((a, b) => a.quote.length - b.quote.length)[0];
  // The wall: four quotes from four different customers, theme by theme in their order. Each theme gives the first quote, in its brief's
  // order, that is not on the card already and whose customer is not on the wall; a theme with none is passed over.
  const wall: DemoFinding[] = [];
  for (const theme of view.problems) {
    if (wall.length === 4) break;
    const next = briefQuotes(theme, theme.items.length).find((f) => f.id !== first.id && !wall.some((other) => other.customerId === f.customerId));
    if (next) wall.push(next);
  }
  const numbers = [
    { figure: DEMO.callCount(view.calls), label: DEMO.callsNote },
    { figure: DEMO.quoteCount(quoteCount(view)), label: DEMO.quotesNote },
    { figure: DEMO.findings(view.ungrouped.length), label: DEMO.ungrouped },
  ];
  const who = (finding: DemoFinding) => customers.get(finding.customerId)!;
  const parts = (finding: DemoFinding) => quoteParts(model.calls[finding.customerId], finding);
  const verified = <span className="k-pill k-up shrink-0">{DEMO.verified}</span>;

  return (
    <div data-theme="dark" className="site min-h-dvh pb-24">
      <header className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6">
        <Brand />
        <SiteMenu />
      </header>
      <main>
        <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:gap-16 lg:pt-12">
          <div>
            <p className="rise inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[13px] text-ink-2">
              <span aria-hidden="true" className="size-[7px] rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
              {DEMO.exactTitle}
            </p>
            <h1 className="rise rise-2 mt-6 font-serif text-[40px] leading-[43px] tracking-[-0.01em] text-ink sm:text-[56px] sm:leading-[58px] lg:text-[60px] lg:leading-[62px]">{HOME.headline}</h1>
            <p className="rise rise-3 mt-6 max-w-[500px] text-[17px] leading-[27px] text-ink-2">{DEMO.note(model.customers.length)}</p>
            {/* One block, so that the load sequence still has five steps. UX-1 (PQ-57): the buttons in one row, all of one height, on a phone one under
                the other at full width; under them one small note (at most two lines), the line that the site is early, and the other links in one line. */}
            <div className="rise rise-3">
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/demo" className="k-btn h-[46px]! px-6! text-[15px] max-sm:w-full">
                  {HOME.demo}
                </Link>
                <Link href="/add" prefetch={false} className="k-btn2 h-[46px]! px-6! text-[15px] max-sm:w-full">
                  {DEMO.nav.add}
                </Link>
              </div>
              <p data-code-note className="mt-4 max-w-[560px] text-[13px] leading-[20px] text-ink-2 max-sm:text-[11px] max-sm:leading-[16px]">
                <CodeNote />
              </p>
              <p data-early-note className="mt-1 max-w-[560px] text-[13px] leading-[20px] text-ink-2 max-sm:text-[11px] max-sm:leading-[16px]">{FOOTER.early}</p>
              <HeroLinks className="mt-3" />
            </div>
          </div>

          <div className="rise rise-2 relative min-w-0">
            {/* The deep padding under the squares is where the quote card lies: it must hide none of them, for they are a count. */}
            <div data-hero className="k-gradient rounded-[30px] p-6 pb-[72px]! sm:p-7">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="rounded-full bg-(--gradient-chip) px-3 py-1 font-medium">{DEMO.topTheme}</span>
                <span>{DEMO.callCount(view.calls)}</span>
              </div>
              <p className="mt-5 font-serif text-[64px] leading-none sm:text-[84px]">{DEMO.ofAll(top.customers, view.calls)}</p>
              <p className="mt-1.5 text-base">{DEMO.customersWord(view.calls)}</p>
              <p className="text-base font-semibold">{top.name}</p>
              {/* One square for each call, lit when that call raised the top theme. The words above say the same. */}
              <div aria-hidden="true" className="mosaic mt-6 grid grid-cols-6 gap-2">
                {model.customers.map((customer, i) => (
                  <i key={customer.id} data-call={customer.id} data-lit={lit.has(customer.id)} style={{ animationDelay: `${(i % 6) * 0.4}s` }} />
                ))}
              </div>
            </div>
            <figure data-quote={first.id} className="float glass-float relative -mt-12 mr-4 p-5 sm:mr-12 lg:mr-0 lg:-ml-16 lg:w-[360px]">
              <p aria-hidden="true" className="h-7 font-serif text-[56px] leading-[56px] text-accent">
                “
              </p>
              <QuoteText parts={parts(first)} className="font-serif text-2xl leading-[30px] text-ink">
                {(quote) => (parts(first).length > 1 ? `“${quote}”` : quote)}
              </QuoteText>
              <figcaption className="mt-3 flex items-center justify-between gap-3 text-xs text-ink-2">
                <span>
                  {who(first).name}, {DEMO.planName(who(first).tags.plan)}, {DEMO.lines(first.lines)}
                </span>
                {verified}
              </figcaption>
            </figure>
          </div>
        </section>

        <section data-numbers className="mx-auto mt-20 grid max-w-[1152px] divide-white/10 border-y border-white/10 px-4 max-sm:divide-y sm:grid-cols-3 sm:divide-x sm:px-0">
          {numbers.map(({ figure, label }) => (
            <div key={label} className="py-8 sm:px-8 sm:first:pl-0">
              <p className="font-serif text-[48px] leading-[52px] text-ink lg:text-[64px] lg:leading-[64px]">{figure}</p>
              <p className="mt-2 text-ink-2">{label}</p>
            </div>
          ))}
        </section>

        {/* A picture of the product: its parts cannot be pressed or reached by keyboard, and a screen reader passes it by. Pressed as a whole it
            opens the demo, so that nothing in it looks like a control and does nothing; the link above it by the headline is the one for the keyboard. */}
        <div data-picture-link className="relative mx-auto mt-24 max-w-[1200px] px-4 sm:px-6">
        <Link href="/demo" prefetch={false} aria-hidden="true" tabIndex={-1} className="absolute inset-x-4 inset-y-0 z-10 rounded-[28px] sm:inset-x-6" />
        <div data-picture aria-hidden="true" inert>
          <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-2.5 shadow-[0_60px_120px_-40px_rgba(109,40,217,0.55)]">
            <div className="h-[440px] overflow-hidden rounded-[20px] bg-canvas md:h-[800px]">
              {/* Drawn at the width of a computer, then shrunk. On a phone it starts after the sidebar. */}
              <div className="h-[1000px] w-[1440px] origin-top-left bg-canvas text-ink max-md:-translate-x-[116px] max-md:scale-50 md:scale-[0.8]">
                <Overview model={model} filter={NONE} />
              </div>
            </div>
          </div>
        </div>
        </div>

        <section aria-labelledby="wall" className="mx-auto mt-28 grid max-w-[1200px] gap-10 px-4 sm:px-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-14">
          <div>
            <h2 id="wall" className="font-serif text-[44px] leading-[46px] text-ink lg:text-[60px] lg:leading-[60px]">
              {DEMO.nav.quotes}
            </h2>
            <p className="mt-4 text-[17px] leading-[27px] text-ink-2">{DEMO.exactText}</p>
          </div>
          <ul className="gap-4 md:columns-2">
            {wall.map((finding) => (
              <li key={finding.id} className="mb-4 break-inside-avoid">
                <figure data-quote={finding.id} className="wall-card p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-accent">{DEMO.kinds[finding.kind]}</span>
                    {verified}
                  </div>
                  <div className="mt-3.5">
                    <QuoteText parts={parts(finding)} className="font-serif text-2xl leading-[31px] text-ink" />
                  </div>
                  <figcaption className="k-meta mt-3.5">
                    {who(finding).name}, {DEMO.planName(who(finding).tags.plan)}, {model.countries[who(finding).tags.country]}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        {/* The method, in sentences the product already says elsewhere. */}
        <section id="how" aria-labelledby="how-title" data-method className="mx-auto mt-28 max-w-[1200px] scroll-mt-6 px-4 sm:px-6">
          <h2 id="how-title" className="font-serif text-[44px] leading-[46px] text-ink">
            {HOME.how}
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {[LIVE.speakerNote, DEMO.exactText, scoreLine()].map((step) => (
              <li key={step} className="rounded-[26px] border border-white/10 bg-white/[0.03] p-6 text-[17px] leading-[27px] text-ink-2">
                {step}
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer className="mx-auto mt-16 max-w-[1200px] px-4 sm:px-6" />
    </div>
  );
}
