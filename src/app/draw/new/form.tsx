"use client";

import { useActionState } from "react";
import { createDraw, type CreateState } from "../actions";

function Hint({ children }: { children: React.ReactNode }) {
  return <span className="mt-1 block text-sm text-ink/60">{children}</span>;
}

export function CreateDrawForm() {
  const [state, action, pending] = useActionState<CreateState, FormData>(createDraw, {});
  const v = state.values ?? {};

  return (
    <form action={action} className="mt-10 space-y-9">
      <label className="block">
        <span className="draw-label">what&apos;s it called?</span>
        <input
          name="title"
          defaultValue={v.title}
          required
          maxLength={120}
          placeholder="christmas at the lake"
          className="draw-field mt-3"
        />
      </label>

      <label className="block">
        <span className="draw-label">who&apos;s in?</span>
        <Hint>one name per line. at least three.</Hint>
        <textarea
          name="names"
          defaultValue={v.names}
          required
          rows={7}
          placeholder={"one name per line"}
          className="draw-field mt-3"
        />
      </label>

      <label className="block">
        <span className="draw-label">who shouldn&apos;t match?</span>
        <Hint>
          optional. two names per line with an &amp; between them. works both ways.
        </Hint>
        <textarea
          name="exclusions"
          defaultValue={v.exclusions}
          rows={3}
          placeholder="name & name"
          className="draw-field mt-3"
        />
      </label>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block">
          <span className="draw-label">budget</span>
          <Hint>optional</Hint>
          <input
            name="budget"
            defaultValue={v.budget}
            maxLength={60}
            placeholder="chf 30"
            className="draw-field mt-3"
          />
        </label>
        <label className="block">
          <span className="draw-label">swap day</span>
          <Hint>optional</Hint>
          <input name="event_date" defaultValue={v.event_date} type="date" className="draw-field mt-3" />
        </label>
      </div>

      <label className="block">
        <span className="draw-label">a note for everyone</span>
        <Hint>optional. shows on every link.</Hint>
        <textarea
          name="message"
          defaultValue={v.message}
          rows={2}
          maxLength={1000}
          placeholder="wrapped gifts under the tree by 6pm"
          className="draw-field mt-3"
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-2xl border-2 border-ink bg-tomato p-4 font-bold text-paper">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="pill w-full text-xl sm:w-auto">
        {pending ? "shuffling…" : "draw the names"}
      </button>
    </form>
  );
}
