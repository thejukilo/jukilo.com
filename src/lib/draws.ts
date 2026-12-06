import "server-only";
import { db } from "./supabase";
import { drawNames } from "./draw";
import { bolPartnerLink } from "./partner";
import { isTokenShape, newRecoveryCode, normalizeRecoveryCode } from "./tokens";

export type Draw = {
  id: string;
  title: string;
  budget: string | null;
  event_date: string | null;
  message: string | null;
  drawn_at: string | null;
};

export type Wish = {
  id: string;
  text: string;
  url: string | null;
  title: string | null;
  image_url: string | null;
  price: string | null;
  /** Where the wish opens: a bol.com link becomes a partner link. */
  href?: string | null;
  /** Checked off as bought. Only set for people buying, never for the wisher. */
  bought?: boolean;
  /** The wisher's own order. Undefined until the wish_position migration has run. */
  position?: number | null;
};

/**
 * Marks which wishes are bought. Kept apart from the wish query so the lists
 * still work if the bought_at migration hasn't been run yet.
 */
export async function withBought(wishes: Wish[]): Promise<Wish[]> {
  if (!wishes.length) return wishes;
  const { data, error } = await db()
    .from("wishes")
    .select("id")
    .in(
      "id",
      wishes.map((w) => w.id),
    )
    .not("bought_at", "is", null)
    .returns<{ id: string }[]>();
  if (error) return wishes;
  const bought = new Set((data ?? []).map((w) => w.id));
  return wishes.map((w) => ({ ...w, bought: bought.has(w.id) }));
}

export type BoughtWish = { id: string; text: string; name: string };

/** Bought wishes of a draw, for the organiser to undo a mistake. */
export async function boughtWishes(drawId: string, people: { id: string; name: string }[]): Promise<BoughtWish[]> {
  const { data, error } = await db()
    .from("wishes")
    .select("id, text, participant_id")
    .eq("draw_id", drawId)
    .not("bought_at", "is", null)
    .order("bought_at")
    .returns<{ id: string; text: string; participant_id: string }[]>();
  if (error) return [];
  const names = new Map(people.map((p) => [p.id, p.name]));
  return (data ?? []).map((w) => ({ id: w.id, text: w.text, name: names.get(w.participant_id) ?? "" }));
}

const WISH_COLUMNS = "id, text, url, title, image_url, price";

export type ManagedParticipant = {
  id: string;
  name: string;
  reveal_token: string;
  viewed_at: string | null;
};

const DRAW_COLUMNS = "id, title, budget, event_date, message, drawn_at";

/**
 * Puts a draw without an owner into this organiser's "my draws". Having the
 * organiser link is the proof: it's how draws made before sign-in existed, or
 * while signed out, get recovered.
 */
export async function claimDraw(adminToken: string, userId: string) {
  if (!isTokenShape(adminToken)) return;
  const { error } = await db()
    .from("draws")
    .update({ owner_id: userId })
    .eq("admin_token", adminToken)
    .is("owner_id", null);
  if (error) console.error("claimDraw failed", error);
}

/**
 * The draw's short recovery code, made on first use. Returns null if the
 * recovery_code column doesn't exist yet (migration not run).
 */
export async function ensureRecoveryCode(adminToken: string): Promise<string | null> {
  const { data, error } = await db()
    .from("draws")
    .select("recovery_code")
    .eq("admin_token", adminToken)
    .maybeSingle<{ recovery_code: string | null }>();
  if (error || !data) return null;
  if (data.recovery_code) return data.recovery_code;
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = newRecoveryCode();
    const { error: uErr } = await db()
      .from("draws")
      .update({ recovery_code: code })
      .eq("admin_token", adminToken)
      .is("recovery_code", null);
    if (!uErr) return code;
  }
  return null;
}

