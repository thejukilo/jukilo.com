import type { Metadata } from "next";
import { metaDict, pageDict } from "@/lib/lang-server";
import { ForgotForm } from "../account/forms";

export async function generateMetadata(props: PageProps<"/[lang]/draw/forgot">): Promise<Metadata> {
  return { title: (await metaDict(props.params)).forgot.title };
}

export default async function ForgotPage(props: PageProps<"/[lang]/draw/forgot">) {
  const t = (await pageDict(props.params)).forgot;
  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <h1 className="display text-6xl sm:text-7xl">{t.heading}</h1>
      <p className="mt-4 text-sm">{t.body}</p>
      <ForgotForm />
    </div>
  );
}
