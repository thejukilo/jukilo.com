"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useT } from "../../lang";

/** One draw in "my draws", with a delete button that asks first, right in the row. */
export function DrawRow({
  href,
  title,
  people,
  color,
  onDelete,
}: {
  href: string;
  title: string;
  people: string | null;
  color: string;
  onDelete: () => Promise<void>;
}) {
  const m = useT().mine;
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();

  if (asking) {
    return (
      <li className="pop-in rounded-3xl border-2 border-ink bg-white p-5" role="alertdialog" aria-label={m.deleteTitle(title)}>
        <p className="display text-2xl leading-tight">{m.deleteTitle(title)}</p>
        <p className="mt-2 text-sm leading-relaxed">{m.deleteBody}</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={pending}
            onClick={() => start(() => onDelete())}
            className="rounded-full bg-tomato px-5 py-3 text-base font-bold lowercase text-paper active:scale-95"
          >
            {pending ? m.deleting : m.deleteYes}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setAsking(false)}
            className="pill-ghost py-3 text-base"
          >
            {m.deleteNo}
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className={`${color} flex items-stretch rounded-3xl`}>
      <Link
        href={href}
        className="flex min-h-20 min-w-0 flex-1 items-center justify-between gap-4 rounded-l-3xl py-4 pl-5 pr-2 transition-transform active:scale-[0.98]"
      >
        <span className="display min-w-0 break-words text-3xl">{title}</span>
        {people && <span className="shrink-0 text-xs">{people}</span>}
      </Link>
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label={m.deleteLabel(title)}
        title={m.deleteLabel(title)}
        className="m-2 grid w-12 shrink-0 place-items-center rounded-2xl text-xl hover:bg-ink/10 active:scale-95"
      >
        🗑️
      </button>
    </li>
  );
}
