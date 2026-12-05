import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getReveal } from "@/lib/draws";
import { metaDict, pageDict } from "@/lib/lang-server";
import { addWish, mailMyLink, markBought, markViewed, removeWish, searchBol, updateWish } from "../../actions";
import { bolConfigured } from "@/lib/bol";
import { mailConfigured } from "@/lib/mail";
import { MyWishes } from "./wishes";
import { Reveal } from "./reveal";
import { OwnLink } from "./own-link";
import { publicOrigin } from "@/lib/origin";
import { wishListToken } from "@/lib/wishlist-token";
import { CopyButton } from "../../manage/[token]/buttons";

// Always rendered per request: the page reads private data for this token.
export const instant = false;

export async function generateMetadata(props: PageProps<"/[lang]/draw/r/[token]">): Promise<Metadata> {
  const t = await metaDict(props.params);
  return { title: t.reveal.title, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function RevealPage(props: PageProps<"/[lang]/draw/r/[token]">) {
  const { token } = await props.params;
  const t = await pageDict(props.params);
  const data = await getReveal(token);
  if (!data) notFound();
  const { draw, name, receiver, myWishes, receiverWishes } = data;
  const origin = await publicOrigin();

  return (
    <div className="bg-zap">
      <div className="mx-auto max-w-md px-4 pb-20 pt-12 text-center">
        <p className="chip bg-paper">{draw.title}</p>
        <h1 className="display mt-6 text-7xl">{t.reveal.hi(name)}</h1>
        {receiver ? (
          <Reveal
            receiver={receiver}
            wishes={receiverWishes}
            onReveal={markViewed.bind(null, token)}
            onBought={markBought.bind(null, token)}
          />
        ) : (
          <p className="mt-8">{t.reveal.notDrawn}</p>
        )}
        <OwnLink link={`${origin}/draw/r/${token}`} mail={mailConfigured() ? mailMyLink.bind(null, token) : null} />
        {draw.budget && (
          <dl className="mt-12 flex justify-center gap-3 text-sm">
            {draw.budget && (
              <div className="rounded-2xl bg-paper px-5 py-3">
                <dt className="text-xs opacity-60">{t.reveal.budget}</dt>
                <dd className="font-bold">{draw.budget}</dd>
              </div>
            )}
          </dl>
        )}
        {draw.message && (
          <p className="mt-6 whitespace-pre-line rounded-3xl bg-ink p-5 text-left text-sm text-paper">
            {draw.message}
          </p>
        )}
        <MyWishes
          wishes={myWishes}
          add={addWish.bind(null, token)}
          update={updateWish.bind(null, token)}
          remove={removeWish.bind(null, token)}
          search={bolConfigured() ? searchBol.bind(null, token) : null}
        />
        <div className="mt-12 rounded-3xl border-2 border-ink bg-paper p-5">
          <p className="text-sm leading-relaxed">{t.reveal.shareWishListsBody}</p>
          <CopyButton
            text={`${origin}/draw/l/${wishListToken(draw.id)}`}
            message={t.manage.wishListShareText(draw.title)}
            label={t.reveal.shareWishLists}
            className="pill mt-3 w-full py-3 text-base"
          />
        </div>
      </div>
    </div>
  );
}
