import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export function Picker({
  label,
  trigger,
  menu = false,
  disabled = false,
  className,
  children,
}: {
  label: string;
  trigger: ReactNode;
  menu?: boolean;
  disabled?: boolean;
  className?: string;
  children: (close: () => void) => ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!open) return;
    const anchor = button.current!,
      box = panel.current!;
    // The top layer keeps a blurred or scrolling window from moving or
    // clipping the panel.
    box.showPopover?.();
    function place() {
      const r = anchor.getBoundingClientRect();
      const above = r.top - 14,
        below = innerHeight - r.bottom - 14;
      const up = below < box.scrollHeight && above > below;
      box.style.setProperty(
        "--available",
        Math.max(80, up ? above : below) + "px",
      );
      box.style.left =
        Math.max(
          8,
          Math.min(innerWidth - box.offsetWidth - 8, r.right - box.offsetWidth),
        ) + "px";
      box.style.top = (up ? r.top - box.offsetHeight - 6 : r.bottom + 6) + "px";
    }
    place();
    const initial = box.querySelector<HTMLElement>(
      '[aria-checked="true"], [role=menuitem], input[type=text]',
    );
    initial?.focus({ preventScroll: true });
    if (menu && initial)
      box.scrollTop = initial.offsetTop - box.clientHeight / 2;
    function outside(e: Event) {
      if (!box.contains(e.target as Node) && !anchor.contains(e.target as Node))
        setOpen(false);
    }
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open, menu]);
  return (
    <div className="picker">
      <button
        ref={button}
        disabled={disabled}
        className={className ?? (menu ? "choice" : "hex")}
        aria-label={label}
        aria-haspopup={menu ? "menu" : "dialog"}
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (menu && ["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={panel}
          popover="manual"
          className={menu ? "popup options" : "popup colors"}
          id={id}
          role={menu ? "menu" : "dialog"}
          aria-label={label}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
              return;
            }
            if (!menu) return;
            const items = Array.from(
              e.currentTarget.querySelectorAll("button"),
            );
            const i = items.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            const next: Record<string, number> = {
              ArrowDown: (i + 1) % items.length,
              ArrowUp: (i + items.length - 1) % items.length,
              Home: 0,
              End: items.length - 1,
            };
            if (Object.hasOwn(next, e.key)) {
              e.preventDefault();
              items[next[e.key]].focus();
            } else if (e.key.length === 1 && /[a-z0-9]/i.test(e.key)) {
              [...items.slice(i + 1), ...items.slice(0, i + 1)]
                .find((b) =>
                  b.textContent?.toLowerCase().startsWith(e.key.toLowerCase()),
                )
                ?.focus();
            }
          }}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}
