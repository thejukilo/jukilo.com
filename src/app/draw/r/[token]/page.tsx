import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getReveal } from "@/lib/draws";
import { addWish, markViewed, removeWish } from "../../actions";
import { MyWishes } from "./wishes";
import { Reveal } from "./reveal";

// Always rendered per request: the page reads private data for this token.
export const instant = false;

export const metadata: Metadata = {
  title: "your secret santa",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toLowerCase();
}

export default async function RevealPage(props: PageProps<"/draw/r/[token]">) {
  const { token } = await props.params;
  const data = await getReveal(token);
  if (!data) notFound();
  const { draw, name, receiver, myWishes, receiverWishes } = data;

  return (
    <div className="bg-zap">
      <div className="mx-auto max-w-md px-4 pb-20 pt-12 text-center">
        <p className="chip bg-paper">{draw.title}</p>
        <h1 className="display mt-6 text-7xl">hi {name}!</h1>
        {receiver ? (
          <Reveal receiver={receiver} wishes={receiverWishes} onReveal={markViewed.bind(null, token)} />
        ) : (
          <p className="mt-8">the names haven&apos;t been drawn yet. check back soon.</p>
        )}
        {(draw.budget || draw.event_date) && (
          <dl className="mt-12 flex justify-center gap-3 text-sm">
            {draw.budget && (
              <div className="rounded-2xl bg-paper px-5 py-3">
                <dt className="text-xs opacity-60">budget</dt>
                <dd className="font-bold">{draw.budget}</dd>
              </div>
            )}
            {draw.event_date && (
              <div className="rounded-2xl bg-paper px-5 py-3">
                <dt className="text-xs opacity-60">swap day</dt>
                <dd className="font-bold">{formatDate(draw.event_date)}</dd>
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
          remove={removeWish.bind(null, token)}
        />
      </div>
    </div>
  );
}
