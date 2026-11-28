"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, isConfigured } from "@/lib/supabase";
import { runDraw } from "@/lib/draws";
import { ImpossibleDrawError } from "@/lib/draw";
import { validateDraw } from "@/lib/parse";
import { isTokenShape, newToken } from "@/lib/tokens";

export type CreateState = { error?: string; values?: Record<string, string> };

const FIELDS = ["title", "budget", "event_date", "names", "exclusions", "message"] as const;

function field(form: FormData, name: string, max: number): string {
  return String(form.get(name) ?? "").trim().slice(0, max);
}

export async function createDraw(_prev: CreateState, form: FormData): Promise<CreateState> {
  // Send the typed values back with any error so the form keeps them.
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) ?? "")]));
  const result = await create(form);
  return { ...result, values };
}

async function create(form: FormData): Promise<CreateState> {
  if (!isConfigured()) return { error: "The name draw isn't connected to its database yet." };
  const title = field(form, "title", 120);
  const budget = field(form, "budget", 60) || null;
  const eventDate = field(form, "event_date", 10) || null;
  const message = field(form, "message", 1000) || null;
  if (!title) return { error: "Give your draw a name." };
  if (eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return { error: "Check the date." };

  const parsed = validateDraw(String(form.get("names") ?? ""), String(form.get("exclusions") ?? ""));
  if (typeof parsed === "string") return { error: parsed };

  const adminToken = newToken();
  const { data: draw, error } = await db()
    .from("draws")
    .insert({ title, budget, event_date: eventDate, message, admin_token: adminToken })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;

  try {
    const { data: people, error: pErr } = await db()
      .from("participants")
      .insert(parsed.names.map((name) => ({ draw_id: draw.id, name, reveal_token: newToken() })))
      .select("id, name")
      .returns<{ id: string; name: string }[]>();
    if (pErr) throw pErr;

    const idByName = new Map(people.map((p) => [p.name, p.id]));
    const rows = new Map<string, { draw_id: string; giver_id: string; receiver_id: string }>();
    for (const [a, b] of parsed.pairs) {
      for (const [g, r] of [[a, b], [b, a]]) {
        const giver_id = idByName.get(g)!;
        const receiver_id = idByName.get(r)!;
        rows.set(`${giver_id}:${receiver_id}`, { draw_id: draw.id, giver_id, receiver_id });
      }
    }
    if (rows.size) {
      const { error: eErr } = await db().from("exclusions").insert([...rows.values()]);
      if (eErr) throw eErr;
    }

    await runDraw(draw.id);
  } catch (err) {
    await db().from("draws").delete().eq("id", draw.id);
    if (err instanceof ImpossibleDrawError) return { error: err.message };
    throw err;
  }

  redirect(`/draw/manage/${adminToken}`);
}

export async function redraw(adminToken: string) {
  if (!isTokenShape(adminToken)) return;
  const { data: draw, error } = await db()
    .from("draws")
    .select("id")
    .eq("admin_token", adminToken)
    .maybeSingle<{ id: string }>();
  if (error) throw error;
  if (!draw) return;
  await runDraw(draw.id);
  revalidatePath(`/draw/manage/${adminToken}`);
}

/** Called when a participant taps "reveal", so link previews don't count as a view. */
export async function markViewed(revealToken: string) {
  if (!isTokenShape(revealToken)) return;
  await db()
    .from("participants")
    .update({ viewed_at: new Date().toISOString() })
    .eq("reveal_token", revealToken)
    .is("viewed_at", null);
}
