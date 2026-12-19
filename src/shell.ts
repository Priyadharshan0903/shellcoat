import { ansiNames, swatchInk } from "./ansi.ts";
import { demoAt, demos, packages, runtimes, type Runtime } from "./runtimes.ts";
import type { Context, Kind } from "./project.ts";

/**
 * A pretend shell for the preview. It knows a fixed set of commands that
 * change what a prompt would show: folder, Git state, exit status, how long
 * the command took and SSH. Input is treated as plain text. Nothing is
 * evaluated or executed, and every name is fictional.
 */

// Store roles instead of RGB values so past output follows palette edits.
const slots = {
  red: 1, green: 2, yellow: 3, magenta: 5, cyan: 6,
  muted: 8, brightRed: 9, brightGreen: 10, brightBlue: 12, brightWhite: 15,
};
type Tone = keyof typeof slots | "plain";
type Span = { text: string; tone: Tone; swatch?: number };
export type Line = { text: string; spans: Span[] };

export function outputStyle(span: Span, ansi: string[]) {
  if (span.swatch !== undefined) {
    const background = ansi[span.swatch];
    return { background, color: swatchInk(background) };
  }
  return { color: span.tone === "plain" ? "inherit" : ansi[slots[span.tone]] };
}
export type Repo = {
  branch: string;
  ahead: number;
  behind: number;
  staged: boolean;
  unstaged: boolean;
  untracked: boolean;
  conflicts: boolean;
};
export type Shell = {
  /** What the prompt shows right now. Simulated values edit this directly. */
  ctx: Context;
  /** Each sample project has its own checkout. */
  repos: Record<Runtime, Repo>;
  /** The local session to return to after `exit` from SSH. */
  local?: Shell;
  /** The most recent user-defined folder and its independent Git state. */
  custom?: { path: string; repo: Repo };
};
export type Result = { shell: Shell; output: Line[]; clear?: boolean };

export const REPO = demos.go.path;
const web = demos.node.path;
const analysis = demos.python.path;
export const LIMIT = 200;
const folders: Record<string, string[]> = {
  "~": ["Desktop", "dev"],
  "~/Desktop": ["design notes.md", "projects"],
  "~/dev": ["shellcoat", "web", "analysis"],
  [web]: ["README.md", "package.json", ".nvmrc", "src"],
  [web + "/src"]: ["app.js", "app.test.js"],
  [analysis]: ["README.md", "pyproject.toml", ".python-version", "src"],
  [analysis + "/src"]: ["model.py", "test_model.py"],
  [REPO]: ["README.md", "go.mod", "main_test.go", "src", "todo.md"],
  [REPO + "/src"]: ["main.tsx", "shell.ts"],
};
const files: Record<string, string> = {
  [web + "/src/app.js"]: 'export const title = "Navigation";',
  [web + "/src/app.test.js"]: 'import { title } from "./app.js";\nconsole.assert(title === "Navigation");',
  [analysis + "/src/model.py"]: "def predict(x):\n    return 2 * x",
  [analysis + "/src/test_model.py"]: "from model import predict\nassert predict(2) == 4",
  [web + "/.nvmrc"]: "v" + demos.node.version,
  [web + "/package.json"]: JSON.stringify({ name: "web", version: packages.node.version, scripts: { test: "node --test" } }),
  [web + "/README.md"]: "# Web\nRun npm test to check the navigation.",
  [analysis + "/.python-version"]: demos.python.version,
  [analysis + "/pyproject.toml"]: '[project]\nname = "analysis"\nversion = "' + packages.python.version + '"',
  [analysis + "/README.md"]: "# Analysis\nRun pytest to check the model.",
  [REPO + "/go.mod"]: "module example.org/shellcoat\n\ngo " + demos.go.version,
  [REPO + "/README.md"]: "# shellcoat\nA pretend project for the preview.",
  [REPO + "/todo.md"]: "- try git add .\n- try go test ./...",
};
// Quick commands take a moment; this is what Duration would measure.
const QUICK = 0.1;

const testCommands: Record<Runtime, string> = {
  go: "go test ./...",
  node: "npm test",
  python: "pytest",
};

