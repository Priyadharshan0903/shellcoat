import { useEffect, useRef, useState } from "react";
import { key, type Project } from "../lib/project.ts";

/** Saves the draft in this browser, unless an unreadable one is waiting. */
export function useAutosave(t: Project, initial: { project: Project; fresh: boolean }, raw: string | null) {
  const [saved, save] = useState(true);
  // Never save a default nobody has edited. Storage can look empty for a
  // moment after a quick reload, and saving would replace the real draft.
  const edited = useRef(!initial.fresh);
  useEffect(() => {
    if (t !== initial.project) edited.current = true;
    if (raw !== null || !edited.current) return;
    try {
      localStorage.setItem(key, JSON.stringify(t));
      save(true);
    } catch {
      save(false);
    }
  }, [t, raw]);
  return { saved, edited };
}
