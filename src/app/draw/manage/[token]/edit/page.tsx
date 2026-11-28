import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDrawForAdmin, getExclusionPairs } from "@/lib/draws";
import { updateDraw } from "../../../actions";
import { DrawForm } from "../../../new/form";

export const instant = false;
export const metadata: Metadata = { title: "edit draw", robots: { index: false, follow: false } };

export default async function EditDrawPage(props: PageProps<"/draw/manage/[token]/edit">) {
  const { token } = await props.params;
  const data = await getDrawForAdmin(token);
  if (!data) notFound();
  const { draw, participants } = data;
  const pairs = await getExclusionPairs(draw.id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
      <p className="chip bg-bubblegum">edit</p>
      <h1 className="display mt-5 text-6xl sm:text-7xl">tweak it</h1>
      <p className="mt-4 text-sm leading-relaxed">
        changing the title, budget, date or note keeps everyone&apos;s person. adding or removing
        people, or changing who can&apos;t match, draws the names again. people who stay keep their
        link.
      </p>
      <DrawForm
        action={updateDraw.bind(null, token)}
        submitLabel="save changes"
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
