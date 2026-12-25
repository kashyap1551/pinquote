import { Fragment, type ReactNode } from "react";
import type { QuotePart } from "../lib/evidence/verify";
import { DEMO } from "./wording";

// A customer's quote on a page (PQ-50). Joined from several places of the call, it stands as that many short quotes with words between them
// that say so, never as one sentence with "…" in it.

export function QuoteText({
  parts,
  className,
  children = (quote) => `“${quote}”`,
  after,
}: {
  parts: readonly QuotePart[];
  className: string;
  /** What stands in the quote element: the words in their marks. */
  children?: (quote: string) => ReactNode;
  /** Under each part of a quote in parts: its way into the call. A whole quote keeps the one its page already gives it. */
  after?: (part: QuotePart) => ReactNode;
}) {
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && (
        <p data-between className="k-meta my-1.5">
          {DEMO.laterInCall}
        </p>
      )}
      <blockquote dir="auto" className={className}>{children(part.quote)}</blockquote>
      {parts.length > 1 && after?.(part)}
    </Fragment>
  ));
}
