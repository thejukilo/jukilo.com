"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useT } from "../lang";

type Ask = { message: string; yes?: string; body?: string; resolve: (ok: boolean) => void };

/**
 * A friendly, on-brand replacement for window.confirm:
 * `if (!(await ask("sure?"))) return;` and render `dialog` once.
 */
export function useConfirm(): [(message: string, yes?: string, body?: string) => Promise<boolean>, ReactNode] {
  const [pending, setPending] = useState<Ask | null>(null);
  const ask = useCallback(
    (message: string, yes?: string, body?: string) =>
      new Promise<boolean>((resolve) => setPending({ message, yes, body, resolve })),
    [],
  );
  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  const dialog = pending ? <ConfirmDialog ask={pending} onClose={close} /> : null;
  return [ask, dialog];
}

function ConfirmDialog({ ask, onClose }: { ask: Ask; onClose: (ok: boolean) => void }) {
  const c = useT().confirm;
  const yesRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    yesRef.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  // Rendered on <body> so a tilted or animated card around it can't trap the overlay.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-4 sm:items-center"
      onClick={() => onClose(false)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-message"
        onClick={(e) => e.stopPropagation()}
        className="pop-in w-full max-w-sm rounded-[2rem] border-[3px] border-ink bg-paper p-6 text-center text-ink"
      >
        <p id="confirm-message" className="display text-2xl leading-snug">
          {ask.message}
        </p>
        {ask.body && <p className="mt-3 text-sm leading-relaxed">{ask.body}</p>}
        <div className="mt-6 flex flex-col gap-3">
          <button ref={yesRef} type="button" className="pill w-full py-3.5 text-base" onClick={() => onClose(true)}>
            {ask.yes ?? c.yes}
          </button>
          <button type="button" className="pill-ghost w-full py-3.5 text-base" onClick={() => onClose(false)}>
            {c.no}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
