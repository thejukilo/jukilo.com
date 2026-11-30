import { bolConfigured, bolLastProblem, bolSearch } from "@/lib/bol";

/** Is bol.com product search working? Shows counts and bol's error text only, never credentials. */
export async function GET() {
  const configured = bolConfigured();
  const hits = configured ? await bolSearch("lego", true) : [];
  return Response.json(
    {
      configured,
      partnerSiteId: Boolean(process.env.BOL_SITE_ID) || "built-in",
      results: hits.length,
      sample: hits[0] ? { title: hits[0].title, url: hits[0].url, price: hits[0].price, image: Boolean(hits[0].image) } : null,
      problem: hits.length ? null : bolLastProblem(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
