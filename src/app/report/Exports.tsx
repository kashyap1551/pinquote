import { EXPORTS } from "../wording";

// "Where do I find my conversations?" (PQ-67): how each program saves one. Only steps that stand on the program's own help page; the pages and
// the day they were read are in docs/rounds/PQ-67-report.md.

export function Exports() {
  return (
    <details data-exports className="rounded-xl bg-sunken px-4 py-1">
      <summary className="flex min-h-10 cursor-pointer items-center font-medium text-ink">{EXPORTS.title}</summary>
      <div className="space-y-4 pt-1 pb-3">
        {(EXPORTS.programs as readonly { name: string; steps: readonly string[]; note?: string; page?: string }[]).map(({ name, steps, note, page }) => (
          <section key={name}>
            <h3 className="font-semibold text-ink">{name}</h3>
            {steps.length > 0 && (
              <ol className="list-decimal space-y-0.5 pl-5">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
            {note && <p className="k-meta mt-1">{note}</p>}
            {page && (
              <a href={page} target="_blank" rel="noopener noreferrer" className="ds-link">
                {EXPORTS.help(name)}
              </a>
            )}
          </section>
        ))}
      </div>
    </details>
  );
}
