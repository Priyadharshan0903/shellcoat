import { ansiNames, defaultAnsi } from "./ansi.ts";
import { demos, isRuntime, runtimes, type Versions } from "./runtimes.ts";
export const key = "shellcoat.v2";
export const symbols = ["→", "❯", "$", "λ"];
export const labels = {
  host: "User & host",
  directory: "Directory",
  branch: "Git branch",
  dirty: "Dirty marker",
  staged: "Staged",
  unstaged: "Unstaged",
  untracked: "Untracked",
  conflicts: "Conflicts",
  ahead: "Ahead",
  behind: "Behind",
  node: runtimes.node.name,
  go: runtimes.go.name,
  python: runtimes.python.name,
  package: "Package",
  jobs: "Jobs",
  exit: "Exit status",
  duration: "Duration",
  symbol: "Symbol",
  literal: "Literal text",
  newline: "New line",
  right: "Right side",
};
export type Kind = keyof typeof labels;
/** Layout markers: they place other parts and have no text or color. */
export const structural = (k: Kind) => k === "newline" || k === "right";
/** Markers that each read one part of `git status --porcelain`. */
export const changes = ["staged", "unstaged", "untracked", "conflicts"] as const;
export type Change = (typeof changes)[number];
const quiet: Record<Change, string> = {
  staged: "Nothing staged · try touch notes.md then git add .",
  unstaged: "No unstaged edits · try vim README.md",
  untracked: "No untracked files · try touch notes.md",
  conflicts: "No conflicts · try git merge feature",
};
export const kinds = Object.keys(labels) as Kind[];
export const examples = {
  everyday: "Everyday Git",
  minimal: "Minimal",
  remote: "Remote work",
  builds: "Long builds",
  projects: "Project versions",
  activity: "Git & jobs",
  empty: "Start empty",
};
export type Example = keyof typeof examples;
type Palette = {
  name: string;
  background: string;
  foreground: string;
  path: string;
  muted: string;
};
type Legacy = Palette & {
  size: number;
  bold: boolean;
  git: boolean;
  errors: boolean;
  short: boolean;
  symbol: string;
};
export type Part = {
  id: string;
  kind: Kind;
  color: string;
  bold: boolean;
  enabled: boolean;
  prefix: string;
  suffix: string;
  text: string;
  depth: number;
  failureColor: string;
  /** Seconds a command must run before Duration appears. Other kinds ignore it. */
  threshold: number;
};
export const cursorShapes = ["bar", "block", "underline"] as const;
/** Ghostty cursor. An empty color matches the terminal text. */
export type Cursor = {
  shape: (typeof cursorShapes)[number];
  blink: boolean;
  color: string;
};
const defaultCursor = (): Cursor => ({ shape: "bar", blink: true, color: "" });
export type Project = Palette & {
  version: 2;
  cursor: Cursor;
  ansi: string[];
  size: number;
  components: Part[];
};

function colorFor(p: Palette, kind: Kind) {
  if (isRuntime(kind)) return runtimes[kind].color;
  switch (kind) {
    case "directory":
      return p.path;
    case "dirty":
    case "unstaged":
    case "behind":
      return "#F1B76D";
    case "package":
      return "#CBA6F7";
    case "jobs":
      return "#89DCEB";
    case "staged":
    case "ahead":
      return "#A6E3A1";
    case "conflicts":
      return "#FF9795";
    case "exit":
      return "#FF9795";
    case "literal":
    case "host":
      return p.foreground;
    default:
      return p.muted;
  }
}
const defaultPrefixes: Partial<Record<Kind, string>> = {
  branch: " │ ",
  exit: " [",
  duration: " ",
  ahead: " ↑",
  behind: " ↓",
  jobs: " jobs ",
  package: " v",
};

