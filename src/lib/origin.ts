import "server-only";
import { headers } from "next/headers";

/**
 * The public address for links we hand out (reveal links, email links).
 * Vercel's per-deployment *.vercel.app addresses sit behind a Vercel login,
 * so those are swapped for the production address. Custom domains such as
 * draw.jukilo.com are kept as they are. PUBLIC_SITE_URL overrides everything.
 */
export async function publicOrigin(): Promise<string> {
  const fixed = process.env.PUBLIC_SITE_URL;
  if (fixed) return fixed.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (production && host.endsWith(".vercel.app") && host !== production) return `https://${production}`;
  return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
}
