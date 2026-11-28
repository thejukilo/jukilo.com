import "server-only";
import { db } from "./supabase";
import { isTokenShape, newToken } from "./tokens";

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

export type GroupPerson = { id: string; name: string; claimed: boolean };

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
    .select("id, name, claimed_at")
    .eq("draw_id", draw.id)
    .order("name")
    .returns<
      { id: string; name: string; claimed_at: string | null }[]
    >();
  if (pErr) throw pErr;
  return {
    draw,
    people: (people ?? []).map<GroupPerson>((p) => ({ id: p.id, name: p.name, claimed: !!p.claimed_at })),
  };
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
