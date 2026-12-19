import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir, userInfo, hostname } from "node:os";
import { create, migrate, part, segments } from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const ssh = ["SSH_CONNECTION", "SSH_CLIENT", "SSH_TTY"];
// Start from an environment with no SSH variables, whatever the test runner has.
const local = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !ssh.includes(k)),
);

function project() {
  const p = create(migrate(Glacier), "empty");
  p.components = [part(p, "host", "h"), part(p, "symbol", "s")];
  return p;
}
function zsh(p, extra = {}) {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  try {
    return execFileSync("zsh", ["-f"], {
      cwd,
      env: { ...local, ...extra },
      encoding: "utf8",
      input: generate(p).Zsh + '_shellcoat_prompt\nprint -r -- "${(%)PROMPT}"\n',
    })
      .replace(/\x1b\[[\d;]*m/g, "")
      .trimEnd();
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
// Preview with this machine's real user and host, to compare with Zsh.
const preview = (p, remote) =>
  segments(p, {
    path: "",
    branch: "",
    dirty: false,
    status: 0,
    ssh: remote,
    user: userInfo().username,
    host: hostname(),
  })
    .filter((c) => !c.hidden)
    .map((c) => c.value)
    .join("");

test("user and host appear only in an SSH session", () => {
  const p = project();
  assert.equal(zsh(p), preview(p, false));
  assert.equal(preview(p, false), "→");
  for (const name of ssh) {
    const out = zsh(p, { [name]: "10.0.0.1 50000 10.0.0.2 22" });
    assert.equal(out, preview(p, true), name);
    assert.match(out, /^[^@\s]+@[^.:\s]+:→$/);
  }
});

test("preview trims the host at the first dot like %m", () => {
  const [host] = segments(project(), {
    path: "",
    branch: "",
    dirty: false,
    status: 0,
    ssh: true,
    user: "dev",
    host: "build-box.example.internal",
  });
  assert.equal(host.value, "dev@build-box:");
});

test("SSH check is only emitted when User & host is enabled", () => {
  const p = project();
  assert.match(generate(p).Zsh, /SSH_CONNECTION/);
  p.components[0].enabled = false;
  assert.doesNotMatch(generate(p).Zsh, /SSH_|%n@%m/);
});

test("Remote work example orders host first and exports no names", () => {
  const p = create(migrate(Glacier), "remote");
  assert.deepEqual(
    p.components.map((c) => c.kind),
    ["host", "directory", "branch", "dirty", "exit", "symbol"],
  );
  const { Zsh, JSON: json } = generate(p);
  assert.ok(!json.includes(userInfo().username));
  assert.ok(!Zsh.includes(userInfo().username));
  execFileSync("zsh", ["-fn"], { input: Zsh });
});
