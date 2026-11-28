"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, isConfigured } from "@/lib/supabase";
import { runDraw } from "@/lib/draws";
import { currentUser } from "@/lib/auth";
import { signInOrCreate } from "@/lib/accounts";
import { fetchPreview, titleFromUrl, type LinkPreview } from "@/lib/preview";
import { bolPreview } from "@/lib/bol";
import { ImpossibleDrawError } from "@/lib/draw";
import { validateDraw } from "@/lib/parse";
import { isTokenShape, newToken } from "@/lib/tokens";
import { LANGS } from "@/lib/i18n";
import { requestDict } from "@/lib/lang-server";
import { publicOrigin } from "@/lib/origin";
import { escapeHtml, isEmail, mailConfigured, sendMail } from "@/lib/mail";

/** Pages live under /[lang]/…, so refresh both languages. */
function revalidate(path: string) {
  for (const lang of LANGS) revalidatePath(`/${lang}${path}`);
}

export type CreateState = { error?: string; values?: Record<string, string> };

const FIELDS = ["title", "budget", "names", "exclusions", "message", "email"] as const;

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
  const t = await requestDict();
  if (!isConfigured()) return { error: t.errors.notConnected };
  const title = field(form, "title", 120);
  const budget = field(form, "budget", 60) || null;
  const message = field(form, "message", 1000) || null;
  if (!title) return { error: t.errors.giveName };

  const parsed = validateDraw(String(form.get("names") ?? ""), String(form.get("exclusions") ?? ""), t.parse);
  if (typeof parsed === "string") return { error: parsed };

  // Optional: email + password, only so the organiser can find the draw back.
  let ownerId = (await currentUser())?.id ?? null;
  const email = field(form, "email", 200).toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!ownerId && (email || password)) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: t.errors.badEmail };
    const account = await signInOrCreate(email, password);
    if ("error" in account) {
      return {
        error:
          account.error === "wrongPassword"
            ? t.errors.emailTaken
            : account.error === "shortPassword"
              ? t.errors.shortPassword
              : t.errors.accountFailed,
      };
    }
    ownerId = account.userId;
  }

  const adminToken = newToken();
  const { data: draw, error } = await db()
    .from("draws")
    .insert({
      title,
      budget,
      message,
      admin_token: adminToken,
      // Only set when signed in, so drawing works before the accounts migration runs.
      ...(ownerId ? { owner_id: ownerId } : {}),
    })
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
    if (err instanceof ImpossibleDrawError) return { error: t.errors.impossible };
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
  revalidate(`/draw/manage/${adminToken}`);
}

/** Called when a participant taps "reveal", so link previews don't count as a view. */
export async function markViewed(revealToken: string) {
  if (!isTokenShape(revealToken)) return;
  const now = new Date().toISOString();
  const { data: me } = await db()
    .from("participants")
    .select("id, draw_id")
    .eq("reveal_token", revealToken)
    .maybeSingle<{ id: string; draw_id: string }>();
  if (!me) return;
  await db().from("participants").update({ viewed_at: now }).eq("id", me.id).is("viewed_at", null);
  // Someone who opened their own personal link has drawn: their name is
  // crossed out on the group link too.
  await db().from("participants").update({ claimed_at: now }).eq("id", me.id).is("claimed_at", null);
}

/**
 * The organiser frees a name that someone picked by mistake. The personal
 * link changes, so the phone that picked it can't see the result any more.
 */
export async function unlockName(adminToken: string, participantId: string) {
  const drawId = await drawIdForAdmin(adminToken);
  if (!drawId) return;
  const { error } = await db()
    .from("participants")
    .update({ reveal_token: newToken(), claimed_at: null, viewed_at: null })
    .eq("id", participantId)
    .eq("draw_id", drawId);
  if (error) console.error("unlockName failed", error);
  revalidate(`/draw/manage/${adminToken}`);
}

async function drawIdForAdmin(adminToken: string): Promise<string | null> {
  if (!isTokenShape(adminToken)) return null;
  const { data, error } = await db()
    .from("draws")
    .select("id")
    .eq("admin_token", adminToken)
    .maybeSingle<{ id: string }>();
  if (error) throw error;
  return data?.id ?? null;
}

/**
 * Edit a draw. Details change in place. If the people or the no-match pairs
 * change, names are drawn again; people who stay keep their links.
 */
