"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, isConfigured } from "@/lib/supabase";
import { runDraw } from "@/lib/draws";
import { currentUser } from "@/lib/auth";
import { signInOrCreate } from "@/lib/accounts";
import { fetchPreview, type LinkPreview } from "@/lib/preview";
import { bolPreview, bolSearch, type BolHit } from "@/lib/bol";
import { ImpossibleDrawError } from "@/lib/draw";
import { validateDraw } from "@/lib/parse";
import { isTokenShape, newToken } from "@/lib/tokens";
import { LANGS } from "@/lib/i18n";
import { requestDict } from "@/lib/lang-server";
import { publicOrigin } from "@/lib/origin";
import { escapeHtml, isEmail, mailConfigured, sendMail } from "@/lib/mail";
import { drawIdFromWishListToken } from "@/lib/wishlist-token";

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

const PHOTO_BUCKET = "wish-photos";
const PHOTO_MAX_BYTES = 1_500_000;

/** "www.hm.com/broek" → "https://www.hm.com/broek". Null when it isn't a web address. */
function normalizeUrl(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (!u.hostname.includes(".")) return null;
    return u.toString().slice(0, 2000);
  } catch {
    return null;
  }
}

/** Stores a wish photo (shrunk to a JPEG in the browser) and returns its public address. */
async function savePhoto(file: Blob, path: string): Promise<string | null> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  // JPEG, PNG or WebP only, checked by their first bytes rather than the name.
  const type =
    bytes[0] === 0xff && bytes[1] === 0xd8 ? "image/jpeg"
    : bytes[0] === 0x89 && bytes[1] === 0x50 ? "image/png"
    : bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 ? "image/webp"
    : null;
  if (!type) return null;
  const storage = db().storage;
  const upload = () => storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType: type, upsert: false });
  let { error } = await upload();
  if (error && /not.?found/i.test(error.message)) {
    // The very first photo: make the public bucket, then try again.
    const made = await storage.createBucket(PHOTO_BUCKET, {
      public: true,
      fileSizeLimit: PHOTO_MAX_BYTES,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    });
    if (made.error) console.error("savePhoto: createBucket failed", made.error);
    ({ error } = await upload());
  }
  if (error) {
    console.error("savePhoto: upload failed", error);
    return null;
  }
  return storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** A wish: what (required), a link (optional) and a photo (optional). */
