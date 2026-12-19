import { useState } from "react";

const swatches = [
  "#9FF5FF",
  "#BDFFD5",
  "#FFE1A3",
  "#FF9795",
  "#BCA8FF",
  "#F1B76D",
  "#FFFFFF",
  "#BAC3D3",
  "#A0AFC4",
  "#191F2B",
  "#17221F",
  "#272127",
];

export function chip(color: string) {
  return <i style={{ background: color }} />;
}

export function ColorMixer({
  value,
  set,
  close,
}: {
  value: string;
  set: (value: string) => void;
  close: () => void;
}) {
  const [original] = useState(value);
  const [draft, write] = useState(value);
  const valid = /^#?[0-9a-f]{6}$/i.test(draft);
  const rgb = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
  function change(color: string) {
    write(color);
    set(color);
  }
  return (
    <>
      <div className="row">
        {chip(value)}
        <input
          aria-label="Hex color"
          type="text"
          spellCheck={false}
          value={draft}
          aria-invalid={!valid}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const s = e.target.value.trim();
            write(s);
            if (/^#?[0-9a-f]{6}$/i.test(s))
              set("#" + s.replace("#", "").toUpperCase());
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && valid) close();
          }}
        />
        <button onClick={() => change(original)}>Reset</button>
      </div>
      {!valid && <small role="alert">Use six hex digits, like #9FF5FF.</small>}
      <div className="swatches">
        {swatches.map((color) => (
          <button
            key={color}
            title={color}
            aria-label={color}
            aria-pressed={color === value}
            onClick={() => change(color)}
          >
            {chip(color)}
          </button>
        ))}
      </div>
      {["Red", "Green", "Blue"].map((name, i) => {
        function hex(n: number) {
          return (
            "#" +
            rgb
              .map((v, k) => (k === i ? n : v).toString(16).padStart(2, "0"))
              .join("")
              .toUpperCase()
          );
        }
        return (
          <label key={name}>
            {name}
            <input
              type="range"
              min={0}
              max={255}
              value={rgb[i]}
              style={{
                background:
                  "linear-gradient(to right," + hex(0) + "," + hex(255) + ")",
              }}
              onChange={(e) => change(hex(+e.target.value))}
            />
            <output>{rgb[i]}</output>
          </label>
        );
      })}
      <button className="primary" disabled={!valid} onClick={close}>
        Done
      </button>
    </>
  );
}
