import { test } from "node:test";
import assert from "node:assert/strict";
import { langFromCountry, langFromHeader } from "./i18n.ts";

test("Belgium and the Netherlands get Flemish", () => {
  assert.equal(langFromCountry("BE"), "nl");
  assert.equal(langFromCountry("nl"), "nl");
  for (const c of ["CH", "FR", "DE", "", null]) assert.equal(langFromCountry(c), null, String(c));
});

test("phone language picks nl or en", () => {
  assert.equal(langFromHeader("nl-BE,nl;q=0.9,en;q=0.8"), "nl");
  assert.equal(langFromHeader("de-CH,de;q=0.9,en;q=0.5"), "en");
  assert.equal(langFromHeader("fr-BE"), null);
});
