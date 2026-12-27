"use client";

import { useRef, useState, type ClipboardEvent } from "react";
import { pastedNames, type Member, type Role } from "../../lib/business/team";
import { WORK } from "../wording";

// The people on our side (PQ-67): one name on each line, with where they work. The names stay in this browser.

const NOBODY: Member = { name: "", role: "sales" };

export function Team({ people, set }: { people: readonly Member[]; set: (people: Member[]) => void }) {
  const rows = people.length > 0 ? people : [NOBODY];
  // The line that was just added takes the keyboard; after one is removed, the button to add does.
  const [fresh, setFresh] = useState(-1);
  const more = useRef<HTMLButtonElement>(null);
  const change = (i: number, values: Partial<Member>) => set(rows.map((row, at) => (at === i ? { ...row, ...values } : row)));
  const add = () => {
    setFresh(rows.length);
    set([...rows, { ...NOBODY, role: rows[rows.length - 1].role }]);
  };
  // A list from somewhere else: each name gets a line of its own.
  function paste(event: ClipboardEvent<HTMLInputElement>, i: number) {
    const text = event.clipboardData.getData("text");
    const names = pastedNames(text, rows[i].role);
    if (names.length === 0 || (names.length === 1 && !/[\t,;\n(]/.test(text.trim()))) return;
    event.preventDefault();
    set([...rows.slice(0, i), ...(rows[i].name.trim() ? [rows[i]] : []), ...names, ...rows.slice(i + 1)]);
  }
  return (
    <fieldset className="min-w-0">
      <legend className="font-medium">{WORK.people}</legend>
      <p className="k-meta">{WORK.peopleHint}</p>
      <ul data-people className="mt-2 space-y-2">
        {rows.map(({ name, role }, i) => (
          // The lines have no names of their own to be known by: their place is their key.
          <li key={i} className="flex flex-wrap items-center gap-2">
            <input
              className="k-input mt-0! h-11 min-w-0 flex-1 max-sm:basis-full"
              aria-label={WORK.personName(i + 1)}
              placeholder={i === 0 ? WORK.personExample : undefined}
              value={name}
              maxLength={60}
              autoComplete="off"
              autoFocus={i === fresh}
              onChange={(e) => change(i, { name: e.target.value })}
              onPaste={(e) => paste(e, i)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.nativeEvent.isComposing || !name.trim()) return;
                e.preventDefault();
                add();
              }}
            />
            <select className="k-input mt-0! h-11 w-auto! shrink-0 max-sm:max-w-[10.25rem] max-sm:px-2!" aria-label={WORK.personRole(i + 1)} value={role} onChange={(e) => change(i, { role: e.target.value as Role })}>
              {(["sales", "service", ""] as const).map((value) => (
                <option key={value} value={value}>
                  {WORK.roles[value]}
                </option>
              ))}
            </select>
            {people.length > 0 && (
              <button
                type="button"
                className="ds-link min-w-10 shrink-0 justify-center max-sm:-mr-2"
                aria-label={WORK.removePerson(name.trim() || String(i + 1))}
                onClick={() => {
                  set(rows.filter((_, at) => at !== i));
                  more.current?.focus();
                }}
              >
                <span aria-hidden="true">✕</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      <button ref={more} type="button" className="k-btn2 mt-2" onClick={add}>
        {WORK.addPerson}
      </button>
    </fieldset>
  );
}
