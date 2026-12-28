"use client";

import Link from "next/link";
import saved from "../../demo/rotaplum.json";
import type { Study } from "../../live/business";
import { Report, type Lines } from "../report/Report";
import { Shell } from "../Shell";
import { REPORT } from "../wording";

const study = saved.study as Study;
/** The conversations themselves, asked for when the first one is opened. */
const load = () => import("../../demo/rotaplum-lines.json").then((file) => file.default.lines as unknown as Lines);

export function Example() {
  return (
    <Shell title={REPORT.exampleHeading} here="example">
      <Report study={study} owner="example" heading={REPORT.exampleHeading} note={REPORT.exampleNote(study.conversations.length)} load={load}>
        <Link href="/report" prefetch={false} className="k-btn2">
          {REPORT.tryOwn}
        </Link>
        <Link href="/example/shop" prefetch={false} className="ds-link">
          {REPORT.shopExample}
        </Link>
      </Report>
    </Shell>
  );
}