export function part(
  p: Palette,
  kind: Kind,
  id: string = crypto.randomUUID(),
): Part {
  return {
    id,
    kind,
    enabled: true,
    color: colorFor(p, kind),
    bold: kind === "directory",
    prefix: isRuntime(kind) ? " " : defaultPrefixes[kind] ?? "",
    suffix: kind === "exit" ? "]" : kind === "host" ? ":" : "",
    depth: 0,
    failureColor: "",
    threshold: 3,
    text: {
      node: runtimes.node.label,
      go: runtimes.go.label,
      python: runtimes.python.label,
      dirty: "*",
      staged: "+",
      unstaged: "!",
      untracked: "?",
      conflicts: "=",
      symbol: "→",
      literal: " │ ",
      ahead: "",
      behind: "",
      jobs: "",
      package: "",
      duration: "",
      host: "",
      newline: "",
      right: "",
      directory: "",
      branch: "",
      exit: "",
    }[kind],
  };
}
export function paint(p: Project, palette: Palette): Project {
  const { name, background, foreground, path, muted } = palette;
  return {
    ...p,
    name,
    background,
    foreground,
    path,
    muted,
    components: p.components.map((c) => ({
      ...c,
      color: colorFor(palette, c.kind),
    })),
  };
}
/** Build the prompt for an example, or from a list of parts in order. */
export function create(p: Project, example: Example | Kind[]): Project {
  const orders: Record<Example, Kind[]> = {
    empty: [],
    minimal: ["directory", "exit", "symbol"],
    remote: ["host", "directory", "branch", "dirty", "exit", "symbol"],
    builds: ["directory", "branch", "dirty", "newline", "symbol", "right", "exit", "duration"],
    projects: ["directory", "branch", "dirty", "node", "go", "python", "package", "exit", "symbol"],
    activity: ["directory", "branch", "dirty", "ahead", "behind", "jobs", "exit", "symbol"],
    everyday: ["directory", "branch", "dirty", "exit", "symbol"],
  };
  const order = Array.isArray(example) ? example : orders[example];
  return {
    ...p,
    components: order.map((kind, i) => {
      const repeat = order.indexOf(kind) < i;
      const c = part(p, kind, repeat ? kind + "-" + i : kind);
      if (kind === "symbol")
        Object.assign(c, {
          // On its own line the symbol needs no leading space.
          prefix: example === "builds" ? "" : " ",
          suffix: " ",
          failureColor: "#FF9795",
        });
      // On the right, the exit code reads better without brackets.
      if (example === "builds" && kind === "exit")
        Object.assign(c, { prefix: " ✗ ", suffix: "" });
      return c;
    }),
  };
}
export function migrate(t: Legacy): Project {
  const { name, background, foreground, path, muted, size } = t;
  const p = create(
    {
      version: 2,
      cursor: defaultCursor(),
      ansi: defaultAnsi(name),
      name,
      background,
      foreground,
      path,
      muted,
      size,
      components: [],
    },
    "everyday",
  );
  p.components = p.components.filter((c) => {
    switch (c.kind) {
      case "directory":
        c.bold = t.bold;
        c.depth = Number(t.short);
        break;
      case "branch":
      case "dirty":
        return t.git;
      case "exit":
        return t.errors;
      case "symbol":
        c.text = t.symbol;
        if (!t.errors) c.failureColor = "";
    }
    return true;
  });
  return p;
}

export const clean = (s: string) =>
  s.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029\ud800-\udfff]/gu, "");
const literal = (v: unknown) => typeof v === "string" && clean(v) === v;
const hex = (v: unknown) => typeof v === "string" && /^#[\da-f]{6}$/i.test(v);
const base = {
  name: (v: unknown) =>
    ["Glacier", "Matcha", "Ember"].includes(String(v)) && typeof v === "string",
  path: hex,
  background: hex,
  foreground: hex,
  muted: hex,
  size: (v: unknown) =>
    typeof v === "number" && Number.isInteger(v) && v >= 12 && v <= 20,
};
const flag = (v: unknown) => typeof v === "boolean";
function record(
  v: unknown,
  schema: Record<string, (value: unknown) => boolean>,
) {
  return (
    !!v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.keys(v).length === Object.keys(schema).length &&
    Object.entries(schema).every(
      ([k, test]) => Object.hasOwn(v, k) && test(Reflect.get(v, k)),
    )
  );
}
function validPart(v: unknown): v is Part {
  return record(v, {
    id: (x) => typeof x === "string" && /^[a-zA-Z0-9_-]+$/.test(x),
    kind: (x) => kinds.includes(x as Kind),
    color: hex,
    bold: flag,
    enabled: flag,
    prefix: literal,
    suffix: literal,
    text: literal,
    failureColor: (x) => x === "" || hex(x),
    depth: (x) =>
      typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 99,
    threshold: (x) =>
      typeof x === "number" &&
      x >= 0 &&
      x <= 3600 &&
      Number.isInteger(x * 10),
  });
}
export function valid(v: unknown): v is Project {
  return record(v, {
    ...base,
    version: (x) => x === 2,
    cursor: (x) =>
      record(x, {
        shape: (s) => cursorShapes.includes(s as Cursor["shape"]),
        blink: flag,
        color: (c) => c === "" || hex(c),
      }),
    ansi: (x) =>
      Array.isArray(x) && x.length === ansiNames.length &&
      ansiNames.every((_, i) => hex(x[i])),
    components: (x) =>
      Array.isArray(x) &&
      x.every(validPart) &&
      new Set(x.map((c) => c.id)).size === x.length,
  });
}
// Fill only missing fields in older v2 projects. Explicit invalid values
// must still go through the normal recovery path.
function upgrade(v: unknown) {
  if (v && typeof v === "object" && "name" in v && typeof v.name === "string" &&
      !Object.hasOwn(v, "ansi"))
    Object.assign(v, { ansi: defaultAnsi(v.name) });
  if (v && typeof v === "object" && !Object.hasOwn(v, "cursor"))
    Object.assign(v, { cursor: defaultCursor() });
  const list = (v as { components?: unknown })?.components;
  if (Array.isArray(list))
    for (const c of list)
      if (c && typeof c === "object" && !Object.hasOwn(c, "threshold"))
        Object.assign(c, { threshold: 3 });
  return v;
}
export function parse(raw: string) {
  const v: unknown = upgrade(JSON.parse(raw));
  if (!valid(v)) throw Error("Invalid project");
  return v;
}
export function restore(current: string | null, old: string | null) {
  if (current !== null) return parse(current);
  const v = JSON.parse(old ?? "null");
  if (
    !record(v, {
      ...base,
      bold: flag,
      git: flag,
      short: flag,
      errors: flag,
      symbol: (x) => symbols.includes(x as string),
    })
  )
    throw Error("Invalid old draft");
  return migrate(v);
}

