"use client";

import { useState, useTransition } from "react";

export function CopyButton({ text, name }: { text: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const shareData = { title: "Your Secret Santa", text: `${name}, see who you drew:`, url: text };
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
    <button type="button" onClick={share} className="btn-secondary">
      {copied ? "Copied ✓" : "Copy link"}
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
      className="btn-secondary mt-3"
      onClick={() => {
        if (!window.confirm("Re-draw all names? Everyone will get a new person.")) return;
        start(async () => {
          await action();
          setDone(true);
        });
      }}
    >
      {pending ? "Re-drawing…" : done ? "Re-drawn ✓" : "Re-draw names"}
    </button>
  );
}
