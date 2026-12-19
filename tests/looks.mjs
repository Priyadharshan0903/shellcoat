import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import {
  create,
  migrate,
  part,
  layout,
  paint,
  restyle,
  lookOf,
} from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };
import Ember from "../src/themes/Ember.json" with { type: "json" };

const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
};
const everyday = () => create(migrate(Glacier), "everyday");

test("a look changes punctuation only", () => {
  const p = everyday();
  p.components[0].depth = 2;
  p.components[1].bold = true;
  p.components[3].enabled = false;
  p.components.push({ ...part(p, "duration", "d"), threshold: 10 });
  const words = restyle(p, "words");
  const strip = (c) => ({ ...c, prefix: 0, suffix: 0, text: 0 });
  assert.deepEqual(words.components.map(strip), p.components.map(strip));
  assert.deepEqual({ ...words, components: 0 }, { ...p, components: 0 });
  // Palettes and looks are independent.
  assert.equal(lookOf(paint(words, Ember)), "words");
});

test("the picker recognises the current look", () => {
  assert.equal(lookOf(everyday()), "plain");
  assert.equal(lookOf(restyle(everyday(), "words")), "words");
  assert.equal(lookOf(restyle(restyle(everyday(), "words"), "plain")), "plain");
  const custom = everyday();
  custom.components[1].prefix = " :: ";
  assert.equal(lookOf(custom), undefined);
});

test("Words in real Zsh matches the preview", () => {
  const cwd = realpathSync(mkdtempSync(tmpdir() + "/shellcoat-"));
  try {
    execFileSync("git", ["init", "-q", "-b", "main"], { cwd, env });
    writeFileSync(cwd + "/new", "x");
    const base = everyday();
    base.components.splice(3, 0, part(base, "untracked", "u"));
    const p = restyle(base, "words");
    const out = execFileSync("zsh", ["-f"], {
      cwd,
      env,
      encoding: "utf8",
      input:
        generate(p).Zsh +
        'false\n_shellcoat_prompt\nprint -r -- "${(%)PROMPT}"\n',
    })
      .replace(/\x1b\[[\d;]*m/g, "")
      .trimEnd();
    const want = layout(p, {
      path: cwd,
      branch: "main",
      dirty: true,
      untracked: true,
      status: 1,
    })
      .filter((c) => !c.hidden)
      .map((c) => c.value)
      .join("")
      .trimEnd();
    assert.equal(out, want);
    assert.equal(out, cwd + " on main *? ✗ 1 ❯");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("lines and the right side start without a stray space", () => {
  const p = restyle(create(migrate(Glacier), "builds"), "words");
  const byKind = Object.fromEntries(p.components.map((c) => [c.kind, c]));
  assert.equal(byKind.symbol.prefix, "");
  assert.equal(byKind.exit.prefix, "✗ ");
  assert.equal(byKind.duration.prefix, " took ");
  const host = restyle(create(migrate(Glacier), "remote"), "words");
  assert.equal(host.components[0].suffix, " in ");
});
