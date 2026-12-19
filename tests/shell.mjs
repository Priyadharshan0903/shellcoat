import test from "node:test";
import assert from "node:assert/strict";
import { start, run, simulate, opening, REPO, LIMIT } from "../src/lib/shell.ts";

// Run several commands, returning the final shell and the last output.
function play(...commands) {
  let shell = start(),
    output = [];
  for (const c of commands) ({ shell, output } = run(shell, c));
  return { shell, ctx: shell.ctx, output };
}
const text = (output) => output.map((l) => l.text).join("\n");

test("the opening session lands in the project after a failed cat", () => {
  const { ctx } = play(...opening);
  assert.equal(ctx.path, REPO);
  assert.equal(ctx.branch, "main");
  assert.equal(ctx.unstaged, true);
  assert.equal(ctx.dirty, true);
  assert.equal(ctx.status, 1);
});

test("cd moves between folders and only the project is a repository", () => {
  assert.equal(play("cd ~/dev").ctx.branch, "");
  assert.equal(play("cd ~/dev", "cd shellcoat").ctx.path, REPO);
  assert.equal(play("cd ~/dev/shellcoat/src").ctx.branch, "main");
  assert.equal(play("cd ~/dev/shellcoat", "cd ../..").ctx.path, "~");
  assert.equal(play("cd").ctx.path, "~");
  const bad = play("cd nowhere");
  assert.equal(bad.ctx.status, 1);
  assert.match(text(bad.output), /no such file or directory/);
});

test("Git changes follow real Git rules and survive leaving the folder", () => {
  let r = play("cd ~/dev/shellcoat", "touch notes.md");
  assert.deepEqual(
    [r.ctx.untracked, r.ctx.staged, r.ctx.dirty],
    [true, false, true],
  );
  r = play("cd ~/dev/shellcoat", "touch notes.md", "git add .");
  assert.deepEqual([r.ctx.untracked, r.ctx.staged], [false, true]);
  r = play("cd ~/dev/shellcoat", "touch a", "git add .", "vim README.md");
  assert.deepEqual([r.ctx.staged, r.ctx.unstaged], [true, true]);
  r = play("cd ~/dev/shellcoat", "touch a", "git add .", "git commit -m x");
  assert.equal(r.ctx.dirty, false);
  assert.equal(r.ctx.status, 0);
  // Nothing staged: commit fails.
  assert.equal(play("cd ~/dev/shellcoat", "git commit -m x").ctx.status, 1);
  // State is remembered outside the repository.
  r = play("cd ~/dev/shellcoat", "touch a", "cd ~", "cd ~/dev/shellcoat");
  assert.equal(r.ctx.untracked, true);
  assert.equal(play("cd ~/dev/shellcoat", "touch a", "cd ~").ctx.dirty, false);
  // Outside the repository Git refuses.
  assert.equal(play("git status").ctx.status, 128);
});

test("branches, merge conflicts and abort", () => {
  let r = play("cd ~/dev/shellcoat", "git switch -c feature/payments");
  assert.equal(r.ctx.branch, "feature/payments");
  r = play("cd ~/dev/shellcoat", "git merge feature");
  assert.deepEqual([r.ctx.conflicts, r.ctx.status], [true, 1]);
  assert.match(text(r.output), /CONFLICT/);
  assert.equal(play("cd ~/dev/shellcoat", "git merge feature", "git commit -m x").ctx.status, 1);
  r = play("cd ~/dev/shellcoat", "git merge feature", "git merge --abort");
  assert.equal(r.ctx.conflicts, false);
  assert.equal(play("cd ~/dev/shellcoat", "git switch -c 'bad name;'").ctx.status, 1);
});

test("exit status and duration come from each command", () => {
  assert.equal(play("false").ctx.status, 1);
  assert.equal(play("false", "true").ctx.status, 0);
  assert.equal(play("sleep 5").ctx.duration, 5);
  assert.equal(play("sleep 5", "pwd").ctx.duration, 0.1);
  assert.equal(play("sleep forever").ctx.status, 1);
  const t = play("cd ~/dev/shellcoat", "go test ./...");
  assert.deepEqual([t.ctx.status, t.ctx.duration], [1, 4.2]);
  // An empty Return times nothing and keeps the status.
  const empty = play("false", "");
  assert.deepEqual([empty.ctx.status, empty.ctx.duration], [1, undefined]);
});

test("ssh opens a remote session in the same folder; exit returns", () => {
  let r = play("cd ~/dev/shellcoat", "ssh build-box");
  assert.deepEqual([r.ctx.ssh, r.ctx.host, r.ctx.path], [true, "build-box", REPO]);
  r = play("cd ~/dev/shellcoat", "ssh build-box", "cd ~", "exit");
  assert.deepEqual([r.ctx.ssh, r.ctx.path, r.ctx.host], [false, REPO, "laptop"]);
  assert.equal(play("exit").ctx.ssh, false);
  assert.equal(play("ssh").ctx.status, 255);
  assert.equal(play("ssh dev@db.internal").ctx.host, "db.internal");
});

test("input is data: nothing is evaluated, long input is cut", () => {
  const r = play("$(rm -rf /) `whoami` ; echo hi");
  assert.equal(r.ctx.status, 127);
  assert.match(text(r.output), /command not found: \$\(rm/);
  const echo = play("echo $HOME %F{red}");
  assert.equal(text(echo.output), "$HOME %F{red}");
  const long = play("echo " + "x".repeat(LIMIT * 2));
  assert.equal(text(long.output).length, LIMIT - "echo ".length);
  assert.equal(run(start(), "clear").clear, true);
});

test("remote commands cannot change the local checkout", () => {
  const { ctx } = play(...opening, "ssh build-box", "git switch -c remote", "git add .", "exit");
  assert.equal(ctx.branch, "main");
  assert.equal(ctx.staged, false);
  assert.equal(ctx.unstaged, true);
  assert.equal(play("ssh ops@build-box").ctx.user, "ops");
});

test("manual paths, Git flags and SSH agree with commands", () => {
  let s = simulate(start(), { path: "~/work", branch: "demo", untracked: true });
  assert.match(text(run(s, "git status").output), /On branch demo/);
  s = run(s, "git add .").shell;
  s = run(run(s, "cd ~").shell, "cd ~/work").shell;
  assert.equal(s.ctx.staged, true);
  const remote = run(simulate(s, { ssh: true }), "git commit -m test").shell;
  assert.equal(remote.ctx.dirty, false);
  assert.deepEqual(simulate(remote, { ssh: false }), s);
  assert.equal(run(remote, "exit").shell.ctx.staged, true);
  s = simulate(s, { branch: "" });
  assert.equal(s.ctx.dirty, false);
  assert.equal(run(s, "git status").shell.ctx.status, 128);
});
