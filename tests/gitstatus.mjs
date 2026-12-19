import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { create, migrate, part, segments } from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

// Keep the user's Git configuration (signing, hooks, templates) out of the test.
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Shellcoat",
  GIT_AUTHOR_EMAIL: "test@example.invalid",
  GIT_COMMITTER_NAME: "Shellcoat",
  GIT_COMMITTER_EMAIL: "test@example.invalid",
};
const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, env, stdio: "pipe" });

function project(kinds) {
  const p = create(migrate(Glacier), "empty");
  p.components = kinds.map((k) => part(p, k, k));
  return p;
}
const all = ["staged", "unstaged", "untracked", "conflicts", "dirty"];

// Expanded Zsh prompt (colors stripped) for the repository in cwd.
function zsh(p, cwd) {
  const out = execFileSync("zsh", ["-f"], {
    cwd,
    env,
    encoding: "utf8",
    input:
      generate(p).Zsh + '_shellcoat_prompt\nprint -r -- "${(%)PROMPT}"\n',
  });
  return out.replace(/\x1b\[[\d;]*m/g, "").trimEnd();
}
function preview(p, flags) {
  const dirty = Object.values(flags).some(Boolean);
  return segments(p, { path: "", branch: "main", status: 0, dirty, ...flags })
    .filter((c) => !c.hidden)
    .map((c) => c.value)
    .join("");
}
function check(cwd, flags, p = project(all)) {
  assert.equal(zsh(p, cwd), preview(p, flags));
}

test("each Git state lights only its own markers", () => {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  try {
    git(cwd, "init", "-q", "-b", "main");
    check(cwd, {});
    writeFileSync(cwd + "/a", "one\n");
    check(cwd, { untracked: true });
    git(cwd, "add", "a");
    check(cwd, { staged: true });
    writeFileSync(cwd + "/a", "two\n");
    check(cwd, { staged: true, unstaged: true });
    git(cwd, "commit", "-qam", "first");
    check(cwd, {});
    writeFileSync(cwd + "/a", "three\n");
    check(cwd, { unstaged: true });
    git(cwd, "rm", "-q", "--cached", "a");
    check(cwd, { staged: true, untracked: true });
    git(cwd, "reset", "-q");
    git(cwd, "checkout", "-q", "--", "a");
    check(cwd, {});
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("a merge conflict shows Conflicts and nothing staged for that file", () => {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  try {
    git(cwd, "init", "-q", "-b", "main");
    writeFileSync(cwd + "/a", "base\n");
    git(cwd, "add", "a");
    git(cwd, "commit", "-qm", "base");
    git(cwd, "checkout", "-qb", "other");
    writeFileSync(cwd + "/a", "other\n");
    git(cwd, "commit", "-qam", "other");
    git(cwd, "checkout", "-q", "main");
    writeFileSync(cwd + "/a", "main\n");
    git(cwd, "commit", "-qam", "main");
    assert.throws(() => git(cwd, "merge", "-q", "other"));
    check(cwd, { conflicts: true });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("outside a repository no change marker appears", () => {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  try {
    writeFileSync(cwd + "/a", "x");
    assert.equal(zsh(project(all), cwd), "");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("one status call per prompt, untracked scan only when needed", () => {
  const count = (p) =>
    generate(p).Zsh.match(/git status --porcelain/g)?.length ?? 0;
  assert.equal(count(project(all)), 1);
  assert.equal(count(project(["branch", "symbol"])), 0);
  assert.match(generate(project(["staged", "conflicts"])).Zsh, /-uno/);
  assert.doesNotMatch(generate(project(["staged", "untracked"])).Zsh, /-uno/);
  assert.doesNotMatch(generate(project(["staged", "dirty"])).Zsh, /-uno/);
  // Disabled markers emit nothing.
  const p = project(["staged"]);
  p.components[0].enabled = false;
  assert.doesNotMatch(generate(p).Zsh, /porcelain|staged=/);
});

test("with -uno an untracked file does not count", () => {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  try {
    git(cwd, "init", "-q", "-b", "main");
    writeFileSync(cwd + "/new", "x");
    const p = project(["staged", "unstaged"]);
    assert.equal(zsh(p, cwd), preview(p, {}));
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("Ahead and Behind share one local comparison and hide unavailable counts", (t) => {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const p = project(["ahead", "behind"]);
  const code = generate(p).Zsh;
  assert.equal(code.match(/git rev-list/g).length, 1);
  assert.doesNotMatch(code, /git (fetch|status|symbolic-ref)/);
  assert.equal(zsh(p, cwd), "");
  git(cwd, "init", "-q", "-b", "main");
  const commit = (message) => git(cwd, "commit", "--allow-empty", "-qm", message);
  commit("base");
  assert.equal(zsh(p, cwd), "");
  git(cwd, "branch", "upstream");
  git(cwd, "branch", "--set-upstream-to=upstream", "main");
  assert.equal(zsh(p, cwd), "");
  commit("local");
  commit("another");
  assert.equal(zsh(p, cwd), " ↑2");
  git(cwd, "switch", "upstream");
  commit("remote");
  git(cwd, "switch", "main");
  assert.equal(zsh(p, cwd), preview(p, { ahead: 2, behind: 1 }));
  assert.equal(zsh(project(["behind"]), cwd), " ↓1");
  git(cwd, "switch", "--detach");
  assert.equal(zsh(p, cwd), "");
});
