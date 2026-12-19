import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { create, migrate, parse, part, segments, took } from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

// Project with only Duration (at the given threshold), exit status and symbol.
function timed(threshold) {
  const p = create(migrate(Glacier), "empty");
  p.components = [
    { ...part(p, "duration", "d"), threshold },
    part(p, "exit", "e"),
    part(p, "symbol", "s"),
  ];
  return p;
}
// Run the generated code in a disposable zsh -f. `steps` runs after loading;
// each `show` prints the expanded prompt without colors.
function run(p, steps) {
  const cwd = mkdtempSync(tmpdir() + "/shellcoat-");
  try {
    const out = execFileSync("zsh", ["-f"], {
      cwd,
      encoding: "utf8",
      input:
        generate(p).Zsh +
        // zsh -f reading stdin runs preexec before every line, so the tests
        // unregister it and call _shellcoat_preexec themselves.
        "add-zsh-hook -d preexec _shellcoat_preexec\n_shellcoat_start=0\n" +
        'show() { _shellcoat_prompt; print -r -- "${(%)PROMPT}" }\n' +
        "status_of() { return $1 }\n" +
        steps,
    });
    return out.replace(/\x1b\[[\d;]*m/g, "").trimEnd().split("\n");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
// Pretend the previous command started `seconds` ago, then finished with `status`.
const ran = (seconds, status = 0) =>
  `_shellcoat_start=$(( EPOCHREALTIME - ${seconds} ))\nstatus_of ${status}\nshow\n`;
const preview = (p, duration, status = 0) =>
  segments(p, { path: "~", branch: "", dirty: false, status, duration })
    .filter((c) => !c.hidden)
    .map((c) => c.value)
    .join("");

test("duration format matches between preview and Zsh", () => {
  assert.equal(took(0), "0.0s");
  assert.equal(took(4.29), "4.2s");
  assert.equal(took(59.99), "59.9s");
  assert.equal(took(60), "1m 0s");
  assert.equal(took(75.8), "1m 15s");
  assert.equal(took(3725), "62m 5s");
});

test("threshold: zero, exact, below and above", () => {
  // Zero shows every timed command, even an instant one.
  assert.deepEqual(run(timed(0), ran(0)), [preview(timed(0), 0)]);
  // Exactly the threshold shows; just under it hides.
  assert.deepEqual(run(timed(3), ran(3)), [preview(timed(3), 3)]);
  assert.deepEqual(run(timed(3), ran(2.8)), [preview(timed(3), 2.8)]);
  assert.equal(preview(timed(3), 2.8), "→");
  // Above a minute switches to minutes and seconds.
  assert.deepEqual(run(timed(3), ran(75.2)), [preview(timed(3), 75.2)]);
  assert.equal(preview(timed(3), 75.2), " 1m 15s→");
  // Fractional thresholds compare as numbers.
  assert.deepEqual(run(timed(0.5), ran(0.6)), [preview(timed(0.5), 0.6)]);
});

test("exit status is captured before timing work, and failures still time", () => {
  assert.deepEqual(run(timed(3), ran(4.2, 1)), [preview(timed(3), 4.2, 1)]);
  assert.equal(preview(timed(3), 4.2, 1), " 4.2s [1]→");
});

test("no command since the last prompt hides the duration", () => {
  // First prompt of a session, then a slow command, then an empty Return.
  const lines = run(timed(0), "show\n" + ran(5) + "show\n");
  assert.deepEqual(lines, [preview(timed(0)), preview(timed(0), 5), preview(timed(0))]);
});

test("real preexec hook records the start time", () => {
  const [line] = run(timed(0), "_shellcoat_preexec\nsleep 0.25\nshow\n");
  assert.match(line, /^ 0\.[2-9]s→$/);
});

test("timing code is only emitted when Duration is enabled", () => {
  const p = timed(3);
  assert.match(generate(p).Zsh, /add-zsh-hook preexec/);
  p.components[0].enabled = false;
  assert.doesNotMatch(generate(p).Zsh, /preexec|EPOCHREALTIME|datetime/);
  execFileSync("zsh", ["-fn"], { input: generate(timed(2.5)).Zsh });
});

test("thresholds are validated and older v2 drafts load with a default", () => {
  const p = timed(3);
  for (const threshold of [-1, 3601, 0.25, "3", NaN])
    assert.throws(() =>
      parse(
        JSON.stringify({
          ...p,
          components: [{ ...p.components[0], threshold }],
        }),
      ),
    );
  const old = JSON.parse(JSON.stringify(p));
  for (const c of old.components) delete c.threshold;
  assert.deepEqual(
    parse(JSON.stringify(old)).components.map((c) => c.threshold),
    [3, 3, 3],
  );
});
