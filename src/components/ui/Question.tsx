import type { ReactNode } from "react";
import { keysOf } from "../../lib/keysOf.ts";

/** A question with its answers as chips. The caller decides if several can be on. */
export function Question<K extends string>({
  title,
  note,
  options,
  on,
  pick,
  className = "",
}: {
  title: string;
  note?: string;
  options: Record<K, ReactNode>;
  on: (value: K) => boolean;
  pick: (value: K) => void;
  className?: string;
}) {
  return (
    <section>
      <h3>
        {title} {note && <small>{note}</small>}
      </h3>
      <div className={"chips " + className} role="group" aria-label={title}>
        {keysOf(options).map((k) => (
          <button key={k} aria-pressed={on(k)} onClick={() => pick(k)}>
            {options[k]}
          </button>
        ))}
      </div>
    </section>
  );
}
