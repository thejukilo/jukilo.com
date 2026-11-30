import "server-only";
import { formatPrice, type LinkPreview } from "./preview";

/**
 * bol.com Marketing Catalog API (bol Partner Programme). bol.com doesn't let
 * servers read its product pages, so this is how bol links get a photo and
 * price. Switched on by BOL_CLIENT_ID and BOL_CLIENT_SECRET.
 */
const API = "https://api.bol.com/marketing/catalog/v1";

/** Pasted values often bring spaces, a newline or quotes along. */
const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']|["']$/g, "");

export function bolConfigured(): boolean {
  return Boolean(clean(process.env.BOL_CLIENT_ID) && clean(process.env.BOL_CLIENT_SECRET));
}

let cached: { token: string; expires: number } | null = null;
/** The last thing that went wrong talking to bol, for /draw/bol-status. Never holds credentials. */
let lastProblem: string | null = null;
export const bolLastProblem = () => lastProblem;

/** What bol's token says this client may do (scopes, roles), without the token itself. */
export function bolTokenClaims(): Record<string, unknown> | null {
  if (!cached) return null;
  try {
    const claims = JSON.parse(Buffer.from(cached.token.split(".")[1], "base64url").toString()) as Record<string, unknown>;
    const keep = ["scope", "scopes", "roles", "authorities", "aud", "client_id", "exp"];
    return Object.fromEntries(Object.entries(claims).filter(([k]) => keep.includes(k)).map(([k, v]) => [k, k === "client_id" ? "…" : v]));
  } catch {
    return { unreadable: true };
  }
}

async function token(signal: AbortSignal): Promise<string | null> {
  if (cached && cached.expires > Date.now() + 30_000) return cached.token;
  const basic = Buffer.from(`${clean(process.env.BOL_CLIENT_ID)}:${clean(process.env.BOL_CLIENT_SECRET)}`).toString("base64");
  // No hand-set content-length: fetch forbids it. An empty body sends "0" itself.
  const res = await fetch("https://login.bol.com/token?grant_type=client_credentials", {
    method: "POST",
    headers: { authorization: `Basic ${basic}`, accept: "application/json" },
    body: "",
    signal,
  });
  if (!res.ok) {
    lastProblem = `token ${res.status} ${(await res.text()).slice(0, 200)}`;
    console.error("bol token failed", lastProblem);
    return null;
  }
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  // bol warns against fetching a token per call, so keep it until it expires.
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in ?? 299) * 1000 };
  return cached.token;
}

/** The product id in bol links: /p/<slug>/<id>/ (also share links with ?referrer=…). */
export function bolProductId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (!/(^|\.)bol\.com$/.test(url.hostname)) return null;
    return url.pathname.match(/\/p\/[^/]+\/(\d{8,})/)?.[1] ?? null;
  } catch {
    return null;
  }
}

type BolProduct = {
  title?: string;
  image?: { url?: string };
  offer?: { price?: number | string };
};

/**
 * Photo, title and price for a bol link. Pass the EAN when it's already known
 * (a product picked from search) to save a lookup.
 */
export async function bolPreview(rawUrl: string, knownEan?: string): Promise<LinkPreview | null> {
  if (!bolConfigured()) return null;
  const id = bolProductId(rawUrl);
  if (!id && !knownEan) return null;
  const signal = AbortSignal.timeout(6000);
  try {
    const bearer = await token(signal);
    if (!bearer) return null;
    const headers = { authorization: `Bearer ${bearer}`, accept: "application/json", "accept-language": "nl" };
    const ask = (path: string) => fetch(`${API}${path}`, { headers, signal });

    let ean = knownEan && /^\d{13}$/.test(knownEan) ? knownEan : undefined;
    if (!ean && id) {
      const eanRes = await ask(`/products/${id}/to-ean`);
      if (!eanRes.ok) return null;
      ean = ((await eanRes.json()) as { ean?: string }).ean;
    }
    if (!ean) return null;

    // Belgian links first, then the Dutch shop: a product can exist in only one.
    const countries = new URL(rawUrl).pathname.startsWith("/be/") ? ["BE", "NL"] : ["NL", "BE"];
    for (const country of countries) {
      const res = await ask(`/products/${ean}?country-code=${country}&include-image=true&include-offer=true`);
      if (!res.ok) continue;
      const p = (await res.json()) as BolProduct;
      const price = p.offer?.price != null ? formatPrice(String(p.offer.price), "EUR") : undefined;
      return {
        title: p.title?.slice(0, 300),
        image: p.image?.url?.slice(0, 2000),
        price,
      };
    }
    return null;
  } catch (err) {
    console.error("bol preview failed", err);
    return null;
  }
}

export type BolHit = { ean: string; title: string; url: string; image?: string; price?: string };

type SearchResponse = {
  results?: { ean?: string; title?: string; url?: string; image?: { url?: string }; offer?: { price?: number } }[];
};

// Family-sized traffic, but people type the same things ("lego", "parfum"):
// keep recent searches for a while instead of asking bol again.
const searches = new Map<string, { at: number; hits: BolHit[] }>();
const SEARCH_TTL = 30 * 60_000;

/** Products on bol.com (Belgian shop) for a search term. Empty when off or on any problem. */
export async function bolSearch(rawTerm: string, fresh = false): Promise<BolHit[]> {
  if (!bolConfigured()) return [];
  const term = rawTerm.trim().replace(/\s+/g, " ").slice(0, 80).toLowerCase();
  if (term.length < 3) return [];
  const hit = searches.get(term);
  if (!fresh && hit && hit.at > Date.now() - SEARCH_TTL) return hit.hits;

  const signal = AbortSignal.timeout(5000);
  try {
    const bearer = await token(signal);
    if (!bearer) return [];
    const q = new URLSearchParams({
      "search-term": term,
      "country-code": "BE",
      "page-size": "8",
      "include-image": "true",
      "include-offer": "true",
    });
    const res = await fetch(`${API}/products/search?${q}`, {
      headers: { authorization: `Bearer ${bearer}`, accept: "application/json", "accept-language": "nl-BE" },
      signal,
    });
    if (!res.ok) {
      lastProblem = `search ${res.status} ${(await res.text()).slice(0, 200)}`;
      console.error("bol search failed", lastProblem);
      return [];
    }
    const data = (await res.json()) as SearchResponse;
    const hits: BolHit[] = [];
    for (const r of data.results ?? []) {
      if (!r.ean || !r.title || !r.url || !/^https:\/\/([a-z0-9-]+\.)*bol\.com\//.test(r.url)) continue;
      hits.push({
        ean: r.ean,
        title: r.title.slice(0, 200),
        url: r.url.slice(0, 2000),
        image: r.image?.url?.slice(0, 2000),
        price: r.offer?.price != null ? formatPrice(String(r.offer.price), "EUR") : undefined,
      });
    }
    if (searches.size > 300) searches.clear();
    searches.set(term, { at: Date.now(), hits });
    return hits;
  } catch (err) {
    lastProblem = `search threw ${String(err).slice(0, 200)}`;
    console.error("bol search failed", err);
    return [];
  }
}
