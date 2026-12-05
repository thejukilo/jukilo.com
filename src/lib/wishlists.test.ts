import { test } from "node:test";
import assert from "node:assert/strict";
import { drawIdFromWishListToken, wishListToken } from "./wishlist-token.ts";

process.env.SUPABASE_SECRET_KEY = "test-secret";

test("wish list tokens round-trip and can't be forged", () => {
  const id = "0b7c3f9e-1a2b-4c3d-8e9f-a0b1c2d3e4f5";
  const token = wishListToken(id);
  assert.match(token, /^[A-Za-z0-9_-]{44}$/);
  assert.equal(drawIdFromWishListToken(token), id);
  const other = wishListToken("11111111-2222-4333-8444-555555555555");
  // Another draw's id with this draw's signature fails.
  assert.equal(drawIdFromWishListToken(other.slice(0, 22) + token.slice(22)), null);
  assert.equal(drawIdFromWishListToken(token.slice(0, 30) + (token[30] === "A" ? "B" : "A") + token.slice(31)), null);
  assert.equal(drawIdFromWishListToken("short"), null);
});
