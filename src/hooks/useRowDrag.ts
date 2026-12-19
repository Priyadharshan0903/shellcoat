import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Part } from "../lib/project.ts";

/** Reorders the rows of the Prompt window and animates them into place. */
export function useRowDrag({
  list,
  move,
  select,
  session,
}: {
  list: Part[];
  move: (from: number, to: number, key?: string) => void;
  select: (id: string) => void;
  /** Numbers each drag, so one drag is one undo step. */
  session: RefObject<number>;
}) {
  // Pointer dragging works for mouse, pen and touch. The grip also takes
  // ArrowUp and ArrowDown so reordering never depends on a pointer.
  const order = useRef<HTMLOListElement>(null);
  const [dragging, drag] = useState<string>();
  // The lifted row follows the pointer: `grab` is where in the row it was
  // picked up, `y` the latest pointer position. Layout positions use
  // offsetTop, which ignores transforms, so animation never skews the math.
  const lift = useRef({ grab: 0, y: 0 });
  const rows = () =>
    Array.from(
      order.current?.querySelectorAll<HTMLElement>(":scope > li[data-id]") ??
        [],
    );
  const dropSlot = useRef<HTMLLIElement>(null);
  function follow() {
    const ol = order.current;
    const li = ol?.querySelector<HTMLElement>(
      `[data-id="${CSS.escape(dragging ?? "")}"]`,
    );
    if (!ol || !li) return;
    const top = ol.getBoundingClientRect().top;
    const dy = lift.current.y - top - lift.current.grab - li.offsetTop;
    li.style.transform = `translateY(${dy}px) scale(1.02)`;
    // Outline the slot the row will drop into.
    if (dropSlot.current) {
      dropSlot.current.style.top = li.offsetTop + "px";
      dropSlot.current.style.height = li.offsetHeight + "px";
    }
  }
  function dragTo(y: number) {
    const ol = order.current;
    const from = list.findIndex((x) => x.id === dragging);
    if (!ol || from < 0) return;
    const top = ol.getBoundingClientRect().top;
    let to = rows().findIndex(
      (row) => y - top < row.offsetTop + row.offsetHeight / 2,
    );
    if (to < 0) to = list.length;
    if (to > from) to -= 1;
    move(from, to, "drag:" + session.current);
  }
  function drop() {
    const li = order.current?.querySelector<HTMLElement>(
      `[data-id="${CSS.escape(dragging ?? "")}"]`,
    );
    if (li) {
      // Settle from wherever the pointer left it into the new slot.
      li.style.transition = "transform 0.18s ease";
      li.style.transform = "";
      li.addEventListener("transitionend", () => (li.style.transition = ""), {
        once: true,
      });
    }
    document.body.classList.remove("grabbing");
    drag(undefined);
  }
  // React moves row elements as the order changes, which would cancel
  // pointer capture, so a drag listens on the window instead.
  const handlers = useRef({ dragTo, follow, drop });
  handlers.current = { dragTo, follow, drop };
  function startDrag(e: ReactPointerEvent<HTMLElement>, id: string) {
    if (e.button !== 0) return;
    e.preventDefault();
    const li = e.currentTarget.closest("li")!;
    const top = order.current!.getBoundingClientRect().top;
    lift.current = { grab: e.clientY - top - li.offsetTop, y: e.clientY };
    document.body.classList.add("grabbing");
    session.current += 1;
    drag(id);
    select(id);
    const move = (ev: PointerEvent) => {
      lift.current.y = ev.clientY;
      handlers.current.follow();
      handlers.current.dragTo(ev.clientY);
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      handlers.current.drop();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }
  // FLIP: rows other than the lifted one glide to their new positions.
  const slots = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    for (const li of rows()) {
      const id = li.dataset.id!;
      next.set(id, li.offsetTop);
      const was = slots.current.get(id);
      if (id === dragging || was === undefined || was === li.offsetTop)
        continue;
      li.style.transition = "none";
      li.style.transform = `translateY(${was - li.offsetTop}px)`;
      requestAnimationFrame(() => {
        li.style.transition = "transform 0.16s ease";
        li.style.transform = "";
      });
    }
    slots.current = next;
    if (dragging) follow();
  });
  // Keep keyboard focus on a handle after its row moves.
  const [refocus, focusGrip] = useState<string>();
  useEffect(() => {
    if (!refocus) return;
    order.current
      ?.querySelector<HTMLButtonElement>(
        `[data-id="${CSS.escape(refocus)}"] .grip`,
      )
      ?.focus();
    focusGrip(undefined);
  }, [refocus, list]);
  return { order, dropSlot, dragging, startDrag, focusGrip };
}
export type RowDrag = ReturnType<typeof useRowDrag>;
