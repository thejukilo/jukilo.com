"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authClient, currentUser } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { LANGS } from "@/lib/i18n";
import { publicOrigin } from "@/lib/origin";
import { signInOrCreate } from "@/lib/accounts";
import { adminTokenForCode } from "@/lib/draws";
import { requestDict } from "@/lib/lang-server";

export type AuthState = { error?: string; message?: string; email?: string };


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
    const e = (await requestDict()).errors;
    // Old accounts still waiting for a confirmation email: let them in anyway.
    if (error.code === "email_not_confirmed" && !("error" in (await signInOrCreate(email, password)))) {
      redirect(safeNext(form.get("next")));
    }
    return { email, error: e.wrongPassword };
  }
  redirect(safeNext(form.get("next")));
}

/** Creates the account on the spot (no confirmation email) and signs in. */
export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const { email, password } = credentials(form);
  const e = (await requestDict()).errors;
  if (password.length < 8) return { email, error: e.shortPassword };
  const account = await signInOrCreate(email, password);
  if ("error" in account) {
    return { email, error: account.error === "wrongPassword" ? e.emailTaken : e.accountFailed };
  }
  redirect(safeNext(form.get("next")));
}

export async function requestReset(_prev: AuthState, form: FormData): Promise<AuthState> {
  const { email } = credentials(form);
  await (await authClient()).auth.resetPasswordForEmail(email, {
    redirectTo: `${await publicOrigin()}/draw/auth/callback?next=/draw/reset`,
  });
  // Same answer whether or not the email exists.
  return { email, message: (await requestDict()).errors.resetSent };
}

export async function setNewPassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const password = String(form.get("password") ?? "");
  const e = (await requestDict()).errors;
  if (password.length < 8) return { error: e.shortPassword };
  const { error } = await (await authClient()).auth.updateUser({ password });
  if (error) return { error: e.resetExpired };
  redirect("/draw/mine");
}

export async function signOut() {
  await (await authClient()).auth.signOut();
  redirect("/draw");
}

export type FindState = { error?: string; code?: string };

/** Opens a draw's organiser page from its recovery code. */
export async function findDraw(_prev: FindState, form: FormData): Promise<FindState> {
  const code = String(form.get("code") ?? "").trim();
  const token = code ? await adminTokenForCode(code) : null;
  if (!token) return { code, error: (await requestDict()).errors.codeUnknown };
  redirect(`/draw/manage/${token}`);
}

/**
 * Deletes one of the signed-in organiser's own draws. Participants, pairs,
 * results and wishes go with it (on delete cascade in the database).
 */
export async function deleteDraw(drawId: string) {
  const user = await currentUser();
  if (!user) return;
  const { data: gone, error } = await db()
    .from("draws")
    .delete()
    .eq("id", drawId)
    .eq("owner_id", user.id)
    .select("id");
  if (error) console.error("deleteDraw failed", error);
  // Free the space of its wish photos too (stored as wish-photos/<draw>/<person>/<file>).
  if (gone?.length) await removeDrawPhotos(drawId);
  for (const lang of LANGS) revalidatePath(`/${lang}/draw/mine`);
}

async function removeDrawPhotos(drawId: string) {
  const bucket = db().storage.from("wish-photos");
  const { data: people } = await bucket.list(drawId, { limit: 1000 });
  const paths: string[] = [];
  for (const person of people ?? []) {
    const { data: files } = await bucket.list(`${drawId}/${person.name}`, { limit: 1000 });
    for (const f of files ?? []) paths.push(`${drawId}/${person.name}/${f.name}`);
  }
  if (paths.length) {
    const { error } = await bucket.remove(paths);
    if (error) console.error("removeDrawPhotos failed", error);
  }
}
