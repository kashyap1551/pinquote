"use client";

import { guideOf } from "../../lib/business/guide";
import type { Moment } from "../../lib/business/types";
import { endOf } from "../../live/reportText";
import { GUIDE } from "../wording";
import { Quote, type On } from "./Report";

// The answer guide (PQ-61): what was asked, what we said, and what a clear, true answer is. Nothing on a card is written new.

/** `ends`: beside each quote, how its conversation ended. */
function Part({ title, moments, on, ends = false }: { title: string; moments: readonly Moment[]; on: On; ends?: boolean }) {
  return (
    <div className="min-w-0 space-y-3">
      <h4 className="font-semibold text-ink">{title}</h4>
      {moments.map((moment) => (
        <div key={moment.id}>
          {ends && (
            <p data-end className="k-meta mb-1 font-semibold">
              {endOf(on.model, moment)}
            </p>
          )}
          <Quote on={on} moment={moment} />
        </div>
      ))}
    </div>
  );
}

export function Guide({ on }: { on: On }) {
  const cards = guideOf(on.model.report, on.model.byId);
  return (
    <section aria-labelledby="guide" className="space-y-4">
      <h2 id="guide" className="font-serif text-[30px] leading-[34px] text-ink">
        {GUIDE.heading}
      </h2>
      <p className="text-ink-2">{cards.length > 0 ? GUIDE.intro : GUIDE.none}</p>
      {on.model.report.onePerson.length > 0 && <p data-held className="text-ink-2">{GUIDE.held}</p>}
      {cards.map((card) => (
        <article key={card.question + (card.asked[0] ?? card.said[0]).id} data-card className="k-card break-inside-avoid space-y-4">
          <h3 className="font-serif text-2xl leading-[29px] text-ink">{card.question}</h3>
          {card.asked.length > 0 && <Part title={card.asks ? GUIDE.asked : GUIDE.told} moments={card.asked} on={on} />}
          {card.differ && <p className="font-medium text-ink">{card.yours ? GUIDE.yoursDiffer : GUIDE.different}</p>}
          <div className={card.said.length > 0 ? "grid gap-5 sm:grid-cols-2" : ""}>
            {card.said.length > 0 && <Part title={card.yours ? GUIDE.youSaid : GUIDE.said} moments={card.said.slice(0, 3)} on={on} />}
            {card.good.length > 0 ? (
              <Part title={GUIDE.clear} moments={card.good.slice(0, 2)} on={on} ends />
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
                    {card.offer ? GUIDE.notOffered : GUIDE.nothing}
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
