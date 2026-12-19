import { textKinds } from "./ai.ts";
import { labels, structural, type Part, type Project } from "./project.ts";

export type Comparison = {
  /** Short phrases for everything except colors. */
  changes: string[];
  /** Colors as they were and as they would be. Empty means off. */
  colors: { name: string; from: string; to: string }[];
  /** Whether any of the 16 command output colors differ. */
  output: boolean;
  /** Ids of parts the draft does not have. */
  added: string[];
};

/** What using a design would change in the draft. */
export function compare(before: Project, after: Project): Comparison {
  const left = [...before.components];
  const pairs = new Map<Part, Part>();
  const match = (same: (a: Part, b: Part) => boolean) => {
    for (const c of after.components) {
      if (pairs.has(c)) continue;
      const i = left.findIndex((x) => x.kind === c.kind && same(x, c));
      if (i >= 0) pairs.set(c, left.splice(i, 1)[0]);
    }
  };
  match((a, b) => a.id === b.id);
  match(() => true);

  const out: string[] = [];
  const names = (list: Part[]) => list.map((c) => labels[c.kind]).join(", ");
  const say = (verb: string, list: Part[]) => {
    if (list.length) out.push(verb + " " + names(list));
  };
  const kept = after.components.filter((c) => pairs.has(c));
  const was = (c: Part) => pairs.get(c)!;
  const differs = (...fields: (keyof Part)[]) =>
    kept.filter((c) => fields.some((f) => was(c)[f] !== c[f]));

  say("Added", after.components.filter((c) => !pairs.has(c)));
  say("Removed", left);
  const order = kept.map((c) => before.components.indexOf(was(c)));
  if (order.some((n, i) => i > 0 && n < order[i - 1])) out.push("Reordered parts");
  say("Turned on", differs("enabled").filter((c) => c.enabled));
  say("Turned off", differs("enabled").filter((c) => !c.enabled));

  const words = (c: Part) =>
    JSON.stringify([c.prefix.trim(), c.suffix.trim(), textKinds.includes(c.kind) && c.text]);
  const reworded = kept.filter((c) => words(was(c)) !== words(c));
  say("Changed text of", reworded);
  say("Changed weight of", differs("bold"));
  for (const c of differs("depth"))
    if (c.kind === "directory")
      out.push(c.depth ? "Directory shows " + c.depth + (c.depth > 1 ? " folders" : " folder") : "Directory shows the full path");
  for (const c of differs("threshold"))
    if (c.kind === "duration")
      out.push(c.threshold ? "Duration shows after " + c.threshold + " s" : "Duration always shows");

  if (before.cursor.shape !== after.cursor.shape) out.push("Cursor is now " + after.cursor.shape);
  if (before.cursor.blink !== after.cursor.blink)
    out.push(after.cursor.blink ? "Cursor blinks" : "Cursor stays steady");
  if (before.size !== after.size) out.push("Font size " + after.size);
  const colors: Comparison["colors"] = [];
  const shade = (name: string, from: string, to: string) => {
    if (from !== to) colors.push({ name, from, to });
  };
  for (const c of kept) {
    if (structural(c.kind)) continue;
    shade(labels[c.kind], was(c).color, c.color);
    shade(labels[c.kind] + " after a failure", was(c).failureColor, c.failureColor);
  }
  shade("Background", before.background, after.background);
  shade("Text", before.foreground, after.foreground);
  if (before.cursor.color !== after.cursor.color)
    shade("Cursor", before.cursor.color || before.foreground, after.cursor.color || after.foreground);
  const output = after.ansi.some((c, i) => c !== before.ansi[i]);
  // Spacing follows from the other changes, so name it only on its own.
  if (!out.length && !colors.length && !output && differs("prefix", "suffix").length)
    out.push("Adjusted spacing");
  return {
    changes: out,
    colors,
    output,
    added: after.components.filter((c) => !pairs.has(c)).map((c) => c.id),
  };
}

/** Long wording a design brings along, so a person can read it before use. */
export function wording(before: Project, after: Project) {
  const known = new Set(before.components.flatMap((c) => [c.prefix, c.text, c.suffix]));
  return after.components
    .flatMap((c) => [c.prefix, c.text, c.suffix])
    .filter((s) => s.trim().length > 20 && !known.has(s))
    .map((s) => s.trim());
}
