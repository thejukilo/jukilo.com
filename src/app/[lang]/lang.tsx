"use client";

import { createContext, useContext } from "react";
import { getDict, LANG_COOKIE, LANGS, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useT() {
  return getDict(useContext(LangContext));
}

/** EN | NL toggle. The choice is kept in a cookie; links stay the same in both languages. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useContext(LangContext);
  const pick = (next: Lang) => {
    if (next === lang) return;
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  };
  return (
    <div role="group" aria-label={getDict(lang).switchLabel} className={`flex shrink-0 rounded-full border-2 border-current p-0.5 text-xs font-bold ${className}`}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === lang}
          onClick={() => pick(l)}
          className={`min-h-8 min-w-9 rounded-full px-2 uppercase transition-colors ${
            l === lang ? "bg-ink text-paper" : "hover:bg-ink/10"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
