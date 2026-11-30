/**
 * Turns a bol.com link into a bol Partner Programme link, so a purchase
 * through it is credited to Jukilo. Other links come back unchanged.
 */
// Jukilo's website id in the bol partner dashboard (not a secret). BOL_SITE_ID overrides it.
const JUKILO_SITE_ID = "1565237";

export function bolPartnerLink(rawUrl: string, siteId = process.env.BOL_SITE_ID ?? JUKILO_SITE_ID): string {
  if (!siteId || !/^\d+$/.test(siteId)) return rawUrl;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || !/(^|\.)bol\.com$/.test(url.hostname)) return rawUrl;
    const q = new URLSearchParams({ p: "2", t: "url", s: siteId, f: "TXL", url: url.toString(), name: "verlanglijstje" });
    return `https://partner.bol.com/click/click?${q}`;
  } catch {
    return rawUrl;
  }
}
