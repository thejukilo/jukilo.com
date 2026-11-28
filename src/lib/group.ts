import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./supabase";
import { isTokenShape, newToken } from "./tokens";

export const PIN_MAX_FAILS = 5;

export function isPin(value: string): boolean {
  return /^\d{4}$/.test(value);
}

export function hashPin(participantId: string, pin: string): string {
  return createHash("sha256").update(`jukilo-pin:${participantId}:${pin}`).digest("hex");
}

/** The draw's group link token, made on first use. Null if the migration isn't run. */
export async function ensureGroupToken(drawId: string): Promise<string | null> {
  const { data, error } = await db()
    .from("draws")
    .select("group_token")
    .eq("id", drawId)
    .maybeSingle<{ group_token: string | null }>();
  if (error || !data) return null;
  if (data.group_token) return data.group_token;
  const token = newToken();
  const { error: uErr } = await db().from("draws").update({ group_token: token }).eq("id", drawId).is("group_token", null);
  if (uErr) return null;
  // Another request may have won the race: read back what's stored.
  const { data: again } = await db().from("draws").select("group_token").eq("id", drawId).single<{ group_token: string }>();
  return again?.group_token ?? token;
}

export type GroupPerson = { id: string; name: string; claimed: boolean; hasPin: boolean; locked: boolean };

export async function getGroup(groupToken: string) {
  if (!isTokenShape(groupToken)) return null;
  const { data: draw, error } = await db()
    .from("draws")
    .select("id, title")
    .eq("group_token", groupToken)
    .maybeSingle<{ id: string; title: string }>();
  if (error || !draw) return null;
  const { data: people, error: pErr } = await db()
    .from("participants")
    .select("id, name, reveal_token, claimed_at, pin_hash, pin_fails")
    .eq("draw_id", draw.id)
    .order("name")
    .returns<
      { id: string; name: string; reveal_token: string; claimed_at: string | null; pin_hash: string | null; pin_fails: number }[]
    >();
  if (pErr) throw pErr;
  const mine = new Set(await myTokens(draw.id));
  const list = people ?? [];
  return {
    draw,
    people: list.map<GroupPerson>((p) => ({
      id: p.id,
      name: p.name,
      claimed: !!p.claimed_at,
      hasPin: !!p.pin_hash,
      locked: p.pin_fails >= PIN_MAX_FAILS,
    })),
    // Names this phone already picked, with their personal links.
    onThisPhone: list.filter((p) => mine.has(p.reveal_token)).map((p) => ({ name: p.name, token: p.reveal_token })),
  };
}

const cookieName = (drawId: string) => `jk_me_${drawId.replace(/-/g, "")}`;

/** Personal link tokens this phone holds for a draw (a shared family phone can hold several). */
export async function myTokens(drawId: string): Promise<string[]> {
  const raw = (await cookies()).get(cookieName(drawId))?.value ?? "";
  return raw.split(".").filter(isTokenShape);
}

/** Remembers on this phone that it picked this name. Only callable from a server action. */
export async function rememberOnThisPhone(drawId: string, revealToken: string) {
  const tokens = [revealToken, ...(await myTokens(drawId)).filter((t) => t !== revealToken)].slice(0, 8);
  (await cookies()).set(cookieName(drawId), tokens.join("."), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
}

/** Ids of people who picked their name. Empty if the migration isn't run yet. */
export async function claimedIds(drawId: string): Promise<Set<string>> {
  const { data, error } = await db()
    .from("participants")
    .select("id")
    .eq("draw_id", drawId)
    .not("claimed_at", "is", null)
    .returns<{ id: string }[]>();
  if (error) return new Set();
  return new Set((data ?? []).map((p) => p.id));
}
