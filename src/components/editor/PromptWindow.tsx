import { AlignRight, CornerDownLeft, GripVertical, ListTree, Play, X } from "lucide-react";
import { Window } from "../ui/Window.tsx";
import type { RowDrag } from "../../hooks/useRowDrag.ts";
import { hint, labels, layout, type Context, type Part, type Project } from "../../lib/project.ts";

/** The parts of the prompt in order: reorder, select, reveal and remove. */
export function PromptWindow({
  view,
  ctx,
  previewing,
  selected,
  added,
  rows: { order, dropSlot, dragging, startDrag, focusGrip },
  move,
  remove,
  openPart,
  exec,
  removed,
  restoreRemoved,
  dismissRemoved,
  announcement,
  announce,
}: {
  view: Project;
  ctx: Context;
  previewing: boolean;
  /** The id of the part being edited. */
  selected?: string;
  /** Ids that a previewed design adds. */
  added?: string[];
  rows: RowDrag;
  move: (from: number, to: number, key?: string) => void;
  remove: (id: string) => void;
  openPart: (id: string, anchor: string) => void;
  exec: (command: string) => void;
  removed?: { part: Part };
  restoreRemoved: () => void;
  dismissRemoved: () => void;
  announcement: string;
  announce: (message: string) => void;
}) {
  const list = view.components;
  const split = list.some((c) => c.kind === "right" && c.enabled);
  return (
    <Window
      title="Prompt"
      icon={<ListTree />}
      tour="order"
      className="w-parts"
    >
      {!view.components.length && (
        <p className="hint">
          No parts yet. Add one from below the terminal.
        </p>
      )}
      {split && <p className="eyebrow side-label">Left prompt</p>}
      <ol ref={order}>
        {layout(view, ctx).map((item, i) => {
          const { reason, commands } = hint(item.hidden);
          return <li
            key={item.id}
            data-hidden={!!item.hidden || undefined}
            data-id={item.id}
            data-side={item.side}
            data-divider={item.kind === "right" && item.enabled && item.side === "left" || undefined}
            className={
              (!previewing && item.id === selected ? "chosen" : "") +
              (dragging === item.id ? " dragging" : "")
            }
          >
            {!previewing && (
              <button
                className="grip"
                aria-label={
                  "Reorder " +
                  labels[item.kind] +
                  ", position " +
                  (i + 1) +
                  " of " +
                  list.length +
                  ". Use arrow keys to move."
                }
                onPointerDown={(e) => startDrag(e, item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Delete" || e.key === "Backspace") {
                    e.preventDefault();
                    remove(item.id);
                    return;
                  }
                  const by =
                    e.key === "ArrowUp"
                      ? -1
                      : e.key === "ArrowDown"
                        ? 1
                        : 0;
                  if (!by) return;
                  e.preventDefault();
                  const to = i + by;
                  if (to < 0 || to >= list.length) return;
                  move(i, to, "arrow:" + item.id);
                  focusGrip(item.id);
                  announce(
                    labels[item.kind] +
                      " moved to position " +
                      (to + 1) +
                      " of " +
                      list.length,
                  );
                }}
              >
                <GripVertical />
              </button>
            )}
            <button
              className="pick"
              disabled={previewing}
              aria-pressed={!previewing && item.id === selected}
              onClick={() =>
                openPart(
                  item.id,
                  `[data-id="${CSS.escape(item.id)}"] .pick`,
                )
              }
            >
              {item.kind === "newline" ? <CornerDownLeft /> :
                item.kind === "right" ? <AlignRight /> :
                  <i style={{ background: item.color }} />}
              {item.kind === "right" && item.enabled && item.side === "left" ? "Right prompt" : labels[item.kind]}
              {added?.includes(item.id) && <em className="tag">New</em>}
              {item.hidden && <span className="sr-only">, hidden</span>}
            </button>
            {commands.length > 0 && (
              <button
                className="reveal"
                title={(reason ? reason + ". " : "") + "Run " + commands.join(", then ")}
                aria-label={"Show " + labels[item.kind] + " in the terminal: run " + commands.join(", then ")}
                onClick={(e) => {
                  // This button goes away once the part shows.
                  e.currentTarget.parentElement
                    ?.querySelector<HTMLElement>(".pick")?.focus({ preventScroll: true });
                  commands.forEach(exec);
                }}
              >
                <Play /> <span>{commands.at(-1)}</span>
              </button>
            )}
            {!previewing && (
              <button
                className="icon row-remove"
                aria-label={"Remove " + labels[item.kind]}
                title="Remove"
                onClick={() => remove(item.id)}
              >
                <X />
              </button>
            )}
            {item.hidden && !commands.length && <small>{item.hidden}</small>}
          </li>;
        })}
        {dragging && (
          <li ref={dropSlot} className="drop-slot" aria-hidden="true" />
        )}
      </ol>
      {removed && !previewing && (
        <p className="undo-row">
          Removed {labels[removed.part.kind]}
          <button onClick={restoreRemoved}>Undo</button>
          <button
            className="icon"
            aria-label="Dismiss"
            onClick={dismissRemoved}
          >
            <X />
          </button>
        </p>
      )}
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </Window>
  );
}
