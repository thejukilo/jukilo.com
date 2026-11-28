import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.jukilo.com"),
  title: { default: "Jukilo.com", template: "%s | Jukilo.com" },
  description: "Jukilo: PPL Exam Prep and a free name draw for Secret Santa.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-border">
          <nav className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
            <Link href="/" className="text-lg font-semibold tracking-tight">
              Jukilo<span className="text-brand">.com</span>
            </Link>
            <div className="flex gap-5 text-sm text-muted">
              <Link href="/draw" className="hover:text-foreground">
                Name draw
              </Link>
              <Link href="/privacy" className="hover:text-foreground">
                Privacy
              </Link>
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
      </body>
    </html>
  );
}
