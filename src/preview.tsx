import { ArrowLeftRight, ArrowRight } from "lucide-react";
import type { Comparison } from "./changes.ts";
import { Window } from "./desktop.tsx";

/** Switch the terminal between a previewed design and the person's own. */
export function CompareSwitch({ mine, set }: { mine: boolean; set: (mine: boolean) => void }) {
  return (
    <span className="compare" role="group" aria-label="Design shown in the terminal">
      <button aria-pressed={!mine} onClick={() => set(false)}>Preview</button>
      <button aria-pressed={mine} onClick={() => set(true)}>Yours</button>
    </span>
  );
}

const Chip = ({ color }: { color: string }) => (
  <i className={color ? "" : "off"} title={color || "Off"} style={{ background: color || "none" }} />
);

/** What a previewed design would change, or what it shows on a first visit. */
export function Changes({
  comparison: { changes, colors, output },
  before,
  after,
  words,
  ignored,
  wording,
}: {
  /** Undefined until the person has a design of their own to compare. */
  comparison: Comparison | { changes: undefined; colors: []; output: false };
  before: string[];
  after: string[];
  words: string[];
  ignored: string[];
  wording: string[];
}) {
  return (
    <Window
      title={changes ? "What changes" : "In this design"}
      icon={<ArrowLeftRight />}
      className="w-changes"
    >
      {!changes && (
        <p className="words">
          {words.length
            ? "Shows " + words.join(", ").replace(", and on the right edge:,", " — and on the right edge:") + "."
            : "An empty prompt. Add your own parts after you use it."}
        </p>
      )}
      {changes && !changes.length && !colors.length && !output && (
        <p className="words">Nothing. This is the same as your design.</p>
      )}
      {!!changes?.length && (
        <ul>
          {changes.map((c) => <li key={c}>{c}</li>)}
        </ul>
      )}
      {(colors.length > 0 || output) && <p className="eyebrow">Colors</p>}
      {colors.length > 0 && (
        <dl>
          {colors.map(({ name, from, to }, i) => (
            <div key={i}>
              <dt>{name}</dt>
              <dd>
                <Chip color={from} /> <ArrowRight aria-hidden="true" /> <Chip color={to} />
                <span className="sr-only">{(from || "off") + " to " + (to || "off")}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {output && (
        <div className="strips">
          <span>Command output</span>
          {[before, after].map((ansi, i) => (
            <div key={i}>
              <small>{i ? "New" : "Yours"}</small>
              <span role="img" aria-label={(i ? "New" : "Your") + " command output colors"}>
                {ansi.map((color, n) => <i key={n} title={n + ", " + color} style={{ background: color }} />)}
              </span>
            </div>
          ))}
        </div>
      )}
      {wording.length > 0 && (
        <div className="wording">
          <b>This design adds its own text</b>
          {wording.slice(0, 3).map((s, i) => <q key={i}>{s}</q>)}
          {wording.length > 3 && <span>and {wording.length - 3} more</span>}
          <span>It can’t run anything. Use it only if you want these words in your prompt.</span>
        </div>
      )}
      {ignored.length > 0 && (
        <p className="hint">Ignored unknown settings: {ignored.slice(0, 5).join(", ")}</p>
      )}
    </Window>
  );
}