export type Context = {
  versions?: Versions;
  packageVersion?: string;
  ahead?: number;
  behind?: number;
  jobs?: number;
  path: string;
  branch: string;
  /** Any change at all. Kept consistent with the four flags below. */
  dirty: boolean;
  staged?: boolean;
  unstaged?: boolean;
  untracked?: boolean;
  conflicts?: boolean;
  status: number;
  /** Seconds the previous command ran. Absent when no command ran. */
  duration?: number;
  /** Simulated SSH session with a fictional user and host. */
  ssh?: boolean;
  user?: string;
  host?: string;
};
/** Same format as the generated Zsh: tenths below a minute, truncated. */
export function took(seconds: number) {
  if (seconds < 60) {
    const tenths = Math.floor(seconds * 10);
    return Math.floor(tenths / 10) + "." + (tenths % 10) + "s";
  }
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + "m " + (whole % 60) + "s";
}
export function segments(p: Project, ctx: Context) {
  return p.components.map((c) => {
    let value = c.text,
      hidden = c.enabled ? "" : "Disabled";
    switch (c.kind) {
      case "node":
      case "go":
      case "python": {
        const version = ctx.versions?.[c.kind];
        value = [c.text, version].filter(Boolean).join(" ");
        if (version === undefined)
          hidden ||= "Try cd " + demos[c.kind].path;
        else if (!value)
          hidden ||= "No version or label";
        break;
      }
      case "package":
        value = ctx.packageVersion ?? "";
        if (!value) hidden ||= "No package version · try cd ~/dev/web";
        break;
      case "jobs":
        value = String(ctx.jobs ?? 0);
        if (!ctx.jobs) hidden ||= "No jobs · try sleep 5 &";
        break;
      case "ahead":
      case "behind":
        value = String(ctx[c.kind] ?? 0);
        if (!ctx.branch) hidden ||= "Outside Git · try cd ~/dev/shellcoat";
        else if (!ctx[c.kind]) hidden ||= c.kind === "ahead"
          ? "No local commits to push · try touch notes.md then git add . then git commit -m wip"
          : "No commits to pull · try git fetch";
        break;
      case "directory":
        value = c.depth
          ? ctx.path.split("/").slice(-c.depth).join("/")
          : ctx.path;
        break;
      case "branch":
        value = ctx.branch;
        if (!value) hidden ||= "Outside Git · try cd ~/dev/shellcoat";
        break;
      case "dirty":
        if (!ctx.branch) hidden ||= "Outside Git · try cd ~/dev/shellcoat";
        else if (!ctx.dirty) hidden ||= "No changes · try touch notes.md";
        break;
      case "staged":
      case "unstaged":
      case "untracked":
      case "conflicts":
        if (!ctx.branch) hidden ||= "Outside Git · try cd ~/dev/shellcoat";
        else if (!ctx[c.kind]) hidden ||= quiet[c.kind];
        break;
      case "exit":
        value = String(ctx.status);
        if (!ctx.status) hidden ||= "Success · try false";
        break;
      case "host":
        // Zsh %m stops at the first dot, so the preview does too.
        value = (ctx.user ?? "") + "@" + (ctx.host ?? "").split(".")[0];
        if (!ctx.ssh) hidden ||= "Local session · try ssh build-box";
        break;
      case "newline":
        value = "\n";
        break;
      case "right":
        value = "";
        break;
      case "duration":
        if (ctx.duration === undefined || ctx.duration < 0) {
          value = "";
          hidden ||= "No command ran · try sleep " + (Math.ceil(c.threshold) + 2);
        } else {
          value = took(ctx.duration);
          if (ctx.duration < c.threshold)
            hidden ||=
              "Under " + c.threshold + "s · try sleep " + (Math.ceil(c.threshold) + 2);
        }
        break;
    }
    return {
      ...c,
      hidden,
      value: structural(c.kind) ? value : c.prefix + value + c.suffix,
      color: ctx.status && c.failureColor ? c.failureColor : c.color,
    };
  });
}

