"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Wish } from "@/lib/draws";
import type { WishState } from "../../actions";
import { useT } from "../../../lang";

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
}: {
  wish: Wish;
  onRemove?: () => Promise<void>;
}) {
  const w = useT().wishes;
  const [big, setBig] = useState(false);
  useEffect(() => {
    if (!big) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setBig(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [big]);

  const text = (
    <span className="min-w-0 flex-1">
      <span className="line-clamp-3 block font-bold leading-snug">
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
    <li className="relative flex items-center gap-3 rounded-3xl border-2 border-ink bg-white p-3 text-left">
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
          href={wish.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="flex min-w-0 flex-1 items-center"
        >
          {text}
        </a>
      ) : (
        <div className="flex min-w-0 flex-1 items-center">{text}</div>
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

export function MyWishes({
  wishes,
  add,
  remove,
}: {
  wishes: Wish[];
  add: (prev: WishState, form: FormData) => Promise<WishState>;
  remove: (id: string) => Promise<void>;
}) {
  const t = useT().wishes;
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [state, action, pending] = useActionState(
    async (prev: WishState, form: FormData) => {
      if (photo) form.set("photo", photo.blob, "photo.jpg");
      const result = await add(prev, form);
      if (result.ok) setPhoto(null);
      return result;
    },
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(false);
    const blob = await shrink(file);
    if (fileRef.current) fileRef.current.value = "";
    if (!blob) return setPhotoError(true);
    setPhoto({ blob, url: URL.createObjectURL(blob) });
  };

  return (
    <section className="mt-12 rounded-[2.5rem] bg-paper px-4 py-8 text-left sm:px-6">
      <h2 className="display text-4xl">{t.title}</h2>
      <p className="mt-2 text-sm leading-relaxed">{t.body}</p>
      <form ref={formRef} action={action} className="mt-5 flex flex-col gap-4">
        <label className="block">
          <span className="text-sm font-bold">{t.what}</span>
          <input
            name="wish"
            required
            maxLength={200}
            placeholder={t.placeholder}
            className="draw-field mt-1.5"
          />
        </label>
        <label className="block">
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
            placeholder={t.linkPlaceholder}
            className="draw-field mt-1.5"
          />
        </label>
        <div className="flex items-center gap-3">
          {photo && (
            // A local preview of the picked photo.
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
        <button disabled={pending} className="pill w-full py-3.5 text-base">
          {pending ? t.fetching : t.add}
        </button>
      </form>
      {state.error && (
        <p
          role="alert"
          className="mt-3 rounded-2xl bg-tomato p-3 text-sm font-bold text-paper"
        >
          {state.error}
        </p>
      )}
      {wishes.length > 0 && (
        <ul className="mt-6 space-y-3">
          {wishes.map((w) => (
            <WishCard key={w.id} wish={w} onRemove={remove.bind(null, w.id)} />
          ))}
        </ul>
      )}
    </section>
  );
}
