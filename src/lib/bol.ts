import "server-only";
import { formatPrice, type LinkPreview } from "./preview";

/**
 * bol.com Marketing Catalog API (bol Partner Programme). bol.com doesn't let
 * servers read its product pages, so this is how bol links get a photo and
 * price. Switched on by BOL_CLIENT_ID and BOL_CLIENT_SECRET.
 */
const API = "https://api.bol.com/marketing/catalog/v1";

export function bolConfigured(): boolean {
  return Boolean(process.env.BOL_CLIENT_ID && process.env.BOL_CLIENT_SECRET);
}

let cached: { token: string; expires: number } | null = null;

async function token(signal: AbortSignal): Promise<string | null> {
  if (cached && cached.expires > Date.now() + 30_000) return cached.token;
  const basic = Buffer.from(`${process.env.BOL_CLIENT_ID}:${process.env.BOL_CLIENT_SECRET}`).toString("base64");
  const res = await fetch("https://login.bol.com/token?grant_type=client_credentials", {
    method: "POST",
    headers: { authorization: `Basic ${basic}`, accept: "application/json", "content-length": "0" },
    signal,
  });
  if (!res.ok) {
    console.error("bol token failed", res.status);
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

export async function bolPreview(rawUrl: string): Promise<LinkPreview | null> {
  if (!bolConfigured()) return null;
  const id = bolProductId(rawUrl);
  if (!id) return null;
  const signal = AbortSignal.timeout(6000);
  try {
    const bearer = await token(signal);
    if (!bearer) return null;
    const headers = { authorization: `Bearer ${bearer}`, accept: "application/json", "accept-language": "nl" };
    const ask = (path: string) => fetch(`${API}${path}`, { headers, signal });

    const eanRes = await ask(`/products/${id}/to-ean`);
    if (!eanRes.ok) return null;
    const { ean } = (await eanRes.json()) as { ean?: string };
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