/** Split a hidden reason into its text and the demo commands that help. */
export function hint(hidden: string) {
  const [, reason, commands] = /^(.*?)(?: · )?(?:try (.+))?$/i.exec(hidden)!;
  return { reason, commands: commands ? commands.split(" then ") : [] };
}

/**
 * Which side each part prints on. Parts after the first enabled Right side
 * go to RPROMPT. The right prompt is a single line, so New line there is
 * ignored. The Zsh generator and the preview both use this.
 */
export function place(components: Part[]) {
  const cut = components.findIndex((c) => c.kind === "right" && c.enabled);
  return components.map((c, i) => {
    const side: "left" | "right" = cut >= 0 && i > cut ? "right" : "left";
    let note = "";
    if (c.kind === "right" && c.enabled && i !== cut)
      note = "Only the first Right side counts";
    else if (i === cut && !components.slice(i + 1).some((x) => x.enabled))
      note = "Drag parts below this row to show them on the right";
    else if (c.kind === "newline" && side === "right")
      note = "The right side is one line";
    return { side, note };
  });
}
/** Segments with their side, plus reasons for parts that layout hides. */
export function layout(p: Project, ctx: Context) {
  const where = place(p.components);
  return segments(p, ctx).map((c, i) => ({
    ...c,
    side: where[i].side,
    hidden: c.hidden || where[i].note,
  }));
}

/**
 * Looks change punctuation only: prefix, suffix and symbol text. Order,
 * visibility, colors, weight, depth and thresholds stay as they are, the
 * same promise palettes make for colors.
 */
export const looks = { plain: "Plain", words: "Words" };
export type Look = keyof typeof looks;
type Marks = { prefix: string; suffix: string; text?: string };
const punctuation: Record<Look, Partial<Record<Kind, Marks>>> = {
  plain: {
    host: { prefix: "", suffix: ":" },
    directory: { prefix: "", suffix: "" },
    branch: { prefix: " │ ", suffix: "" },
    dirty: { prefix: "", suffix: "", text: "*" },
    staged: { prefix: "", suffix: "", text: "+" },
    unstaged: { prefix: "", suffix: "", text: "!" },
    untracked: { prefix: "", suffix: "", text: "?" },
    conflicts: { prefix: "", suffix: "", text: "=" },
    ahead: { prefix: " ↑", suffix: "" },
    behind: { prefix: " ↓", suffix: "" },
    jobs: { prefix: " jobs ", suffix: "" },
    package: { prefix: " v", suffix: "" },
    exit: { prefix: " [", suffix: "]" },
    duration: { prefix: " ", suffix: "" },
    symbol: { prefix: " ", suffix: " ", text: "→" },
  },
  words: {
    host: { prefix: "", suffix: " in " },
    directory: { prefix: "", suffix: "" },
    branch: { prefix: " on ", suffix: "" },
    dirty: { prefix: " ", suffix: "", text: "*" },
    staged: { prefix: "", suffix: "", text: "+" },
    unstaged: { prefix: "", suffix: "", text: "!" },
    untracked: { prefix: "", suffix: "", text: "?" },
    conflicts: { prefix: "", suffix: "", text: "=" },
    ahead: { prefix: " ahead ", suffix: "" },
    behind: { prefix: " behind ", suffix: "" },
    jobs: { prefix: " jobs ", suffix: "" },
    package: { prefix: " v", suffix: "" },
    exit: { prefix: " ✗ ", suffix: "" },
    duration: { prefix: " took ", suffix: "" },
    symbol: { prefix: " ", suffix: " ", text: "❯" },
  },
};
export function restyle(p: Project, look: Look): Project {
  const marks = punctuation[look];
  return {
    ...p,
    components: p.components.map((c, i) => {
      const m = marks[c.kind];
      if (!m) return c;
      const next = { ...c, prefix: m.prefix, suffix: m.suffix };
      if (m.text !== undefined) next.text = m.text;
      // Change markers right after the branch get one space in Words.
      if (look === "words" && changes.includes(c.kind as Change)) {
        const before = p.components
          .slice(0, i)
          .filter((x) => x.enabled)
          .at(-1)?.kind;
        if (before === "branch") next.prefix = " ";
      }
      // At the start of a line or of the right side, drop leading spaces.
      const before = p.components
        .slice(0, i)
        .filter((x) => x.enabled)
        .at(-1)?.kind;
      if (!before || before === "newline" || before === "right")
        next.prefix = next.prefix.trimStart();
      return next;
    }),
  };
}
/** The look the draft currently matches exactly, if any. */
export function lookOf(p: Project): Look | undefined {
  return (Object.keys(looks) as Look[]).find((l) => {
    const styled = restyle(p, l).components;
    return p.components.every(
      (c, i) =>
        c.prefix === styled[i].prefix &&
        c.suffix === styled[i].suffix &&
        c.text === styled[i].text,
    );
  });
}

