import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "./Shell";
import { PROBLEM } from "./wording";

// Any address with no page of its own.

export const metadata: Metadata = { title: PROBLEM.notFoundTitle };

export default function NotFound() {
  return (
    <Shell title={PROBLEM.notFound}>
      <div className="k-card space-y-4">
        <p className="text-[15px] leading-[23px] text-ink-2">{PROBLEM.notFoundText}</p>
        <div className="flex flex-wrap gap-3">
          <Link className="k-btn" href="/" prefetch={false}>
            {PROBLEM.home}
          </Link>
          <Link className="k-btn2" href="/demo" prefetch={false}>
            {PROBLEM.demo}
          </Link>
        </div>
      </div>
    </Shell>
  );
}
