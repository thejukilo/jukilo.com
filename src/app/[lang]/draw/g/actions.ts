"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { rememberOnThisPhone } from "@/lib/group";
import { isTokenShape } from "@/lib/tokens";
import { requestDict } from "@/lib/lang-server";

export type PickState = { error?: string };

type Person = {
  id: string;
  draw_id: string;
  reveal_token: string;
  claimed_at: string | null;
};

async function personInGroup(groupToken: string, participantId: string): Promise<Person | null> {
  if (!isTokenShape(groupToken)) return null;
  const { data: draw } = await db().from("draws").select("id").eq("group_token", groupToken).maybeSingle<{ id: string }>();
  if (!draw) return null;
  const { data } = await db()
    .from("participants")
    .select("id, draw_id, reveal_token, claimed_at")
    .eq("id", participantId)
    .eq("draw_id", draw.id)
    .maybeSingle<Person>();
  return data ?? null;
}

/** "Yes, that's me": the first phone to tap a free name gets it. */
export async function pickName(groupToken: string, participantId: string): Promise<PickState> {
  const t = await requestDict();
  const me = await personInGroup(groupToken, participantId);
  if (!me) return { error: t.errors.linkGone };

  const { data: won, error } = await db()
    .from("participants")
    .update({ claimed_at: new Date().toISOString() })
    .eq("id", me.id)
    .is("claimed_at", null)
    .select("reveal_token");
  if (error) {
    console.error("pickName failed", error);
    return { error: t.errors.linkGone };
  }
  if (!won?.length) return { error: t.errors.nameTaken };

  await rememberOnThisPhone(me.draw_id, me.reveal_token);
  redirect(`/draw/r/${me.reveal_token}`);
}
