"use client";

import Link from "next/link";
import type { Totals } from "../../../lib/transcript/desk";
import { SHOP_FILE } from "../../../demo/shop";
import type { Study } from "../../../live/business";
import { leftOutWords } from "../../report/Files";
import { Report } from "../../report/Report";
import { Shell } from "../../Shell";
import { REPORT, WORK } from "../../wording";

export function ShopExample({ study, totals }: { study: Study; totals: Totals }) {
  return (
    <Shell title={REPORT.shopHeading} here="example">
      <Report
        study={study}
        owner="example"
        heading={REPORT.shopHeading}
        note={REPORT.shopNote}
        read={
          // What a shop sees of its own file when it adds it.
          <div data-desk className="k-meta space-y-1">
            <p>{WORK.deskRead(SHOP_FILE, totals.tickets, totals.messages)}</p>
            <p>{leftOutWords(totals.left)}</p>
          </div>
        }
      >
        <Link href="/report" prefetch={false} className="k-btn2">
          {REPORT.tryOwn}
        </Link>
        <Link href="/example" prefetch={false} className="ds-link">
          {REPORT.otherExample}
        </Link>
      </Report>
    </Shell>
  );
}
