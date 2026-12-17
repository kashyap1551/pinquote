import Link from "next/link";
import { DEMO, FOOTER, HOME, LIVE } from "./wording";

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

export function Footer({ className = "" }: { className?: string }) {
  return (
    <footer className={`k-meta ${className}`}>
      <p className="flex flex-wrap items-center gap-x-1.5">
        <span>{FOOTER.by}</span>
        <span aria-hidden="true">·</span>
        <a className="ds-link" href={CASE_STUDY}>
          {FOOTER.caseStudy}
        </a>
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
      {/* Padding, which moves nothing in an inline link, makes it 40 px high to tap. */}
      <a className="py-3 underline underline-offset-2" href={`mailto:${CONTACT}`}>
        {CONTACT}
      </a>
      {after}
    </>
  );
}

/** Under an access code field: where the code is found. `id`: what the field is described by. */
export function CodeHelp({ id }: { id: string }) {
  return (
    <p id={id} data-code-help className="k-meta">
      <WithMail text={LIVE.codeHelp} />
    </p>
  );
}

/** Where a page says that the access code is needed (PQ-55): the sentence, then where the code is found. */
export function CodeNote() {
  return (
    <span>
      {HOME.codeNote} <WithMail text={LIVE.codeHelp} />
    </span>
  );
}
