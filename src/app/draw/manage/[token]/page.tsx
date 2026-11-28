import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getDrawForAdmin } from "@/lib/draws";
import { redraw } from "../../actions";
import { GiftSticker } from "../../stickers";
import { CopyButton, RedrawButton } from "./buttons";

// Always rendered per request: the page reads private data for this token.
export const instant = false;

export const metadata: Metadata = {
  title: "your draw",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const rowColors = ["bg-bubblegum", "bg-lime", "bg-pool", "bg-zap", "bg-grape text-paper", "bg-tomato text-paper"];

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toLowerCase();
}

export default async function ManagePage(props: PageProps<"/draw/manage/[token]">) {
  const { token } = await props.params;
  const { saved } = await props.searchParams;
  const data = await getDrawForAdmin(token);
  if (!data) notFound();
  const { draw, participants, exclusionCount } = data;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const origin = `${proto}://${host}`;
  const viewed = participants.filter((p) => p.viewed_at).length;

  const facts = [
    `${participants.length} people`,
    exclusionCount > 0 && `${exclusionCount} no-match pair${exclusionCount > 1 ? "s" : ""}`,
    draw.budget,
    draw.event_date && formatDate(draw.event_date),
  ].filter(Boolean) as string[];

  return (
    <div className="relative mx-auto max-w-3xl px-4 py-14 sm:py-20">
      <GiftSticker className="pointer-events-none absolute right-2 top-6 w-20 rotate-12 sm:-right-10 sm:w-28" />
      <p className="chip bg-lime">names drawn</p>
      <h1 className="display mt-5 max-w-xl text-6xl sm:text-7xl">{draw.title}</h1>
      <ul className="mt-5 flex flex-wrap gap-2 text-sm">
        {facts.map((f) => (
          <li key={f} className="rounded-full border-2 border-ink px-3 py-1">
            {f}
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={`/draw/manage/${token}/edit`} className="pill-ghost min-h-11 px-5">
          edit draw
        </Link>
      </div>

      {saved && (
        <p role="status" className="pop-in mt-6 rounded-2xl border-2 border-ink bg-lime p-4 font-bold">
          {saved === "redrawn" ? "saved, and names drawn again. send the links again to anyone who already looked." : "saved ✓"}
        </p>
      )}

      <div className="mt-10 rounded-[2rem] bg-ink p-6 text-paper">
        <p className="display text-3xl text-zap">bookmark this page</p>
        <p className="mt-2 text-sm leading-relaxed text-paper/85">
          it&apos;s your organiser link. send each person only their own link below. you
          can&apos;t see who got who here, and that&apos;s the point.
        </p>
      </div>

      <div className="mt-12 flex items-end justify-between gap-4">
        <h2 className="display text-4xl">the links</h2>
        <p className="text-sm">
          <b>{viewed}</b>/{participants.length} unwrapped
        </p>
      </div>
      <ul className="mt-5 space-y-3">
        {participants.map((p, i) => (
          <li
            key={p.id}
            className={`${rowColors[i % rowColors.length]} flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-4`}
          >
            <div>
              <p className="display text-3xl">{p.name}</p>
              <p className="mt-1 text-xs">{p.viewed_at ? "✓ has unwrapped" : "not opened yet"}</p>
            </div>
            <CopyButton text={`${origin}/draw/r/${p.reveal_token}`} name={p.name} />
          </li>
        ))}
      </ul>

      <div className="mt-16 border-t-2 border-ink pt-8">
        <h2 className="display text-3xl">start over?</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed">
          re-drawing gives everyone a new person. the links stay the same, but anyone who already
          looked will have to look again.
        </p>
        <RedrawButton action={redraw.bind(null, token)} />
      </div>
    </div>
  );
}
