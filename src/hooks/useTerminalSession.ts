import { useCallback, useState } from "react";
import { simulate as editSession } from "../lib/shell.ts";
import type { Context } from "../lib/project.ts";
import { boot } from "../lib/session.ts";
import { LIMIT, run } from "../lib/shell.ts";

/** The pretend terminal session. Browser-only; never saved or exported. */
export function useTerminalSession() {
  const [term, setTerm] = useState(boot);
  const exec = useCallback((command: string) => {
    setTerm((prev) => {
      const r = run(prev.shell, command);
      if (r.clear) return { shell: r.shell, entries: [] };
      const entry = {
        ctx: prev.shell.ctx,
        command: command.slice(0, LIMIT),
        output: r.output,
      };
      return { shell: r.shell, entries: [...prev.entries, entry].slice(-40) };
    });
  }, []);
  // Simulated values edit the live session directly.
  function simulate(delta: Partial<Context>) {
    setTerm((prev) => ({ ...prev, shell: editSession(prev.shell, delta) }));
  }
  return { term, setTerm, exec, simulate, restart: () => setTerm(boot()) };
}
export type TerminalSession = ReturnType<typeof useTerminalSession>["term"];
