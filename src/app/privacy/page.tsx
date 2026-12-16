import type { Metadata } from "next";
import { Shell } from "../Shell";
import { PRIVACY } from "../wording";

// What happens to a visitor's calls. Each sentence of ours is held to by code: the handlers, models.ts, openrouter.ts, redact.ts and store.ts.
export const dynamic = "error";

export const metadata: Metadata = { title: PRIVACY.pageTitle };

/** The providers' own pages, quoted in wording.ts. Named there by the same keys. */
const PAGES = {
  documentation: "https://platform.claude.com/docs/en/manage-claude/api-and-data-retention",
  centre: "https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data",
  groq: "https://console.groq.com/docs/your-data",
  openrouter: "https://openrouter.ai/docs/guides/features/zdr",
  routing: "https://openrouter.ai/docs/guides/routing/provider-selection",
} as const;

export default function PrivacyPage() {
  return (
    <Shell title={PRIVACY.heading} here="privacy">
      <div className="space-y-4">
        <section data-summary aria-labelledby="summary" className="k-card">
          <h2 id="summary" className="k-h">
            {PRIVACY.summaryTitle}
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-[23px] text-ink">
            {PRIVACY.summary.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="k-meta mt-3">{PRIVACY.summaryNote}</p>
        </section>
        {PRIVACY.sections.map((section) => (
          <section key={section.title} className="k-card">
            <h2 className="k-h">{section.title}</h2>
            {section.text.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-[15px] leading-[23px] text-ink-2">
                {paragraph}
              </p>
            ))}
            {"links" in section &&
              Object.entries(section.links).map(([page, label]) => (
                <p key={page}>
                  <a className="ds-link" href={PAGES[page as keyof typeof PAGES]} rel="noreferrer">
                    {label}
                  </a>
                </p>
              ))}
          </section>
        ))}
      </div>
    </Shell>
  );
}
