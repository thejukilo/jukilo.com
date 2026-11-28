"use client";

import { useActionState, useState } from "react";
import type { MailState } from "../../actions";
import { useT } from "../../../lang";

/** The person's own link: copy it, or have it emailed to them (when email is switched on). */
export function OwnLink({
  link,
  mail,
}: {
  link: string;
  mail: ((prev: MailState, form: FormData) => Promise<MailState>) | null;
}) {
  const o = useT().ownLink;
  const [copied, setCopied] = useState(false);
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
      {mail && <MailForm action={mail} />}
    </div>
  );
}

function MailForm({ action }: { action: (prev: MailState, form: FormData) => Promise<MailState> }) {
  const o = useT().ownLink;
  const [state, formAction, pending] = useActionState(action, {});
  if (state.ok && state.email) {
    return (
      <p role="status" className="pop-in mt-5 rounded-2xl bg-lime p-4 text-sm font-bold">
        {o.sent(state.email)}
      </p>
    );
  }
  return (
    <form action={formAction} className="mt-6 border-t-2 border-dashed border-ink/30 pt-5">
      <label className="block">
        <span className="text-sm font-bold">✉️ {o.mailLabel}</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          placeholder={o.mailPlaceholder}
          className="draw-field mt-2"
        />
      </label>
      {state.error && (
        <p role="alert" className="mt-3 rounded-2xl bg-tomato p-3 text-sm font-bold text-paper">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="pill-ghost mt-3 w-full justify-center py-3.5 text-base">
        {pending ? o.sending : o.mail}
      </button>
    </form>
  );
}
