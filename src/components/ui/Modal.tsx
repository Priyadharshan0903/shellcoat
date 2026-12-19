import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { X } from "lucide-react";

/**
 * A window above the page. It closes with Esc, the close button or a click
 * outside. The press must start outside too, so selecting text past the edge
 * never closes it. The page behind stays still through the dialog[open] rule
 * in styles/dialogs.css.
 */
export function Modal({
  title,
  icon,
  className = "",
  tools,
  footer,
  accent,
  close,
  children,
}: {
  title: string;
  icon: ReactNode;
  className?: string;
  /** Tabs under the title. They stay in view while the body scrolls. */
  tools?: ReactNode;
  footer?: ReactNode;
  /** Light the window in this color instead of the page's accent. */
  accent?: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressed = useRef(false);
  const id = useId();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const outside = (e: MouseEvent<HTMLDialogElement>) => {
    // The backdrop reports the dialog as its target.
    if (e.target !== e.currentTarget) return false;
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  return (
    <dialog
      ref={ref}
      className={"modal " + className}
      style={accent ? ({ "--glow": accent } as CSSProperties) : undefined}
      aria-labelledby={id}
      onClose={close}
      onMouseDown={(e) => {
        pressed.current = e.button === 0 && outside(e);
      }}
      onClick={(e) => {
        if (pressed.current && outside(e)) e.currentTarget.close();
        pressed.current = false;
      }}
    >
      <header className="modal-bar">
        <h2 id={id}>
          {icon}
          {title}
        </h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </header>
      {tools && <div className="modal-tools">{tools}</div>}
      <div className="modal-body">{children}</div>
      {footer && <footer className="modal-foot">{footer}</footer>}
    </dialog>
  );
}
