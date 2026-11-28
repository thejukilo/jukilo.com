import { randomBytes } from "node:crypto";

/** Long, unguessable, URL-safe token for secret links. */
export function newToken(): string {
  return randomBytes(24).toString("base64url");
}

export function isTokenShape(value: string): boolean {
  return /^[A-Za-z0-9_-]{32}$/.test(value);
}
