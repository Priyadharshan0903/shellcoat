import { Copy, Trash2 } from "lucide-react";
import { ColorField } from "../ui/ColorField.tsx";
import { Dropdown } from "../ui/Dropdown.tsx";
import { clean, labels, structural, symbols, type Part } from "../../lib/project.ts";
import { isRuntime, runtimes } from "../../lib/runtimes.ts";

const thresholds = [0, 0.5, 1, 2, 3, 5, 10, 30, 60];

const seconds = (n: number) => (n ? n + " s" : "Always");

export function Inspector({
  c,
  edit,
  duplicate,
  remove,
}: {
  c: Part;
  edit: (d: Partial<Part>) => void;
  duplicate: () => void;
  remove: () => void;
}) {
  // Keep an imported threshold selectable even if it is not a preset.
  const limits = thresholds.includes(c.threshold)
    ? thresholds
    : [...thresholds, c.threshold].sort((a, b) => a - b);
  return (
    <section className="inspector">
      <div className="row heading">
        <h2>
          {labels[c.kind]} <span className="tag">Zsh</span>
        </h2>
        <div className="row">
          <button
            className="icon"
            aria-label={"Duplicate " + labels[c.kind]}
            title="Duplicate"
            onClick={duplicate}
          >
            <Copy />
          </button>
          <button
            className="icon danger"
            aria-label={"Remove " + labels[c.kind]}
            title="Remove"
            onClick={remove}
          >
            <Trash2 />
          </button>
        </div>
      </div>
      {c.kind === "package" && (
        <p className="hint">
          Shows the release in package.json or pyproject.toml. Requires Python 3
          for JSON or 3.11+ for TOML. Try the Node.js or Python project below the terminal.
        </p>
      )}
      {(c.kind === "ahead" || c.kind === "behind") && (
        <p className="hint">
          {c.kind === "ahead" ? "Counts local commits to push." : "Counts upstream commits to pull."}
          {" "}Uses the last known upstream. Hidden when in sync or no upstream is set.
        </p>
      )}
      {c.kind === "jobs" && (
        <p className="hint">
          Counts running and stopped jobs in this shell. Try <code>sleep 5 &amp;</code> in
          the preview, then <code>wait</code> to finish.
        </p>
      )}
      {isRuntime(c.kind) && (
        <p className="hint">
          Reads the declared version from {runtimes[c.kind].pins.join(" or ")}.
          {runtimes[c.kind].markers.length > 0 &&
            " " + runtimes[c.kind].markers.join(" or ") + " can also show the label."}
          {" "}Clear the label to show only a version.
        </p>
      )}
      {structural(c.kind) && (
        <p className="hint">
          {c.kind === "newline"
            ? "Everything after this row starts on a new line. Put your symbol after it for a two-line prompt."
            : "Everything below this row prints at the right edge of the terminal (Zsh RPROMPT). Good for exit status and duration."}
        </p>
      )}
      <div className="fields">
        <label>
          Enabled
          <input
            type="checkbox"
            checked={c.enabled}
            onChange={() => edit({ enabled: !c.enabled })}
          />
        </label>
        {!structural(c.kind) && (
          <>
            <label>
              Bold
              <input
                type="checkbox"
                checked={c.bold}
                onChange={() => edit({ bold: !c.bold })}
              />
            </label>
            {c.kind === "duration" && (
              <Dropdown
                label="Show after"
                options={limits.map(seconds)}
                index={limits.indexOf(c.threshold)}
                set={(i) => edit({ threshold: limits[i] })}
              />
            )}
            {c.kind === "directory" && (
              <Dropdown
                label="Path depth"
                options={[
                  "Full path",
                  "Current folder",
                  ...Array.from({ length: 98 }, (_, i) => String(i + 2)),
                ]}
                index={c.depth}
                set={(depth) => edit({ depth })}
              />
            )}
            {(isRuntime(c.kind) || ["symbol", "literal", "dirty"].includes(c.kind)
              ? (["text", "prefix", "suffix"] as const)
              : (["prefix", "suffix"] as const)
            ).map((k) => (
              <label key={k}>
                {k === "text" && isRuntime(c.kind) ? "Label" : k[0].toUpperCase() + k.slice(1)}
                <input
                  type="text"
                  value={c[k]}
                  onChange={(e) => edit({ [k]: clean(e.target.value) })}
                />
              </label>
            ))}
            <ColorField
              label="Color"
              value={c.color}
              set={(color) => edit({ color })}
            />
            <label>
              Recolor on failure
              <input
                type="checkbox"
                checked={!!c.failureColor}
                onChange={() =>
                  edit({ failureColor: c.failureColor ? "" : "#FF9795" })
                }
              />
            </label>
            {c.failureColor && (
              <ColorField
                label="Failure color"
                value={c.failureColor}
                set={(failureColor) => edit({ failureColor })}
              />
            )}
            {c.kind === "symbol" && (
              <div className="tabs">
                {symbols.map((text) => (
                  <button
                    key={text}
                    aria-pressed={c.text === text}
                    onClick={() => edit({ text })}
                  >
                    {text}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
