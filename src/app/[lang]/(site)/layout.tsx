import Link from "next/link";
import { pageDict } from "@/lib/lang-server";
import { LangSwitch } from "../lang";

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const t = await pageDict(params);
  return (
    <div className="flex min-h-full flex-1 flex-col font-sans">
      <header className="border-b border-border">
        <nav className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Jukilo<span className="text-brand">.com</span>
          </Link>
          <div className="flex items-center gap-3 whitespace-nowrap text-sm text-muted sm:gap-5">
            <Link href="/draw" className="hover:text-foreground">
              {t.site.nameDraw}
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              {t.site.privacy}
            </Link>
            <LangSwitch className="text-foreground" />
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-4xl flex-wrap justify-between gap-2 px-4 py-6 text-sm text-muted">
          <span>© Jukilo.com</span>
          <a href="mailto:support@jukilo.com" className="hover:text-foreground">
            support@jukilo.com
          </a>
        </div>
      </footer>
    </div>
  );
}
