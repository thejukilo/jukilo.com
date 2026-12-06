"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Wish } from "@/lib/draws";
import type { WishState } from "../../actions";
import type { BolHit } from "@/lib/bol";
import { useT } from "../../../lang";
import { useConfirm } from "../../confirm";

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function WishCard({
  wish,
  onRemove,
  onEdit,
  onBought,
}: {
  wish: Wish;
  onRemove?: () => Promise<void>;
  onEdit?: () => void;
  /** Givers and the wish list link can check a wish off as bought. */
  onBought?: () => Promise<void>;
}) {
  const w = useT().wishes;
  const [big, setBig] = useState(false);
  const [mine, setBought] = useState(false);
  const [ask, confirmDialog] = useConfirm();
  const bought = !!wish.bought || mine;
  useEffect(() => {
    if (!big) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setBig(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [big]);

  const text = (
    <span className="min-w-0 flex-1">
      <span className={`line-clamp-3 block font-bold leading-snug ${onBought && bought ? "line-through" : ""}`}>
        {wish.text}
      </span>
      <span className="mt-1 flex flex-wrap gap-x-3 text-xs">
        {wish.price && (
          <span className="rounded-full bg-zap px-2 py-0.5 font-bold">
            {wish.price}
          </span>
        )}
        {wish.url && <span className="opacity-70">{host(wish.url)} ↗</span>}
      </span>
    </span>
  );
  return (
    <li
      className={`relative flex items-center gap-3 rounded-3xl border-2 border-ink p-3 text-left ${onBought && bought ? "bg-white/60" : "bg-white"}`}
    >
      {wish.image_url ? (
        <button
          type="button"
          onClick={() => setBig(true)}
          aria-label={w.zoom(wish.text)}
          className="relative shrink-0 rounded-2xl transition-transform active:scale-95"
        >
          {/* Product images come from any shop, so next/image's domain allowlist doesn't fit. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={wish.image_url}
            alt=""
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-20 w-20 rounded-2xl border-2 border-ink bg-white object-cover"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-full border-2 border-ink bg-zap text-xs"
          >
            🔍
          </span>
        </button>
      ) : (
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-bubblegum display text-4xl">
          ?
        </span>
      )}
      {wish.url ? (
        <a
          href={wish.href ?? wish.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="flex min-w-0 flex-1 items-center"
        >
          {text}
        </a>
      ) : (
        <div className="flex min-w-0 flex-1 items-center">{text}</div>
      )}
      {/* bought is undefined until the bought_at migration has run: no checkbox then. */}
      {onBought && wish.bought !== undefined &&
        (bought ? (
          // Once bought it stays bought: only the organiser can undo it.
          <span className="flex min-h-11 shrink-0 flex-col items-center justify-center gap-1 px-1 text-[11px] font-bold">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-xl border-2 border-ink bg-lime text-xl"
            >
              ✓
            </span>
            {w.bought}
          </span>
        ) : (
          <button
            type="button"
            aria-label={w.boughtLabel(wish.text)}
            onClick={async () => {
              if (!(await ask(w.confirmBought(wish.text), w.confirmBoughtYes, w.confirmBoughtBody))) return;
              setBought(true);
              void onBought();
            }}
            className="flex min-h-11 shrink-0 flex-col items-center justify-center gap-1 px-1 text-[11px] font-bold"
          >
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-xl border-2 border-ink bg-white transition-transform active:scale-90"
            />
            {w.buy}
          </button>
        ))}
      {(onEdit || onRemove) && (
        <span className="flex shrink-0 flex-col items-center">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={w.edit(wish.text)}
              className="grid h-11 w-11 place-items-center rounded-full text-lg font-bold hover:bg-zap"
            >
              ✎
            </button>
          )}
          {onRemove && (
            <form action={onRemove}>
              <button
                aria-label={w.remove(wish.text)}
                className="grid h-11 w-11 place-items-center rounded-full text-xl font-bold hover:bg-tomato hover:text-paper"
              >
                ×
              </button>
            </form>
          )}
        </span>
      )}
      {big &&
        wish.image_url &&
        // Rendered on <body> so a tilted or animated card around it can't trap the overlay.
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={wish.text}
            onClick={() => setBig(false)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink/90 p-4"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={wish.image_url}
              alt={wish.text}
              referrerPolicy="no-referrer"
              className="max-h-[75vh] max-w-full rounded-3xl border-2 border-paper bg-white object-contain"
            />
            <p className="max-w-md text-center font-bold text-paper">
              {wish.text}
            </p>
            <button
              type="button"
              className="pill bg-zap text-ink"
              onClick={() => setBig(false)}
            >
              {w.close}
            </button>
          </div>,
          document.body,
        )}
      {confirmDialog}
    </li>
  );
}

/** Shrinks a phone photo to a small JPEG in the browser, so uploads stay fast and under the size limit. */
async function shrink(file: File): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.82),
    );
  } catch {
    // Browser can't read it (e.g. HEIC on a computer): send as-is if it's small and a common type.
    return /^image\/(jpeg|png|webp)$/.test(file.type) && file.size < 1_400_000
      ? file
      : null;
  }
}

