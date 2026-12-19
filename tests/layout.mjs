import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { create, migrate, part, layout } from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

// Expand PROMPT and RPROMPT in a disposable zsh -f after a command with
// `status`, optionally `seconds` long. RPROMPT starts as "keep" so tests
// can see whether the generated code takes it over.
function zsh(p, { status = 0, seconds } = {}) {
  // Zsh reports the resolved path (/private/var on macOS).
  const cwd = realpathSync(mkdtempSync(tmpdir() + "/shellcoat-"));
  try {
    const out = execFileSync("zsh", ["-f"], {
      cwd,
      encoding: "utf8",
      input:
        "RPROMPT=keep\n" +
        generate(p).Zsh +
        // zsh -f runs preexec before every stdin line; see tests/timing.mjs.
        "(( $+functions[_shellcoat_preexec] )) && add-zsh-hook -d preexec _shellcoat_preexec\n" +
        "_shellcoat_start=0\nstatus_of() { return $1 }\n" +
        (seconds === undefined
          ? ""
          : `_shellcoat_start=$(( EPOCHREALTIME - ${seconds} ))\n`) +
        `status_of ${status}\n_shellcoat_prompt\n` +
        'print -rn -- "${(%)PROMPT}"; print -rn -- $\'\\0\'; print -rn -- "${(%)RPROMPT}"\n',
    });
    const [left, right] = out.replace(/\x1b\[[\d;]*m/g, "").split("\0");
    return { cwd, left, right };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
function preview(p, ctx) {
  const visible = layout(p, ctx).filter((c) => !c.hidden);
  const join = (side) =>
    visible
      .filter((c) => c.side === side)
      .map((c) => c.value)
      .join("");
  return { left: join("left"), right: join("right") };
}
const ctx = (cwd, status = 0, duration) => ({
  path: cwd,
  branch: "",
  dirty: false,
  status,
  duration,
});
function project(kinds) {
  const p = create(migrate(Glacier), "empty");
  p.components = kinds.map((k, i) => part(p, k, k + i));
  return p;
}

test("Long builds: two lines on the left, status and duration on the right", () => {
  const p = create(migrate(Glacier), "builds");
  const failed = zsh(p, { status: 1, seconds: 4.2 });
  const want = preview(p, ctx(failed.cwd, 1, 4.2));
  assert.deepEqual({ left: failed.left, right: failed.right }, want);
  assert.match(failed.left, /\n→ $/);
  assert.equal(failed.right, " ✗ 1 4.2s");
  // A fast success leaves the right side empty.
  const ok = zsh(p, { status: 0, seconds: 0.2 });
  assert.deepEqual(
    { left: ok.left, right: ok.right },
    preview(p, ctx(ok.cwd, 0, 0.2)),
  );
  assert.equal(ok.right, "");
});

test("New line works anywhere on the left", () => {
  const p = project(["symbol", "newline", "directory", "newline", "symbol"]);
  const out = zsh(p);
  assert.equal(out.left, preview(p, ctx(out.cwd)).left);
  assert.equal(out.left.split("\n").length, 3);
});

test("without Right side the user's RPROMPT is left alone", () => {
  const p = project(["directory", "exit", "symbol"]);
  assert.equal(zsh(p, { status: 1 }).right, "keep");
  assert.doesNotMatch(generate(p).Zsh, /RPROMPT/);
});

test("a disabled Right side puts everything on the left", () => {
  const p = project(["directory", "right", "exit"]);
  p.components[1].enabled = false;
  const out = zsh(p, { status: 2 });
  assert.equal(out.right, "keep");
  assert.equal(out.left, preview(p, ctx(out.cwd, 2)).left);
  assert.match(out.left, /\[2\]$/);
});

test("New line on the right and a second Right side are ignored, with reasons", () => {
  const p = project(["directory", "right", "exit", "newline", "right", "symbol"]);
  const out = zsh(p, { status: 1 });
  const want = preview(p, ctx(out.cwd, 1));
  assert.deepEqual({ left: out.left, right: out.right }, want);
  assert.equal(out.right, " [1]→");
  const notes = layout(p, ctx("", 1)).map((c) => c.hidden);
  assert.equal(notes[3], "The right side is one line");
  assert.equal(notes[4], "Only the first Right side counts");
});

test("an empty right side explains how to fill it", () => {
  const p = project(["directory", "symbol", "right"]);
  assert.equal(
    layout(p, ctx("")).at(-1).hidden,
    "Drag parts below this row to show them on the right",
  );
  const out = zsh(p);
  assert.equal(out.right, "");
  execFileSync("zsh", ["-fn"], { input: generate(p).Zsh });
});
