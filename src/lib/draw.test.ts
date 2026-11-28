import { test } from "node:test";
import assert from "node:assert/strict";
import { drawNames, ImpossibleDrawError } from "./draw.ts";

function check(people: string[], result: { giver: string; receiver: string }[]) {
  assert.equal(result.length, people.length);
  assert.deepEqual(new Set(result.map((r) => r.giver)), new Set(people));
  assert.deepEqual(new Set(result.map((r) => r.receiver)), new Set(people));
  for (const r of result) assert.notEqual(r.giver, r.receiver);
}

test("everyone gives and receives once, never to themselves", () => {
  const people = ["a", "b", "c", "d", "e", "f", "g"];
  for (let i = 0; i < 500; i++) check(people, drawNames(people));
});

test("two people just swap", () => {
  const r = drawNames(["a", "b"]);
  assert.deepEqual(r, [
    { giver: "a", receiver: "b" },
    { giver: "b", receiver: "a" },
  ]);
});

test("exclusions are respected", () => {
  const people = ["anna", "ben", "carl", "dora", "eva", "finn"];
  const couples = [
    ["anna", "ben"],
    ["carl", "dora"],
    ["eva", "finn"],
  ];
  const exclusions = couples.flatMap(([x, y]) => [
    { giver: x, receiver: y },
    { giver: y, receiver: x },
  ]);
  for (let i = 0; i < 500; i++) {
    const r = drawNames(people, exclusions);
    check(people, r);
    for (const e of exclusions) {
      assert.ok(!r.some((a) => a.giver === e.giver && a.receiver === e.receiver));
    }
  }
});

test("impossible draws throw a clear error", () => {
  // With three people, "a" may give to neither "b" nor "c".
  assert.throws(
    () =>
      drawNames(["a", "b", "c"], [
        { giver: "a", receiver: "b" },
        { giver: "a", receiver: "c" },
      ]),
    ImpossibleDrawError,
  );
});

test("every valid outcome can happen", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    seen.add(drawNames(["a", "b", "c", "d"]).map((r) => r.receiver).join(""));
  }
  // 4 people have 9 derangements.
  assert.equal(seen.size, 9);
});

test("rejects bad input", () => {
  assert.throws(() => drawNames(["a"]));
  assert.throws(() => drawNames(["a", "a"]));
});
