import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The wish list link: a read-only page with everyone's wishes and nothing
 * about who drew whom (e.g. for a grandma who buys for all the grandchildren).
 *
 * The token is the draw id plus a signature made with the server's secret, so
 * it needs no database column and can't be guessed or changed to another draw.
 */
function sign(drawId: Buffer): Buffer {
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("No server secret for wish list links.");
  return createHmac("sha256", secret).update("wishlist:").update(drawId).digest().subarray(0, 17);
}

function uuidBytes(id: string): Buffer | null {
  const hex = id.replace(/-/g, "");
  return /^[0-9a-f]{32}$/i.test(hex) ? Buffer.from(hex, "hex") : null;
}

export function wishListToken(drawId: string): string {
  const id = uuidBytes(drawId);
  if (!id) throw new Error("Bad draw id");
  return Buffer.concat([id, sign(id)]).toString("base64url");
}

/** The draw id in a wish list token, or null if the token isn't genuine. */
export function drawIdFromWishListToken(token: string): string | null {
  if (!/^[A-Za-z0-9_-]{44}$/.test(token)) return null;
  const raw = Buffer.from(token, "base64url");
  if (raw.length !== 33) return null;
  const id = raw.subarray(0, 16);
  const sig = raw.subarray(16);
  if (!timingSafeEqual(sig, sign(id))) return null;
  const hex = id.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
