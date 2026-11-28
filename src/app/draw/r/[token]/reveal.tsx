"use client";

import { useState } from "react";
import { GiftSticker, Snowflake } from "../../stickers";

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
        <button
          type="button"
          className="shake-on-hover mx-auto block w-56 cursor-pointer rounded-full focus-visible:outline-4 focus-visible:outline-offset-8 focus-visible:outline-ink"
          onClick={() => {
            setShown(true);
            void onReveal();
          }}
          aria-label="unwrap to see who you got"
        >
          <GiftSticker className="w-full" />
        </button>
        <p className="display mt-6 text-3xl">tap to unwrap</p>
        <p className="mt-2 text-sm">check nobody&apos;s looking over your shoulder.</p>
      </div>
    );
  }

  return (
    <div className="relative mt-10">
      <Snowflake color="#ff2fa8" className="pop-in absolute -left-2 -top-6 w-14" />
      <Snowflake color="#39c6ff" className="pop-in absolute -right-2 bottom-0 w-12 [animation-delay:120ms]" />
      <div className="pop-in rounded-[2.5rem] border-[3px] border-ink bg-paper px-6 py-10">
        <p className="text-sm">you&apos;re buying a gift for</p>
        <p
          className="display mt-2 break-words text-7xl text-hotpink [-webkit-text-stroke:2px_#0d0d0d]"
          aria-live="polite"
        >
          {receiver}
        </p>
        <p className="mt-6 text-xs">keep it quiet. this link works as often as you need it.</p>
      </div>
    </div>
  );
}
