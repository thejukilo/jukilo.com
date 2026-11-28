import Link from "next/link";

export default function Home() {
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
          <p className="text-2xl">🎁</p>
          <h2 className="mt-3 text-lg font-semibold">Name draw</h2>
          <p className="mt-1 text-muted">
            Draw names for Secret Santa. Everyone gets a private link to see who they drew.
          </p>
        </Link>
        <Link
          href="/privacy"
          className="rounded-2xl border border-border bg-card p-6 transition hover:border-brand"
        >
          <p className="text-2xl">✈️</p>
          <h2 className="mt-3 text-lg font-semibold">PPL Exam Prep</h2>
          <p className="mt-1 text-muted">Privacy policy for the PPL Exam Prep app.</p>
        </Link>
      </section>
    </>
  );
}
