import { useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";

/** A desktop window with a fixed home. The button in its bar collapses it. */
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
