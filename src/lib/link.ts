import { cursorRules, designRules, find, nameLike, partRules, readReply, textKinds } from "./ai.ts";
import {
  accent,
  create,
  kinds,
  lines,
  lookOf,
  looks,
  restyle,
  structural,
  valid,
  type Kind,
  type Look,
  type Part,
  type Project,
} from "./project.ts";

/**
 * Links that open a design as a preview, such as
 * #parts=directory,branch,symbol&accent=FFB27A. They are readable so that an
 * AI can write one without encoding anything. Links are untrusted: every value
 * passes the same rules as a pasted reply, and the draft changes only when the person uses it.
 */
export const site = "https://priyadharshan0903.github.io/shellcoat/";

/**
 * The address to give an assistant. Links go to the page in use, because each
 * address keeps its own draft. The query is dropped, because whoever shared
 * the page could write instructions there. A local file gets the public
 * address, so its path is never shared.
 */
export const home = ({ protocol, origin, pathname }: Pick<Location, "protocol" | "origin" | "pathname">) =>
  protocol === "file:" || origin === new URL(site).origin ? site : origin + pathname;

/** Settings for the whole design. The guide for AIs prints these texts. */
export const settings = {
  parts: "parts in order, separated by commas",
  keep: "true to keep the user's own settings for parts they already have; use it with parts",
  style: Object.keys(looks).join(" or ") + "; sets the text and spacing around parts",
  lines: "1 or 2; 2 puts the last symbol on its own line",
  accent: "folder color, RRGGBB",
  background: "terminal background, RRGGBB",
  foreground: "terminal text, RRGGBB",
  size: "terminal font size, " + designRules.size[1],
  cursor: "cursor shape: " + cursorRules.shape[1],
  "cursor.blink": cursorRules.blink[1],
  "cursor.color": "RRGGBB, or empty to match the text",
  ansi: "the 16 command output colors, slots 0 to 15, as RRGGBB separated by commas",
};
type Setting = keyof typeof settings;

export type PartField = Exclude<keyof typeof partRules, "enabled">;
export const partFields = (Object.keys(partRules) as (keyof typeof partRules)[])
  .filter((f): f is PartField => f !== "enabled");

/** Whether a setting does anything for a kind of part. */
export function applies(kind: Kind, field: PartField) {
  if (structural(kind)) return false;
  if (field === "text") return textKinds.includes(kind);
  if (field === "depth") return kind === "directory";
  if (field === "threshold") return kind === "duration";
  return true;
}

/** One line of help for a part setting, for the guide and the brief. */
export function fieldHelp(field: PartField) {
  const all = kinds.filter((k) => !structural(k));
  const list = all.filter((k) => applies(k, field));
  return (
    field + ": " +
    partRules[field][1].replaceAll('"#9FF5FF"', "9FF5FF").replace('""', "empty for none") +
    ". For " + (list.length === all.length ? "any part except newline and right" : list.join(", ")) + "."
  );
}

const hexOf = (raw: string) =>
  /^#?[\da-f]{6}$/i.test(raw) ? "#" + raw.replace("#", "").toUpperCase() : raw;
/** Give a link value the type its rule expects. Wrong input stays as text. */
function convert(field: string, raw: string): unknown {
  if (["color", "failureColor", "accent", "background", "foreground", "cursor.color"].includes(field))
    return hexOf(raw);
  if (field === "ansi") return raw.split(",").map((c) => hexOf(c.trim()));
  if (["bold", "cursor.blink"].includes(field))
    return raw === "true" ? true : raw === "false" ? false : raw;
  if (["size", "depth", "threshold"].includes(field))
    return /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
  return raw;
}

/** True where a part begins a line or the right side. */
const starts = (list: Part[], i: number) => {
  const before = list.slice(0, i).filter((c) => c.enabled).at(-1)?.kind;
  return !before || before === "newline" || before === "right";
};

/** Swap in the draft's own parts by kind. New parts follow the draft's look. */
function reuse(made: Project, current: Project): Project {
  const styled = restyle(made, lookOf(current) ?? "plain").components;
  const left = current.components.map((c, i) => ({ c, first: starts(current.components, i) }));
  const ids = new Set<string>();
  const components = styled.map((fresh, i) => {
    const at = left.findIndex((x) => x.c.kind === fresh.kind);
    if (at < 0) return fresh;
    const [{ c, first }] = left.splice(at, 1);
    let { prefix } = c;
    // A part that moves to or from the start of a line changes its spacing.
    if (starts(styled, i)) prefix = first ? prefix : prefix.trimStart();
    else if (first && !/^\s/.test(prefix)) prefix = /^\s*/.exec(fresh.prefix)![0] + prefix;
    ids.add(c.id);
    return { ...c, prefix };
  });
  return {
    ...made,
    components: components.map((c) =>
      styled.includes(c) && ids.has(c.id) ? { ...c, id: crypto.randomUUID() } : c,
    ),
  };
}

