"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  findDraw,
  requestReset,
  setNewPassword,
  signIn,
  signUp,
  type AuthState,
} from "./actions";
import { useT } from "../../lang";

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
  const a = useT().auth;
  return (
    <label className="block">
      <span className="draw-label">{a.email}</span>
      <input name="email" type="email" required autoComplete="email" defaultValue={value} className="draw-field mt-3" />
    </label>
  );
}

function Password({ autoComplete }: { autoComplete: string }) {
  const a = useT().auth;
  return (
    <label className="block">
      <span className="draw-label">{a.password}</span>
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
  const a = useT().auth;
  return (
    <form className="mt-10 space-y-7">
      <input type="hidden" name="next" value={next} />
      <Email value={state.email} />
      <Password autoComplete="current-password" />
      <Note state={state} />
      <div className="flex flex-wrap items-center gap-4">
        <button formAction={inAction} disabled={inPending || upPending} className="pill">
          {inPending ? a.oneSec : a.signIn}
        </button>
        <button formAction={upAction} disabled={inPending || upPending} className="pill-ghost">
          {upPending ? a.oneSec : a.createAccount}
        </button>
      </div>
      <Link href="/draw/find" className="inline-block text-sm underline decoration-hotpink decoration-2 underline-offset-4">
        {a.forgot}
      </Link>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestReset, {});
  const a = useT().auth;
  return (
    <form action={action} className="mt-10 space-y-7">
      <Email value={state.email} />
      <Note state={state} />
      <button disabled={pending} className="pill">
        {pending ? a.sending : a.sendReset}
      </button>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(setNewPassword, {});
  const a = useT().auth;
  return (
    <form action={action} className="mt-10 space-y-7">
      <Password autoComplete="new-password" />
      <Note state={state} />
      <button disabled={pending} className="pill">
        {pending ? a.saving : a.saveNew}
      </button>
    </form>
  );
}

export function FindForm() {
  const [state, action, pending] = useActionState(findDraw, {});
  const f = useT().find;
  return (
    <form action={action} className="mt-10 space-y-7">
      <label className="block">
        <span className="draw-label">{f.label}</span>
        <input
          name="code"
          required
          defaultValue={state.code}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="XXXX-XXXX-XXXX"
          className="draw-field mt-3 font-mono text-xl tracking-widest uppercase"
        />
      </label>
      <Note state={state} />
      <button disabled={pending} className="pill">
        {pending ? f.looking : f.open}
      </button>
    </form>
  );
}