/**
 * One line or two. Two lines puts a New line before the last prompt symbol
 * on the left, so the path sits above and you type after the symbol below.
 * Nothing else changes.
 */
export function lines(p: Project, n: 1 | 2): Project {
  if (linesOf(p) === n) return p;
  const where = place(p.components);
  let comps = p.components.filter(
    (c, i) => !(c.kind === "newline" && where[i].side === "left"),
  );
  if (n === 1)
    return {
      ...p,
      components: comps.map((c, i) =>
        c.kind === "symbol" && i > 0 && c.prefix === ""
          ? { ...c, prefix: " " }
          : c,
      ),
    };
  const side = place(comps);
  let at = -1;
  comps.forEach((c, i) => {
    if (c.kind === "symbol" && c.enabled && side[i].side === "left") at = i;
  });
  const br = part(p, "newline");
  if (at < 0) {
    // No symbol yet: add one on the new line, before any right side.
    const cut = comps.findIndex((c) => c.kind === "right" && c.enabled);
    const end = cut < 0 ? comps.length : cut;
    const symbol = { ...part(p, "symbol"), prefix: "", suffix: " " };
    comps = [...comps.slice(0, end), br, symbol, ...comps.slice(end)];
  } else {
    const symbol = { ...comps[at], prefix: comps[at].prefix.trimStart() };
    comps = [...comps.slice(0, at), br, symbol, ...comps.slice(at + 1)];
  }
  return { ...p, components: comps };
}
export function linesOf(p: Project): 1 | 2 {
  const where = place(p.components);
  return p.components.some(
    (c, i) => c.kind === "newline" && c.enabled && where[i].side === "left",
  )
    ? 2
    : 1;
}

/** Accent colours for the path, the part people look at most. */
export const accents = [
  "#9FF5FF",
  "#8AB4FF",
  "#C3A6FF",
  "#FF9AB8",
  "#FF9795",
  "#FFB37A",
  "#FFE1A3",
  "#BDFFD5",
  "#F4F3EE",
];
export function accent(p: Project, color: string): Project {
  return {
    ...p,
    path: color,
    components: p.components.map((c) =>
      c.kind === "directory" ? { ...c, color } : c,
    ),
  };
}

/** Insert on the left unless extending an existing group of Git markers. */
export function insertionIndex(list: Part[], kind: Kind): number {
  if (kind === "host") return 0;
  if (kind === "right") return list.length;
  if (isRuntime(kind) || kind === "package") {
    const before = list.findIndex((c) =>
      ["jobs", "exit", "duration", "symbol", "newline", "right"].includes(c.kind)
    );
    return before === -1 ? list.length : before;
  }
  const git: Kind[] = ["branch", "dirty", ...changes, "ahead", "behind"];
  if (git.includes(kind)) {
    const index = list.map((c) => git.includes(c.kind)).lastIndexOf(true);
    if (index >= 0) return index + 1;
  }
  const cut = list.findIndex((c) => c.kind === "right" && c.enabled);
  const end = cut < 0 ? list.length : cut;
  return kind !== "symbol" && list[end - 1]?.kind === "symbol" ? end - 1 : end;
}
