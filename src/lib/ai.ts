import {
  clean,
  cursorShapes,
  kinds,
  part,
  valid,
  type Kind,
  type Part,
  type Project,
} from "./project.ts";

/**
 * Read a design from an AI reply. src/lib/brief.ts writes the request.
 * The model only edits the design. Shellcoat validates it and writes the Zsh.
 * Replies are untrusted data: they are parsed as JSON and never evaluated.
 */

export const meaning: Record<Kind, string> = {
  host: "user@host, only over SSH",
  directory: "current folder; depth 0 is the full path, 1 the last folder, 2 the last two",
  branch: "Git branch",
  dirty: "text shown when anything changed in Git",
  staged: "text shown when files are staged",
  unstaged: "text shown for unstaged edits",
  untracked: "text shown for new files",
  conflicts: "text shown during a merge conflict",
  ahead: "number of commits to push, hidden at zero",
  behind: "number of commits to pull, hidden at zero",
  node: "Node.js version declared by the project; text is its label",
  go: "Go version declared by the project; text is its label",
  python: "Python version declared by the project; text is its label",
  package: "release from package.json or pyproject.toml",
  jobs: "number of background jobs, hidden at zero",
  exit: "exit code, only after a failure",
  duration: "time the last command took, if at least threshold seconds",
  symbol: "the prompt symbol in text, such as → or ❯, usually last on the left",
  literal: "fixed text",
  newline: "line break",
  right: "everything after this goes to the right edge; use at most one, after the left parts",
};

/** Kinds whose text is shown. The rest show a value, or place other parts. */
export const textKinds: Kind[] = [
  "dirty", "staged", "unstaged", "untracked", "conflicts", "node", "go", "python", "symbol", "literal",
];

