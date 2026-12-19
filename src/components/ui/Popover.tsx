import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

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
