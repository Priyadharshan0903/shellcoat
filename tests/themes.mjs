import { migrate } from "../src/lib/project.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync as run } from "node:child_process";
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { generate } from "../src/lib/generate.ts";
const theme = (name) => JSON.parse(readFileSync("src/themes/" + name + ".json"));
for (const name of ["Glacier", "Matcha", "Ember"])
  test(name, () => {
    const t = theme(name);
    const { Zsh, Ghostty } = generate(migrate(t));
    assert.ok(Ghostty.includes(t.background.slice(1)));
    assert.ok(Zsh.includes(t.path));
    run("zsh", ["-fn"], { input: Zsh });
    assert.throws(() => generate({ ...migrate(t), background: "invalid" }));
  });
test("real repository, percent sign, dirty state and failed command", () => {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  try {
    run("git", ["init", "-q", "-b", "feature%F"], { cwd });
    writeFileSync(cwd + "/note", "hello");
    const code = generate(migrate(theme("Glacier"))).Zsh;
    const out = run("zsh", ["-f"], {
      cwd,
      input:
        code +
        '\nfalse\n_shellcoat_prompt\nprint -r -- "$PROMPT"\ntrue\n_shellcoat_prompt\nprint -r -- "$PROMPT"',
      encoding: "utf8",
    });
    assert.match(out, /feature%%F.*\*.*\[1\]/);
    assert.doesNotMatch(out.split("\n")[1], /\[1\]/);
  } finally {
    rmSync(cwd, { recursive: true });
  }
});
test("minimal mode", () => {
  const code = generate(
    migrate({
      ...theme("Matcha"),
      git: false,
      errors: false,
      bold: false,
      short: true,
    }),
  ).Zsh;
  assert.match(code, /%1~/);
  assert.doesNotMatch(code, /command git|%B|\[\$last\]/);
});
