import type { Metadata, Viewport } from "next";
import { metaDict } from "@/lib/lang-server";
import { Captions } from "./captions";

export async function generateMetadata(props: PageProps<"/[lang]/readme">): Promise<Metadata> {
  const t = await metaDict(props.params);
  return { title: t.readme.title, description: t.readme.description };
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

/** Live captions in Dutch for people who are hard of hearing: speech in, huge black text out. */
export default function ReadmePage() {
  return <Captions />;
}
