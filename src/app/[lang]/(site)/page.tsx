import Link from "next/link";
import { pageDict } from "@/lib/lang-server";

export default async function Home(props: PageProps<"/[lang]">) {
  const t = await pageDict(props.params);
  return (
    <>
      <section className="bg-gradient-to-br from-[#ff9a4d] via-brand to-[#e2531b] text-white">
        <div className="mx-auto max-w-4xl px-4 py-24 text-center sm:py-32">
          <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">Jukilo.com</h1>
        </div>
      </section>

      <section className="mx-auto grid max-w-4xl gap-4 px-4 py-12 sm:grid-cols-2">
        <Link
          href="/draw"
          className="rounded-2xl border border-border bg-card p-6 transition hover:border-brand"
        >
          
          <h2 className="text-lg font-semibold">{t.site.nameDraw}</h2>
          <p className="mt-1 text-muted">
            {t.site.drawBody}
          </p>
        </Link>
        <Link
          href="/privacy"
          className="rounded-2xl border border-border bg-card p-6 transition hover:border-brand"
        >
          
          <h2 className="text-lg font-semibold">PPL Exam Prep</h2>
          <p className="mt-1 text-muted">{t.site.pplBody}</p>
        </Link>
      </section>
    </>
  );
}
