import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type LinkPreview = { title?: string; image?: string; price?: string; finalUrl?: string };

/** Titles of shop error, bot-check and "busy" pages, which must never become a wish name. */
const BLOCK_TITLE =
  /server busy|robot check|captcha|access denied|attention required|just a moment|are you a (human|robot)|unusual traffic|page not found|not found|forbidden|service unavailable|too many requests|toegang geweigerd|^\s*(error|oops)\b|\b(403|404|429|500|502|503)\b/i;

export function isBlockedTitle(title: string | undefined): boolean {
  return !!title && BLOCK_TITLE.test(title);
}

/** Blocks requests to private, loopback and link-local addresses (SSRF guard). */
function isPrivate(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivate(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function meta(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const re = new RegExp(
      `<meta[^>]+(?:property|name|itemprop)=["']${key}["'][^>]*content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${key}["']`,
      "i",
    );
    const m = html.match(re);
    if (m) return decode(m[1] ?? m[2]);
  }
}

/** Finds a price in schema.org Product JSON-LD, which most shops include. */
function jsonLdPrice(html: string): string | undefined {
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const stack: unknown[] = [JSON.parse(m[1])];
      while (stack.length) {
        const node = stack.pop();
        if (!node || typeof node !== "object") continue;
        const o = node as Record<string, unknown>;
        if (o.price != null && (typeof o.price === "number" || typeof o.price === "string")) {
          return formatPrice(String(o.price), typeof o.priceCurrency === "string" ? o.priceCurrency : undefined);
        }
        stack.push(...Object.values(o));
      }
    } catch {
      // Ignore broken JSON-LD.
    }
  }
}

export function formatPrice(amount: string, currency?: string): string | undefined {
  const n = Number(amount.replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const symbol = currency === "EUR" ? "€" : currency === "CHF" ? "CHF " : currency === "USD" ? "$" : currency === "GBP" ? "£" : currency ? `${currency} ` : "€";
  return `${symbol}${n.toFixed(2).replace(".", ",")}`;
}

export async function fetchPreview(rawUrl: string): Promise<LinkPreview> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return {};
  }
  if (!/^https?:$/.test(url.protocol)) return {};

  try {
    // Follow up to 3 redirects by hand so every hop is checked.
    // One deadline for all hops, so a slow shop can't hold up saving the wish.
    const signal = AbortSignal.timeout(6000);
    let res: Response | undefined;
    for (let hop = 0; hop < 4; hop++) {
      const { address } = await lookup(url.hostname);
      if (isPrivate(address)) return {};
      res = await fetch(url, {
        redirect: "manual",
        signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; jukilo-draw/1.0; link preview)",
          "accept-language": "nl-BE,nl;q=0.9,en;q=0.8",
          accept: "text/html",
        },
      });
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc) {
        url = new URL(loc, url);
        continue;
      }
      break;
    }
    // Even when the shop blocks the page, the address we were sent to
    // (for example amzn.eu short link -> full amazon URL) can name the product.
    const finalUrl = url.toString();
    if (res?.status !== 200 || !res.headers.get("content-type")?.includes("text/html")) return { finalUrl };
    const preview = parsePreview((await res.text()).slice(0, 1_500_000), url);
    // A bot-check or error page: its title and picture are not the product's.
    if (isBlockedTitle(preview.title)) return { finalUrl };
    return { ...preview, finalUrl };
  } catch {
    return {};
  }
}

/**
 * A readable name from a product URL's slug, for when the shop doesn't let us
 * read the page: ".../p/lego-architecture-notre-dame-21061/9300000173010318/"
 * gives "lego architecture notre dame 21061".
 */
export function titleFromUrl(rawUrl: string): string | undefined {
  try {
    const parts = new URL(rawUrl).pathname.split("/").map((p) => decodeURIComponent(p));
    const slug = parts
      .filter((p) => /[a-z]/i.test(p) && p.includes("-") && !/\.(html?|php|aspx?)$/i.test(p))
      .sort((a, b) => b.length - a.length)[0];
    if (!slug || slug.length < 6) return undefined;
    return slug.replace(/[-_]+/g, " ").trim().slice(0, 200);
  } catch {
    return undefined;
  }
}

/** Pulls title, image and price out of a product page's HTML. */
export function parsePreview(html: string, url: URL): LinkPreview {
  {
    const image = meta(html, ["og:image", "og:image:url", "twitter:image"]);
    const amount = meta(html, ["product:price:amount", "og:price:amount", "price"]);
    const currency = meta(html, ["product:price:currency", "og:price:currency", "priceCurrency"]);
    const title =
      meta(html, ["og:title", "twitter:title"]) ?? decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "");

    return {
      title: title?.slice(0, 300) || undefined,
      image: image ? new URL(image, url).toString().slice(0, 2000) : undefined,
      price: (amount ? formatPrice(amount, currency) : undefined) ?? jsonLdPrice(html),
    };
  }
}
