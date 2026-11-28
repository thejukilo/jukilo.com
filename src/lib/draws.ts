import "server-only";
import { db } from "./supabase";
import { drawNames } from "./draw";
import { isTokenShape } from "./tokens";

export type Draw = {
  id: string;
  title: string;
  budget: string | null;
  event_date: string | null;
  message: string | null;
  drawn_at: string | null;
};

export type ManagedParticipant = {
  id: string;
  name: string;
  reveal_token: string;
  viewed_at: string | null;
};

const DRAW_COLUMNS = "id, title, budget, event_date, message, drawn_at";

export async function getDrawForAdmin(adminToken: string) {
  if (!isTokenShape(adminToken)) return null;
  const { data: draw, error } = await db()
    .from("draws")
    .select(DRAW_COLUMNS)
    .eq("admin_token", adminToken)
    .maybeSingle<Draw>();
  if (error) throw error;
  if (!draw) return null;

  const { data: participants, error: pErr } = await db()
    .from("participants")
    .select("id, name, reveal_token, viewed_at")
    .eq("draw_id", draw.id)
    .order("created_at")
    .order("name")
    .returns<ManagedParticipant[]>();
  if (pErr) throw pErr;

  const { count, error: eErr } = await db()
    .from("exclusions")
    .select("*", { count: "exact", head: true })
    .eq("draw_id", draw.id);
  if (eErr) throw eErr;

  return { draw, participants: participants ?? [], exclusionCount: (count ?? 0) / 2 };
}

/** What one participant may see: their own name and who they drew. Nothing else. */
export async function getReveal(revealToken: string) {
  if (!isTokenShape(revealToken)) return null;
  const { data: me, error } = await db()
    .from("participants")
    .select("id, name, draw_id")
    .eq("reveal_token", revealToken)
    .maybeSingle<{ id: string; name: string; draw_id: string }>();
  if (error) throw error;
  if (!me) return null;

  const [{ data: draw, error: dErr }, { data: pick, error: aErr }] = await Promise.all([
    db().from("draws").select(DRAW_COLUMNS).eq("id", me.draw_id).single<Draw>(),
    db()
      .from("assignments")
      .select("receiver:participants!assignments_receiver_id_fkey(name)")
      .eq("draw_id", me.draw_id)
      .eq("giver_id", me.id)
      .maybeSingle<{ receiver: { name: string } }>(),
  ]);
  if (dErr) throw dErr;
  if (aErr) throw aErr;

  return { draw, name: me.name, receiver: pick?.receiver.name ?? null };
}

/** Run (or re-run) the draw and store the result. */
export async function runDraw(drawId: string) {
  const [{ data: people, error: pErr }, { data: excl, error: eErr }] = await Promise.all([
    db().from("participants").select("id").eq("draw_id", drawId),
    db().from("exclusions").select("giver_id, receiver_id").eq("draw_id", drawId),
  ]);
  if (pErr) throw pErr;
  if (eErr) throw eErr;

  const pairs = drawNames(
    (people ?? []).map((p) => p.id),
    (excl ?? []).map((e) => ({ giver: e.giver_id, receiver: e.receiver_id })),
  );

  const { error } = await db().rpc("save_assignments", {
    p_draw_id: drawId,
    p_pairs: pairs,
  });
  if (error) throw error;
}
