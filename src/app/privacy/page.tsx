import type { Metadata } from "next";
import { Shell } from "../Shell";
import { PRIVACY } from "../wording";

// What happens to a visitor's calls. Each sentence is held to by code: handler.ts, openrouter.ts, redact.ts and store.ts.
export const dynamic = "error";

export const metadata: Metadata = { title: PRIVACY.pageTitle };

export default function PrivacyPage() {
  return (
    <Shell title={PRIVACY.heading}>
      <div className="space-y-4">
        {PRIVACY.sections.map((section) => (
          <section key={section.title} className="k-card">
            <h2 className="k-h">{section.title}</h2>
            {section.text.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-[15px] leading-[23px] text-ink-2">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </Shell>
  );
}
