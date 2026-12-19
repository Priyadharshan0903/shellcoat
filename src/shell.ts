import type { Context } from "./project.ts";

/**
 * A pretend shell for the preview. It knows a fixed set of commands that
 * change what a prompt would show: folder, Git state, exit status, how long
 * the command took and SSH. Input is treated as plain text. Nothing is
 * evaluated or executed, and every name is fictional.
 */

export type Tone = "muted" | "red" | "green" | "plain";
export type Line = { text: string; tone: Tone };
export type Repo = {
  branch: string;
  staged: boolean;
  unstaged: boolean;
  untracked: boolean;
  conflicts: boolean;
};
export type Shell = {
  /** What the prompt shows right now. Simulated values edit this directly. */
  ctx: Context;
  /** Git state of the one pretend repository, kept while outside it. */
  repo: Repo;
  /** The local session to return to after `exit` from SSH. */
  local?: Shell;
  /** The most recent user-defined folder and its independent Git state. */
  custom?: { path: string; repo: Repo };
};
export type Result = { shell: Shell; output: Line[]; clear?: boolean };

export const REPO = "~/dev/shellcoat";
export const LIMIT = 200;
const folders: Record<string, string[]> = {
  "~": ["Desktop", "dev"],
  "~/Desktop": ["design notes.md", "projects"],
  "~/dev": ["shellcoat"],
  [REPO]: ["README.md", "go.mod", "main_test.go", "src", "todo.md"],
  [REPO + "/src"]: ["main.tsx", "shell.ts"],
};
const files: Record<string, string> = {
  [REPO + "/README.md"]: "# shellcoat\nA pretend project for the preview.",
  [REPO + "/todo.md"]: "- try git add .\n- try go test ./...",
};
// Quick commands take a moment; this is what Duration would measure.
const QUICK = 0.1;

export const suggestions = [
  "touch notes.md",
  "git add .",
  "vim README.md",
  "git commit -m wip",
  "false",
  "sleep 5",
  "go test ./...",
  "git merge feature",
  "ssh build-box",
  "cd ~",
];

const line = (text: string, tone: Tone = "plain"): Line => ({ text, tone });
const inRepo = (path: string) => path === REPO || path.startsWith(REPO + "/");

/** Prompt context for a folder, using the remembered repository state. */
function at(ctx: Context, shell: Shell, path: string): Context {
  const custom = shell.custom?.path === path ? shell.custom.repo : undefined;
  const repo = custom ?? shell.repo;
  const git = custom ? !!repo.branch : inRepo(path);
  const flags = {
    staged: git && repo.staged,
    unstaged: git && repo.unstaged,
    untracked: git && repo.untracked,
    conflicts: git && repo.conflicts,
  };
  return {
    ...ctx,
    path,
    branch: git ? repo.branch : "",
    ...flags,
    dirty: Object.values(flags).some(Boolean),
  };
}

export function start(): Shell {
  const repo: Repo = {
    branch: "main",
    staged: false,
    unstaged: false,
    untracked: false,
    conflicts: false,
  };
  const ctx: Context = {
    path: "~/Desktop",
    branch: "",
    dirty: false,
    status: 0,
    ssh: false,
    user: "dev",
    host: "laptop",
  };
  return { ctx, repo };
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
    staged: !!ctx.staged,
    unstaged: !!ctx.unstaged,
    untracked: !!ctx.untracked,
    conflicts: !!ctx.conflicts,
  };
  if (!inRepo(ctx.path)) {
    if (!ctx.branch && ctx.path !== s.custom?.path) return { ...s, ctx };
    return { ...s, ctx, custom: { path: ctx.path, repo } };
  }
  return { ...s, ctx, repo };
}

