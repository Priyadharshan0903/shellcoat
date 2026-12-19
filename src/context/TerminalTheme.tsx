import { createContext, useContext } from "react";
import type { Project } from "../lib/project.ts";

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
