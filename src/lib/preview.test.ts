import { test } from "node:test";
import assert from "node:assert/strict";
import { isBlockedTitle, parsePreview, titleFromUrl } from "./preview.ts";

const base = new URL("https://www.bol.com/be/nl/p/lamp/123/");

test("reads open graph tags", () => {
  const html = `<html><head>
    <meta property="og:title" content="Leeslamp &amp; Co">
    <meta property="og:image" content="/img/lamp.jpg">
    <meta property="product:price:amount" content="24.99">
    <meta property="product:price:currency" content="EUR">
  </head></html>`;
  assert.deepEqual(parsePreview(html, base), {
    title: "Leeslamp & Co",
    image: "https://www.bol.com/img/lamp.jpg",
    price: "€24,99",
  });
});

test("falls back to JSON-LD price and <title>", () => {
  const html = `<title>Board game</title>
    <script type="application/ld+json">{"@type":"Product","offers":{"@type":"Offer","price":"39.5","priceCurrency":"CHF"}}</script>`;
  assert.deepEqual(parsePreview(html, base), { title: "Board game", image: undefined, price: "CHF 39,50" });
});

test("empty page gives nothing useful", () => {
  assert.deepEqual(parsePreview("<html></html>", base), { title: undefined, image: undefined, price: undefined });
});

test("titleFromUrl reads product slugs", () => {
  assert.equal(
    titleFromUrl("https://www.bol.com/nl/nl/p/lego-architecture-notre-dame-van-parijs-21061/9300000173010318/?referrer=socialshare_pdp_www"),
    "lego architecture notre dame van parijs 21061",
  );
  assert.equal(titleFromUrl("https://www.amazon.com.be/-/en/Cosy-Reading-Lamp/dp/B0ABC12345"), "Cosy Reading Lamp");
  assert.equal(titleFromUrl("https://example.com/"), undefined);
});

test("isBlockedTitle spots shop error and bot pages", () => {
  for (const t of ["Server Busy", "Amazon.com - Robot Check", "Just a moment...", "404 Not Found", "Access Denied"]) {
    assert.equal(isBlockedTitle(t), true, t);
  }
  for (const t of ["Lancôme Idôle 50 ml", "LEGO Architecture Notre-Dame", undefined]) {
    assert.equal(isBlockedTitle(t), false, String(t));
  }
});
