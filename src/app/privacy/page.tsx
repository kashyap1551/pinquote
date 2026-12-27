import type { Metadata } from "next";
import { Shell } from "../Shell";
import { PRIVACY } from "../wording";
import { privacyWords } from "../zdrWords";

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
  // PQ-49: the pages for the spec step on zero data retention, read on 16 December 2026.
  zdrList: "https://openrouter.ai/api/v1/endpoints/zdr",
  googleGovernance: "https://docs.cloud.google.com/vertex-ai/generative-ai/docs/data-governance",
  googleAbuse: "https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/abuse-monitoring",
  awsRetention: "https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html",
  awsFaq: "https://aws.amazon.com/bedrock/faqs/",
} as const;

export default function PrivacyPage() {
  // PQ-49: the words follow the setting SPEC_ZDR, as the site was built (zdrWords.ts).
  const words = privacyWords();
  return (
    <Shell title={PRIVACY.heading} here="privacy">
      <div className="space-y-4">
        <section data-summary aria-labelledby="summary" className="k-card">
          <h2 id="summary" className="k-h">
            {words.inShortTitle}
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-[23px] text-ink">
            {words.inShort.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="k-meta mt-3">{words.inShortNote}</p>
          <p className="mt-2">
            <a className="ds-link inline-block py-2" href="#report">
              {words.reportWay}
            </a>
          </p>
        </section>
        {words.sections.map((section) => (
          <section key={section.title} id={section.title === words.reportPart ? "report" : undefined} className="k-card">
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