const LONGEST = 200_000;
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** Find the design in a chat reply: a code block, or the outermost braces. */
export function find(raw: string) {
  const blocks = [...raw.matchAll(/```[^\n`]*\n([\s\S]*?)```/g)].map((m) => m[1]);
  const tries = [
    ...blocks.reverse(),
    raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1),
  ];
  for (const text of tries)
    try {
      const v: unknown = JSON.parse(text);
      if (isObject(v) && Array.isArray(v.components)) return v;
    } catch {
      /* Try the next candidate. */
    }
}

const isHex = (v: unknown) => typeof v === "string" && /^#[\da-f]{6}$/i.test(v);
const hexRule = 'a color like "#9FF5FF"';
/**
 * Characters nobody can see, such as zero-width, direction and tag characters.
 * They can hide instructions from a person that an assistant still reads.
 * Joiners and emoji variation marks are allowed, because emoji need them.
 */
export const unseenSet = String.raw`\u00ad\u061c\u115f\u1160\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0d\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e0fff}`;
const unseen = new RegExp("[" + unseenSet + "]", "gu");
export const visible = (s: string) => s.replace(unseen, "");

/** Repeat a name from outside only if it looks like a setting, not a sentence. */
export const nameLike = (s: string) => (/^[\w.-]{1,24}$/.test(s) ? s : "an unreadable name");

const isText = (v: unknown) =>
  typeof v === "string" && v.length <= 200 && clean(v) === v && visible(v) === v;
const textRule = "plain text without line breaks, control or invisible characters, up to 200 characters";
const isFlag = (v: unknown) => typeof v === "boolean";
type Rule = [test: (v: unknown) => boolean, expected: string];
const within = (v: unknown, min: number, max: number) =>
  typeof v === "number" && v >= min && v <= max;

export const partRules: Record<Exclude<keyof Part, "id" | "kind">, Rule> = {
  color: [isHex, hexRule],
  failureColor: [(v) => v === "" || isHex(v), hexRule + ' or ""'],
  bold: [isFlag, "true or false"],
  enabled: [isFlag, "true or false"],
  prefix: [isText, textRule],
  suffix: [isText, textRule],
  text: [isText, textRule],
  depth: [(v) => within(v, 0, 99) && Number.isInteger(v), "a whole number from 0 to 99"],
  threshold: [
    (v) => within(v, 0, 3600) && Number.isInteger((v as number) * 10),
    "0 to 3600 with at most one decimal",
  ],
};
export const cursorRules: Record<keyof Project["cursor"], Rule> = {
  shape: [(v) => cursorShapes.includes(v as never), cursorShapes.join(", ")],
  blink: [isFlag, "true or false"],
  color: [(v) => v === "" || isHex(v), hexRule + ' or ""'],
};
export const designRules = {
  background: [isHex, hexRule],
  foreground: [isHex, hexRule],
  path: [isHex, hexRule],
  muted: [isHex, hexRule],
  size: [(v) => within(v, 12, 20) && Number.isInteger(v), "a whole number from 12 to 20"],
  ansi: [
    (v) => Array.isArray(v) && v.length === 16 && Array.from(v).every(isHex),
    '16 colors like "#9FF5FF"',
  ],
} satisfies Record<string, Rule>;

/**
 * Turn a reply into a project. Missing fields keep their current or default
 * value. Invalid values are reported together so the AI can fix them at once.
 */
export function readReply(raw: string, current: Project): { project: Project; ignored: string[] } {
  if (raw.length > LONGEST) throw Error("This reply is too long to be a design.");
  const v = find(raw);
  if (!v)
    throw Error(
      "No design found. Paste the whole reply, including its Shellcoat link or JSON block.",
    );
  const problems: string[] = [];
  const ignored: string[] = [];
  const take = (
    from: Record<string, unknown>,
    rules: Record<string, Rule>,
    where: string,
    skip: string[] = [],
  ) => {
    const out: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(from)) {
      if (skip.includes(name)) continue;
      const at = where + nameLike(name);
      if (!Object.hasOwn(rules, name)) ignored.push(at);
      else if (!rules[name][0](value)) problems.push(at + " must be " + rules[name][1]);
      else out[name] = value;
    }
    return out;
  };

  const next: Project = {
    ...current,
    ...take(v, designRules, "", ["version", "name", "components", "cursor"]),
  };
  if (Object.hasOwn(v, "cursor")) {
    if (isObject(v.cursor))
      next.cursor = { ...current.cursor, ...take(v.cursor, cursorRules, "cursor.") };
    else problems.push("cursor must be an object");
  }

  const list = v.components as unknown[];
  if (list.length > 60) throw Error("A design can have up to 60 components.");
  const used = new Set<string>();
  const components: Part[] = [];
  let rights = 0;
  list.forEach((item, i) => {
    const where = "components[" + i + "]";
    if (!isObject(item) || !kinds.includes(item.kind as Kind)) {
      problems.push(where + ".kind must be one of " + kinds.join(", "));
      return;
    }
    const kind = item.kind as Kind;
    if (kind === "right" && item.enabled !== false && ++rights > 1)
      problems.push(where + " is a second right part; use only one");
    const id = typeof item.id === "string" ? item.id : "";
    const fresh = used.has(id) || !/^[a-zA-Z0-9_-]{1,80}$/.test(id);
    const kept = fresh
      ? undefined
      : current.components.find((c) => c.id === id && c.kind === kind);
    const made: Part = {
      ...(kept ?? part(next, kind)),
      ...take(item, partRules, where + ".", ["id", "kind"]),
      id: kept ? id : crypto.randomUUID(),
    };
    used.add(made.id);
    components.push(made);
  });
  if (problems.length) {
    const more = problems.length - 8;
    throw Error(
      "The design needs fixes:\n" +
        problems.slice(0, 8).map((p) => "- " + p).join("\n") +
        (more > 0 ? "\n- and " + more + " more" : ""),
    );
  }
  next.components = components;
  // The accent follows the directory, as it does in the Look window.
  const color = (p: Project) => p.components.find((c) => c.kind === "directory")?.color;
  const shade = color(next);
  if (shade && shade !== color(current)) next.path = shade;
  if (!valid(next)) throw Error("This is not a valid Shellcoat design.");
  return { project: next, ignored };
}