/** Read whatever an AI answered: a design in JSON, or a Shellcoat link. */
export function readAnswer(raw: string, current: Project) {
  if (raw.length < 200_000 && !find(raw)) {
    const links = raw.match(/(?:https?|file):\/\/[^\s#<>"`]+#[^\s<>"`)\]]+=[^\s<>"`)\]]*/g);
    const link = links?.at(-1) ?? (/^#\S+=\S*$/.test(raw.trim()) ? raw.trim() : "");
    const found = link && readLink(link.slice(link.indexOf("#")).replace(/[.,*]+$/, ""), current);
    if (found) return found;
  }
  return readReply(raw, current);
}

/**
 * Read a link's hash. Returns undefined when it holds no settings at all.
 * With parts, the prompt is built fresh, so the same link always gives the
 * same prompt. Without parts, or with keep, it changes the current draft.
 */
export function readLink(
  hash: string,
  current: Project,
): { project: Project; ignored: string[] } | undefined {
  const query = hash.replace(/^#/, "");
  if (!query.includes("=")) return;
  if (query.length > 4000) throw Error("This link is too long to be a design.");
  const problems: string[] = [];
  const ignored: string[] = [];
  const global: Partial<Record<Setting, string>> = {};
  const perPart = new Map<string, { kind: Kind; field: PartField; values: string[] }>();

  for (const pair of query.split("&")) {
    // Some chats turn & into &amp; when they print a link.
    const text = pair.replace(/^amp;/, "");
    if (!text) continue;
    const cut = text.indexOf("=");
    let name: string, value: string;
    try {
      name = decodeURIComponent(cut < 0 ? text : text.slice(0, cut));
      value = decodeURIComponent(cut < 0 ? "" : text.slice(cut + 1));
    } catch {
      problems.push("a % in the link must be written as %25");
      continue;
    }
    if (Object.hasOwn(settings, name)) {
      global[name as Setting] = value;
      continue;
    }
    const [kind, field, ...rest] = name.split(".") as [Kind, PartField, ...string[]];
    if (kinds.includes(kind) && partFields.includes(field) && !rest.length) {
      if (!applies(kind, field)) problems.push(name + " has no effect; remove it");
      else if (perPart.has(name)) perPart.get(name)!.values.push(value);
      else perPart.set(name, { kind, field, values: [value] });
    } else ignored.push(nameLike(name));
  }

  const read = (name: Setting, [test, expected]: readonly [(v: unknown) => boolean, string]) => {
    if (global[name] === undefined) return;
    const value = convert(name, global[name]);
    if (test(value)) return value;
    problems.push(name + " must be " + expected);
  };
  const one = (...options: string[]) =>
    [(v: unknown) => options.includes(v as string), options.join(" or ")] as const;

  let next = current;
  const keep = read("keep", one("true", "false")) === "true";
  if (global.parts !== undefined) {
    const list = global.parts.split(",").map((k) => k.trim()).filter(Boolean);
    const unknown = list.filter((k) => !kinds.includes(k as Kind));
    if (unknown.length)
      problems.push(
        "parts has unknown names: " + [...new Set(unknown.slice(0, 5).map(nameLike))].join(", ") +
          ". Use " + kinds.join(", "),
      );
    if (!list.length) problems.push("parts needs at least one part");
    if (list.length > 60) problems.push("parts can list up to 60 parts");
    if (list.filter((k) => k === "right").length > 1)
      problems.push("parts can have only one right");
    if (!problems.length) {
      next = create(current, list as Kind[]);
      if (keep) next = reuse(next, current);
    }
  }
  const look = read("style", one(...Object.keys(looks))) as Look | undefined;
  const count = read("lines", one("1", "2"));
  const color = read("accent", designRules.path) as string | undefined;
  if (look ?? (global.parts !== undefined && !keep)) next = restyle(next, look ?? "plain");
  if (count) next = lines(next, Number(count) as 1 | 2);
  if (color) next = accent(next, color);
  next = { ...next, cursor: { ...next.cursor }, components: next.components.map((c) => ({ ...c })) };
  for (const name of ["background", "foreground", "size", "ansi"] as const) {
    const value = read(name, designRules[name]);
    if (value !== undefined) Object.assign(next, { [name]: value });
  }
  for (const [name, field] of [
    ["cursor", "shape"], ["cursor.blink", "blink"], ["cursor.color", "color"],
  ] as const) {
    const value = read(name, cursorRules[field]);
    if (value !== undefined) Object.assign(next.cursor, { [field]: value });
  }

  for (const [name, { kind, field, values }] of perPart) {
    const targets = next.components.filter((c) => c.kind === kind);
    // Once for every part of a kind, or repeated to set them in order.
    if (!targets.length) problems.push(name + " needs " + kind + " in parts");
    else if (values.length > targets.length)
      problems.push(name + " appears more often than " + kind + " does in parts");
    else
      targets.forEach((c: Part, i) => {
        if (values.length > 1 && i >= values.length) return;
        const value = convert(field, values[values.length > 1 ? i : 0]);
        const [test, expected] = partRules[field];
        if (test(value)) Object.assign(c, { [field]: value });
        else problems.push(name + " must be " + expected);
      });
    if (name === "directory.color" && targets[0]) next.path = targets[0].color;
  }
  if (!problems.length && !Object.keys(global).length && !perPart.size)
    problems.push("no Shellcoat settings found, only " + ignored.slice(0, 5).join(", "));
  if (problems.length) {
    const unique = [...new Set(problems)];
    throw Error(
      "This link needs fixes:\n" + unique.slice(0, 8).map((p) => "- " + p).join("\n") +
        (unique.length > 8 ? "\n- and " + (unique.length - 8) + " more" : ""),
    );
  }
  if (!valid(next)) throw Error("This link is not a valid Shellcoat design.");
  return { project: next, ignored };
}
