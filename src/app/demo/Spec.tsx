"use client";

import { useState } from "react";
import { z } from "zod";
import { brief } from "../../demo/brief";
import { SPEC_ORDER, specMarkdown, whoAsked } from "../../demo/specText";
import type { DemoFinding, DemoModel, ProblemView } from "../../demo/view";
import type { Filter } from "../../lib/insights/rank";
import { CODE_HEADER, SPEC_PATH } from "../../lib/live/limits";
import type { Spec } from "../../lib/spec/gate";
import { holdSpec, readSpec, specBody } from "../../live/spec";
import { saveFile } from "../saveFile";
import { CodeHelp } from "../Chrome";
import { FEEDBACK, LIVE, SPEC } from "../wording";
import { specNote } from "../zdrWords";
import { Cited, type OnFinding } from "./Ask";

// The spec drafter (PQ-27): pick a theme, read a one-page draft with the quotes under every claim, mark a claim that is wrong, download it
// with the brief. The demo shows prepared drafts and calls nothing; live results send one theme when asked.

/** A draft made ahead of time, for a theme of that name. */
export type PreparedSpec = { theme: string; spec: Spec };

/** The access code, held by the page above for as long as it is open. */
export type Access = { code: string; setCode: (code: string) => void };

const refusalSchema = z.object({ message: z.string() });

/**
 * The drafts made on this visit, by theme. Held above the view, so that looking elsewhere neither loses a draft nor lets a second one be paid for.
 * shortcut: not saved, so a reload drops them; keep them with the results once a draft is worth keeping.
 */
export function useDrafts() {
  const [made, setMade] = useState<Record<number, Spec>>({});
  const [chosen, choose] = useState<number>();
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState("");

  async function draft(theme: ProblemView, code: string) {
    if (running) return;
    setRunning(true);
    setProblem("");
    try {
      const response = await fetch(SPEC_PATH, { method: "POST", headers: { "Content-Type": "application/json", [CODE_HEADER]: code }, body: specBody(theme) });
      const body: unknown = await response.json();
      if (!response.ok) {
        setProblem(refusalSchema.parse(body).message);
        return;
      }
      const spec = holdSpec(readSpec(body), theme.items);
      setMade((now) => ({ ...now, [theme.key]: spec }));
    } catch {
      // No network, or an answer that is not ours.
      setProblem(LIVE.unreachable);
    } finally {
      setRunning(false);
    }
  }

  return {
    made,
    chosen,
    choose: (key: number) => {
      choose(key);
      setProblem("");
    },
    running,
    problem,
    draft,
  };
}

type Props = {
  model: DemoModel;
  filter: Filter;
  themes: readonly ProblemView[];
  drafts: ReturnType<typeof useDrafts>;
  prepared?: readonly PreparedSpec[];
  access?: Access;
  on: OnFinding;
  wrongClaim: (finding: DemoFinding, claim: string) => void;
  claimMarked: (claim: string) => boolean;
};

