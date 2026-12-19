import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

export type Step = {
  /** CSS selector for the element to highlight. Missing targets are skipped. */
  target: string;
  title: string;
  body: ReactNode;
  /** Marks features added in this release. */
  fresh?: boolean;
  /** Runs before the step is measured, e.g. to switch the preview scenario. */
  enter?: () => void;
  /** Passive tours only: move on by themselves once this returns true. */
  until?: () => boolean;
};

const gap = 12;
const pad = 6;

/**
 * A guided walkthrough: dims the page, outlines one element at a time and
 * explains it in a small dialog. Esc closes; ← and → move between steps.
 */
export function Tour({
  steps,
  close,
  passive = false,
}: {
  steps: Step[];
  close: () => void;
  /**
   * Passive tours sit under the menu bar without dimming the page, taking
   * focus or capturing arrow keys, so people can follow along by doing.
   */
  passive?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [rect, setRect] = useState<DOMRect>();
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const step = steps[index];

  // Run the step's action, then skip it if its target is not on the page.
  useEffect(() => {
    steps[index].enter?.();
  }, [index, steps]);
  useLayoutEffect(() => {
    let frame = 0,
      tries = 0;
    function measure() {
      const el = document.querySelector(step.target);
      // Give state changes from enter() a few frames before skipping.
      if (!el && tries++ < 12) {
        frame = requestAnimationFrame(measure);
        return;
      }
      if (!el) {
        const to = index + dir;
        if (to >= 0 && to < steps.length) setIndex(to);
        else close();
        return;
      }
      setRect(el.getBoundingClientRect());
    }
    // Wait two frames so state changes from enter() have rendered.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (!passive)
          document
            .querySelector(step.target)
            ?.scrollIntoView({
              block: "center",
              behavior: "instant" as ScrollBehavior,
            });
        measure();
      });
    });
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    // Content can shift after enter() (a banner appears, a panel opens).
    const shift = new ResizeObserver(() => measure());
    shift.observe(document.body);
    return () => {
      shift.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [index, dir, steps, close]);

  // Focus the primary button once the card is visible for this step.
  const shown = !!rect;
  useEffect(() => {
    if (shown && !passive) next.current?.focus({ preventScroll: true });
  }, [shown, index, passive]);
  // Passive steps advance on their own once the person has done the thing.
  useEffect(() => {
    const until = steps[index].until;
    if (!passive || !until) return;
    const timer = setInterval(() => {
      if (until()) goRef.current(1);
    }, 300);
    return () => clearInterval(timer);
  }, [index, steps, passive]);
  // Keys work wherever focus is while the tour is open.
  const goRef = useRef<(by: number) => void>(() => {});
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (passive) {
        if (e.key === "Escape") close();
        return;
      }
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") goRef.current(1);
      else if (e.key === "ArrowLeft") goRef.current(-1);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [close, passive]);

  function go(by: number) {
    const to = index + by;
    if (to < 0) return;
    if (to >= steps.length) return close();
    setDir(by);
    setIndex(to);
  }
  goRef.current = go;

  // Place the card below the target, else above, else pinned to the bottom.
  const width = Math.min(340, innerWidth - 32);
  const height = card.current?.offsetHeight ?? 180;
  let top = 0,
    left = 16;
  if (rect && passive) {
    // Centred under the menu bar, like a system notice.
    top = 52;
    left = Math.max(16, (innerWidth - width) / 2);
  } else if (rect) {
    top = rect.bottom + pad + gap;
    if (top + height > innerHeight - 8) top = rect.top - pad - gap - height;
    if (top < 8) top = innerHeight - height - 16;
    left = Math.min(Math.max(16, rect.left), innerWidth - width - 16);
  }

  return (
    <div
      className={passive ? "tour passive" : "tour"}
      onKeyDown={(e) => {
        if (e.key === "Tab" && !passive) {
          // Keep focus inside the card while the tour is open.
          const items = Array.from(
            card.current?.querySelectorAll<HTMLElement>("button") ?? [],
          );
          const i = items.indexOf(document.activeElement as HTMLElement);
          e.preventDefault();
          items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
        }
      }}
    >
      {rect && (
        <div
          className="spotlight"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
          }}
        />
      )}
      <div
        ref={card}
        className="tour-card"
        role={passive ? "region" : "dialog"}
        aria-modal={passive ? undefined : true}
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        style={{ top, left, width, visibility: rect ? "visible" : "hidden" }}
      >
        <div className="row">
          <span className="eyebrow">
            {index + 1} of {steps.length}
          </span>
          <button className="icon" aria-label="End tour" onClick={close}>
            <X />
          </button>
        </div>
        <h2 id="tour-title">
          {step.title}
          {step.fresh && <span className="tag new">New</span>}
        </h2>
        <div id="tour-body" className="tour-body" aria-live="polite">
          {step.body}
        </div>
        <div className="row">
          <div className="dots" aria-hidden="true">
            {steps.map((_, i) => (
              <i key={i} className={i === index ? "on" : ""} />
            ))}
          </div>
          <div className="row">
            {index > 0 && <button onClick={() => go(-1)}>Back</button>}
            <button ref={next} className="primary" onClick={() => go(1)}>
              {index === steps.length - 1 ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
