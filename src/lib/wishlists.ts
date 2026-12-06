import "server-only";
import { db } from "./supabase";
import { bolPartnerLink } from "./partner";
import { withBought, type Wish } from "./draws";
import { drawIdFromWishListToken } from "./wishlist-token";

export type WishListPerson = { id: string; name: string; wishes: Wish[] };

/** Everyone's name and wishes. Deliberately never reads assignments. */
export async function getWishLists(token: string) {
  const drawId = drawIdFromWishListToken(token);
  if (!drawId) return null;
  const { data: draw, error } = await db()
    .from("draws")
    .select("id, title, budget")
    .eq("id", drawId)
    .maybeSingle<{ id: string; title: string; budget: string | null }>();
  if (error) throw error;
  if (!draw) return null;

  const { data: people, error: pErr } = await db()
    .from("participants")
    .select("id, name")
    .eq("draw_id", draw.id)
    .order("name")
    .returns<{ id: string; name: string }[]>();
  if (pErr) throw pErr;
  const list = people ?? [];

  const byPerson = new Map<string, Wish[]>();
  if (list.length) {
    const ids = list.map((p) => p.id);
    const columns = "id, text, url, title, image_url, price, participant_id";
    // Each person's own order first; oldest first if the wish_position migration hasn't run.
    let { data: wishes, error: wErr } = await db()
      .from("wishes")
      .select(`${columns}, position`)
      .in("participant_id", ids)
      .order("position", { ascending: true, nullsFirst: false })
      .order("created_at")
      .returns<(Wish & { participant_id: string })[]>();
    if (wErr) {
      ({ data: wishes, error: wErr } = await db()
        .from("wishes")
        .select(columns)
        .in("participant_id", ids)
        .order("created_at")
        .returns<(Wish & { participant_id: string })[]>());
    }
    if (wErr) console.error("getWishLists: wishes failed", wErr);
    for (const { participant_id, ...w } of wishes ?? []) {
      const mine = byPerson.get(participant_id) ?? [];
      mine.push({ ...w, href: w.url ? bolPartnerLink(w.url) : null });
      byPerson.set(participant_id, mine);
    }
  }

  return {
    draw,
    people: await Promise.all(
      list.map<Promise<WishListPerson>>(async (p) => ({
        id: p.id,
        name: p.name,
        wishes: await withBought(byPerson.get(p.id) ?? []),
      })),
    ),
  };
}
