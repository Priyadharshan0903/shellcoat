import { useEffect, useState } from "react";

/** A numeric text field that keeps partial input like "4." while typing. */
export function NumberField({
  label,
  value,
  set,
  max,
  integer = false,
  placeholder,
}: {
  label: string;
  value?: number;
  set: (n?: number) => void;
  max: number;
  integer?: boolean;
  placeholder?: string;
}) {
  const shown = value === undefined ? "" : String(value);
  const [text, setText] = useState(shown);
  const read = (v: string) => {
    if (v.trim() === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) &&
      n >= 0 &&
      n <= max &&
      (!integer || Number.isInteger(n))
      ? n
      : null;
  };
  useEffect(() => {
    if (read(text) !== value) setText(shown);
    // Only resync when the value changes from outside this field.
  }, [value]);
  const bad = read(text) === null;
  return (
    <label>
      {label}
      <input
        type="text"
        inputMode="decimal"
        value={text}
        placeholder={placeholder}
        aria-invalid={bad}
        onChange={(e) => {
          setText(e.target.value);
          const n = read(e.target.value);
          if (n !== null) set(n);
        }}
      />
    </label>
  );
}
