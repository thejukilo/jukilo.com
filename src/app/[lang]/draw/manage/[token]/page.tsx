import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicOrigin } from "@/lib/origin";
import { boughtWishes, claimDraw, ensureRecoveryCode, getDrawForAdmin } from "@/lib/draws";
import { authConfigured, currentUser } from "@/lib/auth";
import { metaDict, pageDict } from "@/lib/lang-server";
import { redraw, undoBought, unlockName } from "../../actions";
import { claimedIds, ensureGroupToken } from "@/lib/group";
import { wishListToken } from "@/lib/wishlist-token";
import { GiftSticker } from "../../stickers";
import { CopyButton, RedrawButton, UndoBoughtButton, UnlockButton } from "./buttons";

// Always rendered per request: the page reads private data for this token.
export const instant = false;

export async function generateMetadata(props: PageProps<"/[lang]/draw/manage/[token]">): Promise<Metadata> {
  const t = await metaDict(props.params);
  return { title: t.manage.title, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

const rowColors = ["bg-bubblegum", "bg-lime", "bg-pool", "bg-zap", "bg-grape text-paper", "bg-tomato text-paper"];

export default async function ManagePage(props: PageProps<"/[lang]/draw/manage/[token]">) {
  const { token } = await props.params;
  const { saved } = await props.searchParams;
  const t = await pageDict(props.params);
  const m = t.manage;
  const data = await getDrawForAdmin(token);
  if (!data) notFound();
  const { draw, participants, exclusionCount } = data;
  const user = authConfigured() ? await currentUser() : null;
  if (user) await claimDraw(token, user.id);
  const [code, groupToken, claimed, bought] = await Promise.all([
    ensureRecoveryCode(token),
    ensureGroupToken(draw.id),
    claimedIds(draw.id),
    boughtWishes(draw.id, participants),
  ]);

  const origin = await publicOrigin();
  const wishListLink = `${origin}/draw/l/${wishListToken(draw.id)}`;
  const viewed = participants.filter((p) => p.viewed_at).length;

  const facts = [
    m.people(participants.length),
    exclusionCount > 0 && m.pairs(exclusionCount),
    draw.budget,
  ].filter(Boolean) as string[];

  return (
    <div className="relative mx-auto max-w-3xl px-4 py-14 sm:py-20">
      <GiftSticker className="pointer-events-none absolute right-2 top-6 w-20 rotate-12 sm:-right-10 sm:w-28" />
      <p className="chip bg-lime">{m.chip}</p>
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
          {m.edit}
        </Link>
      </div>

      {authConfigured() && !user && (
        <p className="mt-6 rounded-2xl border-2 border-ink bg-white p-4 text-sm">
          {m.signInHint}{" "}
          <Link
            href={`/draw/login?next=${encodeURIComponent(`/draw/manage/${token}`)}`}
            className="font-bold underline decoration-hotpink decoration-2 underline-offset-4"
          >
            {m.signInLink}
          </Link>
        </p>
      )}

      {saved && (
        <p role="status" className="pop-in mt-6 rounded-2xl border-2 border-ink bg-lime p-4 font-bold">
          {saved === "redrawn" ? m.savedRedrawn : m.saved}
        </p>
      )}

      <div className="mt-10 rounded-[2rem] bg-ink p-6 text-paper">
        <p className="display text-3xl text-zap">{m.bookmarkTitle}</p>
        <p className="mt-2 text-sm leading-relaxed text-paper/85">{m.bookmarkBody}</p>
        {code && (
          <div className="mt-5 rounded-2xl bg-paper p-4 text-ink">
            <p className="text-xs font-bold">{m.codeLabel}</p>
            <p className="mt-1 select-all font-mono text-2xl font-bold tracking-widest">{code}</p>
            <p className="mt-2 text-xs leading-relaxed">{m.codeHint}</p>
          </div>
        )}
      </div>

      {groupToken && (
        <div className="mt-12 rounded-[2rem] border-2 border-ink bg-zap p-6">
          <h2 className="display text-4xl leading-tight">{m.groupTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed">{m.groupBody}</p>
          <p className="mt-4 break-all rounded-2xl bg-paper p-3 font-mono text-xs">{`${origin}/draw/g/${groupToken}`}</p>
          <CopyButton
            text={`${origin}/draw/g/${groupToken}`}
            message={m.groupShareText(draw.title)}
            label={m.shareGroup}
            className="pill mt-4 w-full py-3.5 text-base"
          />
        </div>
      )}

      <div className="mt-12 rounded-[2rem] border-2 border-ink bg-pool p-6">
        <h2 className="display text-4xl leading-tight">{m.wishListTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed">{m.wishListBody}</p>
        <p className="mt-4 break-all rounded-2xl bg-paper p-3 font-mono text-xs">{wishListLink}</p>
        <CopyButton
          text={wishListLink}
          message={m.wishListShareText(draw.title)}
          label={m.shareWishList}
          className="pill mt-4 w-full py-3.5 text-base"
        />
        {bought.length > 0 && (
          // Folded away: the organiser may be in the draw and shouldn't see their own presents by accident.
          <details className="mt-5 rounded-2xl bg-paper p-4">
            <summary className="cursor-pointer font-bold">{m.boughtTitle(bought.length)}</summary>
            <p className="mt-2 text-xs leading-relaxed">{m.boughtBody}</p>
            <ul className="mt-3 space-y-2">
              {bought.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0">
                    <b>{b.name}</b>: {b.text}
                  </span>
                  <UndoBoughtButton text={b.text} action={undoBought.bind(null, token, b.id)} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <div className="mt-12 flex items-end justify-between gap-4">
        <h2 className="display text-4xl">{groupToken ? m.ownLinks : m.links}</h2>
        <p className="text-sm">
          <b>{viewed}</b>/{participants.length} {m.unwrapped}
        </p>
      </div>
      {groupToken && <p className="mt-2 text-sm leading-relaxed">{m.ownLinksBody}</p>}
      <ul className="mt-5 space-y-3">
        {participants.map((p, i) => (
          <li
            key={p.id}
            className={`${rowColors[i % rowColors.length]} flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-4`}
          >
            <div>
              <p className="display text-3xl">{p.name}</p>
              <p className="mt-1 text-xs">
                {p.viewed_at ? m.hasUnwrapped : claimed.has(p.id) ? m.pickedName : m.notOpened}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {claimed.has(p.id) && <UnlockButton name={p.name} action={unlockName.bind(null, token, p.id)} />}
              <CopyButton text={`${origin}/draw/r/${p.reveal_token}`} name={p.name} />
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-16 border-t-2 border-ink pt-8">
        <h2 className="display text-3xl">{m.startOver}</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed">
          {m.startOverBody}
        </p>
        <RedrawButton action={redraw.bind(null, token)} />
      </div>
    </div>
  );
}
