import Link from "next/link";
import type { ReactNode } from "react";
import { Footer, SiteMenu } from "./Chrome";
import { Brand } from "./demo/Overview";
import { ThemeSwitch } from "./ThemeSwitch";
import { DEMO } from "./wording";

// A page of one column in the "Editorial" look: the app's ground, the name, the theme switch and a serif heading. Under the name stand the
// same ways on as in the demo's side menu (PQ-41, issue 6 of the walk), so that a visitor is never left with only the logo and Back.
// Privacy is in the top menu, which every page carries (PQ-50).

/** The pages a visitor can go to from here, in the order of the demo's menu, with the names the menu gives them. */
const WAYS = [
  { href: "/demo", label: DEMO.nav.themes },
  { href: "/demo?view=quotes", label: DEMO.nav.quotes },
  { href: "/demo?view=brief", label: DEMO.nav.brief },
  { href: "/demo?view=revenue", label: DEMO.nav.revenue },
  { href: "/demo?view=spec", label: DEMO.nav.spec },
  { href: "/add", label: DEMO.nav.add, here: "add" },
] as const;

/** The pages of the business report (PQ-60). */
const REPORT_WAYS = [
  { href: "/example", label: DEMO.nav.example, here: "example" },
  { href: "/report", label: DEMO.nav.report, here: "report" },
] as const;

export function Shell({ title, children, here }: { title: string; children: ReactNode; here?: "add" | "privacy" | "example" | "report" | "reportPrivacy" }) {
  const ways = here === "example" || here === "report" || here === "reportPrivacy" ? REPORT_WAYS : WAYS;
  return (
    <div className="app-ground print:bg-white">
      <div className="mx-auto max-w-3xl px-4 py-5 pb-16 sm:px-6">
        <header className="print:hidden flex flex-wrap items-center justify-between gap-3">
          <Link href="/" prefetch={false} className="inline-flex min-h-10 items-center rounded-lg">
            <Brand />
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <SiteMenu here={here === "privacy" ? here : undefined} />
            <ThemeSwitch />
          </div>
        </header>
        <nav aria-label={DEMO.nav.label} className="mt-3 flex flex-wrap gap-1 print:hidden">
          {ways.map((way) => (
            <Link key={way.href} href={way.href} prefetch={false} className="k-navi px-3! text-[15px]"
              aria-current={"here" in way && way.here === here ? "page" : undefined}
              data-qa-skip={"here" in way && way.here === here ? "the page already shown" : undefined}
            >
              {way.label}
            </Link>
          ))}
        </nav>
        <main className="mt-8 max-sm:mt-5">
          <h1 className="mb-3 font-serif text-[40px] leading-[44px] max-sm:text-[32px] max-sm:leading-[35px] tracking-[-0.01em] text-ink">{title}</h1>
          {children}
        </main>
        <Footer className="mt-12 print:hidden" />
      </div>
    </div>
  );
}
