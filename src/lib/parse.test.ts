import { test } from "node:test";
import assert from "node:assert/strict";
import { validateDraw } from "./parse.ts";

test("parses names and two-way exclusions", () => {
  const r = validateDraw(" Anna \n\nBen\nCarl  Smith\nDora\n", "anna & ben\nCarl Smith, Dora");
  assert.deepEqual(r, {
    names: ["Anna", "Ben", "Carl Smith", "Dora"],
    pairs: [
      ["Anna", "Ben"],
      ["Carl Smith", "Dora"],
    ],
  });
});

test("names containing hyphens survive", () => {
  const r = validateDraw("Jean-Luc\nMarie-Anne\nBob", "Jean-Luc & Marie-Anne");
  assert.ok(typeof r !== "string");
  assert.deepEqual(r.pairs, [["Jean-Luc", "Marie-Anne"]]);
});

test("reports problems in plain words", () => {
  assert.match(validateDraw("Anna\nBen", "") as string, /at least 3/);
  assert.match(validateDraw("Anna\nanna\nBen", "") as string, /listed twice/);
  assert.match(validateDraw("Anna\nBen\nCarl", "Anna & Zoe") as string, /Zoe/);
  assert.match(validateDraw("Anna\nBen\nCarl", "Anna") as string, /two names/);
});
