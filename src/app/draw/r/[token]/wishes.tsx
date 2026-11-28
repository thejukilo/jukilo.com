"use client";

import { useActionState, useEffect, useRef } from "react";
import type { Wish } from "@/lib/draws";
import type { WishState } from "../../actions";

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function WishCard({ wish, onRemove }: { wish: Wish; onRemove?: () => Promise<void> }) {
  const body = (
    <>
      {wish.image_url ? (
        // Product images come from any shop, so next/image's domain allowlist doesn't fit.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={wish.image_url}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          className="h-20 w-20 shrink-0 rounded-2xl border-2 border-ink bg-white object-contain"
        />
      ) : (
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-bubblegum display text-4xl">
          ?
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-3 block font-bold leading-snug">{wish.text}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 text-xs">
          {wish.price && <span className="rounded-full bg-zap px-2 py-0.5 font-bold">{wish.price}</span>}
          {wish.url && <span className="opacity-70">{host(wish.url)} ↗</span>}
        </span>
      </span>
    </>
  );
  return (
    <li className="relative flex items-center gap-3 rounded-3xl border-2 border-ink bg-white p-3 text-left">
      {wish.url ? (
        <a href={wish.url} target="_blank" rel="noopener noreferrer nofollow" className="flex min-w-0 flex-1 items-center gap-3">
          {body}
        </a>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
      )}
      {onRemove && (
        <form action={onRemove}>
          <button
            aria-label={`remove ${wish.text}`}
            className="grid h-11 w-11 place-items-center rounded-full text-xl font-bold hover:bg-tomato hover:text-paper"
          >
            ×
          </button>
        </form>
      )}
    </li>
  );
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
  const [state, action, pending] = useActionState(add, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <section className="mt-12 rounded-[2.5rem] bg-paper px-4 py-8 text-left sm:px-6">
      <h2 className="display text-4xl">your wish list</h2>
      <p className="mt-2 text-sm leading-relaxed">
        help whoever drew you. type an idea, or paste a link from bol.com, amazon or any shop and
        we&apos;ll grab the picture and price.
      </p>
      <form ref={formRef} action={action} className="mt-5 flex flex-col gap-3">
        <textarea
          name="wish"
          rows={2}
          maxLength={2200}
          required
          placeholder="a cosy reading lamp, or paste a link"
          className="draw-field"
        />
        <button disabled={pending} className="pill w-full py-3.5 text-base">
          {pending ? "fetching…" : "add to my list"}
        </button>
      </form>
      {state.error && (
        <p role="alert" className="mt-3 rounded-2xl bg-tomato p-3 text-sm font-bold text-paper">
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