export async function updateDraw(
  adminToken: string,
  _prev: CreateState,
  form: FormData,
): Promise<CreateState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) ?? "")]));
  const t = await requestDict();
  const drawId = await drawIdForAdmin(adminToken);
  if (!drawId) return { error: t.errors.drawGone, values };

  const title = field(form, "title", 120);
  if (!title) return { error: t.errors.giveName, values };
  const parsed = validateDraw(values.names, values.exclusions, t.parse);
  if (typeof parsed === "string") return { error: parsed, values };

  const [{ data: people, error: pErr }, { data: excl, error: eErr }] = await Promise.all([
    db().from("participants").select("id, name").eq("draw_id", drawId).returns<{ id: string; name: string }[]>(),
    db().from("exclusions").select("giver_id, receiver_id").eq("draw_id", drawId),
  ]);
  if (pErr) throw pErr;
  if (eErr) throw eErr;

  // Match people case-insensitively so fixing "anna" to "Anna" keeps the link.
  const existing = new Map(people.map((p) => [p.name.toLocaleLowerCase(), p]));
  const wanted = new Set(parsed.names.map((n) => n.toLocaleLowerCase()));
  const removed = people.filter((p) => !wanted.has(p.name.toLocaleLowerCase()));
  const added = parsed.names.filter((n) => !existing.has(n.toLocaleLowerCase()));
  const renamed = parsed.names
    .map((n) => ({ n, p: existing.get(n.toLocaleLowerCase()) }))
    .filter((x) => x.p && x.p.name !== x.n);

  const { error: dErr } = await db()
    .from("draws")
    .update({ title, budget: field(form, "budget", 60) || null, message: field(form, "message", 1000) || null })
    .eq("id", drawId);
  if (dErr) throw dErr;

  for (const { n, p } of renamed) {
    const { error } = await db().from("participants").update({ name: n }).eq("id", p!.id);
    if (error) throw error;
  }
  if (removed.length) {
    const { error } = await db().from("participants").delete().in("id", removed.map((p) => p.id));
    if (error) throw error;
  }
  let current = people.filter((p) => wanted.has(p.name.toLocaleLowerCase()));
  if (added.length) {
    const { data, error } = await db()
      .from("participants")
      .insert(added.map((name) => ({ draw_id: drawId, name, reveal_token: newToken() })))
      .select("id, name")
      .returns<{ id: string; name: string }[]>();
    if (error) throw error;
    current = current.concat(data);
  }

  const idByName = new Map(current.map((p) => [p.name.toLocaleLowerCase(), p.id]));
  const rows = new Map<string, { draw_id: string; giver_id: string; receiver_id: string }>();
  for (const [a, b] of parsed.pairs) {
    for (const [g, r] of [[a, b], [b, a]]) {
      const giver_id = idByName.get(g.toLocaleLowerCase())!;
      const receiver_id = idByName.get(r.toLocaleLowerCase())!;
      rows.set(`${giver_id}:${receiver_id}`, { draw_id: drawId, giver_id, receiver_id });
    }
  }
  const before = new Set((excl ?? []).map((e) => `${e.giver_id}:${e.receiver_id}`));
  const pairsChanged = before.size !== rows.size || [...rows.keys()].some((k) => !before.has(k));
  const peopleChanged = removed.length > 0 || added.length > 0;

  if (pairsChanged) {
    const { error: delErr } = await db().from("exclusions").delete().eq("draw_id", drawId);
    if (delErr) throw delErr;
    if (rows.size) {
      const { error } = await db().from("exclusions").insert([...rows.values()]);
      if (error) throw error;
    }
  }

  if (peopleChanged || pairsChanged) {
    try {
      await runDraw(drawId);
    } catch (err) {
      if (err instanceof ImpossibleDrawError) return { error: t.errors.impossible, values };
      throw err;
    }
  }

  revalidate(`/draw/manage/${adminToken}`);
  redirect(`/draw/manage/${adminToken}?saved=${peopleChanged || pairsChanged ? "redrawn" : "1"}`);
}

export type WishState = { error?: string; ok?: number };

async function participantForReveal(revealToken: string) {
  if (!isTokenShape(revealToken)) return null;
  const { data, error } = await db()
    .from("participants")
    .select("id, draw_id")
    .eq("reveal_token", revealToken)
    .maybeSingle<{ id: string; draw_id: string }>();
  if (error) throw error;
  return data;
}

