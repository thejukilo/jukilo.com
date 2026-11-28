import { randomBytes } from "node:crypto";

/** Long, unguessable, URL-safe token for secret links. */
export function newToken(): string {
  return randomBytes(24).toString("base64url");
}

export function isTokenShape(value: string): boolean {
  return /^[A-Za-z0-9_-]{32}$/.test(value);
}

// No 0/O, 1/I/L, so a code read aloud or typed on a phone can't be mixed up.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Short code to find a draw back, like "K7QM-2HXP-9DWR" (about 58 bits). */
export function newRecoveryCode(): string {
  const bytes = randomBytes(12);
  const chars = [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]);
  return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8, 12)].map((g) => g.join("")).join("-");
}

/** Accepts codes typed with spaces, lower case or without dashes. */
export function normalizeRecoveryCode(input: string): string | null {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length !== 12) return null;
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8)}`;
}
