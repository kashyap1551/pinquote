"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A panel from the right, full screen on a phone. The browser's own modal dialog: it holds the keyboard, closes on Escape and gives the focus
// back to what opened it. Whether it is open is the address's to say: closing only asks, and the address closes it.

export function Drawer({ id, open, title, closeLabel, onClose, children }: { id: string; open: boolean; title: string; closeLabel: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Two quick presses of Escape must not go Back twice.
  const asked = useRef(false);

  useEffect(() => {
    asked.current = false;
    if (open && !dialog.current!.open) dialog.current!.showModal();
    if (!open && dialog.current!.open) dialog.current!.close();
  }, [open]);

  function ask() {
    if (asked.current) return;
    asked.current = true;
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-said`}
      onCancel={(event) => {
        event.preventDefault();
        ask();
      }}
      // The "close" event comes as a task of its own, after the close() that caused it. If the dialog has been opened again by then (Back, then
      // Forward, quickly), it is the old close that is announced and not the visitor's: only a dialog that is shut now was shut by the visitor.
      onClose={(event) => {
        if (open && !event.currentTarget.open) ask();
      }}
      className="mr-0 ml-auto h-dvh max-h-none w-[min(480px,100%)] max-w-none border-l border-edge bg-raised p-0 text-ink shadow-(--shadow-lg) backdrop:bg-black/50"
    >
      {open && (
        <div data-scrolls className="h-full overflow-y-auto">
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-edge bg-raised px-4 py-3">
            <h2 id={`${id}-said`} tabIndex={-1} className="k-h">
              {title}
            </h2>
            <button type="button" className="k-btn2 shrink-0" onClick={ask}>
              {closeLabel}
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