export function SpecView({ model, filter, themes, drafts, prepared, access, on, wrongClaim, claimMarked }: Props) {
  const theme = themes.find((t) => t.key === drafts.chosen) ?? themes[0];
  const source = access ? drafts.made[theme.key] : prepared?.find((p) => p.theme === theme.name)?.spec;
  // Held to the quotes shown now: a filter can take away what a claim stood on.
  const spec = source && holdSpec(source, theme.items);
  const byline = access ? SPEC.byAi : SPEC.byHand;
  const findings = new Map(theme.items.map((f) => [f.id, f]));
  // A quote a draft cites under several claims is shown in full the first time, in reading order; later it is folded (PQ-41, issue 8 of the walk).
  const shown = new Set<string>();
  const folded = new Map<string, ReadonlySet<string>>();
  for (const section of SPEC_ORDER) {
    if (section === "who" || !spec) continue;
    spec.sections[section].forEach((claim, i) => {
      folded.set(`${section}-${i}`, new Set(claim.ids.filter((id) => shown.has(id))));
      for (const id of claim.ids) shown.add(id);
    });
  }

  return (
    <section aria-labelledby="spec" className="k-card space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="spec" className="k-h">
          {SPEC.heading}
        </h2>
        <span className="k-pill k-neu">{SPEC.draft}</span>
      </div>
      <p className="text-ink-2">{access ? specNote() : SPEC.demoNote}</p>
      <div role="group" aria-label={SPEC.choose} className="flex flex-wrap gap-1.5">
        {themes.map((t) => {
          // The demo has drafts for some themes only: the others say so before they are pressed, not after. With an access code any theme can be drafted.
          const none = !access && !prepared?.some((p) => p.theme === t.name);
          return (
            <button key={t.key} type="button" className="ds-chip text-left" aria-pressed={t.key === theme.key} aria-describedby={none ? `no-draft-${t.key}` : undefined} data-qa-skip={t.key === theme.key ? "already chosen" : undefined} onClick={() => drafts.choose(t.key)}>
              {t.name}
              {none && (
                <span id={`no-draft-${t.key}`} data-no-draft aria-hidden="true" className="k-meta ml-1.5">
                  {SPEC.noDraft}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Until there is a draft, this is what a press on another theme changes. */}
      {!spec && (
        <div>
          <h3 className="k-h">{SPEC.title(theme.name)}</h3>
          <p className="k-meta mt-1">{SPEC.asked(theme.customers)}</p>
          {!access && <p className="mt-2 text-ink">{SPEC.notPrepared}</p>}
        </div>
      )}

      {access && (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (access.code) void drafts.draft(theme, access.code);
          }}
        >
          <label className="block font-medium">
            {LIVE.code}
            <input type="password" className="k-input sm:w-80!" value={access.code} autoComplete="off" aria-describedby="spec-code-help" onChange={(event) => access.setCode(event.target.value)} />
          </label>
          <CodeHelp id="spec-code-help" />
          <button type="submit" className="k-btn" disabled={!access.code || drafts.running}>
            {spec ? SPEC.again : SPEC.button}
          </button>
          <p role="status" className="k-meta">
            {drafts.running ? SPEC.running : ""}
          </p>
          {drafts.problem && (
            <p role="alert" className="k-problem">
              {drafts.problem}
            </p>
          )}
        </form>
      )}

      <div aria-live="polite">
        {spec && (
          <article data-spec={theme.name} className="space-y-5 border-t border-edge pt-4">
            <div>
              <h3 className="k-h">{SPEC.title(theme.name)}</h3>
              <p className="k-meta mt-1">{`${byline} ${SPEC.check}`}</p>
            </div>
            {SPEC_ORDER.map((section) => (
              <div key={section} data-section={section}>
                <h4 className="font-semibold text-ink">{SPEC.sections[section]}</h4>
                {section === "who" ? (
                  <>
                    <p className="mt-1 text-ink">{SPEC.asked(theme.customers)}</p>
                    <ul className="k-meta mt-1 space-y-0.5">
                      {whoAsked(model, theme).map((who) => (
                        <li key={who}>{who}</li>
                      ))}
                    </ul>
                  </>
                ) : spec.sections[section].length === 0 ? (
                  <p className="k-meta mt-1">{SPEC.nothing}</p>
                ) : (
                  <ul className="mt-2 space-y-4">
                    {spec.sections[section].map((claim, i) => {
                      const id = `claim-${section}-${i}`;
                      return (
                        <li key={claim.text} data-claim>
                          <p id={id} className="text-[15px] leading-[23px] text-ink">
                            {claim.text}
                          </p>
                          <Cited ids={claim.ids} model={model} show={on.show} marked={on.marked} id={id} folded={folded.get(`${section}-${i}`)} />
                          <p className="mt-1.5 flex flex-wrap items-center gap-3">
                            <button type="button" className="ds-link" aria-describedby={id} onClick={() => wrongClaim(findings.get(claim.ids[0])!, claim.text)}>
                              {FEEDBACK.claimButton}
                            </button>
                            {claimMarked(claim.text) && <span className="k-pill k-neu h-5!">{FEEDBACK.markedShort}</span>}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
            {spec.dropped > 0 && <p className="k-meta">{SPEC.dropped(spec.dropped)}</p>}
            <button type="button" className="k-btn" onClick={() => saveFile(SPEC.file, "text/markdown", `${brief(model, filter)}\n${specMarkdown(model, theme, spec, byline)}`)}>
              {SPEC.download}
            </button>
          </article>
        )}
      </div>
    </section>
  );
}