export async function addWish(revealToken: string, prev: WishState, form: FormData): Promise<WishState> {
  const t = await requestDict();
  const me = await participantForReveal(revealToken);
  if (!me) return { error: t.errors.linkGone };

  const raw = String(form.get("wish") ?? "").trim();
  if (!raw) return { error: t.errors.typeIdea };
  const urlMatch = raw.match(/https?:\/\/\S+/i);
  const url = urlMatch?.[0].slice(0, 2000) ?? null;
  const text = (raw.replace(url ?? "", "").trim() || "").slice(0, 200);

  // Count with a normal select: a HEAD count request returns no error details,
  // so a missing table couldn't be told apart from other problems.
  const { data: existing, error: cErr } = await db()
    .from("wishes")
    .select("id")
    .eq("participant_id", me.id)
    .limit(12);
  if (cErr) {
    console.error("addWish: wishes table not readable", cErr);
    return { error: t.errors.wishesOff };
  }
  if (existing.length >= 12) return { error: t.errors.wishesFull };

  // A preview is a bonus: if the shop blocks us or is slow, save the plain link.
  const preview: LinkPreview = url ? ((await bolPreview(url)) ?? (await fetchPreview(url))) : {};
  const fallbackText = url ? t.wishes.shopProduct(shopName(preview.finalUrl ?? url)) : "";
  const row = {
    draw_id: me.draw_id,
    participant_id: me.id,
    text:
      text ||
      preview.title?.slice(0, 200) ||
      (preview.finalUrl && titleFromUrl(preview.finalUrl)) ||
      (url && titleFromUrl(url)) ||
      fallbackText,
    url,
  };
  let { error } = await db().from("wishes").insert({
    ...row,
    title: preview.title?.slice(0, 300) ?? null,
    image_url: preview.image?.slice(0, 2000) ?? null,
    price: preview.price?.slice(0, 40) ?? null,
  });
  if (error) {
    console.error("addWish: insert with preview failed, retrying plain", error);
    ({ error } = await db().from("wishes").insert(row));
  }
  if (error) {
    console.error("addWish: insert failed", error);
    return { error: t.errors.wishesOff };
  }
  revalidate(`/draw/r/${revealToken}`);
  return { ok: (prev.ok ?? 0) + 1 };
}

/** "www.amazon.com.be" or "amzn.eu" gives "amazon"; "bol.com" gives "bol.com". */
function shopName(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (/(^|\.)(amazon|amzn)\./.test(host)) return "amazon";
    return host.slice(0, 60);
  } catch {
    return "shop";
  }
}

export async function removeWish(revealToken: string, wishId: string) {
  const me = await participantForReveal(revealToken);
  if (!me) return;
  await db().from("wishes").delete().eq("id", wishId).eq("participant_id", me.id);
  revalidate(`/draw/r/${revealToken}`);
}

export type MailState = { ok?: boolean; error?: string; email?: string };
const MAX_LINK_MAILS = 5;

/** Emails a person their own link. Only that link, max a few times per person. */
export async function mailMyLink(revealToken: string, _prev: MailState, form: FormData): Promise<MailState> {
  const t = await requestDict();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!isEmail(email)) return { error: t.ownLink.badEmail, email };
  if (!mailConfigured() || !isTokenShape(revealToken)) return { error: t.ownLink.mailFailed, email };

  const { data: me, error } = await db()
    .from("participants")
    .select("id, name, draw_id, link_mails")
    .eq("reveal_token", revealToken)
    .maybeSingle<{ id: string; name: string; draw_id: string; link_mails: number }>();
  if (error || !me) {
    if (error) console.error("mailMyLink lookup failed", error);
    return { error: t.ownLink.mailFailed, email };
  }
  if (me.link_mails >= MAX_LINK_MAILS) return { error: t.ownLink.tooMany, email };
  await db().from("participants").update({ link_mails: me.link_mails + 1 }).eq("id", me.id);

  const link = `${await publicOrigin()}/draw/r/${revealToken}`;
  const { data: draw } = await db().from("draws").select("title").eq("id", me.draw_id).maybeSingle<{ title: string }>();
  const title = draw?.title ?? "";
  const sent = await sendMail({
    to: email,
    subject: t.ownLink.mailSubject(title),
    text: t.ownLink.mailText(me.name, title, link),
    html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#0d0d0d">
<p>${escapeHtml(t.ownLink.mailHi(me.name))}</p>
<p>${escapeHtml(t.ownLink.mailIntro(title))}</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#0d0d0d;color:#fff200;padding:14px 22px;border-radius:999px;font-weight:bold;text-decoration:none">${escapeHtml(t.ownLink.mailButton)}</a></p>
<p style="font-size:13px;color:#555">${escapeHtml(t.ownLink.mailKeep)}<br>${escapeHtml(link)}</p>
</div>`,
  });
  return sent ? { ok: true, email } : { error: t.ownLink.mailFailed, email };
}
