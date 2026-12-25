"use client";

import { guideOf } from "../../lib/business/guide";
import type { Moment } from "../../lib/business/types";
import { GUIDE } from "../wording";
import { Quote, type On } from "./Report";

// The answer guide (PQ-61): what was asked, what we said, and what worked. Nothing on a card is written new.

function Part({ title, moments, on }: { title: string; moments: readonly Moment[]; on: On }) {
  return (
    <div className="min-w-0 space-y-3">
      <h4 className="font-semibold text-ink">{title}</h4>
      {moments.map((moment) => (
        <Quote key={moment.id} on={on} moment={moment} />
      ))}
    </div>
  );
}

export function Guide({ on }: { on: On }) {
  const cards = guideOf(on.model.report);
  return (
    <section aria-labelledby="guide" className="space-y-4">
      <h2 id="guide" className="font-serif text-[30px] leading-[34px] text-ink">
        {GUIDE.heading}
      </h2>
      <p className="text-ink-2">{cards.length > 0 ? GUIDE.intro : GUIDE.none}</p>
      {cards.map((card) => (
        <article key={card.question + (card.asked[0] ?? card.said[0]).id} data-card className="k-card break-inside-avoid space-y-4">
          <h3 className="font-serif text-2xl leading-[29px] text-ink">{card.question}</h3>
          {card.asked.length > 0 && <Part title={GUIDE.asked} moments={card.asked.slice(0, 2)} on={on} />}
          {card.differ && <p className="font-medium text-ink">{GUIDE.different}</p>}
          <div className={card.said.length > 0 ? "grid gap-5 sm:grid-cols-2" : ""}>
            {card.said.length > 0 && <Part title={GUIDE.said} moments={card.said.slice(0, 3)} on={on} />}
            {card.good.length > 0 ? (
              <Part title={GUIDE.worked} moments={card.good.slice(0, 2)} on={on} />
            ) : (
              <div className="min-w-0 space-y-3">
                {card.fact ? (
                  <>
                    <h4 className="font-semibold text-ink">{GUIDE.fromDescription}</h4>
                    <blockquote dir="auto" data-fact className="border-l-2 border-(--border-control) pl-3 text-[15px] leading-[23px] text-ink">
                      “{card.fact}”
                    </blockquote>
                  </>
                ) : (
                  <p data-nothing className="rounded-lg bg-sunken p-3 font-medium text-ink">
                    {GUIDE.nothing}
                  </p>
                )}
              </div>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
