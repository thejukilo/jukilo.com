"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  requestReset,
  setNewPassword,
  signIn,
  signUp,
  type AuthState,
} from "./actions";

function Note({ state }: { state: AuthState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-2xl border-2 border-ink bg-tomato p-4 font-bold text-paper">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="rounded-2xl border-2 border-ink bg-lime p-4 font-bold">
        {state.message}
      </p>
    );
  return null;
}

function Email({ value }: { value?: string }) {
  return (
    <label className="block">
      <span className="draw-label">email</span>
      <input name="email" type="email" required autoComplete="email" defaultValue={value} className="draw-field mt-3" />
    </label>
  );
}

function Password({ autoComplete }: { autoComplete: string }) {
  return (
    <label className="block">
      <span className="draw-label">password</span>
      <input
        name="password"
        type="password"
        required
        minLength={autoComplete === "new-password" ? 8 : undefined}
        autoComplete={autoComplete}
        className="draw-field mt-3"
      />
    </label>
  );
}

export function SignInForm({ next }: { next: string }) {
  const [inState, inAction, inPending] = useActionState(signIn, {});
  const [upState, upAction, upPending] = useActionState(signUp, {});
  const state = upState.error || upState.message ? upState : inState;
  return (
    <form className="mt-10 space-y-7">
      <input type="hidden" name="next" value={next} />
      <Email value={state.email} />
      <Password autoComplete="current-password" />
      <Note state={state} />
      <div className="flex flex-wrap items-center gap-4">
        <button formAction={inAction} disabled={inPending || upPending} className="pill">
          {inPending ? "one sec…" : "sign in"}
        </button>
        <button formAction={upAction} disabled={inPending || upPending} className="pill-ghost">
          {upPending ? "one sec…" : "new here? create account"}
        </button>
      </div>
      <Link href="/draw/forgot" className="inline-block text-sm underline decoration-hotpink decoration-2 underline-offset-4">
        forgot your password?
      </Link>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestReset, {});
  return (
    <form action={action} className="mt-10 space-y-7">
      <Email value={state.email} />
      <Note state={state} />
      <button disabled={pending} className="pill">
        {pending ? "sending…" : "send me a reset link"}
      </button>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(setNewPassword, {});
  return (
    <form action={action} className="mt-10 space-y-7">
      <Password autoComplete="new-password" />
      <Note state={state} />
      <button disabled={pending} className="pill">
        {pending ? "saving…" : "save new password"}
      </button>
    </form>
  );
}
