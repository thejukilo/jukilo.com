import type { Metadata } from "next";
import { metaDict, pageDict } from "@/lib/lang-server";
import { ResetForm } from "../account/forms";

export async function generateMetadata(props: PageProps<"/[lang]/draw/reset">): Promise<Metadata> {
  return { title: (await metaDict(props.params)).reset.title };
}

export default async function ResetPage(props: PageProps<"/[lang]/draw/reset">) {
  const t = (await pageDict(props.params)).reset;
  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <h1 className="display text-6xl sm:text-7xl">{t.heading}</h1>
      <p className="mt-4 text-sm">{t.body}</p>
      <ResetForm />
    </div>
  );
}
