import { test } from "node:test";
import assert from "node:assert/strict";
import { bolPartnerLink } from "./partner.ts";

test("bol links become partner links", () => {
  const raw = "https://www.bol.com/be/nl/p/lego-city/9300000123456789/";
  const out = new URL(bolPartnerLink(raw, "123456"));
  assert.equal(out.origin + out.pathname, "https://partner.bol.com/click/click");
  assert.equal(out.searchParams.get("s"), "123456");
  assert.equal(out.searchParams.get("t"), "url");
  assert.equal(out.searchParams.get("url"), raw);
});

test("other links, bad ids and no id stay as they are", () => {
  assert.equal(bolPartnerLink("https://www.hm.com/broek", "123456"), "https://www.hm.com/broek");
  assert.equal(bolPartnerLink("https://notbol.com/x", "123456"), "https://notbol.com/x");
  assert.equal(bolPartnerLink("https://www.bol.com/x", "abc"), "https://www.bol.com/x");
  assert.equal(bolPartnerLink("https://www.bol.com/x", ""), "https://www.bol.com/x");
});
