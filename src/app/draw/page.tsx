import Link from "next/link";
import { Badge, GiftSticker, Snowflake, Squiggle, Tag } from "./stickers";

const occasions = [
  { label: "secret santa", bg: "bg-bubblegum" },
  { label: "wichteln", bg: "bg-lime" },
  { label: "office swap", bg: "bg-pool" },
  { label: "family christmas", bg: "bg-grape text-paper" },
];

const perks = [
  "no app to install",
  "couples won't draw each other",
  "works in whatsapp",
  "free",
  "re-draw anytime",
  "nobody sees the full list",
];

const steps = [
  {
    n: "1",
    title: "type the names",
    body: "one per line. ten seconds for a family, a minute for the office.",
    bg: "bg-bubblegum",
    tilt: "-rotate-1",
  },
  {
    n: "2",
    title: "say who can't match",
    body: "two people live together? put their names on one line. it works both ways.",
    bg: "bg-lime",
    tilt: "rotate-1",
  },
  {
    n: "3",
    title: "send the links",
    body: "drop each link in a chat. they tap, they unwrap, they keep quiet.",
    bg: "bg-pool",
    tilt: "-rotate-[0.5deg]",
  },
];

const faqs = [
  {
    q: "can the organiser peek?",
    a: "no. the names are drawn on the server. your organiser page shows who has opened their link, never who they got.",
  },
  {
    q: "someone lost their link",
    a: "your organiser page keeps every link. copy it and send it again.",
  },
  {
    q: "what if it can't work out?",
    a: "if the exclusions make a fair draw impossible, you'll get told straight away, before anyone sees anything.",
  },
  {
    q: "does it cost anything?",
    a: "nope. no ads. only the organiser makes an account, so they can edit the draw later.",
  },
];

function Separator() {
  return (
    <svg viewBox="0 0 20 20" className="mx-6 inline-block h-4 w-4 shrink-0 text-zap" aria-hidden="true">
      <path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill="currentColor" />
    </svg>
  );
}

export default function DrawHome() {
  return (
    <>
      {/* hero */}
      <section className="relative overflow-hidden bg-zap">
        <GiftSticker
          className="wobble pointer-events-none absolute -left-6 bottom-4 w-24 sm:bottom-auto sm:left-6 sm:top-10 sm:w-40"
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
          lines={["free", "forever"]}
          color="#ff8ad8"
          className="pointer-events-none absolute bottom-24 right-[18%] hidden w-28 rotate-12 lg:block"
        />

        <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-24 text-center sm:pb-28 sm:pt-28">
          <ul className="flex flex-wrap justify-center gap-2" aria-label="good for">
            {occasions.map((o) => (
              <li key={o.label} className={`chip ${o.bg}`}>
                {o.label}
              </li>
            ))}
          </ul>
          <h1 className="display mt-8 text-[clamp(4rem,15vw,10rem)]">
            {["who's", "got"].map((w, i) => (
              <span key={w} className="rise mr-[0.2em]" style={{ animationDelay: `${i * 90}ms` }}>
                {w}
              </span>
            ))}
            <br />
            <span className="rise" style={{ animationDelay: "200ms" }}>
              who?
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base sm:text-lg">
            draw names in a minute. everyone gets a private link that shows only their person.
            nobody sees the full list. not you, not us.
          </p>
          <div className="mt-10 flex flex-col items-center gap-3">
            <Link href="/draw/new" className="pill text-xl">
              start a draw
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path d="M4 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <p className="text-xs">guests need nothing. no app, no account.</p>
          </div>
        </div>
      </section>

      {/* marquee */}
      <div className="overflow-hidden border-y-2 border-ink bg-ink py-3 text-paper" aria-hidden="true">
        <div className="marquee flex w-max whitespace-nowrap text-sm font-bold">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center">
              {perks.map((p) => (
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
          <h2 className="display text-6xl sm:text-7xl">three steps,
            <br />
            zero drama</h2>
          <Squiggle className="hidden h-6 w-48 sm:block" />
        </div>
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className={`${s.bg} ${s.tilt} rounded-[2rem] p-7 transition-transform hover:rotate-0`}>
              <span className="display block text-[7rem] leading-none">{s.n}</span>
              <h3 className="display mt-4 text-3xl">{s.title}</h3>
              <p className="mt-3 text-sm leading-relaxed">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* what a person sees */}
      <section className="relative overflow-hidden bg-grape text-paper">
        <Snowflake color="#fff200" className="pointer-events-none absolute left-[8%] top-10 w-14 rotate-6" />
        <Snowflake color="#34d34a" className="pointer-events-none absolute bottom-12 right-[6%] w-20 -rotate-12" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 md:grid-cols-2 md:py-28">
          <div>
            <h2 className="display text-6xl sm:text-7xl">
              one link,
              <br />
              one name
            </h2>
            <p className="mt-6 max-w-md leading-relaxed">
              this is everything someone sees when they open their link. no list, no other names, nothing
              to screenshot and spoil.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="rotate-2 rounded-[2.5rem] border-[3px] border-ink bg-paper p-3 text-ink">
              <div className="rounded-[2rem] bg-zap px-6 pb-10 pt-8 text-center">
                <p className="text-xs">christmas at the lake</p>
                <p className="display mt-2 text-5xl">hi you!</p>
                <p className="mt-6 text-sm">you&apos;re buying a gift for</p>
                <p className="mt-3 flex justify-center" aria-label="hidden name">
                  <span className="block h-14 w-48 -rotate-2 rounded-2xl bg-hotpink" />
                </p>
                <div className="mt-8 flex justify-center gap-6 text-xs">
                  <div>
                    <p className="opacity-60">budget</p>
                    <p className="font-bold">chf 30</p>
                  </div>
                  <div>
                    <p className="opacity-60">swap day</p>
                    <p className="font-bold">24 dec</p>
                  </div>
                </div>
              </div>
            </div>
            <Tag
              text="to: ???"
              color="#34d34a"
              className="absolute -bottom-10 -left-10 w-40 -rotate-12 sm:-left-16 sm:w-48"
            />
          </div>
        </div>
      </section>

      {/* faq */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <h2 className="display text-6xl sm:text-7xl">fair questions</h2>
        <dl className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2">
          {faqs.map((f) => (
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
            the group chat is waiting
          </h2>
          <Link href="/draw/new" className="pill mt-10">
            start a draw
          </Link>
        </div>
      </section>
    </>
  );
}
