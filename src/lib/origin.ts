import "server-only";
import { headers } from "next/headers";

/** Where the name draw lives publicly. PUBLIC_SITE_URL overrides it. */
export const DRAW_ORIGIN = (process.env.PUBLIC_SITE_URL ?? "https://draw.jukilo.com").replace(/\/$/, "");

/**
 * The public address for links we hand out (reveal links, email links):
 * always draw.jukilo.com, except when running locally.
 */
export async function publicOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return `http://${host}`;
  return DRAW_ORIGIN;
}
