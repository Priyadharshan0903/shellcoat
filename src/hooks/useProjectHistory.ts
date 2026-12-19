import { useRef, useState } from "react";
import type { Project } from "../lib/project.ts";

/**
 * The draft and every change made to it. Edits that share a key (typing in one
 * field, dragging one slider or row) merge into one step.
 */
export function useProjectHistory(initial: Project) {
  const [project, setProject] = useState(initial);
  const history = useRef({
    past: [] as Project[],
    future: [] as Project[],
    key: "",
    at: 0,
  });
  /** Returns false when nothing changed. */
  function commit(next: Project, key = "") {
    // Choosing what is already chosen is not an edit.
    if (next === project || JSON.stringify(next) === JSON.stringify(project)) return false;
    const h = history.current,
      now = Date.now();
    const merge =
      key !== "" &&
      key === h.key &&
      (key.startsWith("drag:") || now - h.at < 1000);
    if (!merge) {
      h.past.push(project);
      if (h.past.length > 100) h.past.shift();
    }
    h.key = key;
    h.at = now;
    h.future = [];
    setProject(next);
    return true;
  }
  /** Returns false when there is nothing to go back or forward to. */
  function travel(from: Project[], to: Project[]) {
    const target = from.pop();
    if (!target) return false;
    to.push(project);
    history.current.key = "";
    setProject(target);
    return true;
  }
  return {
    project,
    commit,
    undo: () => travel(history.current.past, history.current.future),
    redo: () => travel(history.current.future, history.current.past),
    canUndo: history.current.past.length > 0,
    canRedo: history.current.future.length > 0,
  };
}