/** Offer commands that make sense for the active checkout. */
export function suggestions(path: string, projects: Runtime[], active: Kind[] = projects) {
  const runtime = demoAt(path);
  const commands: string[] = [];
  if (active.includes("jobs")) commands.push("sleep 5 &", "jobs", "wait");
  if (active.includes("ahead") || active.includes("behind"))
    commands.push("git fetch", "git pull --rebase", "git push");
  if (active.includes("package") && runtime && runtime !== "go") {
    const root = demos[runtime].path;
    commands.push("cat " + (path === root ? "" : root + "/") + packages[runtime].file);
  }
  if (runtime && active.includes(runtime)) {
    const root = demos[runtime].path;
    const file = runtimes[runtime].pins[0];
    commands.push("cat " + (path === root ? file : root + "/" + file));
  }
  if (runtime) commands.push(testCommands[runtime]);
  else if (!projects.length) commands.push("cd " + REPO);
  if (runtime) commands.push("git add .", "git commit -m wip");
  commands.push("false", "sleep 5", "colors", "ls");
  if (runtime) commands.push("git status", "git diff");
  commands.push(
    "touch notes.md",
    "vim README.md",
    "git merge feature",
    "ssh build-box",
  );
  if (!projects.length) commands.push("cd ~");
  return commands;
}

const span = (text: string, tone: Tone = "plain"): Span => ({ text, tone });
const rich = (...spans: Span[]): Line => ({
  text: spans.map((s) => s.text).join(""),
  spans,
});
const line = (text: string, tone: Tone = "plain") => rich(span(text, tone));

/** Prompt context for a folder, using the remembered repository state. */
function at(ctx: Context, shell: Shell, path: string): Context {
  const custom = shell.custom?.path === path ? shell.custom.repo : undefined;
  const runtime = demoAt(path);
  const repo = runtime ? shell.repos[runtime] : custom;
  const flags = {
    staged: !!repo?.staged,
    unstaged: !!repo?.unstaged,
    untracked: !!repo?.untracked,
    conflicts: !!repo?.conflicts,
  };
  return {
    ...ctx,
    path,
    packageVersion: runtime && runtime !== "go" ? packages[runtime].version : undefined,
    ahead: repo?.ahead ?? 0,
    behind: repo?.behind ?? 0,
    versions: runtime ? { [runtime]: demos[runtime].version } : {},
    branch: repo?.branch ?? "",
    ...flags,
    dirty: Object.values(flags).some(Boolean),
  };
}

export function start(): Shell {
  const checkout = (branch: string): Repo => ({
    branch,
    ahead: 0,
    behind: 0,
    staged: false,
    unstaged: false,
    untracked: false,
    conflicts: false,
  });
  const ctx: Context = {
    path: "~/Desktop",
    branch: "",
    dirty: false,
    status: 0,
    ssh: false,
    user: "dev",
    host: "laptop",
  };
  return {
    ctx,
    repos: {
      node: checkout(demos.node.branch),
      go: checkout(demos.go.branch),
      python: checkout(demos.python.branch),
    },
  };
}

/** The opening session: move into the project, edit a file, hit an error. */
export const opening = ["cd ~/dev/shellcoat", "vim README.md", "cat todo.txt"];

function resolve(from: string, target: string) {
  if (!target || target === "~") return "~";
  let parts = target.startsWith("~")
    ? target.split("/")
    : [...from.split("/"), ...target.split("/")];
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === ".") continue;
    if (p === "..") {
      if (out.length > 1) out.pop();
    } else out.push(p);
  }
  parts = out;
  return parts.join("/") || "~";
}

/** Remember Git changes made while in the repository. */
function remember(s: Shell, ctx: Context): Shell {
  const repo = {
    branch: ctx.branch,
    ahead: ctx.ahead ?? 0,
    behind: ctx.behind ?? 0,
    staged: !!ctx.staged,
    unstaged: !!ctx.unstaged,
    untracked: !!ctx.untracked,
    conflicts: !!ctx.conflicts,
  };
  const runtime = demoAt(ctx.path);
  if (!runtime) {
    if (!ctx.branch && ctx.path !== s.custom?.path) return { ...s, ctx };
    return { ...s, ctx, custom: { path: ctx.path, repo } };
  }
  return { ...s, ctx, repos: { ...s.repos, [runtime]: repo } };
}

