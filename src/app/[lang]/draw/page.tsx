import Link from "next/link";
import { pageDict } from "@/lib/lang-server";
import { Badge, GiftSticker, Snowflake, Squiggle, Tag } from "./stickers";

const occasionColors = ["bg-bubblegum", "bg-lime", "bg-pool", "bg-grape text-paper"];
const stepStyles = [
  { bg: "bg-bubblegum", tilt: "-rotate-1" },
  { bg: "bg-lime", tilt: "rotate-1" },
  { bg: "bg-pool", tilt: "-rotate-[0.5deg]" },
];

function Separator() {
  return (
    <svg viewBox="0 0 20 20" className="mx-6 inline-block h-4 w-4 shrink-0 text-zap" aria-hidden="true">
      <path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill="currentColor" />
    </svg>
  );
}

export default async function DrawHome(props: PageProps<"/[lang]/draw">) {
  const t = await pageDict(props.params);
  const l = t.landing;
  return (
    <>
      {/* hero */}
      <section className="relative overflow-hidden bg-zap">
        <GiftSticker
          className="wobble pointer-events-none absolute -left-4 bottom-3 w-20 sm:bottom-auto sm:left-6 sm:top-10 sm:w-40"
          style={{ "--tilt": "-10deg" } as React.CSSProperties}
        />
        <Snowflake className="pointer-events-none absolute right-4 top-8 w-16 rotate-12 sm:right-16 sm:w-24" />
        <GiftSticker
          color="#39c6ff"
          accent="#ff2fa8"
          className="wobble pointer-events-none absolute -right-8 bottom-10 hidden w-36 sm:block md:right-10"
          style={{ "--tilt": "8deg" } as React.CSSProperties}
        />
        <Snowflake color="#ff2fa8" className="pointer-events-none absolute bottom-24 left-10 hidden w-14 -rotate-12 md:block" />
        <Badge
          lines={l.badge}
          color="#ff8ad8"
          className="pointer-events-none absolute bottom-24 right-[18%] hidden w-28 rotate-12 lg:block"
        />

        <div className="relative mx-auto max-w-4xl px-4 pb-32 pt-24 text-center sm:pb-28 sm:pt-28">
          <ul className="flex flex-wrap justify-center gap-2" aria-label={l.goodFor}>
            {l.occasions.map((o, i) => (
              <li key={o} className={`chip ${occasionColors[i]}`}>
                {o}
              </li>
            ))}
          </ul>
          <h1 className="display mt-8 text-[clamp(4rem,15vw,10rem)]">
            {l.heroWords.map((w, i) => (
              <span key={w} className="rise mr-[0.2em]" style={{ animationDelay: `${i * 90}ms` }}>
                {w}
              </span>
            ))}
            <br />
            <span className="rise" style={{ animationDelay: "200ms" }}>
              {l.heroLast}
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base sm:text-lg">
            {l.heroBody}
          </p>
          <div className="mt-10 flex flex-col items-center gap-3">
            <Link href="/draw/new" className="pill text-xl">
              {t.nav.start}
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M4 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <p className="text-xs">{l.guests}</p>
          </div>
        </div>
      </section>

      {/* marquee */}
      <div className="overflow-hidden border-y-2 border-ink bg-ink py-3 text-paper" aria-hidden="true">
        <div className="marquee flex w-max whitespace-nowrap text-sm font-bold">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center">
              {l.perks.map((p) => (
                <span key={p} className="flex items-center">
                  {p}
                  <Separator />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* how it works */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="display text-6xl sm:text-7xl">
            {l.stepsTitle[0]}
            <br />
            {l.stepsTitle[1]}
          </h2>
          <Squiggle className="hidden h-6 w-48 sm:block" />
        </div>
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {l.steps.map((s, i) => (
            <li key={s.title} className={`${stepStyles[i].bg} ${stepStyles[i].tilt} rounded-[2rem] p-7 transition-transform hover:rotate-0`}>
              <span className="display block text-[7rem] leading-none">{i + 1}</span>
              <h3 className="display mt-4 text-3xl">{s.title}</h3>
              <p className="mt-3 text-sm leading-relaxed">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* what a person sees */}
      <section className="relative overflow-hidden bg-grape text-paper">
        <Snowflake color="#fff200" className="pointer-events-none absolute left-[8%] top-10 hidden w-14 rotate-6 sm:block" />
        <Snowflake color="#34d34a" className="pointer-events-none absolute bottom-12 right-[6%] w-20 -rotate-12" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 md:grid-cols-2 md:py-28">
          <div>
            <h2 className="display text-6xl sm:text-7xl">
              {l.seeTitle[0]}
              <br />
              {l.seeTitle[1]}
            </h2>
            <p className="mt-6 max-w-md leading-relaxed">
              {l.seeBody}
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="rotate-2 rounded-[2.5rem] border-[3px] border-ink bg-paper p-3 text-ink">
              <div className="rounded-[2rem] bg-zap px-6 pb-10 pt-8 text-center">
                <p className="text-xs">{l.mock.event}</p>
                <p className="display mt-2 text-5xl">{l.mock.hi}</p>
                <p className="mt-6 text-sm">{l.mock.buying}</p>
                <p className="mt-3 flex justify-center" aria-label={l.mock.hidden}>
                  <span className="block h-14 w-48 -rotate-2 rounded-2xl bg-hotpink" />
                </p>
                <div className="mt-8 flex justify-center gap-6 text-xs">
                  <div>
                    <p className="opacity-60">{l.mock.budget}</p>
                    <p className="font-bold">{l.mock.budgetValue}</p>
                  </div>
                  <div>
                    <p className="opacity-60">{l.mock.swapDay}</p>
                    <p className="font-bold">{l.mock.dateValue}</p>
                  </div>
                </div>
              </div>
            </div>
            <Tag
              text={l.mock.tag}
              color="#34d34a"
              className="absolute -bottom-10 -left-10 w-40 -rotate-12 sm:-left-16 sm:w-48"
            />
          </div>
        </div>
      </section>

      {/* faq */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <h2 className="display text-6xl sm:text-7xl">{l.faqTitle}</h2>
        <dl className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2">
          {l.faqs.map((f) => (
            <div key={f.q} className="border-t-2 border-ink pt-5">
              <dt className="display text-3xl">{f.q}</dt>
              <dd className="mt-3 max-w-md text-sm leading-relaxed">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* last call */}
      <section className="relative overflow-hidden bg-tomato">
        <GiftSticker
          color="#fff200"
          accent="#39c6ff"
          className="pointer-events-none absolute -bottom-6 right-4 w-32 rotate-12 sm:right-[12%] sm:w-44"
        />
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="display max-w-3xl text-6xl text-paper sm:text-8xl [-webkit-text-stroke:2px_#0d0d0d]">
            {l.lastCall}
          </h2>
          <Link href="/draw/new" className="pill mt-10">
            {t.nav.start}
          </Link>
        </div>
      </section>
    </>
  );
}
