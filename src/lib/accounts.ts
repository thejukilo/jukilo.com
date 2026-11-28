import "server-only";
import { authClient, authConfigured } from "./auth";
import { db } from "./supabase";

export type AccountResult = { userId: string } | { error: "wrongPassword" | "shortPassword" | "failed" };

/**
 * Signs the organiser in with email + password, creating the account first if
 * it's new. Accounts are created already confirmed, so no email is ever sent:
 * the email is only a name to find draws back with.
 */
export async function signInOrCreate(email: string, password: string): Promise<AccountResult> {
  if (!authConfigured()) return { error: "failed" };
  if (password.length < 8) return { error: "shortPassword" };
  const auth = await authClient();

  const first = await auth.auth.signInWithPassword({ email, password });
  if (first.data.user) return { userId: first.data.user.id };

  // Accounts made with the old sign-up waited for a confirmation email that we
  // no longer use. Confirm them; the password is still checked right after.
  if (first.error?.code === "email_not_confirmed") {
    const { data } = await db().auth.admin.listUsers({ perPage: 1000 });
    const user = data?.users.find((u) => u.email?.toLowerCase() === email);
    if (user) await db().auth.admin.updateUserById(user.id, { email_confirm: true });
    const retry = await auth.auth.signInWithPassword({ email, password });
    if (retry.data.user) return { userId: retry.data.user.id };
    return { error: "wrongPassword" };
  }

  const created = await db().auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) {
    // The email already has an account, so the password was wrong.
    if (created.error.status === 422 || /already/i.test(created.error.message)) return { error: "wrongPassword" };
    console.error("createUser failed", created.error);
    return { error: "failed" };
  }
  const second = await auth.auth.signInWithPassword({ email, password });
  if (!second.data.user) {
    console.error("sign-in after createUser failed", second.error);
    return { error: "failed" };
  }
  return { userId: second.data.user.id };
}
