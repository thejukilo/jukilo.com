import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGroup } from "@/lib/group";
import { metaDict, pageDict } from "@/lib/lang-server";
import { openWithPin, pickName } from "../actions";
import { GroupPicker } from "./picker";

// Always rendered per request: who picked what changes all the time.
export const instant = false;

export async function generateMetadata(props: PageProps<"/[lang]/draw/g/[token]">): Promise<Metadata> {
  const t = await metaDict(props.params);
  return { title: t.group.title, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function GroupPage(props: PageProps<"/[lang]/draw/g/[token]">) {
  const { token } = await props.params;
  const t = await pageDict(props.params);
  const data = await getGroup(token);
  if (!data) notFound();

  return (
    <div className="bg-zap">
      <div className="mx-auto max-w-md px-4 pb-20 pt-12 text-center">
        <p className="chip bg-paper">{data.draw.title}</p>
        <h1 className="display mt-6 text-6xl">{t.group.heading}</h1>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed">{t.group.body}</p>
        <GroupPicker
          people={data.people}
          onThisPhone={data.onThisPhone}
          pick={pickName.bind(null, token)}
          open={openWithPin.bind(null, token)}
        />
      </div>
    </div>
  );
}
