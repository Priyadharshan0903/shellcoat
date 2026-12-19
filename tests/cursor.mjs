import test from "node:test";
import assert from "node:assert/strict";
import { create, cursorShapes, migrate, parse } from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const draft = () => create(migrate(Glacier), "everyday");
const lines = (p) => generate(p).Ghostty.split("\n").filter((l) => /cursor/.test(l));

test("older drafts gain the cursor they already had", () => {
  const p = draft();
  const { cursor, ...older } = p;
  assert.deepEqual(cursor, { shape: "bar", blink: true, color: "" });
  assert.deepEqual(parse(JSON.stringify(older)), p);
  assert.deepEqual(lines(p), [
    "cursor-style = bar",
    "cursor-color = " + p.foreground.slice(1),
  ]);
});

test("custom cursors export to Ghostty and never change the Zsh", () => {
  const p = draft();
  for (const shape of cursorShapes)
    for (const blink of [true, false]) {
      const next = { ...p, cursor: { shape, blink, color: "#ABCDEF" } };
      assert.deepEqual(parse(generate(next).JSON), next);
      assert.equal(generate(next).Zsh, generate(p).Zsh);
      assert.deepEqual(lines(next), [
        "cursor-style = " + shape,
        ...(blink ? [] : ["cursor-style-blink = false"]),
        ...(shape === "bar" && blink ? [] : ["shell-integration-features = no-cursor"]),
        "cursor-color = ABCDEF",
      ]);
    }
});

test("invalid cursors are rejected", () => {
  const p = draft();
  for (const cursor of [null, {}, "bar", { ...p.cursor, shape: "beam" }, { ...p.cursor, blink: 1 },
    { ...p.cursor, color: "red" }, { ...p.cursor, extra: 1 }])
    assert.throws(() => parse(JSON.stringify({ ...p, cursor })));
});