/** The organiser token for a typed recovery code, or null. */
export async function adminTokenForCode(input: string): Promise<string | null> {
  const code = normalizeRecoveryCode(input);
  if (!code) return null;
  const { data, error } = await db()
    .from("draws")
    .select("admin_token")
    .eq("recovery_code", code)
    .maybeSingle<{ admin_token: string }>();
  if (error) {
    console.error("adminTokenForCode failed", error);
    return null;
  }
  return data?.admin_token ?? null;
}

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

  const [{ data: draw, error: dErr }, { data: pick, error: aErr }, myWishes] = await Promise.all([
    db().from("draws").select(DRAW_COLUMNS).eq("id", me.draw_id).single<Draw>(),
    db()
      .from("assignments")
      .select("receiver:participants!assignments_receiver_id_fkey(id, name)")
      .eq("draw_id", me.draw_id)
      .eq("giver_id", me.id)
      .maybeSingle<{ receiver: { id: string; name: string } }>(),
    wishesOf(me.id),
  ]);
  if (dErr) throw dErr;
  if (aErr) throw aErr;
  // Only the giver sees what's checked off; your own list never shows it.
  const receiverWishes = pick ? await withBought(await wishesOf(pick.receiver.id)) : [];

  return {
    draw,
    name: me.name,
    receiver: pick?.receiver.name ?? null,
    myWishes,
    receiverWishes,
  };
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

export async function wishesOf(participantId: string): Promise<Wish[]> {
  let { data, error } = await db()
    .from("wishes")
    .select(`${WISH_COLUMNS}, position`)
    .eq("participant_id", participantId)
    .order("position", { ascending: true, nullsFirst: false })
    .order("created_at")
    .returns<Wish[]>();
  if (error) {
    // The wish_position migration may not have run yet: oldest first then.
    ({ data, error } = await db()
      .from("wishes")
      .select(WISH_COLUMNS)
      .eq("participant_id", participantId)
      .order("created_at")
      .returns<Wish[]>());
  }
  // A wish list problem (e.g. the wishes migration not run yet) must never
  // break the reveal page: show no wishes instead.
  if (error) {
    console.error("wishesOf failed", error);
    return [];
  }
  return (data ?? []).map((w) => ({ ...w, href: w.url ? bolPartnerLink(w.url) : null }));
}

export async function getDrawsForOwner(ownerId: string) {
  // Two plain queries, no embedding: draws and participants are linked by
  // several tables (participants, exclusions, assignments, wishes), which can
  // make an embedded participants(...) select ambiguous and fail.
  const { data, error } = await db()
    .from("draws")
    .select("id, title, admin_token, created_at")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false })
    .returns<{ id: string; title: string; admin_token: string; created_at: string }[]>();
  if (error) throw error;
  const draws = data ?? [];
  const counts = new Map<string, number>();
  if (draws.length) {
    const { data: people, error: pErr } = await db()
      .from("participants")
      .select("draw_id")
      .in(
        "draw_id",
        draws.map((d) => d.id),
      )
      .returns<{ draw_id: string }[]>();
    if (pErr) console.error("getDrawsForOwner: counting people failed", pErr);
    for (const p of people ?? []) counts.set(p.draw_id, (counts.get(p.draw_id) ?? 0) + 1);
  }
  return draws.map((d) => ({ ...d, peopleCount: counts.get(d.id) ?? null }));
}

/** Exclusions as unique two-way pairs of names, for the edit form. */
export async function getExclusionPairs(drawId: string): Promise<[string, string][]> {
  const { data, error } = await db()
    .from("exclusions")
    .select("giver:participants!exclusions_giver_id_fkey(name), receiver:participants!exclusions_receiver_id_fkey(name)")
    .eq("draw_id", drawId)
    .returns<{ giver: { name: string }; receiver: { name: string } }[]>();
  if (error) throw error;
  const seen = new Set<string>();
  const pairs: [string, string][] = [];
  for (const e of data ?? []) {
    const [a, b] = [e.giver.name, e.receiver.name].sort();
    if (seen.has(`${a}\u0000${b}`)) continue;
    seen.add(`${a}\u0000${b}`);
    pairs.push([a, b]);
  }
  return pairs;
}
