"use client";

import Link from "next/link";
import { Shell } from "./Shell";
import { PROBLEM } from "./wording";

// A page that broke while it was shown. Nothing of the error is put on screen: it could hold words of a call.

export default function Broken({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Shell title={PROBLEM.broken}>
      <div className="k-card space-y-4">
        <p role="alert" className="text-[15px] leading-[23px] text-ink-2">
          {PROBLEM.brokenText}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="k-btn" onClick={() => retry()}>
            {PROBLEM.retry}
          </button>
          <Link className="k-btn2" href="/" prefetch={false}>
            {PROBLEM.home}
          </Link>
        </div>
      </div>
    </Shell>
  );
}
