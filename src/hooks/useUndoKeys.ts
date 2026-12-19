import { useEffect, useRef } from "react";

/** Undo with ⌘Z or Ctrl+Z, redo with ⇧⌘Z or Ctrl+Y. */
export function useUndoKeys(undo: () => void, redo: () => void) {
  const undoRef = useRef({ undo, redo });
  undoRef.current = { undo, redo };
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      // Text fields keep the browser's own undo; dialogs and the tour too.
      const el = e.target as HTMLElement;
      if (el.closest?.("input, textarea, dialog, .tour")) return;
      e.preventDefault();
      if (k === "y" || e.shiftKey) undoRef.current.redo();
      else undoRef.current.undo();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
}
