import { bolConfigured, bolLastProblem, bolSearch, bolTokenClaims } from "@/lib/bol";

/** Is bol.com product search working? Shows counts and bol's error text only, never credentials. */
export async function GET() {
  const configured = bolConfigured();
  const hits = configured ? await bolSearch("lego", true) : [];
  return Response.json(
    {
      configured,
      // Enough to spot a mix-up of id and secret, without showing either.
      clientIdLooksLikeUuid: /^[0-9a-f-]{36}$/i.test((process.env.BOL_CLIENT_ID ?? "").trim()),
      clientIdHasExtraChars: (process.env.BOL_CLIENT_ID ?? "") !== (process.env.BOL_CLIENT_ID ?? "").trim(),
      secretHasExtraChars: (process.env.BOL_CLIENT_SECRET ?? "") !== (process.env.BOL_CLIENT_SECRET ?? "").trim(),
      partnerSiteId: Boolean(process.env.BOL_SITE_ID) || "built-in",
      results: hits.length,
      sample: hits[0] ? { title: hits[0].title, url: hits[0].url, price: hits[0].price, image: Boolean(hits[0].image) } : null,
      problem: hits.length ? null : bolLastProblem(),
      access: bolTokenClaims(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
