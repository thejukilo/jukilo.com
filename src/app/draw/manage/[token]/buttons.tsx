"use client";

import { useState, useTransition } from "react";

export function CopyButton({ text, name }: { text: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const shareData = { title: "your secret santa", text: `${name}, here's who you got:`, url: text };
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
      className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold lowercase text-paper transition-transform hover:-rotate-3 active:scale-95"
    >
      {copied ? "copied ✓" : "copy link"}
    </button>
  );
}

export function RedrawButton({ action }: { action: () => Promise<void> }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      className="pill-ghost mt-5"
      onClick={() => {
        if (!window.confirm("re-draw all names? everyone gets a new person.")) return;
        start(async () => {
          await action();
          setDone(true);
        });
      }}
    >
      {pending ? "shuffling…" : done ? "re-drawn ✓" : "re-draw names"}
    </button>
  );
}
