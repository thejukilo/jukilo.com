"use client";

import { useState } from "react";
import { parseNames, parsePairs } from "@/lib/parse";
import { useT } from "../../lang";

const key = (a: string, b: string) => [a, b].map((n) => n.toLocaleLowerCase()).sort().join("\u0000");

/**
 * "Who shouldn't draw each other": tap two names from the list above to make
 * a pair. No typing, so no typos. Sends the pairs as "a & b" lines, like before.
 */
export function PairPicker({ namesText, initial }: { namesText: string; initial: string }) {
  const f = useT().form;
  const names = [...new Map(parseNames(namesText).map((n) => [n.toLocaleLowerCase(), n])).values()];
  const [pairs, setPairs] = useState<[string, string][]>(() =>
    parsePairs(initial)
      .filter((g) => g.length === 2)
      .map((g) => [g[0], g[1]] as [string, string]),
  );
  const [first, setFirst] = useState<string | null>(null);

  const has = (n: string) => names.some((m) => m.toLocaleLowerCase() === n.toLocaleLowerCase());
  // Pairs whose names were removed or renamed above simply drop out.
  const live = pairs.filter(([a, b]) => has(a) && has(b));
  const paired = new Set(live.flat().map((n) => n.toLocaleLowerCase()));

  const tap = (n: string) => {
    if (!first) return setFirst(n);
    if (first === n) return setFirst(null);
    if (!live.some(([a, b]) => key(a, b) === key(first, n))) setPairs([...live, [first, n]]);
    setFirst(null);
  };

  return (
    <div className="mt-3">
      <input type="hidden" name="exclusions" value={live.map(([a, b]) => `${a} & ${b}`).join("\n")} />
      {names.length < 2 ? (
        <p className="rounded-2xl border-2 border-dashed border-ink/40 p-4 text-sm text-ink/60">{f.pairsNeedNames}</p>
      ) : (
        <>
          <p className="text-sm font-bold" aria-live="polite">
            {first ? f.pairsPickSecond(first) : f.pairsPickFirst}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {names.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => tap(n)}
                aria-pressed={first === n}
                className={`min-h-11 rounded-full border-2 border-ink px-4 py-2 text-sm font-bold transition-transform active:scale-95 ${
                  first === n ? "-rotate-2 bg-ink text-paper" : paired.has(n.toLocaleLowerCase()) ? "bg-lime" : "bg-white"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}
      {live.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {live.map(([a, b]) => (
            <li
              key={key(a, b)}
              className="flex items-center gap-1 rounded-full border-2 border-ink bg-bubblegum py-1 pl-4 pr-1 text-sm font-bold"
            >
              {a} <span aria-hidden="true">🚫</span> {b}
              <button
                type="button"
                onClick={() => setPairs(live.filter(([x, y]) => key(x, y) !== key(a, b)))}
                aria-label={f.pairsRemove(a, b)}
                className="grid h-9 w-9 place-items-center rounded-full text-lg hover:bg-ink hover:text-paper"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
