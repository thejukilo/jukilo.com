import type { Metadata } from "next";
import { metaDict, pageDict } from "@/lib/lang-server";
import { SignInForm } from "../account/forms";

export const instant = false;
export async function generateMetadata(props: PageProps<"/[lang]/draw/login">): Promise<Metadata> {
  return { title: (await metaDict(props.params)).login.title };
}

export default async function LoginPage(props: PageProps<"/[lang]/draw/login">) {
  const sp = await props.searchParams;
  const t = (await pageDict(props.params)).login;
  const next = typeof sp.next === "string" ? sp.next : "/draw/mine";
  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <p className="chip bg-pool">{t.chip}</p>
      <h1 className="display mt-5 text-6xl sm:text-7xl">{t.heading}</h1>
      <p className="mt-4 text-sm leading-relaxed">
        {t.body}
      </p>
      {sp.error === "link" && (
        <p className="mt-6 rounded-2xl border-2 border-ink bg-zap p-4 text-sm font-bold">
          {t.linkExpired}
        </p>
      )}
      <SignInForm next={next} />
    </div>
  );
}
