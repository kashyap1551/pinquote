import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "../../Shell";
import { PRIVACY } from "../../wording";
import { privacyWords } from "../../zdrWords";

// What happens to the conversations of one's own report, without the demo around it (PQ-83). The same words as on /privacy.
export const dynamic = "error";

export const metadata: Metadata = { title: PRIVACY.reportPageTitle };

export default function ReportPrivacyPage() {
  const words = privacyWords();
  return (
    <Shell title={PRIVACY.reportPageTitle} here="reportPrivacy">
      <div className="space-y-4">
        {/* The report's part has no links of its own. */}
        {words.sections.filter((section) => section.title === words.reportPart).map((section) => (
          <section key={section.title} className="k-card">
            <h2 className="k-h">{section.title}</h2>
            {section.text.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-[15px] leading-[23px] text-ink-2">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <p>
          <Link className="ds-link inline-block py-2" href="/privacy" prefetch={false}>
            {PRIVACY.wholePage}
          </Link>
        </p>
      </div>
    </Shell>
  );
}
