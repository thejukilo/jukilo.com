import type { Metadata } from "next";
import { Geist, Geist_Mono, Nunito, Space_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { getDict, isLang, LANGS } from "@/lib/i18n";
import { LangProvider } from "./lang";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Name draw: a heavy rounded display face and a typewriter-ish mono.
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["800", "900"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata(props: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await props.params;
  return {
    metadataBase: new URL("https://www.jukilo.com"),
    title: { default: "Jukilo.com", template: "%s | Jukilo.com" },
    description: getDict(isLang(lang) ? lang : "en").meta.site,
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html
      lang={lang === "nl" ? "nl-BE" : "en"}
      className={`${geistSans.variable} ${geistMono.variable} ${nunito.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