/** A row of bol.com products to tap, for what's being typed. */
function BolSuggestions({ hits, onPick }: { hits: BolHit[]; onPick: (hit: BolHit) => void }) {
  const t = useT().wishes;
  return (
    <div className="-mt-1">
      <p className="text-sm font-bold">{t.bolTitle}</p>
      <ul className="-mx-4 mt-2 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
        {hits.map((hit) => (
          <li key={hit.ean} className="w-36 shrink-0 snap-start">
            <button
              type="button"
              onClick={() => onPick(hit)}
              className="flex h-full w-full flex-col rounded-3xl border-2 border-ink bg-white p-2 text-left transition-transform active:scale-95"
            >
              {hit.image ? (
                // bol.com product images; next/image's domain allowlist doesn't fit here.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={hit.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="aspect-square w-full rounded-2xl object-contain"
                />
              ) : (
                <span className="grid aspect-square w-full place-items-center rounded-2xl bg-bubblegum display text-4xl">?</span>
              )}
              <span className="mt-2 line-clamp-3 text-xs font-bold leading-snug">{hit.title}</span>
              {hit.price && (
                <span className="mt-auto self-start rounded-full bg-zap px-2 py-0.5 pt-0.5 text-xs font-bold">{hit.price}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs opacity-60">{t.bolNote}</p>
    </div>
  );
}

type SaveWish = (prev: WishState, form: FormData) => Promise<WishState>;

/** A photo we stored ourselves (not a shop picture that came with a link). */
const isOwnPhoto = (url: string | null) => !!url && url.includes("/object/public/wish-photos/");

/** The wish form: empty to add a wish, or filled in to change one. */
function WishForm({
  wish,
  save,
  search,
  onDone,
}: {
  /** The wish being changed; none when adding. */
  wish?: Wish;
  save: SaveWish;
  search: ((term: string) => Promise<BolHit[]>) | null;
  /** Editing only: close the form (after saving or on cancel). */
  onDone?: () => void;
}) {
  const t = useT().wishes;
  // blob is null for the photo the wish already has.
  const [photo, setPhoto] = useState<{ blob: Blob | null; url: string } | null>(
    wish?.image_url && isOwnPhoto(wish.image_url) ? { blob: null, url: wish.image_url } : null,
  );
  const [photoError, setPhotoError] = useState(false);
  const [hits, setHits] = useState<BolHit[]>([]);
  const [picked, setPicked] = useState<BolHit | null>(null);
  const [linkTyped, setLinkTyped] = useState(!!wish?.url);
  const typing = useRef<{ timer?: ReturnType<typeof setTimeout>; last: number }>({ last: 0 });
  const [state, action, pending] = useActionState(
    async (prev: WishState, form: FormData) => {
      if (photo?.blob) form.set("photo", photo.blob, "photo.jpg");
      if (photo && !photo.blob) form.set("keepPhoto", "1");
      if (picked) {
        form.set("url", picked.url);
        form.set("ean", picked.ean);
      }
      const result = await save(prev, form);
      if (result.ok) {
        if (onDone) {
          onDone();
        } else {
          setPhoto(null);
          setPicked(null);
          setHits([]);
          setLinkTyped(false);
        }
      }
      return result;
    },
    {},
  );

  // Look on bol.com a moment after typing stops. Only the newest answer counts.
  const onWishInput = (value: string) => {
    if (!search) return;
    clearTimeout(typing.current.timer);
    const term = value.trim();
    if (term.length < 3) return setHits([]);
    typing.current.timer = setTimeout(async () => {
      const ask = ++typing.current.last;
      const found = await search(term).catch(() => []);
      if (ask === typing.current.last) setHits(found);
    }, 600);
  };
  useEffect(() => () => clearTimeout(typing.current.timer), []);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state.ok && !wish) formRef.current?.reset();
  }, [state.ok, wish]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(false);
    const blob = await shrink(file);
    if (fileRef.current) fileRef.current.value = "";
    if (!blob) return setPhotoError(true);
    setPhoto({ blob, url: URL.createObjectURL(blob) });
  };

  return (
    <>
      <form ref={formRef} action={action} className="flex flex-col gap-4">
        <label className="block">
          <span className="text-sm font-bold">{t.what}</span>
          <input
            name="wish"
            required
            maxLength={200}
            defaultValue={wish?.text}
            placeholder={t.placeholder}
            autoComplete="off"
            onChange={(e) => onWishInput(e.target.value)}
            className="draw-field mt-1.5"
          />
        </label>
        {picked ? (
          <div className="flex items-center gap-3 rounded-3xl border-2 border-ink bg-white p-3">
            {picked.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={picked.image}
                alt=""
                referrerPolicy="no-referrer"
                className="h-16 w-16 shrink-0 rounded-2xl object-contain"
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-sm font-bold leading-snug">{picked.title}</span>
              <span className="mt-1 flex flex-wrap gap-x-2 text-xs">
                {picked.price && <span className="rounded-full bg-zap px-2 py-0.5 font-bold">{picked.price}</span>}
                <span className="opacity-70">✓ {t.bolPicked}</span>
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPicked(null)}
              aria-label={t.bolUnpick}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl font-bold hover:bg-tomato hover:text-paper"
            >
              ×
            </button>
          </div>
        ) : (
          hits.length > 0 &&
          !linkTyped &&
          !photo && (
            <BolSuggestions
              hits={hits}
              onPick={(hit) => {
                setPicked(hit);
                setHits([]);
              }}
            />
          )
        )}
        <label className={picked ? "hidden" : "block"}>
          <span className="text-sm font-bold">
            {t.link}{" "}
            <span className="font-normal opacity-60">{t.optional}</span>
          </span>
          <input
            name="url"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={2000}
            defaultValue={wish?.url ?? undefined}
            onChange={(e) => setLinkTyped(e.target.value.trim() !== "")}
            placeholder={t.linkPlaceholder}
            className="draw-field mt-1.5"
          />
        </label>
        <div className="flex items-center gap-3">
          {photo && (
            // A preview of the photo: just picked, or the one the wish already has.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo.url}
              alt=""
              className="h-16 w-16 shrink-0 rounded-2xl border-2 border-ink object-cover"
            />
          )}
          <label className="pill-ghost min-h-12 flex-1 cursor-pointer justify-center py-3 text-base">
            {photo ? t.photoChange : t.photo}
            {!photo && (
              <span className="ml-1 font-normal opacity-60">{t.optional}</span>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => void pick(e.target.files?.[0])}
            />
          </label>
          {photo && (
            <button
              type="button"
              onClick={() => setPhoto(null)}
              aria-label={t.photoRemove}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-xl font-bold hover:bg-tomato hover:text-paper"
            >
              ×
            </button>
          )}
        </div>
        {photoError && (
          <p
            role="alert"
            className="rounded-2xl bg-tomato p-3 text-sm font-bold text-paper"
          >
            {t.photoBad}
          </p>
        )}
        {wish ? (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onDone}
              disabled={pending}
              className="pill-ghost flex-1 justify-center py-3.5 text-base"
            >
              {t.cancel}
            </button>
            <button disabled={pending} className="pill flex-1 py-3.5 text-base">
              {pending ? t.fetching : t.save}
            </button>
          </div>
        ) : (
          <button disabled={pending} className="pill w-full py-3.5 text-base">
            {pending ? t.fetching : t.add}
          </button>
        )}
      </form>
      {state.error && (
        <p
          role="alert"
          className="mt-3 rounded-2xl bg-tomato p-3 text-sm font-bold text-paper"
        >
          {state.error}
        </p>
      )}
    </>
  );
}

/** A wish while changing the order: small, with big up and down buttons. */
function OrderRow({
  wish,
  onUp,
  onDown,
}: {
  wish: Wish;
  onUp: (() => void) | null;
  onDown: (() => void) | null;
}) {
  const t = useT().wishes;
  const arrow =
    "grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-zap text-2xl font-bold transition-transform active:scale-90 disabled:border-ink/20 disabled:bg-transparent disabled:text-ink/20";
  return (
    <li className="flex items-center gap-2 rounded-3xl border-2 border-ink bg-white p-2 pl-3 text-left">
      {wish.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={wish.image_url}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          className="h-12 w-12 shrink-0 rounded-xl border-2 border-ink bg-white object-cover"
        />
      ) : null}
      <span className="line-clamp-2 min-w-0 flex-1 font-bold leading-snug">{wish.text}</span>
      <button type="button" disabled={!onUp} onClick={onUp ?? undefined} aria-label={t.moveUp(wish.text)} className={arrow}>
        ↑
      </button>
      <button type="button" disabled={!onDown} onClick={onDown ?? undefined} aria-label={t.moveDown(wish.text)} className={arrow}>
        ↓
      </button>
    </li>
  );
}

export function MyWishes({
  wishes,
  add,
  update,
  remove,
  reorder,
  search,
}: {
  wishes: Wish[];
  add: SaveWish;
  update: (id: string, prev: WishState, form: FormData) => Promise<WishState>;
  remove: (id: string) => Promise<void>;
  /** Saves the order of the wishes (ids, top first). */
  reorder: (ids: string[]) => Promise<boolean>;
  /** bol.com product search; null when it's not switched on. */
  search: ((term: string) => Promise<BolHit[]>) | null;
}) {
  const t = useT().wishes;
  const [editing, setEditing] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  // The order chosen on this page, so the list doesn't jump while it's being saved.
  const [order, setOrder] = useState<string[] | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const saving = useRef<{ timer?: ReturnType<typeof setTimeout>; queue: Promise<void> }>({ queue: Promise.resolve() });
  useEffect(() => () => clearTimeout(saving.current.timer), []);

  const byId = new Map(wishes.map((w) => [w.id, w]));
  const shown = order
    ? [
        ...order.flatMap((id) => byId.get(id) ?? []),
        ...wishes.filter((w) => !order.includes(w.id)),
      ]
    : wishes;
  // position is undefined until the wish_position migration has run: no ordering then.
  const canOrder = shown.length > 1 && shown[0].position !== undefined;

  // Saves one at a time, a moment after the last tap, so the newest order always wins.
  const save = (ids: string[], now = false) => {
    clearTimeout(saving.current.timer);
    const run = () => {
      saving.current.queue = saving.current.queue.then(async () => {
        const ok = await reorder(ids).catch(() => false);
        setSaveFailed(!ok);
      });
    };
    if (now) run();
    else saving.current.timer = setTimeout(run, 500);
  };
  const move = (from: number, to: number) => {
    const ids = shown.map((w) => w.id);
    [ids[from], ids[to]] = [ids[to], ids[from]];
    setOrder(ids);
    save(ids);
  };
  const done = async () => {
    if (saving.current.timer) save(shown.map((w) => w.id), true);
    saving.current.timer = undefined;
    setOrdering(false);
    await saving.current.queue;
  };

  return (
    <section className="mt-12 rounded-[2.5rem] bg-paper px-4 py-8 text-left sm:px-6">
      <h2 className="display text-4xl">{t.title}</h2>
      <p className="mt-2 text-sm leading-relaxed">{t.body}</p>
      {!ordering && (
        <div className="mt-5">
          <WishForm save={add} search={search} />
        </div>
      )}
      {canOrder && !editing && (
        <div className="mt-6 flex items-center justify-between gap-3">
          {ordering ? (
            <>
              <p className="text-sm font-bold leading-snug">{t.orderHint}</p>
              <button type="button" onClick={() => void done()} className="pill shrink-0 px-6 py-3 text-base">
                {t.orderDone}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSaveFailed(false);
                setOrdering(true);
              }}
              className="pill-ghost min-h-12 w-full justify-center py-3 text-base"
            >
              {t.order}
            </button>
          )}
        </div>
      )}
      {saveFailed && (
        <p role="alert" className="mt-3 rounded-2xl bg-tomato p-3 text-sm font-bold text-paper">
          {t.orderFailed}
        </p>
      )}
      {shown.length > 0 && (
        <ul className={`${canOrder ? "mt-3" : "mt-6"} space-y-3`}>
          {shown.map((w, i) =>
            ordering ? (
              <OrderRow
                key={w.id}
                wish={w}
                onUp={i > 0 ? () => move(i, i - 1) : null}
                onDown={i < shown.length - 1 ? () => move(i, i + 1) : null}
              />
            ) : editing === w.id ? (
              <li key={w.id} className="rounded-3xl border-2 border-ink bg-white p-4">
                <p className="display mb-3 text-2xl">{t.editTitle}</p>
                <WishForm
                  wish={w}
                  save={update.bind(null, w.id)}
                  search={search}
                  onDone={() => setEditing(null)}
                />
              </li>
            ) : (
              <WishCard
                key={w.id}
                wish={w}
                onEdit={() => setEditing(w.id)}
                onRemove={remove.bind(null, w.id)}
              />
            ),
          )}
        </ul>
      )}
    </section>
  );
}
