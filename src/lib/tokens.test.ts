import { test } from "node:test";
import assert from "node:assert/strict";
import { newRecoveryCode, normalizeRecoveryCode } from "./tokens.ts";

test("recovery codes are readable and round-trip", () => {
  const code = newRecoveryCode();
  assert.match(code, /^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
  assert.equal(normalizeRecoveryCode(code.toLowerCase().replace(/-/g, " ")), code);
  assert.equal(normalizeRecoveryCode("abc"), null);
});
