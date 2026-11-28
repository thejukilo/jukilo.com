import type { Metadata } from "next";
import { SignInForm } from "../account/forms";

export const instant = false;
export const metadata: Metadata = { title: "sign in" };

export default async function LoginPage(props: PageProps<"/draw/login">) {
  const sp = await props.searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/draw/mine";
  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <p className="chip bg-pool">organisers</p>
      <h1 className="display mt-5 text-6xl sm:text-7xl">hey, you&apos;re back</h1>
      <p className="mt-4 text-sm leading-relaxed">
        one email and password keeps all your draws together, so you can edit them later.
        the people in your draw never need an account.
      </p>
      {sp.error === "link" && (
        <p className="mt-6 rounded-2xl border-2 border-ink bg-zap p-4 text-sm font-bold">
          that link has expired or was already used. sign in, or ask for a new one.
        </p>
      )}
      <SignInForm next={next} />
    </div>
  );
}
