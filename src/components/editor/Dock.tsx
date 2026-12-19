import { useState } from "react";
import {
  AlignRight,
  ArrowDown,
  ArrowUp,
  Asterisk,
  ChevronRight,
  CircleX,
  CornerDownLeft,
  Ellipsis,
  FilePlus,
  Folder,
  GitBranch,
  GitMerge,
  Layers,
  Minus,
  Package,
  Pencil,
  Plus,
  Server,
  Timer,
  Type,
} from "lucide-react";
import { PART } from "../../lib/dragType.ts";
import { labels, type Kind } from "../../lib/project.ts";
import { isRuntime, runtimes, type Runtime } from "../../lib/runtimes.ts";

const icons: Record<Exclude<Kind, Runtime>, typeof Folder> = {
  host: Server,
  directory: Folder,
  branch: GitBranch,
  dirty: Asterisk,
  staged: Plus,
  unstaged: Pencil,
  untracked: FilePlus,
  conflicts: GitMerge,
  ahead: ArrowUp,
  behind: ArrowDown,
  package: Package,
  jobs: Layers,
  exit: CircleX,
  duration: Timer,
  symbol: ChevronRight,
  literal: Type,
  newline: CornerDownLeft,
  right: AlignRight,
};

function DockIcon({ kind }: { kind: Kind }) {
  if (isRuntime(kind)) {
    return <b className="runtime-badge" aria-hidden="true">{runtimes[kind].badge}</b>;
  }
  const Icon = icons[kind];
  return <Icon />;
}

/** Parts shown first. The rest appear after More. */
const common: Kind[] = [
  "directory", "branch", "dirty", "exit", "duration", "symbol", "newline", "right",
];

/** Prompt parts to add. Click or press Enter, or drag onto the terminal. */
export function Dock({
  kinds,
  add,
}: {
  kinds: Kind[];
  add: (k: Kind) => void;
}) {
  const [all, showAll] = useState(false);
  return (
    <nav className="dock" aria-label="Add a part to your prompt" data-tour="dock">
      {kinds.filter((k) => all || common.includes(k)).map((k) => {
        return (
          <button
            key={k}
            draggable
            title={"Add " + labels[k] + " (or drag onto the terminal)"}
            aria-label={"Add " + labels[k]}
            onClick={() => add(k)}
            onDragStart={(e) => {
              e.dataTransfer.setData(PART, k);
              e.dataTransfer.effectAllowed = "copy";
            }}
          >
            <DockIcon kind={k} />
            <span>{labels[k]}</span>
          </button>
        );
      })}
      <button
        aria-expanded={all}
        aria-label={all ? "Show fewer parts" : "Show more parts"}
        onClick={() => showAll(!all)}
      >
        {all ? <Minus /> : <Ellipsis />}
        <span>{all ? "Less" : "More"}</span>
      </button>
    </nav>
  );
}
