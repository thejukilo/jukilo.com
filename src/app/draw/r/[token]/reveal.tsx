"use client";

import { useState } from "react";

export function Reveal({
  receiver,
  onReveal,
}: {
  receiver: string;
  onReveal: () => Promise<void>;
}) {
  const [shown, setShown] = useState(false);

  if (!shown) {
    return (
      <div className="mt-8">
        <p className="text-muted">Make sure nobody is looking over your shoulder.</p>
        <button
          type="button"
          className="btn mt-6 px-8 py-4 text-lg"
          onClick={() => {
            setShown(true);
            void onReveal();
          }}
        >
          🎁 Show who I drew
        </button>
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-2xl bg-gradient-to-br from-[#ff9a4d] via-brand to-[#e2531b] p-8 text-white">
      <p>You&apos;re buying a gift for</p>
      <p className="mt-2 text-4xl font-semibold tracking-tight">{receiver}</p>
      <p className="mt-4 text-sm text-white/80">Keep it secret! You can open this link again anytime.</p>
    </div>
  );
}
