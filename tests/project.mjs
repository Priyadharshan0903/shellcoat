import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { restore, parse, paint, create } from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
const fixture = (name) =>
  readFileSync("tests/fixtures/" + name + ".json", "utf8");
for (const name of ["Glacier", "Matcha", "Ember", "custom"])
  test("migration and reload " + name, () => {
    const raw = fixture(name),
      old = JSON.parse(raw),
      p = restore(null, raw);
    assert.deepEqual(restore(generate(p).JSON, "broken"), p);
    assert.equal(p.components[0].bold, old.bold);
    assert.equal(p.components[0].color, old.path);
    assert.equal(p.components[0].depth, old.short ? 1 : 0);
    assert.equal(p.components.at(-1).text, old.symbol);
    assert.equal(p.components.at(-1).color, old.muted);
    assert.equal(p.size, old.size);
    assert.deepEqual(
      p.components.map((c) => c.kind),
      old.git
        ? ["directory", "branch", "dirty", "exit", "symbol"]
        : ["directory", "symbol"],
    );
  });
test("invalid drafts require recovery", () => {
  assert.throws(() => restore("", fixture("Glacier")));
  assert.throws(() => restore(null, "bad"));
  const p = restore(null, fixture("custom")),
    c = p.components[0];
  for (const change of [
    { id: "" },
    { kind: "bad" },
    { color: "#123" },
    { bold: 1 },
    { depth: -1 },
    { text: "\x1b" },
    { extra: true },
  ])
    assert.throws(() =>
      parse(JSON.stringify({ ...p, components: [{ ...c, ...change }] })),
    );
  assert.throws(() => parse(JSON.stringify({ ...p, components: [c, c] })));
});
test("palette preserves structure and behavior", () => {
  const p = restore(null, fixture("custom"));
  const next = paint(p, JSON.parse(fixture("Matcha")));
  assert.equal(next.size, 19);
  assert.deepEqual(
    next.components.map(({ color, ...c }) => c),
    p.components.map(({ color, ...c }) => c),
  );
  assert.equal(create(p, "empty").components.length, 0);
});
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { segments, part } from "../src/lib/project.ts";

function compare(p, cwd, branch = "", dirty = false) {
  const out = execFileSync("zsh", ["-f"], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, TERM: "xterm-256color" },
    input:
      generate(p).Zsh +
      'false\n_shellcoat_prompt\nprint -r -- "${(%)PROMPT}"\ntrue\n_shellcoat_prompt\nprint -r -- "${(%)PROMPT}"\n',
  });
  const expected = [1, 0].map((status) =>
    segments(p, { path: cwd, branch, dirty, status })
      .filter((c) => !c.hidden)
      .map((c) => c.value)
      .join(""),
  );
  assert.deepEqual(out.replace(/\x1b\[[\d;]*m/g, "").split("\n"), [
    ...expected,
    "",
  ]);
}
test("ordered preview agrees with expanded Zsh through failure and recovery", () => {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  try {
    const p = restore(null, fixture("Glacier"));
    const [dir, branch, marker, exit, symbol] = p.components;
    dir.depth = 1;
    const ghost = generate(p).Ghostty;
    p.components = [exit, dir, branch, marker, symbol];
    assert.equal(generate(p).Ghostty, ghost);
    compare(p, cwd);
    execFileSync("git", ["init", "-q", "-b", "test%F"], { cwd });
    compare(p, cwd, "test%F");
    branch.enabled = false;
    assert.doesNotMatch(generate(p).Zsh, /symbolic-ref/);
    compare(p, cwd, "test%F");
    writeFileSync(cwd + "/note", "test");
    compare(p, cwd, "test%F", true);
    branch.enabled = true;
    compare(p, cwd, "test%F", true);
    const blank = create(p, "empty");
    compare(blank, cwd);
    blank.components.push(part(p, "symbol"));
    assert.doesNotMatch(generate(blank).Zsh, /command git/);
    compare(blank, cwd);
    blank.components.unshift({
      ...part(p, "literal"),
      prefix: "'!",
      text: "λ %F{red} $(echo BAD) `echo BAD` $HOME \\n '",
      suffix: "%%",
    });
    compare(blank, cwd);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
