import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getDict, isLang, type Lang } from "./i18n";

/** The language the proxy picked for this request, for server actions. */
export async function requestLang(): Promise<Lang> {
  const value = (await headers()).get("x-lang");
  return isLang(value) ? value : "en";
}

export async function requestDict() {
  return getDict(await requestLang());
}

/** Reads the [lang] route segment and returns its dictionary. */
export async function pageDict(params: Promise<{ lang: string }>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return getDict(lang);
}

/** Like pageDict, for generateMetadata (falls back to English instead of a 404). */
export async function metaDict(params: Promise<{ lang: string }>) {
  const { lang } = await params;
  return getDict(isLang(lang) ? lang : "en");
}
