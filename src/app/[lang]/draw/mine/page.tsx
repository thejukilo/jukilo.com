import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { authConfigured, currentUser } from "@/lib/auth";
import { getDrawsForOwner } from "@/lib/draws";
import { metaDict, pageDict } from "@/lib/lang-server";
import { signOut } from "../account/actions";

export const instant = false;
export async function generateMetadata(props: PageProps<"/[lang]/draw/mine">): Promise<Metadata> {
  return { title: (await metaDict(props.params)).mine.title, robots: { index: false } };
}

const colors = ["bg-bubblegum", "bg-lime", "bg-pool", "bg-zap", "bg-grape text-paper", "bg-tomato text-paper"];

export default async function MyDrawsPage(props: PageProps<"/[lang]/draw/mine">) {
  await connection();
  const t = await pageDict(props.params);
  if (!authConfigured()) redirect("/draw");
  const user = await currentUser();
  if (!user) redirect("/draw/login?next=/draw/mine");
  // Never a crash page: if the list can't load, say so and keep the buttons.
  const draws = await getDrawsForOwner(user.id).catch((err) => {
    console.error("my draws failed", err);
    return null;
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:py-20">
      <p className="chip bg-zap">{user.email}</p>
      <h1 className="display mt-5 text-6xl sm:text-7xl">{t.mine.title}</h1>

      {draws === null ? (
        <p role="alert" className="mt-10 rounded-2xl border-2 border-ink bg-tomato p-4 font-bold text-paper">
          {t.mine.loadFailed}
        </p>
      ) : draws.length === 0 ? (
        <div className="mt-10 rounded-[2rem] bg-ink p-7 text-paper">
          <p className="display text-3xl text-zap">{t.mine.empty}</p>
          <p className="mt-2 text-sm">{t.mine.emptyBody}</p>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {draws.map((d, i) => (
            <li key={d.id}>
              <Link
                href={`/draw/manage/${d.admin_token}`}
                className={`${colors[i % colors.length]} flex min-h-20 items-center justify-between gap-4 rounded-3xl px-5 py-4 transition-transform active:scale-[0.98] sm:hover:-rotate-1`}
              >
                <span className="display text-3xl">{d.title}</span>
                {d.peopleCount !== null && <span className="shrink-0 text-xs">{t.manage.people(d.peopleCount)}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/draw/new" className="pill w-full sm:w-auto">
          {t.mine.startNew}
        </Link>
        <form action={signOut} className="w-full sm:w-auto">
          <button className="pill-ghost w-full py-3.5 sm:w-auto">{t.mine.signOut}</button>
        </form>
      </div>
    </div>
  );
}
