export const key = "shellcoat.v2";
export const symbols = ["→", "❯", "$", "λ"];
export const labels = {
  directory: "Directory",
  branch: "Git branch",
  dirty: "Dirty marker",
  exit: "Exit status",
  symbol: "Symbol",
  literal: "Literal text",
};
export type Kind = keyof typeof labels;
export const kinds = Object.keys(labels) as Kind[];
export const examples = {
  everyday: "Everyday Git",
  minimal: "Minimal",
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
};
export type Project = Palette & {
  version: 2;
  size: number;
  components: Part[];
};

function colorFor(p: Palette, kind: Kind) {
  switch (kind) {
    case "directory":
      return p.path;
    case "dirty":
      return "#F1B76D";
    case "exit":
      return "#FF9795";
    case "literal":
      return p.foreground;
    default:
      return p.muted;
  }
}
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
    prefix: kind === "branch" ? " │ " : kind === "exit" ? " [" : "",
    suffix: kind === "exit" ? "]" : "",
    depth: 0,
    failureColor: "",
    text: {
      dirty: "*",
      symbol: "→",
      literal: " │ ",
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
export function create(p: Project, example: Example): Project {
  const order: Kind[] =
    example === "empty"
      ? []
      : example === "minimal"
        ? ["directory", "exit", "symbol"]
        : ["directory", "branch", "dirty", "exit", "symbol"];
  return {
    ...p,
    components: order.map((kind) => {
      const c = part(p, kind, kind);
      if (kind === "symbol")
        Object.assign(c, { prefix: " ", suffix: " ", failureColor: "#FF9795" });
      return c;
    }),
  };
}
export function migrate(t: Legacy): Project {
  const { name, background, foreground, path, muted, size } = t;
  const p = create(
    {
      version: 2,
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
  });
}
export function valid(v: unknown): v is Project {
  return record(v, {
    ...base,
    version: (x) => x === 2,
    components: (x) =>
      Array.isArray(x) &&
      x.every(validPart) &&
      new Set(x.map((c) => c.id)).size === x.length,
  });
}
export function parse(raw: string) {
  const v: unknown = JSON.parse(raw);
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
  path: string;
  branch: string;
  dirty: boolean;
  status: number;
};
export function segments(p: Project, ctx: Context) {
  return p.components.map((c) => {
    let value = c.text,
      hidden = c.enabled ? "" : "Disabled";
    switch (c.kind) {
      case "directory":
        value = c.depth
          ? ctx.path.split("/").slice(-c.depth).join("/")
          : ctx.path;
        break;
      case "branch":
        value = ctx.branch;
        if (!value) hidden ||= "Outside Git · try Clean Git";
        break;
      case "dirty":
        if (!ctx.dirty) hidden ||= "No changes · try Dirty Git";
        break;
      case "exit":
        value = String(ctx.status);
        if (!ctx.status) hidden ||= "Success · try Failure";
        break;
    }
    return {
      ...c,
      hidden,
      value: c.prefix + value + c.suffix,
      color: ctx.status && c.failureColor ? c.failureColor : c.color,
    };
  });
}
