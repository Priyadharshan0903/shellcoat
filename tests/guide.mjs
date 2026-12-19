import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { llms, samples, schema } from "../src/lib/guide.ts";
import { readLink, settings, site } from "../src/lib/link.ts";
import { cursorRules, designRules, partRules } from "../src/lib/ai.ts";
import { create, kinds, linesOf, migrate } from "../src/lib/project.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const t = create(migrate(Glacier), "everyday");

test("llms.txt covers every part and setting, and its links open", () => {
  const text = llms();
  for (const name of [...kinds, ...Object.keys(settings)]) assert.ok(text.includes("\n- " + name + ": "), name);
  const links = [...text.matchAll(/https:\S+(#\S+=\S+)/g)].map((m) => m[1]).filter((h) => !h.endsWith("..."));
  assert.deepEqual(links, samples.map((s) => s.hash));
  for (const hash of links) assert.deepEqual(readLink(hash, t).ignored, [], hash);
  assert.equal(linesOf(readLink(samples[1].hash, t).project), 2);
  assert.ok(!text.includes("undefined"));
  assert.ok(readFileSync("index.html", "utf8").includes(site + "llms.txt"));
});

// Just enough JSON Schema to compare the published file with the app's rules.
function fits(s, v) {
  if (s.enum) return s.enum.includes(v);
  if (s.type === "boolean") return typeof v === "boolean";
  if (s.type === "string")
    return typeof v === "string" && v.length <= (s.maxLength ?? Infinity) && new RegExp(s.pattern, "u").test(v);
  if (s.type === "array") return Array.isArray(v) && v.length >= s.minItems && v.length <= s.maxItems && v.every((x) => fits(s.items, x));
  const steps = v / (s.multipleOf ?? 1);
  return typeof v === "number" && v >= s.minimum && v <= s.maximum &&
    (s.type !== "integer" || Number.isInteger(v)) && (!s.multipleOf || Math.abs(steps - Math.round(steps)) < 1e-9);
}

test("the schema accepts exactly what the app accepts", () => {
  const { properties } = schema();
  const item = properties.components.items.properties;
  const values = [
    "", "#FFB27A", "#ffb27a", "FFB27A", "#FFF", "text", " │ ", "a\nb", "\x1b", "\u2028", "x".repeat(200), "x".repeat(201),
    "bar", "block", "beam", true, false, null, -1, 0, 0.5, 0.25, 1, 11, 12, 20, 21, 99, 100, 3600, 3601,
    Array(16).fill("#FFB27A"), Array(15).fill("#FFB27A"), Array(16).fill("red"),
  ];
  for (const [rules, props, extra] of [
    [partRules, item, ["id", "kind"]],
    [cursorRules, properties.cursor.properties, []],
    [designRules, properties, ["cursor", "components"]],
  ]) {
    assert.deepEqual(Object.keys(props).sort(), [...Object.keys(rules), ...extra].sort());
    for (const [name, [accepts]] of Object.entries(rules))
      for (const v of values)
        assert.equal(fits(props[name], v), accepts(v), name + " " + JSON.stringify(v));
  }
  assert.deepEqual(item.kind.enum, kinds);
});
