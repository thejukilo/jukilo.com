import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getDrawForAdmin } from "@/lib/draws";
import { redraw } from "../../actions";
import { CopyButton, RedrawButton } from "./buttons";

// Always rendered per request: the page reads private data for this token.
export const instant = false;

export const metadata: Metadata = {
  title: "Manage draw",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ManagePage(props: PageProps<"/draw/manage/[token]">) {
  const { token } = await props.params;
  const data = await getDrawForAdmin(token);
  if (!data) notFound();
  const { draw, participants, exclusionCount } = data;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const origin = `${proto}://${host}`;
  const viewed = participants.filter((p) => p.viewed_at).length;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <p className="text-sm font-semibold text-brand">Your draw is ready</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">{draw.title}</h1>
      <p className="mt-2 text-muted">
        {participants.length} people
        {exclusionCount > 0 && ` · ${exclusionCount} exclusion${exclusionCount > 1 ? "s" : ""}`}
        {draw.budget && ` · ${draw.budget}`}
        {draw.event_date && ` · ${new Date(draw.event_date).toLocaleDateString("en-GB", { dateStyle: "long" })}`}
      </p>

      <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>Bookmark this page.</strong> It&apos;s your private organiser link. Send each
        person only their own link below. You can&apos;t see who drew whom here.
      </div>

      <ul className="mt-8 divide-y divide-border rounded-xl border border-border bg-card">
        {participants.map((p) => {
          const link = `${origin}/draw/r/${p.reveal_token}`;
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">{p.name}</p>
                <p className="text-sm text-muted">
                  {p.viewed_at ? "✓ Has seen their name" : "Not opened yet"}
                </p>
              </div>
              <CopyButton text={link} name={p.name} />
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-muted">
        {viewed} of {participants.length} have seen who they drew.
      </p>

      <div className="mt-10 border-t border-border pt-6">
        <h2 className="font-semibold">Need to start over?</h2>
        <p className="mt-1 text-sm text-muted">
          Re-drawing gives everyone a new name. The links stay the same, but anyone who
          already looked will need to look again.
        </p>
        <RedrawButton action={redraw.bind(null, token)} />
      </div>
    </div>
  );
}
