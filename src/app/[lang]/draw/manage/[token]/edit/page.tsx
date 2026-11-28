import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDrawForAdmin, getExclusionPairs } from "@/lib/draws";
import { metaDict, pageDict } from "@/lib/lang-server";
import { updateDraw } from "../../../actions";
import { DrawForm } from "../../../new/form";

export const instant = false;
export async function generateMetadata(props: PageProps<"/[lang]/draw/manage/[token]/edit">): Promise<Metadata> {
  const t = await metaDict(props.params);
  return { title: t.edit.title, robots: { index: false, follow: false } };
}

export default async function EditDrawPage(props: PageProps<"/[lang]/draw/manage/[token]/edit">) {
  const { token } = await props.params;
  const t = (await pageDict(props.params)).edit;
  const data = await getDrawForAdmin(token);
  if (!data) notFound();
  const { draw, participants } = data;
  const pairs = await getExclusionPairs(draw.id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
      <p className="chip bg-bubblegum">{t.chip}</p>
      <h1 className="display mt-5 text-6xl sm:text-7xl">{t.heading}</h1>
      <p className="mt-4 text-sm leading-relaxed">
        {t.body}
      </p>
      <DrawForm
        action={updateDraw.bind(null, token)}
        submitLabel={t.save}
        initial={{
          title: draw.title,
          budget: draw.budget ?? "",
          event_date: draw.event_date ?? "",
          message: draw.message ?? "",
          names: participants.map((p) => p.name).join("\n"),
          exclusions: pairs.map(([a, b]) => `${a} & ${b}`).join("\n"),
        }}
      />
    </div>
  );
}
