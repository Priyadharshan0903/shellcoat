import { Redo2, Undo2 } from "lucide-react";
import mark from "../../assets/shellcoat.svg?inline";
import { StarButton } from "../community/StarButton.tsx";
import { Menu } from "../ui/Menu.tsx";
import { repoUrl } from "../../lib/repository.ts";

/** File and Help menus, undo, redo and the star button. */
export function MenuBar({
  previewing,
  copy,
  openExport,
  chooseFile,
  reset,
  quickStart,
  fullTour,
  shortcuts,
  canUndo,
  canRedo,
  undo,
  redo,
  stars,
}: {
  previewing: boolean;
  copy: () => void;
  openExport: () => void;
  chooseFile: () => void;
  reset: () => void;
  quickStart: () => void;
  fullTour: () => void;
  shortcuts: () => void;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  stars?: number;
}) {
  return (
    <nav className="menubar" aria-label="Shellcoat">
      <strong className="brand">
        <img src={mark} alt="" width="22" height="22" />
        Shellcoat
      </strong>
      <Menu
        disabled={previewing}
        label="File"
        trigger="File"
        items={[
          { text: "Copy Zsh", run: copy },
          {
            text: "Export…",
            run: openExport,
          },
          { text: "Import JSON…", run: chooseFile },
          {
            text: "Reset to defaults",
            run: reset,
          },
        ]}
      />
      <Menu
        label="Help"
        trigger="Help"
        items={[
          { text: "Quick start", run: quickStart },
          { text: "Full tour", run: fullTour },
          { text: "Keyboard shortcuts", run: shortcuts },
          {
            text: "Shellcoat on GitHub",
            run: () => window.open(repoUrl, "_blank", "noopener,noreferrer"),
          },
        ]}
      />
      <span className="spacer" />
      <button
        className="icon"
        aria-label="Undo"
        title="Undo (⌘Z)"
        disabled={!canUndo}
        onClick={undo}
      >
        <Undo2 />
      </button>
      <button
        className="icon"
        aria-label="Redo"
        title="Redo (⇧⌘Z)"
        disabled={!canRedo}
        onClick={redo}
      >
        <Redo2 />
      </button>
      <StarButton stars={stars} />
    </nav>
  );
}
