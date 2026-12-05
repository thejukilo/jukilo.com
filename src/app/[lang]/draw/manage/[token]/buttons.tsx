"use client";

import { useState, useTransition } from "react";
import { useT } from "../../../lang";

export function CopyButton({
  text,
  name,
  message,
  label,
  className,
}: {
  text: string;
  name?: string;
  message?: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const m = useT().manage;
  const share = async () => {
    const shareData = { title: m.shareTitle, text: message ?? m.shareText(name ?? ""), url: text };
    if (navigator.share && navigator.canShare?.(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Cancelled: fall back to copying.
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      type="button"
      onClick={share}
      className={
        className ??
        "rounded-full bg-ink px-5 py-2.5 text-sm font-bold lowercase text-paper transition-transform hover:-rotate-3 active:scale-95"
      }
    >
      {copied ? m.copied : (label ?? m.copy)}
    </button>
  );
}

export function RedrawButton({ action }: { action: () => Promise<void> }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const t = useT();
  return (
    <button
      type="button"
      disabled={pending}
      className="pill-ghost mt-5"
      onClick={() => {
        if (!window.confirm(t.manage.confirmRedraw)) return;
        start(async () => {
          await action();
          setDone(true);
        });
      }}
    >
      {pending ? t.form.shuffling : done ? t.manage.redrawn : t.manage.redraw}
    </button>
  );
}

export function UnlockButton({ name, action }: { name: string; action: () => Promise<void> }) {
  const [pending, start] = useTransition();
  const m = useT().manage;
  return (
    <button
      type="button"
      disabled={pending}
      className="rounded-full border-2 border-current px-4 py-2 text-xs font-bold lowercase"
      onClick={() => {
        if (!window.confirm(m.confirmUnlock(name))) return;
        start(() => action());
      }}
    >
      {pending ? "…" : `🔓 ${m.unlock}`}
    </button>
  );
}

export function UndoBoughtButton({ text, action }: { text: string; action: () => Promise<void> }) {
  const [pending, start] = useTransition();
  const m = useT().manage;
  return (
    <button
      type="button"
      disabled={pending}
      className="min-h-11 shrink-0 rounded-full border-2 border-ink px-4 text-xs font-bold lowercase"
      onClick={() => {
        if (!window.confirm(m.confirmUndoBought(text))) return;
        start(() => action());
      }}
    >
      {pending ? "…" : m.undoBought}
    </button>
  );
}
