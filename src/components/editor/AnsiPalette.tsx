import { RotateCcw } from "lucide-react";
import { ColorMixer } from "../ui/ColorMixer.tsx";
import { Picker } from "../ui/Picker.tsx";
import { ansiNames, defaultAnsi, swatchInk } from "../../lib/ansi.ts";

/** Edit one indexed output color at a time using the regular color mixer. */
export function AnsiPalette({
  name,
  colors,
  set,
  preview,
}: {
  name: string;
  colors: string[];
  set: (colors: string[], key?: string) => void;
  preview: () => void;
}) {
  const defaults = defaultAnsi(name);
  const changed = colors.some((color, i) => color !== defaults[i]);
  return (
    <section className="ansi" aria-label="ANSI palette">
      <div className="row">
        <b>ANSI colors</b>
        <button
          className="quiet"
          aria-label="Reset ANSI colors"
          disabled={!changed}
          onClick={() => set(defaults)}
        >
          <RotateCcw /> Reset
        </button>
      </div>
      <p className="hint">These colors style command output. Click a number to edit it.</p>
      {["Normal", "Bright"].map((row, r) => (
        <div key={row} role="group" aria-label={row + " colors"}>
          <div className="eyebrow">{row}</div>
          <div className="ansi-grid">
            {colors.slice(r * 8, r * 8 + 8).map((value, col) => {
              const i = r * 8 + col;
              const label = "ANSI " + i + " · " + ansiNames[i];
              return (
                <Picker
                  key={i}
                  className="ansi-chip"
                  label={label + ", " + value}
                  trigger={
                    <span
                      title={label + ", " + value}
                      style={{ background: value, color: swatchInk(value) }}
                    >
                      {i}
                    </span>
                  }
                >
                  {(close) => (
                    <>
                      <div className="ansi-name">{label}</div>
                      <ColorMixer
                        value={value}
                        set={(color) => {
                          const next = colors.slice();
                          next[i] = color;
                          set(next, "ansi:" + i);
                        }}
                        close={close}
                      />
                    </>
                  )}
                </Picker>
              );
            })}
          </div>
        </div>
      ))}
      <button className="ansi-preview" onClick={preview}>
        Preview in terminal
      </button>
    </section>
  );
}
