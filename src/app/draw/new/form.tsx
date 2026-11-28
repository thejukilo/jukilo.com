"use client";

import { useActionState } from "react";
import { createDraw, type CreateState } from "../actions";

export function CreateDrawForm() {
  const [state, action, pending] = useActionState<CreateState, FormData>(createDraw, {});

  const v = state.values ?? {};

  return (
    <form action={action} className="mt-8 space-y-6">
      <label className="block">
        <span className="font-medium">Name of the draw</span>
        <input
          name="title"
          defaultValue={v.title}
          required
          maxLength={120}
          placeholder="Christmas 2026"
          className="field mt-1"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="font-medium">Budget</span>
          <span className="text-muted"> (optional)</span>
          <input name="budget"
          defaultValue={v.budget} maxLength={60} placeholder="CHF 30" className="field mt-1" />
        </label>
        <label className="block">
          <span className="font-medium">Date</span>
          <span className="text-muted"> (optional)</span>
          <input name="event_date"
          defaultValue={v.event_date} type="date" className="field mt-1" />
        </label>
      </div>

      <label className="block">
        <span className="font-medium">Participants</span>
        <span className="mt-0.5 block text-sm text-muted">One name per line.</span>
        <textarea
          name="names"
          defaultValue={v.names}
          required
          rows={8}
          placeholder={"Anna\nBen\nCarla\nDavid"}
          className="field mt-2 font-mono text-sm"
        />
      </label>

      <label className="block">
        <span className="font-medium">Who shouldn&apos;t draw each other?</span>
        <span className="text-muted"> (optional)</span>
        <span className="mt-0.5 block text-sm text-muted">
          One pair per line, like <code>Anna &amp; Ben</code>. Works both ways.
        </span>
        <textarea
          name="exclusions"
          defaultValue={v.exclusions}
          rows={3}
          placeholder="Anna & Ben"
          className="field mt-2 font-mono text-sm"
        />
      </label>

      <label className="block">
        <span className="font-medium">Message for everyone</span>
        <span className="text-muted"> (optional)</span>
        <textarea
          name="message"
          defaultValue={v.message}
          rows={2}
          maxLength={1000}
          placeholder="Gifts under the tree by 24 December!"
          className="field mt-1"
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn w-full sm:w-auto">
        {pending ? "Drawing…" : "Draw names"}
      </button>
    </form>
  );
}
