import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generate, install } from "../src/lib/generate.ts";
import { create, kinds, migrate, part } from "../src/lib/project.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

// People paste the code into an open terminal. An interactive Zsh handles
// input differently from a file: by default "#" is a command, not a comment.
function paste(t, code) {
  const home = mkdtempSync(join(tmpdir(), "shellcoat-paste-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  writeFileSync(join(home, "package.json"), '{"name":"x","version":"1.2.3"}');
  const r = spawnSync("zsh", ["-fis"], {
    input: code + "\nfalse\ntrue\nprint -r -- \"hooks:$precmd_functions\"\n",
    cwd: home,
    env: { PATH: process.env.PATH, HOME: home, TERM: "xterm-256color" },
    encoding: "utf8",
    timeout: 20000,
  });
  assert.equal(r.error, undefined);
  return r;
}

test("pasting every part into an interactive Zsh reports no errors", (t) => {
  const p = create(migrate(Glacier), "empty");
  p.components = kinds.map((k) => part(p, k));
  const { stdout, stderr } = paste(t, generate(p).Zsh);
  assert.match(stdout, /hooks:_shellcoat_prompt/);
  assert.doesNotMatch(stderr, /not found|no matches|parse error|bad pattern|event not found/);
});

test("the paste check catches a comment", (t) => {
  assert.match(paste(t, "# a comment").stderr, /command not found: #/);
});

test("the install commands load the prompt in new terminals and can be repeated", (t) => {
  const home = mkdtempSync(join(tmpdir(), "shellcoat-home-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const env = { PATH: process.env.PATH, HOME: home, ZDOTDIR: home, TERM: "xterm-256color" };
  const zsh = (args) => {
    const r = spawnSync("zsh", args, { env, cwd: home, encoding: "utf8", timeout: 20000, input: "" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  mkdirSync(join(home, "Downloads"));
  // No newline at the end, as some editors leave it.
  writeFileSync(join(home, ".zshrc"), "PROMPT='old '\nexport KEPT=yes");
  const download = (color) => {
    const p = create(migrate(Glacier), "empty");
    p.components = [{ ...part(p, "directory"), color }];
    writeFileSync(join(home, "Downloads/shellcoat.zsh"), generate(p).Zsh);
  };
  const show = ["-ic", '_shellcoat_prompt; print -r -- "$KEPT $PROMPT"'];
  download("#112233");
  for (const command of install) zsh(["-fc", command]);
  assert.match(zsh(show), /yes .*#112233/);
  download("#445566");
  zsh(["-fc", install[0]]);
  assert.match(zsh(show), /yes .*#445566/);
  assert.equal(readFileSync(join(home, ".zshrc"), "utf8"), "PROMPT='old '\nexport KEPT=yes\nsource ~/shellcoat.zsh\n");
});
