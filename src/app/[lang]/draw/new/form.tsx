"use client";

import { useActionState } from "react";
import { createDraw, type CreateState } from "../actions";
import { useT } from "../../lang";

type Values = Record<string, string>;

function Hint({ children }: { children: React.ReactNode }) {
  return <span className="mt-1 block text-sm text-ink/60">{children}</span>;
}

export function CreateDrawForm() {
  return <DrawForm action={createDraw} submitLabel={useT().form.create} />;
}

export function DrawForm({
  action: serverAction,
  submitLabel,
  initial = {},
}: {
  action: (prev: CreateState, form: FormData) => Promise<CreateState>;
  submitLabel: string;
  initial?: Values;
}) {
  const [state, action, pending] = useActionState<CreateState, FormData>(serverAction, {});
  const v: Values = state.values ?? initial;
  const f = useT().form;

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
          required
          rows={7}
          placeholder={f.namesPlaceholder}
          className="draw-field mt-3"
        />
      </label>

      <label className="block">
        <span className="draw-label">{f.exclusions}</span>
        <Hint>{f.exclusionsHint}</Hint>
        <textarea
          name="exclusions"
          defaultValue={v.exclusions}
          rows={3}
          placeholder={f.exclusionsPlaceholder}
          className="draw-field mt-3"
        />
      </label>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <label className="block min-w-0">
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
        <label className="block min-w-0">
          <span className="draw-label">{f.swapDay}</span>
          <Hint>{f.optional}</Hint>
          <input name="event_date" defaultValue={v.event_date} type="date" className="draw-field mt-3" />
        </label>
      </div>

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
