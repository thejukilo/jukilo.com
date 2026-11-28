"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { PIN_MAX_FAILS, hashPin, isPin, rememberOnThisPhone } from "@/lib/group";
import { isTokenShape } from "@/lib/tokens";
import { requestDict } from "@/lib/lang-server";

export type PickState = { error?: string };

type Person = {
  id: string;
  draw_id: string;
  reveal_token: string;
  claimed_at: string | null;
  pin_hash: string | null;
  pin_fails: number;
};

async function personInGroup(groupToken: string, participantId: string): Promise<Person | null> {
  if (!isTokenShape(groupToken)) return null;
  const { data: draw } = await db().from("draws").select("id").eq("group_token", groupToken).maybeSingle<{ id: string }>();
  if (!draw) return null;
  const { data } = await db()
    .from("participants")
    .select("id, draw_id, reveal_token, claimed_at, pin_hash, pin_fails")
    .eq("id", participantId)
    .eq("draw_id", draw.id)
    .maybeSingle<Person>();
  return data ?? null;
}

/** "Yes, that's me": the first phone to tap a free name gets it. */
export async function pickName(groupToken: string, participantId: string, _prev: PickState, form: FormData): Promise<PickState> {
  const t = await requestDict();
  const pin = String(form.get("pin") ?? "").trim();
  if (pin && !isPin(pin)) return { error: t.errors.pinShape };
  const me = await personInGroup(groupToken, participantId);
  if (!me) return { error: t.errors.linkGone };

  const { data: won, error } = await db()
    .from("participants")
    .update({ claimed_at: new Date().toISOString(), pin_hash: pin ? hashPin(me.id, pin) : null, pin_fails: 0 })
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

/** Opens an already picked name on another phone with its pin. */
export async function openWithPin(groupToken: string, participantId: string, _prev: PickState, form: FormData): Promise<PickState> {
  const t = await requestDict();
  const pin = String(form.get("pin") ?? "").trim();
  if (!isPin(pin)) return { error: t.errors.pinShape };
  const me = await personInGroup(groupToken, participantId);
  if (!me) return { error: t.errors.linkGone };
  if (!me.pin_hash) return { error: t.errors.noPin };
  if (me.pin_fails >= PIN_MAX_FAILS) return { error: t.errors.pinLocked };

  if (hashPin(me.id, pin) !== me.pin_hash) {
    await db().from("participants").update({ pin_fails: me.pin_fails + 1 }).eq("id", me.id);
    return { error: me.pin_fails + 1 >= PIN_MAX_FAILS ? t.errors.pinLocked : t.errors.pinWrong };
  }
  if (me.pin_fails) await db().from("participants").update({ pin_fails: 0 }).eq("id", me.id);
  await rememberOnThisPhone(me.draw_id, me.reveal_token);
  redirect(`/draw/r/${me.reveal_token}`);
}
