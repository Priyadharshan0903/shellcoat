import { textKinds } from "./ai.ts";
import { labels, structural, type Part, type Project } from "./project.ts";

/** What applying a design would change, in short phrases for the banner. */
export function summarize(before: Project, after: Project): string[] {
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

  const painted = differs("color", "failureColor").filter((c) => !structural(c.kind));
  if (painted.length)
    out.push(
      (painted.length > 1 ? "New colors for " : "New color for ") +
        (painted.length > 4
          ? names(painted.slice(0, 3)) + " and " + (painted.length - 3) + " more"
          : names(painted)),
    );
  if (before.background !== after.background) out.push("New background");
  if (before.foreground !== after.foreground) out.push("New text color");
  if (after.ansi.some((c, i) => c !== before.ansi[i])) out.push("New command output colors");
  if (before.cursor.color !== after.cursor.color) out.push("New cursor color");
  if (before.cursor.shape !== after.cursor.shape) out.push("Cursor is now " + after.cursor.shape);
  if (before.cursor.blink !== after.cursor.blink)
    out.push(after.cursor.blink ? "Cursor blinks" : "Cursor stays steady");
  if (before.size !== after.size) out.push("Font size " + after.size);
  // Spacing follows from the other changes, so name it only on its own.
  if (!out.length && differs("prefix", "suffix").length) out.push("Adjusted spacing");
  return out;
}
