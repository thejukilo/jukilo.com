import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWishLists } from "@/lib/wishlists";
import { metaDict, pageDict } from "@/lib/lang-server";
import { markBoughtOnList } from "../../actions";
import { WishCard } from "../../r/[token]/wishes";
import { BackToMyList } from "./back";

// Always rendered per request: wishes change all the time.
export const instant = false;

export async function generateMetadata(props: PageProps<"/[lang]/draw/l/[token]">): Promise<Metadata> {
  const t = await metaDict(props.params);
  return { title: t.wishLists.title, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

const colors = ["bg-bubblegum", "bg-lime", "bg-pool", "bg-zap", "bg-grape text-paper", "bg-tomato text-paper"];

/** Everyone's wish lists, read-only. Never shows who drew whom. */
export default async function WishListsPage(props: PageProps<"/[lang]/draw/l/[token]">) {
  const { token } = await props.params;
  const t = await pageDict(props.params);
  const data = await getWishLists(token);
  if (!data) notFound();
  const { draw, people } = data;

  return (
    <div className="mx-auto max-w-md px-4 pb-20 pt-6">
      <BackToMyList listToken={token} className="pill-ghost mb-6 inline-flex min-h-12 px-5 text-base" />
      <div className="text-center">
        <p className="chip bg-zap">{draw.title}</p>
        <h1 className="display mt-6 text-6xl">{t.wishLists.heading}</h1>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed">{t.wishLists.body}</p>
        <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed">{t.wishes.boughtHint}</p>
        {draw.budget && (
          <p className="mt-4 inline-block rounded-full border-2 border-ink px-4 py-1 text-sm">
            {t.wishLists.budget}: <b>{draw.budget}</b>
          </p>
        )}
      </div>
      <ul className="mt-10 space-y-5">
        {people.map((p, i) => (
          <li key={p.id} className={`${colors[i % colors.length]} rounded-[2rem] p-4`}>
            <h2 className="display px-2 text-4xl">{p.name}</h2>
            {p.wishes.length ? (
              <ul className="mt-3 space-y-3 text-ink">
                {p.wishes.map((w) => (
                  <WishCard key={w.id} wish={w} onBought={markBoughtOnList.bind(null, token, w.id)} />
                ))}
              </ul>
            ) : (
              <p className="mt-1 px-2 text-sm">{t.wishLists.nothingYet}</p>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-10 text-center">
        <BackToMyList listToken={token} className="pill inline-flex min-h-12 px-6 text-base" />
      </div>
    </div>
  );
}
