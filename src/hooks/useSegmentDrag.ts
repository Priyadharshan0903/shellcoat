import {
  useRef,
  type RefObject,
  type PointerEvent as ReactPointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { labels, type Part } from "../lib/project.ts";

/** Click, drag and keyboard handling for the live prompt in the terminal. */
export function useSegmentDrag({
  list,
  previewing,
  move,
  openPart,
  announce,
  session,
}: {
  list: Part[];
  previewing: boolean;
  move: (from: number, to: number, key?: string) => void;
  openPart: (id: string, anchor: string) => void;
  announce: (message: string) => void;
  /** Numbers each drag, so one drag is one undo step. */
  session: RefObject<number>;
}) {
  // Drag a live prompt segment sideways to move it; a click opens settings.
  const segAnchor = (partId: string) =>
    `.term-live [data-seg="${CSS.escape(partId)}"]`;
  function reorderTo(partId: string, x: number, y: number, key: string) {
    const hit = Array.from(
      document.querySelectorAll<HTMLElement>(".term-live [data-seg]"),
    ).find((el) => {
      const r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top - 6 && y <= r.bottom + 6;
    });
    const target = hit?.dataset.seg;
    if (!target || target === partId) return;
    const from = list.findIndex((x) => x.id === partId);
    const to = list.findIndex((x) => x.id === target);
    if (from >= 0 && to >= 0) move(from, to, key);
  }
  const segHandlers = useRef({ reorderTo, openPart });
  segHandlers.current = { reorderTo, openPart };
  function segDown(e: ReactPointerEvent<HTMLElement>, partId: string) {
    if (e.button !== 0 || previewing) return;
    e.preventDefault();
    const x0 = e.clientX;
    let moved = false;
    session.current += 1;
    const key = "drag:" + session.current;
    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.abs(ev.clientX - x0) < 6) return;
      if (!moved) document.body.classList.add("grabbing");
      moved = true;
      segHandlers.current.reorderTo(partId, ev.clientX, ev.clientY, key);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.classList.remove("grabbing");
      if (!moved) segHandlers.current.openPart(partId, segAnchor(partId));
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }
  function segKey(e: ReactKeyboardEvent<HTMLElement>, partId: string) {
    if (previewing) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPart(partId, segAnchor(partId));
      return;
    }
    if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const from = list.findIndex((x) => x.id === partId);
    const to = from + (e.key === "ArrowLeft" ? -1 : 1);
    if (from < 0 || to < 0 || to >= list.length) return;
    move(from, to, "arrow:" + partId);
    announce(labels[list[from].kind] + " moved to position " + (to + 1));
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(segAnchor(partId))?.focus(),
    );
  }
  return { segDown, segKey };
}
