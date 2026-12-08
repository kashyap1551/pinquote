import Link from "next/link";
import { loadDemo } from "../demo/load";
import { viewDemo } from "../demo/view";
import { Brand, NONE, Overview } from "./demo/Overview";
import { ThemeSwitch } from "./ThemeSwitch";
import { DEMO, HOME } from "./wording";

// Built once, ahead of time. The product picture is the demo's own first screen drawn from the demo data, so no number in it is typed in.
export const dynamic = "error";

const FLOAT = "k-card absolute z-10 hidden rounded-2xl! shadow-(--shadow-lg-value)! lg:block";

export default function Home() {
  const model = loadDemo();
  const view = viewDemo(model);
  const [top] = view.problems;
  // The shortest quote of the top theme fits a small card.
  const quote = [...top.items].sort((a, b) => a.quote.length - b.quote.length)[0];
  const customer = model.customers.find((c) => c.id === quote.customerId)!;
  return (
    <div className="hero-ground min-h-dvh overflow-x-clip pb-16">
      <header className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Brand />
        <ThemeSwitch />
      </header>
      <main>
        <section className="mx-auto max-w-[960px] px-4 pt-8 text-center sm:px-6 sm:pt-14">
          <h1 className="text-[32px] leading-[38px] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-[46px] sm:leading-[54px]">{HOME.headline}</h1>
          <p className="mt-8">
            <Link href="/demo" className="k-btn h-12! px-6! text-[15px]">
              {HOME.demo}
            </Link>
          </p>
          <p className="mx-auto mt-4 max-w-[640px] text-ink-2">{DEMO.note(model.customers.length)}</p>
        </section>

        {/* A picture of the product: it cannot be clicked or reached by keyboard, and a screen reader passes it by. */}
        <div aria-hidden="true" inert className="relative mx-auto mt-12 max-w-[1216px] px-4 sm:px-6">
          <div className="rounded-3xl border border-edge bg-raised/60 p-2 shadow-[0_30px_80px_-20px_rgba(76,29,149,0.45)]">
            <div data-picture className="h-[440px] overflow-hidden rounded-[17px] bg-[#0a0b0d] md:h-[800px]">
              {/* Drawn at the width of a computer, then shrunk. On a phone it starts after the sidebar. */}
              <div data-theme="dark" className="h-[1000px] w-[1440px] origin-top-left bg-canvas text-ink max-md:-translate-x-[104px] max-md:scale-50 md:scale-[0.8]">
                <Overview model={model} filter={NONE} />
              </div>
            </div>
          </div>
          <div className={`${FLOAT} top-[170px] left-2 w-[280px] p-4! xl:-left-6`}>
            <p className="text-[15px] leading-[23px] text-ink">
              <span className="font-bold text-accent">“</span>
              {quote.quote}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <p className="k-meta">
                <span className="font-medium text-ink">{customer.name}</span>, {DEMO.lines(quote.lines)}
              </p>
              <span className="k-pill k-up h-5!">{DEMO.verified}</span>
            </div>
          </div>
          <div className={`${FLOAT} top-[120px] right-2 w-[220px] px-4! py-3.5! xl:-right-6`}>
            <p className="k-meta">{DEMO.topTheme}</p>
            <p className="mt-0.5 text-[15px] leading-[21px] font-semibold text-ink">{top.name}</p>
            <span className="mt-2.5 block h-2 overflow-hidden rounded-full bg-edge">
              <span className="block h-2 rounded-full bg-accent" style={{ width: `${(100 * top.customers) / view.calls}%` }} />
            </span>
            <p className="k-meta mt-1.5">{DEMO.ofCustomers(top.customers, view.calls)}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
