import type { Metadata } from "next";
import Link from "next/link";
import { getDict, isLang, type Dict } from "@/lib/i18n";
import { pageDict } from "@/lib/lang-server";
import { LangSwitch } from "../lang";

export async function generateMetadata(props: LayoutProps<"/[lang]/draw">): Promise<Metadata> {
  const { lang } = await props.params;
  const t = getDict(isLang(lang) ? lang : "en");
  return { title: { default: t.meta.drawTitle, template: "%s · jukilo draw" }, description: t.meta.drawDesc };
}

function Wordmark({ t }: { t: Dict }) {
  return (
    <Link href="/draw" className="group flex items-baseline gap-1.5" aria-label={t.nav.home}>
      <span className="display text-3xl transition-transform group-hover:-rotate-3">draw</span>
      <span className="hidden text-xs sm:inline">{t.nav.by}</span>
    </Link>
  );
}

export default async function DrawLayout({ children, params }: LayoutProps<"/[lang]/draw">) {
  const t = await pageDict(params);
  return (
    <div className="draw-shell flex min-h-full flex-1 flex-col">
      <header className="relative z-20 border-b-2 border-ink bg-paper">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Wordmark t={t} />
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link href="/draw/mine" className="whitespace-nowrap px-2 py-2 text-xs font-bold underline-offset-4 hover:underline sm:text-sm">
              {t.nav.myDraws}
            </Link>
            <span className="hidden sm:block">
              <Link href="/draw/new" className="pill-ghost whitespace-nowrap px-4 text-sm">
                {t.nav.start}
              </Link>
            </span>
            <LangSwitch />
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 py-10 sm:px-6">
          <div>
            <p className="display text-5xl text-zap">draw</p>
            <p className="mt-2 text-sm text-paper/70">
              {t.nav.footerBy}{" "}
              <a href="https://www.jukilo.com" className="underline decoration-hotpink decoration-2 underline-offset-4 hover:text-zap">
                jukilo.com
              </a>
            </p>
          </div>
          <div className="flex gap-5 text-sm">
            <Link href="/privacy" className="hover:text-zap">
              {t.nav.privacy}
            </Link>
            <a href="mailto:support@jukilo.com" className="hover:text-zap">
              support@jukilo.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
