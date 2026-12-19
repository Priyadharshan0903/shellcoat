import { keysOf } from "../../lib/keysOf.ts";

/** Switch between views. One is always on. */
export function Tabs<K extends string>({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: Record<K, string>;
  value: K;
  set: (value: K) => void;
}) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {keysOf(options).map((k) => (
        <button key={k} aria-pressed={value === k} onClick={() => set(k)}>
          {options[k]}
        </button>
      ))}
    </div>
  );
}
