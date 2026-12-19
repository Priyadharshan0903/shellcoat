import type { Context } from "./project.ts";
import { opening, run, start, type Line } from "./shell.ts";

export type Entry = { ctx: Context; command: string; output: Line[] };

/** Replay the opening commands so the terminal starts mid-session. */
export function boot() {
  let shell = start();
  const entries: Entry[] = [];
  for (const command of opening) {
    const r = run(shell, command);
    entries.push({ ctx: shell.ctx, command, output: r.output });
    shell = r.shell;
  }
  return { shell, entries };
}
