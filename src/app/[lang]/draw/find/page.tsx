import type { Metadata } from "next";
import Link from "next/link";
import { metaDict, pageDict } from "@/lib/lang-server";
import { FindForm } from "../account/forms";

export async function generateMetadata(props: PageProps<"/[lang]/draw/find">): Promise<Metadata> {
  return { title: (await metaDict(props.params)).find.title };
}

export default async function FindPage(props: PageProps<"/[lang]/draw/find">) {
  const t = (await pageDict(props.params)).find;
  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <p className="chip bg-pool">{t.chip}</p>
      <h1 className="display mt-5 text-6xl sm:text-7xl">{t.heading}</h1>
      <p className="mt-4 text-sm leading-relaxed">{t.body}</p>
      <FindForm />
      <p className="mt-10 text-sm leading-relaxed">
        {t.orEmail}{" "}
        <Link href="/draw/login" className="font-bold underline decoration-hotpink decoration-2 underline-offset-4">
          {t.orEmailLink}
        </Link>
      </p>
    </div>
  );
}
