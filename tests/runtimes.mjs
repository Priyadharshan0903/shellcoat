import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generate } from "../src/lib/generate.ts";
import {
  create,
  layout,
  migrate,
  parse,
  part,
  restyle,
} from "../src/lib/project.ts";
import { demos, runtimeKinds } from "../src/lib/runtimes.ts";
import { start, run, simulate, suggestions } from "../src/lib/shell.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const sample = () => create(migrate(Glacier), "projects");
function prompt(...kinds) {
  const p = create(migrate(Glacier), "empty");
  p.components = kinds.map((k) => part(p, k));
  return p;
}
function temp(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "shellcoat project % ")));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function expanded(p, cwd, commands = "show", env = {}) {
  const input =
    generate(p).Zsh +
    [
      "show() {",
      "  false",
      "  _shellcoat_prompt",
      '  print -r -- "${(%)PROMPT}|${(%)RPROMPT}"',
      "}",
      commands,
      "",
    ].join("\n");
  return execFileSync("zsh", ["-f"], {
    cwd,
    input,
    timeout: 5000,
    encoding: "utf8",
    env: { ...process.env, TERM: "xterm-256color", ...env },
  })
    .replace(/\x1b\[[\d;]*m/g, "")
    .split("\n")
    .slice(0, -1);
}
function visible(p, ctx) {
  return layout(p, ctx)
    .filter((c) => !c.hidden)
    .map((c) => c.value)
    .join("");
}

test("each demo project shows its version, commands and independent checkout", () => {
  let s = start();
  const p = sample();
  const commands = { node: "npm test", go: "go test ./...", python: "pytest" };
  const pins = { node: ".nvmrc", go: "go.mod", python: ".python-version" };
  for (const k of runtimeKinds) {
    s = run(s, "cd " + demos[k].path).shell;
    assert.equal(s.ctx.branch, demos[k].branch);
    assert.equal(s.ctx.dirty, false);
    assert.ok(
      run(s, "cat " + pins[k]).output.some((l) =>
        l.text.includes(demos[k].version),
      ),
    );
    assert.equal(run(s, commands[k]).shell.ctx.status, k === "go" ? 1 : 0);
    s = run(s, "git switch -c topic-" + k).shell;
    s = run(s, "touch notes.md").shell;
    s = run(s, "cd src").shell;
    const [fileCommand, testCommand] = suggestions(s.ctx.path, runtimeKinds);
    assert.equal(testCommand, commands[k]);
    assert.ok(
      run(s, fileCommand).output.some((l) => l.text.includes(demos[k].version)),
    );
    const parts = layout(p, s.ctx).filter(
      (c) => runtimeKinds.includes(c.kind) && !c.hidden,
    );
    assert.deepEqual(
      parts.map((c) => c.kind),
      [k],
    );
    assert.ok(parts[0].value.endsWith(demos[k].version));
  }
  for (const k of runtimeKinds) {
    s = run(s, "cd " + demos[k].path).shell;
    assert.equal(s.ctx.branch, "topic-" + k);
    assert.equal(s.ctx.untracked, true);
  }
  const remote = run(s, "ssh ops@build-box").shell;
  assert.deepEqual(remote.ctx.versions, { go: demos.go.version });
  assert.deepEqual(run(remote, "exit").shell.ctx.versions, s.ctx.versions);
  assert.equal(visible(p, run(s, "cd ~").shell.ctx), "~ → ");
  assert.deepEqual(simulate(s, { path: "~/dev/web/src" }).ctx.versions, {
    node: demos.node.version,
  });
  assert.deepEqual(simulate(s, { path: "~/dev/web-old" }).ctx.versions, {});
});

test("the project example round trips and fake versions never reach exports", () => {
  const p = restyle(sample(), "words");
  const output = generate(p);
  assert.deepEqual(parse(output.JSON), p);
  for (const demo of Object.values(demos)) {
    assert.ok(!JSON.stringify(output).includes(demo.path));
    assert.ok(!JSON.stringify(output).includes(demo.version));
  }
  assert.equal(output.Ghostty, generate(migrate(Glacier)).Ghostty);
});

test("real Zsh and preview agree across projects, subdirectories and home", (t) => {
  const dir = temp(t);
  const p = prompt("node", "go", "python", "exit");
  const files = { node: ".nvmrc", go: "go.mod", python: ".python-version" };
  const expected = [];
  const commands = [];
  for (const k of runtimeKinds) {
    const root = join(dir, k);
    mkdirSync(join(root, "src"), { recursive: true });
    const shell = run(start(), "cd " + demos[k].path).shell;
    const ctx = shell.ctx;
    writeFileSync(
      join(root, files[k]),
      run(shell, "cat " + files[k])
        .output.map((l) => l.text)
        .join("\n"),
    );
    commands.push("cd " + k + "/src", "show", "cd ../..", "show");
    expected.push(visible(p, { ...ctx, status: 1 }) + "|", " [1]|");
  }
  assert.deepEqual(
    expanded(p, dir, commands.join("\n"), { HOME: dir }),
    expected,
  );
});

test("nearest declarations win, multiple languages coexist, and Git roots stop discovery", (t) => {
  const dir = temp(t);
  const nested = join(dir, "nested");
  mkdirSync(nested);
  const p = prompt("node", "go", "python");
  writeFileSync(join(dir, ".node-version"), "20.18.0\n");
  writeFileSync(join(dir, "go.work"), "go 1.23.1 // language\n");
  writeFileSync(join(dir, ".python-version"), "3.12.2\n");
  writeFileSync(join(nested, ".nvmrc"), "v22\r\n");
  assert.deepEqual(expanded(p, nested), [" Node 22 Go 1.23.1 Python 3.12.2|"]);
  execFileSync("git", ["init", "-q"], { cwd: nested });
  assert.deepEqual(expanded(p, nested), [" Node 22|"]);
  assert.deepEqual(expanded(p, dir, "show", { HOME: dir }), ["|"]);
});

test("markers show only labels, nonnumeric pins are inert and symlinks are skipped", (t) => {
  const dir = temp(t);
  const p = prompt("node", "go", "python");
  writeFileSync(join(dir, "package.json"), '{"version":"8.9.0"}');
  writeFileSync(join(dir, "pyproject.toml"), '[project]\nversion = "1.0"');
  writeFileSync(
    join(dir, "go.mod"),
    "module example.invalid\ngo $(touch unexpected)",
  );
  assert.deepEqual(expanded(p, dir), [" Node Go Python|"]);
  writeFileSync(join(dir, ".nvmrc"), "$(touch unexpected) %F{red}");
  writeFileSync(join(dir, ".python-version"), "3.12; touch unexpected");
  assert.deepEqual(expanded(p, dir), [" Node Go Python|"]);
  assert.equal(existsSync(join(dir, "unexpected")), false);
  rmSync(join(dir, ".nvmrc"));
  writeFileSync(join(dir, "elsewhere"), "22.3.1");
  symlinkSync(join(dir, "elsewhere"), join(dir, ".nvmrc"));
  p.components[0].text = "";
  assert.deepEqual(expanded(p, dir), [" Go Python|"]);
});

test("one scan serves duplicates on both sides and disabled languages cost nothing", (t) => {
  const dir = temp(t);
  const p = prompt("python", "node", "right", "python");
  p.components[1].enabled = false;
  p.components[0].text = "Py %F ' $HOME";
  p.components[3].text = "";
  writeFileSync(join(dir, ".python-version"), "3.13");
  assert.deepEqual(expanded(p, dir), [" Py %F ' $HOME 3.13| 3.13"]);
  const code = generate(p).Zsh;
  assert.equal(code.match(/read -r -k/g).length, 1);
  assert.doesNotMatch(
    code,
    /command |go\.mod|nvmrc|node-version|package\.json/,
  );
  assert.doesNotMatch(
    generate(prompt("directory")).Zsh,
    /sc_dir|python-version|nvmrc|go\.mod/,
  );
});

test("bounded search stops after twelve directories and responds to file edits", (t) => {
  const root = temp(t);
  const p = prompt("node");
  writeFileSync(join(root, ".nvmrc"), "20");
  const nested = join(root, ...Array(12).fill("sub"));
  mkdirSync(nested, { recursive: true });
  assert.deepEqual(expanded(p, nested), ["|"]);
  assert.deepEqual(
    expanded(
      p,
      root,
      ["show", "print 22.1 > .nvmrc", "show", "cd sub", "show"].join("\n"),
    ),
    [" Node 20|", " Node 22.1|", " Node 22.1|"],
  );
});

test("Package shows the nearest release separately from a language pin", (t) => {
  const root = temp(t);
  mkdirSync(join(root, "src"));
  const p = prompt("node", "python", "package", "right", "package");
  const web = run(start(), "cd ~/dev/web").shell;
  const analysis = run(start(), "cd ~/dev/analysis").shell;
  for (const [s, file] of [
    [web, "package.json"],
    [analysis, "pyproject.toml"],
  ]) {
    const cwd = s === web ? root : join(root, "src");
    const data = run(s, "cat " + file)
      .output.map((l) => l.text)
      .join("\n");
    writeFileSync(join(cwd, file), data);
    const release = " v" + s.ctx.packageVersion;
    assert.equal(visible(prompt("package"), s.ctx), release);
    assert.deepEqual(expanded(p, cwd), [
      (s === web ? " Node" : " Node Python") + release + "|" + release,
    ]);
    assert.ok(!JSON.stringify(generate(p)).includes(s.ctx.packageVersion));
  }
  writeFileSync(
    join(root, "src", "pyproject.toml"),
    '[tool.demo]\nversion="7"',
  );
  assert.deepEqual(expanded(prompt("package"), join(root, "src")), ["|"]);
});

test("package cache refreshes after same-size edits and ignores unsafe data", (t) => {
  const root = temp(t);
  const file = join(root, "package.json");
  const p = prompt("package");
  writeFileSync(file, '{"version":"1.0.0-rc.1"}');
  writeFileSync(join(root, "json.py"), 'open("unexpected","w").close()');
  const commands = [
    "show",
    "show",
    'print -nr -- \'{"version":"2.0.0-rc.2"}\' > package.json',
    "show",
  ];
  assert.deepEqual(
    expanded(p, root, commands.join("\n"), { PYTHONPATH: root }),
    [" v1.0.0-rc.1|", " v1.0.0-rc.1|", " v2.0.0-rc.2|"],
  );
  for (const data of [
    '{"nested":{"version":"1"}}',
    '{"version":"1$(touch unexpected)%F{red}"}',
    '{"version":"1\\n2"}',
    '{"version":1}',
    "{",
    '{"version":"1"}' + " ".repeat(262144),
  ]) {
    writeFileSync(file, data);
    assert.deepEqual(expanded(p, root), ["|"]);
  }
  assert.equal(existsSync(join(root, "unexpected")), false);
  rmSync(file);
  symlinkSync(join(root, "other"), file);
  writeFileSync(join(root, "other"), '{"version":"9"}');
  assert.deepEqual(expanded(p, root), ["|"]);
});

test("jobs follow the shell and disappear after wait in real Zsh", (t) => {
  const p = prompt("jobs", "right", "jobs");
  const commands = [
    "unsetopt bgnice",
    "show",
    "sleep 0.4 &",
    "show",
    "sleep 0.4 &",
    "show",
    "wait",
    "show",
  ];
  assert.deepEqual(expanded(p, temp(t), commands.join("\n")), [
    "|",
    " jobs 1| jobs 1",
    " jobs 2| jobs 2",
    "|",
  ]);
});

test("simulated upstream counts stay in the checkout and jobs stay in the session", () => {
  const p = create(migrate(Glacier), "activity");
  assert.deepEqual(parse(generate(p).JSON), p);
  let s = start();
  const play = (...commands) => {
    for (const command of commands) s = run(s, command).shell;
    return visible(p, s.ctx);
  };
  assert.match(
    play(
      "cd ~/dev/web",
      "touch a",
      "git add .",
      "git commit -m wip",
      "git fetch",
      "sleep 5 &",
    ),
    / ↑1 ↓1 jobs 1/,
  );
  assert.equal(run(s, "git push").shell.ctx.status, 1);
  assert.doesNotMatch(play("cd ~/dev/analysis"), /↑|↓/);
  assert.equal(s.ctx.jobs, 1);
  assert.equal(run(s, "ssh build-box").shell.ctx.jobs, 0);
  assert.match(play("cd ~/dev/web/src", "git pull --rebase"), / ↑1 jobs 1/);
  assert.doesNotMatch(play("git push", "wait"), /↑|↓|jobs/);
  s = simulate(s, { ahead: 3, behind: 2, jobs: 4 });
  assert.match(play("cd .."), / ↑3 ↓2 jobs 4/);
  assert.match(play("cd ~"), /^~ jobs 4/);
});

test("disabled parts add no package, job or upstream checks", () => {
  const p = prompt("ahead", "behind", "jobs", "package");
  p.components.forEach((c) => (c.enabled = false));
  assert.doesNotMatch(generate(p).Zsh, /rev-list|%j|python3|zstat|sc_dir/);
});
