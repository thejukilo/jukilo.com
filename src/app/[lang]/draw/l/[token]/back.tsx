"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useT } from "../../../lang";

// Remembered per tab, so only someone who came from their own page gets the button.
const key = (listToken: string) => `draw:my-list:${listToken}`;

/** On someone's own page: remembers it, for the "back to my list" button on the wish list page. */
export function RememberMyList({ listToken, revealToken }: { listToken: string; revealToken: string }) {
  useEffect(() => {
    try {
      sessionStorage.setItem(key(listToken), revealToken);
    } catch {
      // Private mode or storage off: no back button, nothing else breaks.
    }
  }, [listToken, revealToken]);
  return null;
}

/** "Back to my list", only when this tab came from the person's own page. */
export function BackToMyList({ listToken, className }: { listToken: string; className: string }) {
  const t = useT().reveal;
  const mine = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        const token = sessionStorage.getItem(key(listToken));
        return token && /^[A-Za-z0-9_-]{32}$/.test(token) ? token : null;
      } catch {
        return null; // No storage: no button.
      }
    },
    () => null,
  );
  if (!mine) return null;
  return (
    <a href={`/draw/r/${mine}`} className={className}>
      {t.backToMine}
    </a>
  );
}
