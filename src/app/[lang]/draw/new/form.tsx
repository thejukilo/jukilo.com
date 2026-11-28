"use client";

import { useActionState, useState } from "react";
import { createDraw, type CreateState } from "../actions";
import { useT } from "../../lang";
import { PairPicker } from "./pairs";

type Values = Record<string, string>;

function Hint({ children }: { children: React.ReactNode }) {
  return <span className="mt-1 block text-sm text-ink/60">{children}</span>;
}

/** signedInAs: the organiser's email when signed in, null when not, false when accounts are off. */
export function CreateDrawForm({ signedInAs }: { signedInAs: string | null | false }) {
  const t = useT();
  return (
    <DrawForm
      action={createDraw}
      submitLabel={t.form.create}
      extra={signedInAs === false ? null : <FindBack signedInAs={signedInAs} />}
    />
  );
}

function FindBack({ signedInAs }: { signedInAs: string | null }) {
  const f = useT().form;
  if (signedInAs) {
    return (
      <p className="rounded-2xl border-2 border-ink bg-lime p-4 text-sm">
        {f.savedAs} <b>{signedInAs}</b>
      </p>
    );
  }
  return (
    <fieldset className="rounded-[2rem] border-2 border-dashed border-ink p-5 sm:p-6">
      <legend className="draw-label px-2">{f.findBackTitle}</legend>
      <p className="text-sm leading-relaxed">{f.findBackBody}</p>
      <label className="mt-5 block">
        <span className="draw-label text-lg">{f.email}</span>
        <input name="email" type="email" autoComplete="email" inputMode="email" className="draw-field mt-2" />
      </label>
      <label className="mt-4 block">
        <span className="draw-label text-lg">{f.password}</span>
        <span className="mt-1 block text-sm text-ink/60">{f.passwordHint}</span>
        <input name="password" type="password" autoComplete="new-password" minLength={8} className="draw-field mt-2" />
      </label>
      <p className="mt-4 text-sm text-ink/70">{f.findBackSkip}</p>
    </fieldset>
  );
}

export function DrawForm({
  action: serverAction,
  submitLabel,
  initial = {},
  extra = null,
}: {
  action: (prev: CreateState, form: FormData) => Promise<CreateState>;
  submitLabel: string;
  initial?: Values;
  extra?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState<CreateState, FormData>(serverAction, {});
  const v: Values = state.values ?? initial;
  const f = useT().form;
  const [namesText, setNamesText] = useState(v.names ?? "");
  // After a failed save the form is reset to the values sent back: follow along.
  const [seenValues, setSeenValues] = useState(state.values);
  if (state.values !== seenValues) {
    setSeenValues(state.values);
    setNamesText(state.values?.names ?? "");
  }

  return (
    <form action={action} className="mt-10 space-y-9">
      <label className="block">
        <span className="draw-label">{f.title}</span>
        <input
          name="title"
          defaultValue={v.title}
          required
          maxLength={120}
          placeholder={f.titlePlaceholder}
          className="draw-field mt-3"
        />
      </label>

      <label className="block">
        <span className="draw-label">{f.names}</span>
        <Hint>{f.namesHint}</Hint>
        <textarea
          name="names"
          defaultValue={v.names}
          onChange={(e) => setNamesText(e.target.value)}
          required
          rows={7}
          placeholder={f.namesPlaceholder}
          className="draw-field mt-3"
        />
      </label>

      <div>
        <span className="draw-label">{f.exclusions}</span>
        <Hint>{f.exclusionsHint}</Hint>
        <PairPicker key={v.exclusions ?? ""} namesText={namesText} initial={v.exclusions ?? ""} />
      </div>

      <label className="block">
        <span className="draw-label">{f.budget}</span>
        <Hint>{f.optional}</Hint>
        <input
          name="budget"
          defaultValue={v.budget}
          maxLength={60}
          placeholder={f.budgetPlaceholder}
          className="draw-field mt-3"
        />
      </label>

      <label className="block">
        <span className="draw-label">{f.note}</span>
        <Hint>{f.noteHint}</Hint>
        <textarea
          name="message"
          defaultValue={v.message}
          rows={2}
          maxLength={1000}
          placeholder={f.notePlaceholder}
          className="draw-field mt-3"
        />
      </label>

      {extra}

      {state.error && (
        <p role="alert" className="rounded-2xl border-2 border-ink bg-tomato p-4 font-bold text-paper">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="pill w-full text-xl sm:w-auto">
        {pending ? f.shuffling : submitLabel}
      </button>
    </form>
  );
}
