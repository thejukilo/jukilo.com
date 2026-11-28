"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authClient } from "@/lib/auth";

export type AuthState = { error?: string; message?: string; email?: string };

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
}

/** Only allow redirects back into the draw app. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = String(value ?? "");
  return next.startsWith("/draw") && !next.startsWith("//") ? next : "/draw/mine";
}

function credentials(form: FormData) {
  return {
    email: String(form.get("email") ?? "").trim().toLowerCase(),
    password: String(form.get("password") ?? ""),
  };
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const { email, password } = credentials(form);
  const { error } = await (await authClient()).auth.signInWithPassword({ email, password });
  if (error) {
    return {
      email,
      error:
        error.code === "email_not_confirmed"
          ? "confirm your email first. check your inbox for our link."
          : "that email and password don't match.",
    };
  }
  redirect(safeNext(form.get("next")));
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const { email, password } = credentials(form);
  if (password.length < 8) return { email, error: "use at least 8 characters for your password." };
  const next = safeNext(form.get("next"));
  const { data, error } = await (await authClient()).auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await origin()}/draw/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) return { email, error: error.message.toLowerCase() };
  if (data.session) redirect(next);
  return { email, message: "almost there. click the link we just emailed you, then come back." };
}

export async function requestReset(_prev: AuthState, form: FormData): Promise<AuthState> {
  const { email } = credentials(form);
  await (await authClient()).auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/draw/auth/callback?next=/draw/reset`,
  });
  // Same answer whether or not the email exists.
  return { email, message: "if that email has an account, a reset link is on its way." };
}

export async function setNewPassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "use at least 8 characters for your password." };
  const { error } = await (await authClient()).auth.updateUser({ password });
  if (error) return { error: "that reset link has expired. ask for a new one." };
  redirect("/draw/mine");
}

export async function signOut() {
  await (await authClient()).auth.signOut();
  redirect("/draw");
}