/** Manual controls and typed commands share one simulated session. */
export function simulate(s: Shell, delta: Partial<Context>): Shell {
  if (delta.ssh === false && s.local) return s.local;
  if (delta.ssh && !s.ctx.ssh) {
    s = { ...s, local: s, ctx: { ...s.ctx, jobs: 0, host: "build-box" } };
  }
  const base = delta.path !== undefined && delta.path !== s.ctx.path
    ? at(s.ctx, s, delta.path)
    : s.ctx;
  const ctx = { ...base, ...delta };
  if (ctx.branch !== base.branch) {
    ctx.ahead = delta.ahead ?? 0;
    ctx.behind = delta.behind ?? 0;
  }
  if (!ctx.branch) {
    ctx.ahead = ctx.behind = 0;
    ctx.staged = ctx.unstaged = ctx.untracked = ctx.conflicts = false;
  }
  ctx.dirty = !!(ctx.staged || ctx.unstaged || ctx.untracked || ctx.conflicts);
  return remember(s, ctx);
}

export function run(s: Shell, raw: string): Result {
  const input = raw.slice(0, LIMIT).trim();
  const words = input.split(/\s+/).filter(Boolean);
  const [cmd = "", ...args] = words;
  let ctx: Context = { ...s.ctx, status: 0, duration: QUICK };
  const out: Line[] = [];
  const fail = (text: string, status = 1) => {
    out.push(line(text, "red"));
    ctx.status = status;
  };
  const git = !!ctx.branch;
  const here = Object.hasOwn(folders, ctx.path) ? folders[ctx.path] : undefined;
  const runtime = demoAt(ctx.path);
  const manifest = runtime === "node" ? "package.json" :
    runtime === "python" ? "pyproject.toml" : "go.mod";

  switch (cmd) {
    case "":
      // An empty Return: no command ran, so nothing is timed.
      return { shell: { ...s, ctx: { ...s.ctx, duration: undefined } }, output: [] };
    case "help":
      out.push(
        line("This pretend terminal changes what your prompt shows. Try:", "muted"),
        line("  colors · show all 16 ANSI colors", "cyan"),
        line("  cd ~/dev/shellcoat · ls · cat README.md · touch notes.md"),
        line("  git diff · git status · git diff --staged"),
        line("  cd ~/dev/web · node -v · npm test · cat .nvmrc"),
        line("  cd ~/dev/analysis · python --version · pytest"),
        line("  vim README.md · git add . · git commit -m wip · git status"),
        line("  git fetch · git pull --rebase · git push"),
        line("  sleep 5 & · jobs · wait (finish all simulated jobs)"),
        line("  git switch -c feature · git merge feature · git merge --abort"),
        line("  false · sleep 5 · go test ./... · ssh build-box · exit · clear"),
        line("Nothing here runs on your computer.", "muted"),
      );
      break;
    case "clear":
      return { shell: { ...s, ctx }, output: [], clear: true };
    case "pwd":
      out.push(line(ctx.path.replace(/^~/, "/home/" + (ctx.user || "dev"))));
      break;
    case "colors":
      for (const start of [0, 8]) {
        const chips = ansiNames.slice(start, start + 8).map((_, i) => ({
          ...span(String(start + i).padStart(2, " ") + " "),
          swatch: start + i,
        }));
        out.push(rich(span(start ? "Bright  " : "Normal  "), ...chips));
      }
      break;
    case "ls":
      if (here) out.push(rich(...here.map((name, i) =>
        span((i ? "   " : "") + name, Object.hasOwn(folders, ctx.path + "/" + name)
          ? "brightBlue" : name.startsWith(".") ? "muted" : "plain")
      )));
      else out.push(line("(empty)", "muted"));
      break;
    case "cd": {
      const to = resolve(ctx.path, args[0] ?? "~");
      if (to !== "~" && !folders[to] && to !== s.custom?.path && !ctx.ssh) {
        fail("cd: no such file or directory: " + (args[0] ?? ""));
        break;
      }
      ctx = at(ctx, s, to);
      break;
    }
    case "cat": {
      const file = args[0] ?? "";
      const text = files[resolve(ctx.path, file)];
      if (text !== undefined) out.push(...text.split("\n").map((t) => line(t)));
      else fail("cat: " + file + ": No such file or directory");
      break;
    }
    case "echo":
      out.push(line(args.join(" ")));
      break;
    case "touch":
      if (!args.length) fail("usage: touch <file>");
      else if (git) ctx = { ...ctx, untracked: true, dirty: true };
      break;
    case "vim":
    case "nano":
    case "code":
      if (!args.length) fail("usage: " + cmd + " <file>");
      else {
        out.push(line("(pretend edit of " + args[0] + " saved)", "muted"));
        if (git) ctx = { ...ctx, unstaged: true, dirty: true };
      }
      break;
    case "true":
      break;
    case "false":
      ctx.status = 1;
      break;
    case "sleep": {
      const n = Number(args[0]);
      if (!Number.isFinite(n) || n < 0 || n > 86400) fail("sleep: invalid time");
      else if (args[1] === "&") {
        ctx.jobs = (ctx.jobs ?? 0) + 1;
        out.push(line("[" + ctx.jobs + "] sleep " + n + " · type wait to finish", "muted"));
      } else ctx.duration = n;
      break;
    }
    case "jobs":
      out.push(line("Background jobs: " + (ctx.jobs ?? 0), "muted"));
      break;
    case "wait":
      ctx.jobs = 0;
      break;
    case "node":
    case "python":
    case "python3":
    case "go": {
      const language = cmd === "python3" ? "python" : cmd;
      if (cmd === "go" && args[0] === "test") {
        ctx.duration = 4.2;
        out.push(
          rich(span("--- FAIL:", "brightRed"), span(" TestPrompt (4.20s)")),
          rich(span("    main_test.go:12:", "cyan"), span(" want 2 lines, got 1")),
          line("FAIL", "red"),
        );
        ctx.status = 1;
      } else if (args[0] === "--version" || args[0] === "-v" ||
                 (cmd === "go" && args[0] === "version")) {
        const version = demos[language].version;
        out.push(line(language === "node" ? "v" + version :
          language === "go" ? "go version go" + version + ".0 darwin/arm64" :
          "Python " + version));
      } else fail("Try " + cmd + (cmd === "go" ? " version" : " --version"), 2);
      break;
    }
    case "pytest":
      ctx.duration = 0.6;
      out.push(rich(span("6 passed", "brightGreen"), span(" in 0.60s", "green")));
      break;
    case "npm":
      if (args[0] !== "test") {
        fail("Only " + cmd + " test is pretend-able here", 2);
        break;
      }
      ctx.duration = 1.2;
      out.push(rich(span("✔ ", "green"), span("navigation renders")), line("1 test passed", "brightGreen"));
      break;
    case "ssh":
      if (ctx.ssh) {
        fail("ssh: already connected to " + ctx.host);
        break;
      }
      if (!args[0]) {
        fail("usage: ssh <host>", 255);
        break;
      }
      out.push(line("Last login: Fri Dec 19 09:12 from laptop", "muted"));
      return {
        shell: {
          ...s,
          local: s,
          ctx: {
            ...at(ctx, s, REPO),
            ssh: true,
            jobs: 0,
            user: args[0].includes("@") ? args[0].split("@")[0] : "dev",
            host: args[0].replace(/^[^@]*@/, ""),
            duration: 0.8,
          },
        },
        output: out,
      };
    case "exit":
    case "logout":
      if (!ctx.ssh || !s.local) {
        out.push(line("This is a pretend terminal, so there is nothing to exit.", "muted"));
        break;
      }
      out.push(line("Connection to " + ctx.host + " closed.", "muted"));
      return {
        shell: { ...s.local, ctx: { ...s.local.ctx, status: 0, duration: QUICK } },
        output: out,
      };
    case "git": {
      if (!git) {
        fail("fatal: not a git repository (or any of the parent directories): .git", 128);
        break;
      }
      const [sub = "", ...rest] = args;
      if (sub === "diff") {
        const staged = rest.includes("--staged") || rest.includes("--cached");
        if (ctx.conflicts) out.push(line("* Unmerged path " + manifest, "yellow"));
        if (staged ? ctx.staged : ctx.unstaged) {
          const file = staged ? "notes.md" : "README.md";
          out.push(
            line("diff --git a/" + file + " b/" + file, "brightWhite"),
            line(staged ? "--- /dev/null" : "--- a/" + file, "brightWhite"),
            line("+++ b/" + file, "brightWhite"),
            line(staged ? "@@ -0,0 +1 @@" : "@@ -1 +1 @@", "cyan"),
          );
          if (!staged) out.push(line("-# Getting started", "red"));
          out.push(line(staged ? "+Review the release" : "+# Quick start", "green"));
        }
      } else if (sub === "status") {
        out.push(rich(span("On branch "), span(ctx.branch, "cyan")));
        if (ctx.ahead || ctx.behind)
          out.push(line("Upstream · ahead " + (ctx.ahead ?? 0) + ", behind " + (ctx.behind ?? 0)));
        if (ctx.conflicts) out.push(line("both modified:   " + manifest, "magenta"));
        if (ctx.staged) out.push(line("new file:   notes.md", "green"));
        if (ctx.unstaged) out.push(line("modified:   README.md", "red"));
        if (ctx.untracked) out.push(line("untracked:  notes.md", "yellow"));
        if (!ctx.dirty) out.push(line("nothing to commit, working tree clean", "muted"));
      } else if (sub === "add") {
        if (!rest.length) fail("Nothing specified, nothing added.");
        else ctx = { ...ctx, staged: ctx.staged || ctx.unstaged || ctx.untracked, unstaged: false, untracked: false };
      } else if (sub === "commit") {
        if (ctx.conflicts) fail("error: Committing is not possible because you have unmerged files.");
        else if (!ctx.staged) fail("nothing added to commit but untracked files present");
        else {
          out.push(line("[" + ctx.branch + " 1a2b3c4] " + (rest.slice(1).join(" ") || "wip"), "muted"));
          ctx = { ...ctx, staged: false, ahead: (ctx.ahead ?? 0) + 1 };
        }
      } else if (sub === "switch" || sub === "checkout") {
        const name = rest.find((r) => !r.startsWith("-"));
        if (!name || !/^[\w./-]{1,60}$/.test(name)) fail("fatal: invalid branch name");
        else {
          if (name !== ctx.branch) ctx = { ...ctx, branch: name, ahead: 0, behind: 0 };
          out.push(line("Switched to " + (rest.includes("-c") || rest.includes("-b") ? "a new branch" : "branch") + " '" + name + "'", "muted"));
        }
      } else if (sub === "merge") {
        if (rest[0] === "--abort") ctx = { ...ctx, conflicts: false };
        else if (!rest[0]) fail("fatal: No remote for the current branch.");
        else {
          out.push(line("Auto-merging " + manifest), line("CONFLICT (content): Merge conflict in " + manifest, "red"));
          ctx = { ...ctx, conflicts: true, status: 1 };
        }
      } else if (sub === "fetch") {
        ctx.behind = (ctx.behind ?? 0) + 1;
        out.push(line("One new simulated upstream commit.", "muted"));
      } else if (sub === "pull") {
        if (ctx.conflicts) fail("Resolve conflicts before pulling.");
        else if (ctx.behind && ctx.ahead && !rest.includes("--rebase"))
          fail("Branches have diverged. Try git pull --rebase.");
        else {
          out.push(line(ctx.behind ? "Upstream changes applied." : "Already up to date.", "muted"));
          ctx.behind = 0;
        }
      } else if (sub === "push") {
        if (ctx.behind) fail("Push rejected. Try git pull --rebase first.");
        else {
          out.push(line(ctx.ahead ? "Pushed local commits." : "Everything up to date.", "muted"));
          ctx.ahead = 0;
        }
      } else fail("git: '" + sub + "' is not pretend-able here. Try help.", 1);
      ctx.dirty = !!(ctx.staged || ctx.unstaged || ctx.untracked || ctx.conflicts);
      break;
    }
    default:
      fail("zsh: command not found: " + cmd, 127);
      out.push(line("Type help to see what this pretend terminal knows.", "muted"));
  }
  return { shell: remember(s, ctx), output: out };
}
