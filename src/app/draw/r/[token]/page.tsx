import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getReveal } from "@/lib/draws";
import { markViewed } from "../../actions";
import { Reveal } from "./reveal";

// Always rendered per request: the page reads private data for this token.
export const instant = false;

export const metadata: Metadata = {
  title: "Your Secret Santa",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function RevealPage(props: PageProps<"/draw/r/[token]">) {
  const { token } = await props.params;
  const data = await getReveal(token);
  if (!data) notFound();
  const { draw, name, receiver } = data;

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="text-sm font-semibold text-brand">{draw.title}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Hi {name}!</h1>
      {receiver ? (
        <Reveal receiver={receiver} onReveal={markViewed.bind(null, token)} />
      ) : (
        <p className="mt-6 text-muted">The names haven&apos;t been drawn yet. Check back soon.</p>
      )}
      {(draw.budget || draw.event_date) && (
        <dl className="mt-10 flex justify-center gap-8 text-sm">
          {draw.budget && (
            <div>
              <dt className="text-muted">Budget</dt>
              <dd className="font-medium">{draw.budget}</dd>
            </div>
          )}
          {draw.event_date && (
            <div>
              <dt className="text-muted">Date</dt>
              <dd className="font-medium">
                {new Date(draw.event_date).toLocaleDateString("en-GB", { dateStyle: "long" })}
              </dd>
            </div>
          )}
        </dl>
      )}
      {draw.message && (
        <p className="mt-8 whitespace-pre-line rounded-xl border border-border bg-card p-4 text-left">
          {draw.message}
        </p>
      )}
    </div>
  );
}
