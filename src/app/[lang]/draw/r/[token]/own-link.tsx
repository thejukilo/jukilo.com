"use client";

import { useState } from "react";
import { useT } from "../../../lang";

/** The person's own link, to copy or mail to themselves. The site never sends email: mailto opens their own mail app. */
export function OwnLink({ link, title }: { link: string; title: string }) {
  const o = useT().ownLink;
  const [copied, setCopied] = useState(false);
  const mailto = `mailto:?subject=${encodeURIComponent(o.mailSubject(title))}&body=${encodeURIComponent(o.mailBody(link))}`;
  return (
    <div className="mt-12 rounded-[2rem] border-2 border-ink bg-paper p-6 text-left">
      <h2 className="display text-3xl leading-tight">🔖 {o.title}</h2>
      <p className="mt-2 text-sm leading-relaxed">{o.body}</p>
      <p className="mt-4 select-all break-all rounded-2xl bg-white p-3 font-mono text-xs">{link}</p>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          } catch {
            // Clipboard blocked: the link above can still be selected by hand.
          }
        }}
        className="pill mt-4 w-full py-3.5 text-base"
      >
        {copied ? o.copied : o.copy}
      </button>
      <a href={mailto} className="pill-ghost mt-3 flex w-full justify-center py-3.5 text-base">
        ✉️ {o.mail}
      </a>
    </div>
  );
}
