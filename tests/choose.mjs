import test from "node:test";
import assert from "node:assert/strict";
import { designs, firstAnswers, levels, moods, sampleContext, works } from "../src/lib/choose.ts";
import { llms } from "../src/lib/guide.ts";
import { readLink } from "../src/lib/link.ts";
import { create, layout, linesOf, lookOf, migrate, valid } from "../src/lib/project.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const t = create(migrate(Glacier), "everyday");
const names = Object.keys(works);
const mixes = Array.from({ length: 2 ** names.length }, (_, n) => names.filter((_, i) => n & (1 << i)));

test("every combination of answers gives three different, valid designs", () => {
  for (const work of mixes)
    for (const level of Object.keys(levels))
      for (const mood of [...Object.keys(moods), "current"]) {
        const at = [work, level, mood].join(" ");
        const made = designs({ work, level, mood }).map(({ hash }) => readLink(hash, t));
        for (const { project, ignored } of made) {
          assert.deepEqual(ignored, [], at);
          assert.ok(valid(project), at);
          const shown = project.components.map((c) => c.kind);
          for (const kind of [...levels[level].shows, ...work.map((w) => works[w].adds)]) assert.ok(shown.includes(kind), at);
          assert.equal(project.background === t.background, mood === "current", at);
          // Each chosen part is visible in the sample, except exit, which needs a failure.
          const hidden = layout(project, sampleContext(work)).filter((c) => c.hidden).map((c) => c.kind);
          assert.deepEqual(hidden.filter((k) => k !== "exit"), [], at);
        }
        assert.deepEqual(made.map(({ project }) => linesOf(project)), [1, 2, 1], at);
        assert.deepEqual(made.map(({ project }) => lookOf(project)), ["plain", "plain", "words"], at);
      }
});

test("assistants get the same questions", () => {
  const text = llms();
  for (const { label } of [works, levels, moods].flatMap(Object.values)) assert.ok(text.includes(label + ": "), label);
  assert.equal(designs(firstAnswers).length, 3);
});