export async function addWish(revealToken: string, prev: WishState, form: FormData): Promise<WishState> {
  const t = await requestDict();
  const me = await participantForReveal(revealToken);
  if (!me) return { error: t.errors.linkGone };

  const text = String(form.get("wish") ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  if (!text) return { error: t.errors.typeIdea };
  const rawUrl = String(form.get("url") ?? "").trim();
  const url = normalizeUrl(rawUrl);
  if (rawUrl && !url) return { error: t.errors.badLink };
  const photo = form.get("photo");
  const hasPhoto = photo instanceof Blob && photo.size > 0;
  if (hasPhoto && photo.size > PHOTO_MAX_BYTES) return { error: t.errors.photoBig };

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

  let image: string | null = null;
  if (hasPhoto) {
    image = await savePhoto(photo, `${me.draw_id}/${me.id}/${newToken().slice(0, 12)}.jpg`);
    if (!image) return { error: t.errors.photoFailed };
  }
  // Without a photo, a link can still bring a picture and price (a bonus; shops often block it).
  const ean = String(form.get("ean") ?? "");
  const preview: LinkPreview = url && !image ? ((await bolPreview(url, ean)) ?? (await fetchPreview(url))) : {};

  const row = { draw_id: me.draw_id, participant_id: me.id, text, url };
  let { error } = await db().from("wishes").insert({
    ...row,
    title: preview.title?.slice(0, 300) ?? null,
    image_url: image ?? preview.image?.slice(0, 2000) ?? null,
    price: preview.price?.slice(0, 40) ?? null,
  });
  if (error) {
    console.error("addWish: insert with extras failed, retrying plain", error);
    ({ error } = await db().from("wishes").insert(row));
  }
  if (error) {
    console.error("addWish: insert failed", error);
    return { error: t.errors.wishesOff };
  }
  revalidate(`/draw/r/${revealToken}`);
  return { ok: (prev.ok ?? 0) + 1 };
}

/** bol.com products for what someone is typing as a wish. Only for people with a reveal link. */
export async function searchBol(revealToken: string, term: string): Promise<BolHit[]> {
  if (typeof term !== "string" || term.trim().length < 3) return [];
  if (!(await participantForReveal(revealToken))) return [];
  return bolSearch(term);
}

/** Changes a wish: same fields as adding. A kept photo stays; a replaced or removed own photo is deleted. */
export async function updateWish(
  revealToken: string,
  wishId: string,
  _prev: WishState,
  form: FormData,
): Promise<WishState> {
  const t = await requestDict();
  const me = await participantForReveal(revealToken);
  if (!me || !/^[0-9a-f-]{36}$/i.test(wishId)) return { error: t.errors.linkGone };

  const text = String(form.get("wish") ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  if (!text) return { error: t.errors.typeIdea };
  const rawUrl = String(form.get("url") ?? "").trim();
  const url = normalizeUrl(rawUrl);
  if (rawUrl && !url) return { error: t.errors.badLink };
  const photo = form.get("photo");
  const hasPhoto = photo instanceof Blob && photo.size > 0;
  if (hasPhoto && photo.size > PHOTO_MAX_BYTES) return { error: t.errors.photoBig };
  const keepPhoto = form.get("keepPhoto") === "1";

  const { data: old, error: rErr } = await db()
    .from("wishes")
    .select("id, url, title, image_url, price")
    .eq("id", wishId)
    .eq("participant_id", me.id)
    .maybeSingle<{ id: string; url: string | null; title: string | null; image_url: string | null; price: string | null }>();
  if (rErr) {
    console.error("updateWish: read failed", rErr);
    return { error: t.errors.wishesOff };
  }
  if (!old) return { error: t.errors.linkGone };
  const oldOwn = isOwnPhoto(old.image_url);

  let extras: { title: string | null; image_url: string | null; price: string | null };
  if (hasPhoto) {
    const image = await savePhoto(photo, `${me.draw_id}/${me.id}/${newToken().slice(0, 12)}.jpg`);
    if (!image) return { error: t.errors.photoFailed };
    extras = { title: null, image_url: image, price: null };
  } else if (keepPhoto && oldOwn) {
    extras = { title: old.title, image_url: old.image_url, price: old.price };
  } else if (url && url === old.url && !oldOwn) {
    // Same link as before: keep the picture and price it brought.
    extras = { title: old.title, image_url: old.image_url, price: old.price };
  } else if (url) {
    const ean = String(form.get("ean") ?? "");
    const preview: LinkPreview = (await bolPreview(url, ean)) ?? (await fetchPreview(url));
    extras = {
      title: preview.title?.slice(0, 300) ?? null,
      image_url: preview.image?.slice(0, 2000) ?? null,
      price: preview.price?.slice(0, 40) ?? null,
    };
  } else {
    extras = { title: null, image_url: null, price: null };
  }

  const { error } = await db()
    .from("wishes")
    .update({ text, url, ...extras })
    .eq("id", wishId)
    .eq("participant_id", me.id);
  if (error) {
    console.error("updateWish: update failed", error);
    return { error: t.errors.wishesOff };
  }
  if (oldOwn && old.image_url !== extras.image_url) await deleteOwnPhotos([old.image_url]);
  revalidate(`/draw/r/${revealToken}`);
  return { ok: 1 };
}

const PHOTO_MARKER = `/object/public/${PHOTO_BUCKET}/`;

function isOwnPhoto(url: string | null): url is string {
  return !!url && url.includes(PHOTO_MARKER);
}

/** Deletes our own uploaded photos; shop pictures aren't ours to delete. */
async function deleteOwnPhotos(urls: (string | null)[]) {
  const paths = urls.filter(isOwnPhoto).map((u) => decodeURIComponent(u.split(PHOTO_MARKER)[1]));
  if (paths.length) await db().storage.from(PHOTO_BUCKET).remove(paths);
}

export async function removeWish(revealToken: string, wishId: string) {
  const me = await participantForReveal(revealToken);
  if (!me) return;
  const { data: gone } = await db()
    .from("wishes")
    .delete()
    .eq("id", wishId)
    .eq("participant_id", me.id)
    .select("image_url")
    .returns<{ image_url: string | null }[]>();
  // Our own uploaded photo goes too.
  await deleteOwnPhotos((gone ?? []).map((w) => w.image_url));
  revalidate(`/draw/r/${revealToken}`);
}

/** Saves the order a participant put their own wishes in. Returns false if it couldn't be saved. */
export async function orderWishes(revealToken: string, wishIds: string[]): Promise<boolean> {
  if (!Array.isArray(wishIds) || wishIds.length > 12) return false;
  if (!wishIds.every((id) => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id))) return false;
  const me = await participantForReveal(revealToken);
  if (!me) return false;
  const results = await Promise.all(
    wishIds.map((id, position) =>
      db().from("wishes").update({ position }).eq("id", id).eq("participant_id", me.id),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed) {
    console.error("orderWishes failed (wish_position migration run?)", failed.error);
    return false;
  }
  revalidate(`/draw/r/${revealToken}`);
  return true;
}

/** Ticks a wish off as bought. Once bought it stays bought: only the organiser can undo it. */
async function setBought(wishId: string, drawId: string, notFor?: string) {
  let q = db()
    .from("wishes")
    .update({ bought_at: new Date().toISOString() })
    .eq("id", wishId)
    .eq("draw_id", drawId)
    .is("bought_at", null);
  // Nobody checks off their own wishes: that would spoil the surprise.
  if (notFor) q = q.neq("participant_id", notFor);
  const { error } = await q;
  if (error) console.error("setBought failed", error);
}

/** The giver checks off a wish of the person they drew. */
export async function markBought(revealToken: string, wishId: string) {
  const me = await participantForReveal(revealToken);
  if (!me) return;
  const { data: pick } = await db()
    .from("assignments")
    .select("receiver_id")
    .eq("draw_id", me.draw_id)
    .eq("giver_id", me.id)
    .maybeSingle<{ receiver_id: string }>();
  if (!pick) return;
  const { data: wish } = await db()
    .from("wishes")
    .select("id")
    .eq("id", wishId)
    .eq("participant_id", pick.receiver_id)
    .maybeSingle();
  if (!wish) return;
  await setBought(wishId, me.draw_id, me.id);
  revalidate(`/draw/r/${revealToken}`);
}

/** Anyone with the wish list link checks off a wish. */
export async function markBoughtOnList(listToken: string, wishId: string) {
  const drawId = drawIdFromWishListToken(listToken);
  if (!drawId) return;
  await setBought(wishId, drawId);
  revalidate(`/draw/l/${listToken}`);
}

/** The organiser unticks a wish that was ticked off by mistake. */
export async function undoBought(adminToken: string, wishId: string) {
  if (!isTokenShape(adminToken)) return;
  const { data: draw } = await db()
    .from("draws")
    .select("id")
    .eq("admin_token", adminToken)
    .maybeSingle<{ id: string }>();
  if (!draw) return;
  const { error } = await db().from("wishes").update({ bought_at: null }).eq("id", wishId).eq("draw_id", draw.id);
  if (error) console.error("undoBought failed", error);
  revalidate(`/draw/manage/${adminToken}`);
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
