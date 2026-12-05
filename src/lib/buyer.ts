import "server-only";
import { cookies } from "next/headers";
import { newToken } from "./tokens";

/**
 * A random id per phone, kept in a cookie, so whoever ticked a wish off as
 * bought is the only one who can untick it. No sign-in needed.
 */
const BUYER_COOKIE = "jk_buyer";

export async function buyerId(): Promise<string | null> {
  const value = (await cookies()).get(BUYER_COOKIE)?.value;
  return value && /^[A-Za-z0-9_-]{32}$/.test(value) ? value : null;
}

/** For server actions: the phone's buyer id, made on first use. */
export async function ensureBuyerId(): Promise<string> {
  const existing = await buyerId();
  if (existing) return existing;
  const id = newToken();
  (await cookies()).set(BUYER_COOKIE, id, {
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return id;
}
