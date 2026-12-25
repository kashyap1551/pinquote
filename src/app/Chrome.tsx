import Link from "next/link";
import { DEMO, FOOTER, HOME, LIVE, REPORT } from "./wording";

// What every page carries (PQ-50): one top menu, one footer, and the line that stands under each access code field.

const REPOSITORY = "https://github.com/kashyap1551/pinquote";
const CASE_STUDY = "https://chinmaykashyap.com/work/pinquote/case-study";
const CONTACT = "contact@chinmaykashyap.com";

/** The top menu. `here`: the page shown, when it is one of these. */
export function SiteMenu({ here }: { here?: "privacy" }) {
  const ways = [
    { href: "/#how", label: HOME.how },
    { href: "/privacy", label: DEMO.nav.privacy, shown: here === "privacy" },
    { href: REPOSITORY, label: HOME.github },
  ];
  return (
    <nav aria-label={HOME.menu} className="flex flex-wrap items-center gap-1 text-[15px]">
      {ways.map((way) => (
        <Link
          key={way.href}
          href={way.href}
          prefetch={false}
          rel={way.href === REPOSITORY ? "noopener noreferrer" : undefined}
          className="inline-flex h-10 items-center rounded-lg px-3 text-ink-2 hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink"
          aria-current={way.shown ? "page" : undefined}
          data-qa-skip={way.shown ? "the page already shown" : undefined}
        >
          {way.label}
        </Link>
      ))}
    </nav>
  );
}

/** `onDemo`: the demo for product managers itself, where a link to it would lead nowhere. */
export function Footer({ className = "", onDemo = false }: { className?: string; onDemo?: boolean }) {
  return (
    <footer className={`k-meta ${className}`}>
      <p className="flex flex-wrap items-center gap-x-1.5">
        <span>{FOOTER.by}</span>
        <span aria-hidden="true">·</span>
        <a className="ds-link" href={CASE_STUDY}>
          {FOOTER.caseStudy}
        </a>
        {!onDemo && (
          <>
            <span aria-hidden="true">·</span>
            <Link className="ds-link" href="/demo" prefetch={false}>
              {REPORT.oldDemo}
            </Link>
          </>
        )}
      </p>
      <p className="mt-1">{FOOTER.early}</p>
    </footer>
  );
}

/** A sentence with the contact address in it, the address made a link to mail. */
function WithMail({ text }: { text: string }) {
  const [before, after] = text.split(CONTACT);
  return (
    <>
      {before}
      {/* Padding, which moves nothing in an inline link, makes it 40 px high to tap, in text as small as 11 px. */}
      <a className="py-3.5 underline underline-offset-2" href={`mailto:${CONTACT}`}>
        {CONTACT}
      </a>
      {after}
    </>
  );
}

/** Under an access code field: where a code is asked for. `id`: what the field is described by. */
export function CodeHelp({ id }: { id: string }) {
  return (
    <p id={id} data-code-help className="k-meta">
      <WithMail text={LIVE.codeHelp} />
    </p>
  );
}

/** What opens without a code and what needs one, with where to ask: under the buttons of the home page and at the top of the page that adds calls. */
export function CodeNote({ text = HOME.codeNote }: { text?: string }) {
  return (
    <span>
      <WithMail text={text} />
    </span>
  );
}

/** The links that are not a button's work, in one line under the note (UX-1). */
export function HeroLinks({ className = "" }: { className?: string }) {
  return (
    <p data-hero-links className={`flex flex-wrap items-center gap-x-4 text-[14px] ${className}`}>
      <a className="ds-link" href={REPOSITORY} rel="noopener noreferrer">
        {HOME.github}
      </a>
      <a className="ds-link" href={CASE_STUDY}>
        {FOOTER.caseStudy}
      </a>
    </p>
  );
}
