import { createContext, useContext, type ReactNode } from "react";
import { layout, lookOf, type Context, type Project } from "./project.ts";

/**
 * The design that terminal samples are drawn with. The page provides the
 * draft, and anything showing another design wraps it in its own provider, so
 * samples never need colors passed down to them.
 */
const Theme = createContext<Project | null>(null);
export const TerminalTheme = Theme.Provider;
export function useTerminalTheme() {
  const theme = useContext(Theme);
  if (!theme) throw Error("Terminal samples need a TerminalTheme above them.");
  return theme;
}

/** A surface in the terminal's own background and text colors. */
export function Terminal({ className = "", children }: { className?: string; children: ReactNode }) {
  const { background, foreground } = useTerminalTheme();
  return (
    <span className={"terminal-surface " + className} style={{ background, color: foreground }}>
      {children}
    </span>
  );
}

/** The symbol a command is typed after. */
export function PromptSymbol() {
  const { components, path } = useTerminalTheme();
  const symbol = components.find((c) => c.kind === "symbol" && c.enabled);
  return <b style={{ color: symbol?.color ?? path }}>{symbol?.text || "→"}</b>;
}

/** The whole prompt as it looks in a given moment, with a command after it. */
export function PromptSample({ ctx, command }: { ctx: Context; command: string }) {
  return (
    <Terminal className="sample">
      {layout(useTerminalTheme(), ctx).filter((c) => !c.hidden).map((c) => (
        <span key={c.id} style={{ color: c.color, fontWeight: c.bold ? 700 : 400 }}>{c.value}</span>
      ))}
      {command}
    </Terminal>
  );
}

/** A tiny sketch of a layout, such as ~/dev on main. */
export function PromptSketch({ after, twoLines = false }: { after: string; twoLines?: boolean }) {
  const theme = useTerminalTheme();
  return (
    <Terminal className="mini">
      <span style={{ color: theme.path }}>
        ~/dev
        <span style={{ color: theme.muted }}>{after}</span>
        {twoLines && (
          <span className="line2" style={{ color: theme.muted }}>
            {lookOf(theme) === "words" ? "❯" : "→"}
          </span>
        )}
      </span>
    </Terminal>
  );
}

/** The main colors of the design, as overlapping dots. */
export function ThemeDots() {
  const { path, muted, background, components } = useTerminalTheme();
  const symbol = components.find((c) => c.kind === "symbol")?.color ?? muted;
  return (
    <span className="tones" aria-hidden="true">
      {[path, symbol, background].map((color, i) => <i key={i} style={{ background: color }} />)}
    </span>
  );
}
