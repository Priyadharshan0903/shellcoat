import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  create,
  migrate,
  lines,
  linesOf,
  insertionIndex, part, place,
  accent,
  restyle,
  lookOf,
  parse,
} from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const kinds = (p) => p.components.map((c) => c.kind);
const everyday = () => create(migrate(Glacier), "everyday");

test("two lines puts the symbol on its own line, one line takes it back", () => {
  const one = everyday();
  assert.equal(linesOf(one), 1);
  const two = lines(one, 2);
  assert.equal(linesOf(two), 2);
  assert.deepEqual(kinds(two), ["directory", "branch", "dirty", "exit", "newline", "symbol"]);
  assert.equal(two.components.at(-1).prefix, "");
  const back = lines(two, 1);
  assert.deepEqual(kinds(back), kinds(one));
  assert.equal(back.components.at(-1).prefix, " ");
  // Applying the same choice twice changes nothing more.
  assert.deepEqual(kinds(lines(two, 2)), kinds(two));
  // Ids, colours and settings survive.
  assert.deepEqual(
    back.components.map(({ id, color, enabled }) => [id, color, enabled]),
    one.components.map(({ id, color, enabled }) => [id, color, enabled]),
  );
});

test("two lines keeps the right side on the right and adds a symbol if needed", () => {
  const builds = create(migrate(Glacier), "builds");
  assert.equal(linesOf(builds), 2);
  const one = lines(builds, 1);
  assert.deepEqual(kinds(one), ["directory", "branch", "dirty", "symbol", "right", "exit", "duration"]);
  const bare = { ...everyday(), components: everyday().components.filter((c) => c.kind !== "symbol") };
  assert.deepEqual(kinds(lines(bare, 2)).slice(-2), ["newline", "symbol"]);
});

test("line choice and look are independent, and the Zsh is valid", () => {
  const p = restyle(lines(everyday(), 2), "words");
  assert.equal(lookOf(p), "words");
  assert.equal(linesOf(p), 2);
  assert.equal(lookOf(lines(p, 1)), "words");
  const zsh = generate(p).Zsh;
  assert.match(zsh, /PROMPT\+=\$'\\n'/);
  execFileSync("zsh", ["-fn"], { input: zsh });
});

test("accent recolours the path and survives a JSON round trip", () => {
  const p = accent(everyday(), "#C3A6FF");
  assert.equal(p.path, "#C3A6FF");
  assert.equal(p.components[0].color, "#C3A6FF");
  assert.equal(p.components[1].color, everyday().components[1].color);
  assert.deepEqual(parse(generate(p).JSON), p);
  assert.match(generate(p).Zsh, /#C3A6FF/);
});

test("reselecting a layout preserves IDs and custom spacing", () => {
  const p = create(migrate(Glacier), "builds");
  assert.equal(lines(p, 2), p);
  const one = lines(p, 1);
  one.components[3].prefix = "";
  assert.equal(lines(one, 1), one);
});

test("new lines stay on the left in Long builds", () => {
  const p = create(migrate(Glacier), "builds");
  const at = insertionIndex(p.components, "newline");
  p.components.splice(at, 0, part(p, "newline"));
  assert.deepEqual(place(p.components)[at], {side: "left", note: ""});
  assert.equal(p.components[at + 1].kind, "symbol");
});
