import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlignRight,
  Asterisk,
  ChevronRight,
  CircleX,
  CornerDownLeft,
  FilePlus,
  Folder,
  GitBranch,
  GitMerge,
  Minus,
  Pencil,
  Plus,
  Server,
  Timer,
  Type,
  X,
} from "lucide-react";
import { labels, place, type Kind, type Project } from "./project.ts";

/** The drag type used when a dock item is dropped on the terminal. */
export const PART = "application/x-shellcoat-part";

export const icons: Record<Kind, typeof Folder> = {
  host: Server,
  directory: Folder,
  branch: GitBranch,
  dirty: Asterisk,
  staged: Plus,
  unstaged: Pencil,
  untracked: FilePlus,
  conflicts: GitMerge,
  exit: CircleX,
  duration: Timer,
  symbol: ChevronRight,
  literal: Type,
  newline: CornerDownLeft,
  right: AlignRight,
};

/** A desktop window with a fixed home. The middle light collapses it. */
export function Window({
  title,
  icon,
  actions,
  className = "",
  tour,
  children,
}: {
  title: string;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
  tour?: string;
  children: ReactNode;
}) {
  const [folded, fold] = useState(false);
  return (
    <section className={"window " + className} data-tour={tour}>
      <header className="win-bar">
        <span className="lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <h2>
          {icon}
          {title}
        </h2>
        <div className="win-actions">
          {actions}
          <button
            className="icon"
            aria-expanded={!folded}
            aria-label={(folded ? "Expand " : "Collapse ") + title}
            onClick={() => fold(!folded)}
          >
            {folded ? <Plus /> : <Minus />}
          </button>
        </div>
      </header>
      {!folded && <div className="win-body">{children}</div>}
    </section>
  );
}

/**
 * Settings that open next to what was clicked. Esc or a click elsewhere
 * closes it. On narrow screens it becomes a bottom sheet (CSS).
 */
export function Popover({
  anchor,
  label,
  close,
  children,
}: {
  /** CSS selector of the element to sit beside. */
  anchor: string;
  label: string;
  close: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number }>();
  useLayoutEffect(() => {
    function place() {
      const el = document.querySelector(anchor);
      const card = box.current;
      if (!card) return;
      if (!el) {
        setPos({ top: 80, left: Math.max(16, (innerWidth - card.offsetWidth) / 2) });
        return;
      }
      const r = el.getBoundingClientRect();
      let top = r.bottom + 10;
      if (top + card.offsetHeight > innerHeight - 12)
        top = Math.max(12, r.top - card.offsetHeight - 10);
      const left = Math.min(
        Math.max(12, r.left),
        innerWidth - card.offsetWidth - 12,
      );
      setPos({ top, left });
    }
    place();
    const shift = new ResizeObserver(place);
    shift.observe(document.body);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      shift.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchor]);
  useEffect(() => {
    // A running tour keeps the keyboard; otherwise focus the first field.
    if (!document.querySelector(".tour"))
      box.current
        ?.querySelector<HTMLElement>("input, button:not(.close)")
        ?.focus({ preventScroll: true });
    function outside(e: Event) {
      const t = e.target as Element;
      if (
        box.current?.contains(t) ||
        t.closest?.(".popup, .tour, dialog, .seg, [data-id]")
      )
        return;
      close();
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !(e.target as Element).closest?.(".popup")) close();
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key);
    };
  }, [close]);
  return (
    <div
      ref={box}
      className="popover"
      role="dialog"
      aria-label={label}
      style={pos ? { top: pos.top, left: pos.left } : { visibility: "hidden" }}
    >
      <button className="icon close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </div>
  );
}

/** Prompt parts to add. Click or press Enter, or drag onto the terminal. */
export function Dock({
  kinds,
  add,
}: {
  kinds: Kind[];
  add: (k: Kind) => void;
}) {
  return (
    <nav className="dock" aria-label="Add a part to your prompt" data-tour="dock">
      {kinds.map((k) => {
        const Icon = icons[k];
        return (
          <button
            key={k}
            data-group-start={["branch", "exit", "symbol"].includes(k) || undefined}
            draggable
            title={"Add " + labels[k] + " (or drag onto the terminal)"}
            aria-label={"Add " + labels[k]}
            onClick={() => add(k)}
            onDragStart={(e) => {
              e.dataTransfer.setData(PART, k);
              e.dataTransfer.effectAllowed = "copy";
            }}
          >
            <Icon />
            <span>{labels[k]}</span>
          </button>
        );
      })}
    </nav>
  );
}

/** Menu bar clock. Decoration only; it shows the visitor's own time. */
export function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="clock" title="Decoration: your local time" aria-hidden="true">
      {now.toLocaleDateString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short",
      })}{" "}
      {now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

/** The prompt in plain words, so nobody has to read Zsh to know what it does. */
export function describe(p: Project) {
  const words: string[] = [];
  const positions = place(p.components);
  for (const [i, c] of p.components.entries()) {
    if (!c.enabled || positions[i].note) continue;
    switch (c.kind) {
      case "host":
        words.push("your user and machine, only over SSH");
        break;
      case "directory":
        words.push(c.depth === 1 ? "the current folder" : "the folder path");
        break;
      case "branch":
        words.push("the Git branch inside a repository");
        break;
      case "dirty":
        words.push(`“${c.text}” when anything changed`);
        break;
      case "staged":
        words.push(`“${c.text}” when files are staged`);
        break;
      case "unstaged":
        words.push(`“${c.text}” for edits not staged yet`);
        break;
      case "untracked":
        words.push(`“${c.text}” for new files`);
        break;
      case "conflicts":
        words.push(`“${c.text}” during a merge conflict`);
        break;
      case "exit":
        words.push("the exit code after a failed command");
        break;
      case "duration":
        words.push(
          c.threshold
            ? `how long the last command took, past ${c.threshold} s`
            : "how long every command took",
        );
        break;
      case "symbol":
        words.push(`“${c.text}” to type after`);
        break;
      case "literal":
        if (c.text.trim()) words.push(`the text “${c.text.trim()}”`);
        break;
      case "newline":
        words.push("then a new line");
        break;
      case "right":
        words.push("and on the right edge:");
        break;
    }
  }
  return words;
}