/** Manual controls and typed commands share one simulated session. */
export function simulate(s: Shell, delta: Partial<Context>): Shell {
  if (delta.ssh === false && s.local) return s.local;
  if (delta.ssh && !s.ctx.ssh) {
    s = { ...s, local: s, ctx: { ...s.ctx, host: "build-box" } };
  }
  const ctx = { ...s.ctx, ...delta };
  if (!ctx.branch) {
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
  const here = folders[ctx.path];

  switch (cmd) {
    case "":
      // An empty Return: no command ran, so nothing is timed.
      return { shell: { ...s, ctx: { ...s.ctx, duration: undefined } }, output: [] };
    case "help":
      out.push(
        line("This pretend terminal changes what your prompt shows. Try:", "muted"),
        line("  cd ~/dev/shellcoat · ls · cat README.md · touch notes.md"),
        line("  vim README.md · git add . · git commit -m wip · git status"),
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
    case "ls":
      if (here) out.push(line(here.join("   ")));
      else out.push(line("(empty)", "muted"));
      break;
    case "cd": {
      const to = resolve(ctx.path, args[0] ?? "~");
      if (to !== "~" && !folders[to] && to !== s.custom?.path && !ctx.ssh) {
        fail("cd: no such file or directory: " + (args[0] ?? ""));
        break;
      }
      ctx = at(ctx, s, to);
      if (ctx.ssh && !folders[to]) ctx.path = to;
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
      else ctx.duration = n;
      break;
    }
    case "go":
    case "npm":
      if (args[0] !== "test") {
        fail("Only " + cmd + " test is pretend-able here", 2);
        break;
      }
      ctx.duration = 4.2;
      out.push(
        line("--- FAIL: TestPrompt (4.20s)", "red"),
        line("    main_test.go:12: want 2 lines, got 1"),
        line("FAIL", "red"),
      );
      ctx.status = 1;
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
      if (sub === "status") {
        out.push(line("On branch " + ctx.branch));
        if (ctx.conflicts) out.push(line("both modified:   go.mod", "red"));
        if (ctx.staged) out.push(line("new file:   notes.md", "green"));
        if (ctx.unstaged) out.push(line("modified:   README.md", "red"));
        if (ctx.untracked) out.push(line("untracked:  notes.md", "red"));
        if (!ctx.dirty) out.push(line("nothing to commit, working tree clean", "muted"));
      } else if (sub === "add") {
        if (!rest.length) fail("Nothing specified, nothing added.");
        else ctx = { ...ctx, staged: ctx.staged || ctx.unstaged || ctx.untracked, unstaged: false, untracked: false };
      } else if (sub === "commit") {
        if (ctx.conflicts) fail("error: Committing is not possible because you have unmerged files.");
        else if (!ctx.staged) fail("nothing added to commit but untracked files present");
        else {
          out.push(line("[" + ctx.branch + " 1a2b3c4] " + (rest.slice(1).join(" ") || "wip"), "muted"));
          ctx = { ...ctx, staged: false };
        }
      } else if (sub === "switch" || sub === "checkout") {
        const name = rest.find((r) => !r.startsWith("-"));
        if (!name || !/^[\w./-]{1,60}$/.test(name)) fail("fatal: invalid branch name");
        else {
          ctx = { ...ctx, branch: name };
          out.push(line("Switched to " + (rest.includes("-c") || rest.includes("-b") ? "a new branch" : "branch") + " '" + name + "'", "muted"));
        }
      } else if (sub === "merge") {
        if (rest[0] === "--abort") ctx = { ...ctx, conflicts: false };
        else if (!rest[0]) fail("fatal: No remote for the current branch.");
        else {
          out.push(line("Auto-merging go.mod"), line("CONFLICT (content): Merge conflict in go.mod", "red"));
          ctx = { ...ctx, conflicts: true, status: 1 };
        }
      } else if (sub === "pull") out.push(line("Already up to date.", "muted"));
      else fail("git: '" + sub + "' is not pretend-able here. Try help.", 1);
      ctx.dirty = !!(ctx.staged || ctx.unstaged || ctx.untracked || ctx.conflicts);
      break;
    }
    default:
      fail("zsh: command not found: " + cmd, 127);
      out.push(line("Type help to see what this pretend terminal knows.", "muted"));
  }
  return { shell: remember(s, ctx), output: out };
}
