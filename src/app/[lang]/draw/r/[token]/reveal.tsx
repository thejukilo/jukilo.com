"use client";

import { useState, type CSSProperties } from "react";
import type { Wish } from "@/lib/draws";
import { GiftSticker, Snowflake } from "../../stickers";
import { useT } from "../../../lang";
import { WishCard } from "./wishes";

export function Reveal({
  receiver,
  wishes,
  onReveal,
  onBought,
}: {
  receiver: string;
  wishes: Wish[];
  onReveal: () => Promise<void>;
  onBought: (wishId: string, bought: boolean) => Promise<void>;
}) {
  const [shown, setShown] = useState(false);
  const t = useT();
  const r = { ...t.reveal, boughtHint: t.wishes.boughtHint };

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
          aria-label={r.unwrapLabel}
        >
          <GiftSticker className="w-full" />
        </button>
        <p className="display mt-6 text-3xl">{r.tap}</p>
        <p className="mt-2 text-sm">{r.noPeeking}</p>
      </div>
    );
  }

  return (
    <div className="relative mt-10">
      <Confetti />
      <div className="relative">
      <Snowflake color="#ff2fa8" className="pop-in absolute -left-3 -top-7 z-10 w-12" />
      <Snowflake color="#39c6ff" className="pop-in absolute -bottom-6 -right-3 z-10 w-11 [animation-delay:120ms]" />
      <div className="pop-in rounded-[2.5rem] border-[3px] border-ink bg-paper px-6 py-10">
        <p className="text-sm">{r.buying}</p>
        <p
          className="display mt-2 break-words text-7xl text-hotpink [-webkit-text-stroke:2px_#0d0d0d]"
          aria-live="polite"
        >
          {receiver}
        </p>
        <p className="mt-6 text-xs">{r.keepQuiet}</p>
      </div>
      </div>
      <div className="mt-12 text-left">
        <h2 className="display text-center text-3xl">{r.wishListOf(receiver)}</h2>
        {wishes.length ? (
          <>
            <p className="mt-2 text-center text-xs leading-relaxed">{r.boughtHint}</p>
            <ul className="mt-4 space-y-3">
              {wishes.map((w) => (
                <WishCard key={w.id} wish={w} onBought={(b) => onBought(w.id, b)} />
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-center text-sm">
            {r.nothingYet(receiver)}
          </p>
        )}
      </div>
    </div>
  );
}

const COLORS = ["#ff2fa8", "#39c6ff", "#34d34a", "#8f5bff", "#ff4a2e", "#0d0d0d"];

function Confetti() {
  // Generated once on click, so randomness can't cause a hydration mismatch.
  const [pieces] = useState(() =>
    Array.from({ length: 36 }, (_, i) => {
      const angle = (i / 36) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 140 + Math.random() * 160;
      return {
        color: COLORS[i % COLORS.length],
        round: i % 3 === 0,
        style: {
          "--dx": `${Math.cos(angle) * dist}px`,
          "--dy": `${Math.sin(angle) * dist + 120}px`,
          "--rot": `${Math.random() * 720 - 360}deg`,
          animationDelay: `${Math.random() * 120}ms`,
        } as CSSProperties,
      };
    }),
  );
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/3 z-10" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`confetti absolute block h-3 ${p.round ? "w-3 rounded-full" : "w-2"}`}
          style={{ ...p.style, background: p.color }}
        />
      ))}
    </div>
  );
}
