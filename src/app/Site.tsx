import Link from "next/link";
import type { Moment } from "../lib/business/types";
import { twoQuotes, type Model } from "../live/business";
import { piecesOf } from "../live/reportText";
import { CodeNote, Footer, HeroLinks, SiteMenu } from "./Chrome";
import { Brand } from "./demo/Overview";
import { QuoteText } from "./QuoteText";
import { DEMO, FOOTER, HOME, REPORT } from "./wording";

// The home page (PQ-65), in the "Editorial" look (docs/design/own-look/): always dark. Every number, title and quote on it is read from the
// example company's report it is given; tests/home.test.ts holds it to that.

export function Site({ model }: { model: Model }) {
  const [first, ...others] = model.top;
  const lit = new Set(first.conversations);
  const said = (moment: Moment) => <QuoteText parts={piecesOf(moment.quote).map((quote) => ({ quote, lines: moment.lines }))} className="font-serif text-2xl leading-[31px] text-ink" />;
  const who = (moment: Moment) => model.byId.get(moment.conversation)!.customer;
  const verified = <span className="k-pill k-up shrink-0">{DEMO.verified}</span>;
  const [quote] = twoQuotes(model, first);
  const conversations = model.study.conversations.length;
  const numbers = [
    { figure: String(conversations), label: HOME.numbers.conversations },
    { figure: String([...model.report.main, ...model.report.once].flatMap((p) => [...p.moments, ...p.good]).length), label: HOME.numbers.quotes },
    { figure: String(model.top.length), label: HOME.numbers.problems },
  ];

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
              {HOME.forWhom}
            </p>
            <h1 className="rise rise-2 mt-6 font-serif text-[40px] leading-[43px] tracking-[-0.01em] text-ink sm:text-[56px] sm:leading-[58px] lg:text-[60px] lg:leading-[62px]">{HOME.headline}</h1>
            <p className="rise rise-3 mt-6 max-w-[500px] text-[17px] leading-[27px] text-ink-2">{HOME.offer}</p>
            {/* One block, so that the load sequence still has five steps. */}
            <div className="rise rise-3">
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/example" className="k-btn h-[46px]! px-6! text-[15px] max-sm:w-full">
                  {HOME.example}
                </Link>
                <Link href="/report" prefetch={false} className="k-btn2 h-[46px]! px-6! text-[15px] max-sm:w-full">
                  {REPORT.tryOwn}
                </Link>
              </div>
              <p className="mt-3">
                <Link href="/example/shop" prefetch={false} className="ds-link">
                  {REPORT.shopExample}
                </Link>
              </p>
              <p data-code-note className="mt-4 max-w-[560px] text-[13px] leading-[20px] text-ink-2 max-sm:text-[11px] max-sm:leading-[16px]">
                <CodeNote text={HOME.exampleNote} />
              </p>
              <p data-early-note className="mt-1 max-w-[560px] text-[13px] leading-[20px] text-ink-2 max-sm:text-[11px] max-sm:leading-[16px]">
                {FOOTER.early}
              </p>
              <HeroLinks className="mt-3" />
            </div>
          </div>

          <div className="rise rise-2 relative min-w-0">
            {/* The deep padding under the squares is where the quote card lies: it must hide none of them, for they are a count. */}
            <div data-hero className="k-gradient rounded-[30px] p-6 pb-[72px]! sm:p-7">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="rounded-full bg-(--gradient-chip) px-3 py-1 font-medium">{HOME.exampleCard}</span>
                <span>{HOME.count(conversations)}</span>
              </div>
              <p className="mt-5 font-serif text-[36px] leading-[40px] sm:text-[44px] sm:leading-[48px]">{REPORT.customers(first.customers.length, first.lostCustomers)}</p>
              <p className="mt-2 text-base font-semibold">{first.title}</p>
              {/* One square for each conversation, lit when the problem came up in it. */}
              <div aria-hidden="true" className="mosaic mt-6 grid grid-cols-12 gap-1.5">
                {model.study.conversations.map((conversation, i) => (
                  <i key={conversation.id} data-call={conversation.id} data-lit={lit.has(conversation.id)} style={{ animationDelay: `${(i % 12) * 0.2}s` }} />
                ))}
              </div>
            </div>
            <figure data-quote={quote.id} className="float glass-float relative -mt-12 mr-4 p-5 sm:mr-12 lg:mr-0 lg:-ml-16 lg:w-[360px]">
              {said(quote)}
              <figcaption className="mt-3 flex items-center justify-between gap-3 text-xs text-ink-2">
                <span>{who(quote)}</span>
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

        <section aria-labelledby="get" className="mx-auto mt-28 max-w-[1200px] px-4 sm:px-6">
          <h2 id="get" className="font-serif text-[44px] leading-[46px] text-ink">
            {HOME.getTitle}
          </h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {HOME.get.map(({ title, text }) => (
              <li key={title} className="rounded-[26px] border border-white/10 bg-white/[0.03] p-6 text-[17px] leading-[27px] text-ink-2">
                <h3 className="font-serif text-2xl leading-[31px] text-ink">{title}</h3>
                <p className="mt-2">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="wall" className="mx-auto mt-28 grid max-w-[1200px] gap-10 px-4 sm:px-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-14">
          <div>
            <h2 id="wall" className="font-serif text-[44px] leading-[46px] text-ink">
              {HOME.wallTitle}
            </h2>
            <p className="mt-4 text-[17px] leading-[27px] text-ink-2">{HOME.wallText}</p>
          </div>
          <ul className="gap-4 md:columns-2">
            {others.map((problem) => {
              const [best] = twoQuotes(model, problem);
              return (
                <li key={best.id} className="mb-4 break-inside-avoid">
                  <figure data-quote={best.id} className="wall-card p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-accent">{REPORT.fixes[problem.fix]}</span>
                      {verified}
                    </div>
                    <div className="mt-3.5">{said(best)}</div>
                    <figcaption className="k-meta mt-3.5">{who(best)}</figcaption>
                  </figure>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="how" aria-labelledby="how-title" data-method className="mx-auto mt-28 max-w-[1200px] scroll-mt-6 px-4 sm:px-6">
          <h2 id="how-title" className="font-serif text-[44px] leading-[46px] text-ink">
            {HOME.how}
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {HOME.steps.map((step) => (
              <li key={step} className="rounded-[26px] border border-white/10 bg-white/[0.03] p-6 text-[17px] leading-[27px] text-ink-2">
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="managers" className="mx-auto mt-28 max-w-[1200px] px-4 sm:px-6">
          <h2 id="managers" className="font-serif text-[44px] leading-[46px] text-ink">
            {HOME.managersTitle}
          </h2>
          <p className="mt-4 max-w-[640px] text-[17px] leading-[27px] text-ink-2">{HOME.managersNote} {HOME.managers}</p>
          <p className="mt-4 flex flex-wrap gap-x-5">
            <Link href="/demo" prefetch={false} className="ds-link">
              {HOME.demo}
            </Link>
            <Link href="/add" prefetch={false} className="ds-link">
              {DEMO.nav.add}
            </Link>
          </p>
        </section>
      </main>
      <Footer className="mx-auto mt-16 max-w-[1200px] px-4 sm:px-6" />
    </div>
  );
}
