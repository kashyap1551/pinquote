"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import type { DemoFinding, DemoModel } from "../../demo/view";
import type { Answer } from "../../lib/ask/gate";
import { quoteParts } from "../../lib/evidence/verify";
import { ASK_PATH, CODE_HEADER, MAX_QUESTION } from "../../lib/live/limits";
import { askBody, checkAnswer } from "../../live/ask";
import { CodeHelp } from "../Chrome";
import { QuoteText } from "../QuoteText";
import { ASK, DEMO, FEEDBACK, LIVE } from "../wording";

// "Ask your customers". The demo shows prepared answers and calls nothing; live results send one question and at most one follow-up.
// Under every sentence stand the quotes it cites, as this page holds them: word for word from their calls, never the AI's copy.

export type Asked = { question: string; answer: Answer };

type Show = (finding: DemoFinding) => void;

/** What can be done with a cited finding: the same as with a finding anywhere on the page. */
export type OnFinding = { show: Show; wrong: Show; marked: ReadonlySet<string> };

/** The quotes a sentence or a claim stands on, as this page holds them. `wrong`: left out where the mark goes on the claim above them instead. `folded`: quotes already shown in full above, kept here behind one press, with their customer, lines and links in view. */
export function Cited({ ids, model, show, wrong, marked, id, folded }: { ids: readonly string[]; model: DemoModel; show: Show; wrong?: Show; marked: ReadonlySet<string>; id: string; folded?: ReadonlySet<string> }) {
  const findings = new Map(model.findings.map((f) => [f.id, f]));
  const names = new Map(model.customers.map((c) => [c.id, c.name]));
  return (
    <ul className="mt-2 space-y-2 border-l-2 border-accent pl-3">
      {ids.map((findingId) => {
        const finding = findings.get(findingId)!;
        const who = `${id}-${findingId}`;
        const parts = quoteParts(model.calls[finding.customerId], finding);
        // A quote folded away keeps one way to the call in view, below, with all its lines marked.
        const isFolded = Boolean(folded?.has(findingId));
        const words = (
          <QuoteText
            parts={parts}
            className="text-ink-2"
            after={
              isFolded
                ? undefined
                : (part) => (
                    <button type="button" className="ds-link" aria-describedby={who} onClick={() => show({ ...finding, lines: part.lines })}>
                      {DEMO.showInCall}
                    </button>
                  )
            }
          />
        );
        return (
          <li key={findingId}>
            {isFolded ? (
              <details data-repeat>
                <summary className="k-meta min-h-10 cursor-pointer py-2.5">{DEMO.sameAbove}</summary>
                <div className="mt-1">{words}</div>
              </details>
            ) : (
              words
            )}
            <p className="mt-0.5 flex flex-wrap items-center gap-2">
              <span id={who} className="k-meta">
                <span className="font-medium text-ink">{names.get(finding.customerId)}</span> · {DEMO.lines(finding.lines)}
              </span>
              {marked.has(finding.id) && <span className="k-pill k-neu h-5!">{FEEDBACK.markedShort}</span>}
              <span className="ml-auto flex gap-2">
                {(isFolded || parts.length === 1) && (
                  <button type="button" className="ds-link" aria-describedby={who} onClick={() => show(finding)}>
                    {DEMO.showInCall}
                  </button>
                )}
                {wrong && (
                  <button type="button" className="ds-link" aria-describedby={who} onClick={() => wrong(finding)}>
                    {FEEDBACK.button}
                  </button>
                )}
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function Answered({ asked, model, id, ...on }: { asked: Asked; model: DemoModel; id: string } & OnFinding) {
  const { sentences, dropped } = asked.answer;
  return (
    <div data-answer className="border-t border-edge pt-3">
      <p className="font-semibold text-ink">{asked.question}</p>
      {sentences.length === 0 ? (
        // When the gate emptied an answer, the line below says so: the calls may well say something.
        dropped === 0 && <p className="mt-2 text-ink">{ASK.none}</p>
      ) : (
        <ol className="mt-2 space-y-4">
          {sentences.map((sentence, i) => (
            <li key={i}>
              <p className="text-[15px] leading-[23px] text-ink">{sentence.text}</p>
              <Cited ids={sentence.ids} model={model} {...on} id={`${id}-${i}`} />
            </li>
          ))}
        </ol>
      )}
      {dropped > 0 && <p className="k-meta mt-2">{ASK.dropped(dropped)}</p>}
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <section id="ask" aria-labelledby="ask-title" className="k-card mt-2 scroll-mt-4 space-y-3">
      <h2 id="ask-title" className="k-h">
        {ASK.heading}
      </h2>
      {children}
    </section>
  );
}

/** `counted`: set while a filter is on: the calls counted now, and all of them. The prepared answers do not follow a filter, so the card says so. */
export function AskExamples({ examples, model, counted, ...on }: { examples: readonly Asked[]; model: DemoModel; counted?: { shown: number; all: number } | null } & OnFinding) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Card>
      <p className="text-ink-2">{ASK.demoNote}</p>
      {counted && (
        <p data-all-calls className="k-meta">
          {ASK.allCalls(counted.shown, counted.all)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {examples.map((example, i) => (
          <button key={example.question} type="button" className="ds-chip text-left" aria-pressed={open === i} onClick={() => setOpen(open === i ? null : i)}>
            {example.question}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {open !== null && <Answered asked={examples[open]} model={model} {...on} id="example" />}
      </div>
    </Card>
  );
}

const refusalSchema = z.object({ message: z.string() });

/** `code`: the access code, held by the page above for as long as it is open. */
export function AskLive({ model, code, setCode, ...on }: { model: DemoModel; code: string; setCode: (code: string) => void } & OnFinding) {
  const [asked, setAsked] = useState<Asked[]>([]);
  const [question, setQuestion] = useState("");
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState("");
  // The box for the code stays while it is being typed in; it is left out only when the page already holds a code from an earlier step.
  const [typedHere, setTypedHere] = useState(false);
  // One question and one follow-up; after that, a new question starts over.
  const done = asked.length >= 2;

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text || !code || running || done) return;
    setRunning(true);
    setProblem("");
    try {
      const response = await fetch(ASK_PATH, { method: "POST", headers: { "Content-Type": "application/json", [CODE_HEADER]: code }, body: askBody(text, asked[0]?.question ?? null, model.findings) });
      const body: unknown = await response.json();
      if (!response.ok) {
        setProblem(refusalSchema.parse(body).message);
        // A code the server refused is dropped, so that the box below comes back for a right one (PQ-56).
        if (response.status === 401) setCode("");
        return;
      }
      const answer = checkAnswer(body, model.findings);
      setAsked((now) => [...now, { question: text, answer }]);
      setQuestion("");
    } catch {
      // No network, or an answer that is not ours. The question stays in its box.
      setProblem(LIVE.unreachable);
    } finally {
      setRunning(false);
    }
  }

  return (
    <Card>
      <p className="text-ink-2">{ASK.note}</p>
      <div aria-live="polite" className="space-y-3">
        {asked.map((one, i) => (
          <Answered key={i} asked={one} model={model} {...on} id={`answer-${i}`} />
        ))}
      </div>
      {done ? (
        <button type="button" className="k-btn2" onClick={() => setAsked([])}>
          {ASK.again}
        </button>
      ) : (
        <form onSubmit={send} className="space-y-3">
          <label className="block font-medium">
            {asked.length === 0 ? ASK.question : ASK.followUp}
            <input className="k-input" value={question} maxLength={MAX_QUESTION} onChange={(e) => setQuestion(e.target.value)} />
          </label>
          {/* The code already entered on this page, for the run, is used: it is asked for only when there is none, or when the server refused it. */}
          {(!code || typedHere) && (
            <>
              <label className="block font-medium">
                {LIVE.code}
                <input type="password" className="k-input sm:w-80!" value={code} autoComplete="off" aria-describedby="ask-code-help" onChange={(e) => { setTypedHere(true); setCode(e.target.value); }} />
              </label>
              <CodeHelp id="ask-code-help" />
            </>
          )}
          <button type="submit" className="k-btn" disabled={!question.trim() || !code || running}>
            {ASK.send}
          </button>
        </form>
      )}
      <p role="status" className="k-meta">
        {running ? ASK.running : ""}
      </p>
      {problem && (
        <p role="alert" className="k-problem">
          {problem}
        </p>
      )}
    </Card>
  );
}
