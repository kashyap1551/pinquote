import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./demo/Overview";
import { ThemeSwitch } from "./ThemeSwitch";

// A page of one column in the "Editorial" look: the app's ground, the name, the theme switch and a serif heading.

export function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="app-ground">
      <div className="mx-auto max-w-3xl px-4 py-5 pb-16 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" prefetch={false} className="inline-flex min-h-10 items-center rounded-lg">
            <Brand />
          </Link>
          <ThemeSwitch />
        </header>
        <main className="mt-8">
          <h1 className="mb-3 font-serif text-[40px] leading-[44px] tracking-[-0.01em] text-ink">{title}</h1>
          {children}
        </main>
      </div>
    </div>
  );
}
