import { Palette, RotateCcw } from "lucide-react";
import { AnsiPalette } from "./AnsiPalette.tsx";
import { PromptSketch } from "../terminal/PromptSamples.tsx";
import { ColorField } from "../ui/ColorField.tsx";
import { Dropdown } from "../ui/Dropdown.tsx";
import { Window } from "../ui/Window.tsx";
import { presetOf } from "../../lib/presets.ts";
import {
  accent,
  accents,
  cursorShapes,
  lines,
  linesOf,
  lookOf,
  looks,
  restyle,
  type Cursor,
  type Look,
  type Project,
} from "../../lib/project.ts";

/** Lines, style and accent, with the Ghostty settings underneath. */
export function LookWindow({
  t,
  set,
  showColors,
}: {
  t: Project;
  /** Edits that share a key merge into one undo step. */
  set: (next: Project, key?: string) => void;
  showColors: () => void;
}) {
  const defaultAccent = presetOf(t.name).path;
  const setCursor = (delta: Partial<Cursor>, key = "") =>
    set({ ...t, cursor: { ...t.cursor, ...delta } }, key);
  return (
    <Window
    title="Look"
    icon={<Palette />}
    tour="appearance"
    className="w-look"
    actions={
      t.path !== defaultAccent && <button
        className="quiet"
        title="Restore the default directory color"
        onClick={() => set(accent(t, defaultAccent))}
      >
        <RotateCcw />
        Reset accent
      </button>
    }
  >
    <p className="eyebrow sub" id="lines-label">
      Lines
    </p>
    <div
      className="themes looks"
      role="group"
      aria-labelledby="lines-label"
    >
      {([1, 2] as const).map((n) => (
        <button
          key={n}
          aria-pressed={linesOf(t) === n}
          onClick={() => set(lines(t, n))}
        >
          <PromptSketch after={n === 1 ? " main →" : " main"} twoLines={n === 2} />
          {n === 1 ? "One line" : "Two lines"}
        </button>
      ))}
    </div>
    <p className="eyebrow sub" id="look-label">
      Style
    </p>
    <div
      className="themes looks"
      role="group"
      aria-labelledby="look-label"
    >
      {(Object.keys(looks) as Look[]).map((l) => (
        <button
          key={l}
          aria-pressed={lookOf(t) === l}
          onClick={() => set(restyle(t, l))}
        >
          <PromptSketch after={l === "words" ? " on main ❯" : " │ main →"} />
          {looks[l]}
        </button>
      ))}
    </div>
    <p className="eyebrow sub" id="accent-label">
      Accent
    </p>
    <div
      className="accents"
      role="radiogroup"
      aria-labelledby="accent-label"
    >
      {accents.map((a) => (
        <button
          key={a}
          role="radio"
          aria-checked={t.path.toUpperCase() === a}
          aria-label={"Accent " + a}
          title={a}
          style={{ background: a }}
          onClick={() => set(accent(t, a))}
        />
      ))}
    </div>
    <div className="fields">
      <ColorField
        label="Custom accent"
        value={t.path}
        set={(c) => set(accent(t, c), "accent")}
      />
    </div>
    <details className="terminal">
      <summary>
        Terminal settings <span className="tag">Ghostty</span>
      </summary>
      <div className="fields">
        <ColorField
          label="Text"
          value={t.foreground}
          set={(foreground) =>
            set({ ...t, foreground }, "foreground")
          }
        />
        <ColorField
          label="Background"
          value={t.background}
          set={(background) =>
            set({ ...t, background }, "background")
          }
        />
        <Dropdown
          label="Font size"
          options={Array.from({ length: 9 }, (_, i) =>
            String(12 + i),
          )}
          index={t.size - 12}
          set={(i) => set({ ...t, size: i + 12 })}
        />
        <Dropdown
          label="Cursor"
          options={cursorShapes.map((s) => s[0].toUpperCase() + s.slice(1))}
          index={cursorShapes.indexOf(t.cursor.shape)}
          set={(i) => setCursor({ shape: cursorShapes[i] })}
        />
        <label>
          Blink
          <input
            type="checkbox"
            checked={t.cursor.blink}
            onChange={() => setCursor({ blink: !t.cursor.blink })}
          />
        </label>
        <label>
          Cursor matches text
          <input
            type="checkbox"
            checked={!t.cursor.color}
            onChange={() => setCursor({ color: t.cursor.color ? "" : t.path })}
          />
        </label>
        {t.cursor.color && (
          <ColorField
            label="Cursor color"
            value={t.cursor.color}
            set={(color) => setCursor({ color }, "cursor")}
          />
        )}
      </div>
      <AnsiPalette
        name={t.name}
        colors={t.ansi}
        set={(ansi, key) => set({ ...t, ansi }, key)}
        preview={showColors}
      />
    </details>
  </Window>
  );
}
