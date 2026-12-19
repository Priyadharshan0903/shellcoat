import mark from "./shellcoat.svg?inline";
import { Dropdown, Color } from "./controls.tsx";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  RotateCcw,
  Copy,
  Download,
  X,
  Plus,
  SquareTerminal,
  Palette,
  ChevronUp,
  ChevronDown,
  Trash2,
  Upload,
  Monitor,
  Moon,
  Sun,
} from "lucide-react";
import Glacier from "../themes/Glacier.json";
import Matcha from "../themes/Matcha.json";
import Ember from "../themes/Ember.json";
import { generate } from "./generate.ts";
import {
  key,
  clean,
  migrate,
  restore,
  parse,
  part,
  paint,
  create,
  segments,
  kinds,
  labels,
  symbols,
  examples,
  type Example,
  type Project,
  type Part,
  type Context,
} from "./project.ts";
import "./style.css";
const presets = [Glacier, Matcha, Ember];
const formats = ["Zsh", "Ghostty", "JSON"] as const;
const cleanRepo = {
  path: "~/dev/shellcoat",
  branch: "main",
  dirty: false,
  status: 0,
};
const dirty = { ...cleanRepo, dirty: true };
const failed = { ...dirty, status: 1 };
const desk = { ...cleanRepo, path: "~/Desktop", branch: "" };
const scenes = {
  Session: failed,
  Directory: desk,
  "Clean Git": cleanRepo,
  "Dirty Git": dirty,
  Failure: failed,
  Recovery: dirty,
};
type Scene = keyof typeof scenes;
function Preview({
  t,
  scene,
  set,
  select,
}: {
  t: Project;
  scene: Scene;
  set: (s: Scene) => void;
  select?: (id: string) => void;
}) {
  const ctx = scenes[scene];
  function prompt(context: Context) {
    return segments(t, context)
      .filter((c) => !c.hidden)
      .map((c) => (
        <span
          key={c.id}
          style={{ fontWeight: c.bold ? 700 : 400, color: c.color }}
          title={labels[c.kind]}
          onClick={() => select?.(c.id)}
        >
          {c.value}
        </span>
      ));
  }
  return (
    <section className="preview">
      <div className="row">
        <h2>
          <SquareTerminal />
          Live preview
        </h2>
        <div className="tabs">
          {(Object.keys(scenes) as Scene[]).map((s) => (
            <button key={s} aria-pressed={scene === s} onClick={() => set(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className={"stage " + t.name}>
        <div
          className="screen"
          style={{
            background: t.background,
            color: t.foreground,
            fontSize: t.size,
          }}
        >
          <div className="bar">
            <i />
            {ctx.path} — zsh
          </div>
          {scene === "Session" && <p>{prompt(desk)}cd ~/dev/shellcoat</p>}
          {scene === "Directory" && (
            <p>
              {prompt(desk)}ls
              <br />
              design notes.md projects
            </p>
          )}
          {["Session", "Dirty Git", "Clean Git"].includes(scene) && (
            <p>
              {prompt(ctx.dirty ? dirty : cleanRepo)}git status -s
              {ctx.dirty && (
                <>
                  <br />
                  <span style={{ color: t.muted }}> M src/main.tsx</span>
                </>
              )}
            </p>
          )}
          {["Session", "Failure", "Recovery"].includes(scene) && (
            <p>
              {prompt(dirty)}cat todo.md
              <br />
              <span style={{ color: t.muted }}>
                cat: todo.md: No such file or directory
              </span>
            </p>
          )}
          {scene === "Recovery" && <p>{prompt(failed)}true</p>}
          {prompt(ctx)}
          <span className="cursor" />
        </div>
      </div>
      <div className="caption">
        <span>Simulated · Browser artwork only</span>
        <span>Menlo · {t.size} pt</span>
      </div>
    </section>
  );
}
function ExportGuide({
  t,
  tab,
}: {
  t: Project;
  tab: (typeof formats)[number];
}) {
  const active = t.components.filter((c) => c.enabled);
  const dirty = active.some((c) => c.kind === "dirty");
  return (
    <section className="guide">
      {tab === "Zsh" ? (
        <>
          <h3>Try your prompt without changing your startup files</h3>
          <ol>
            <li>
              Open Terminal, type <code>zsh -f</code> and press Return.
            </li>
            <li>
              Click <b>Copy code</b> below. Paste it into Terminal and press
              Return.
            </li>
            <li>
              Run <code>pwd</code> to see the prompt again. Type{" "}
              <code>exit</code> and press Return to go back.
            </li>
          </ol>
          {!active.length && (
            <p>This prompt is empty. You can still type commands.</p>
          )}
          <details>
            <summary>What changes in this session?</summary>
            <p>
              The code replaces the left prompt before each command. It turns on
              PROMPT_PERCENT and turns off PROMPT_SUBST and PROMPT_BANG.
              Existing themes may rely on those settings.
            </p>
            {(dirty || active.some((c) => c.kind === "branch")) && (
              <p>
                Git must be installed for Git components to appear.
                {dirty &&
                  " Checking for changes can slow down the prompt in large repositories."}
              </p>
            )}
          </details>
        </>
      ) : tab === "Ghostty" ? (
        <>
          <h3>Change colors, font size and cursor in Ghostty</h3>
          <ol>
            <li>Open your Ghostty configuration file and save a backup.</li>
            <li>
              Click <b>Copy settings</b>. Paste the settings into the file,
              replacing any matching lines.
            </li>
            <li>
              Save and reload Ghostty’s configuration. To undo, restore the
              backup and reload.
            </li>
          </ol>
          <p>
            These settings apply across Ghostty. Use Zsh for the prompt itself.
          </p>
        </>
      ) : (
        <>
          <h3>Save an editable copy of your prompt</h3>
          <ol>
            <li>
              Click <b>Download JSON</b> to save the components, colors and
              terminal settings.
            </li>
            <li>
              To reopen it, close the export dialog and choose{" "}
              <b>Import JSON</b> in Shellcoat.
            </li>
            <li>
              Importing replaces your draft. Choose <b>Undo replacement</b> to
              bring it back.
            </li>
          </ol>
        </>
      )}
    </section>
  );
}
function Export({ t, close }: { t: Project; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, set] = useState<(typeof formats)[number]>("Zsh");
  const [state, msg] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const code = generate(t)[tab];
  return (
    <dialog aria-labelledby="export-title" ref={ref} onClose={close}>
      <div className="row">
        <h2 id="export-title">Export {t.name}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <div className="tabs">
        {formats.map((f) => (
          <button
            key={f}
            aria-pressed={tab === f}
            onClick={() => {
              set(f);
              msg("");
            }}
          >
            {f}
          </button>
        ))}
      </div>
      <ExportGuide key={tab} tab={tab} t={t} />
      <details key={"code" + tab} className="source">
        <summary>
          View {tab}{" "}
          {tab === "Ghostty" ? "settings" : tab === "JSON" ? "data" : "code"}
        </summary>
        <pre tabIndex={0}>{code}</pre>
      </details>
      <div className="row">
        <a
          href={"data:text/plain;charset=utf-8," + encodeURIComponent(code)}
          className={tab === "JSON" ? "primary" : ""}
          download={t.name.toLowerCase() + "." + tab.toLowerCase()}
        >
          <Download />
          Download {tab}
        </a>
        <button
          className={tab === "JSON" ? "" : "primary"}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              msg("Copied");
            } catch {
              if (!ref.current) return;
              ref.current.querySelector<HTMLDetailsElement>(".source")!.open =
                true;
              const range = document.createRange();
              range.selectNodeContents(ref.current.querySelector("pre")!);
              window.getSelection()?.removeAllRanges();
              window.getSelection()?.addRange(range);
              msg("Press ⌘C or Ctrl+C");
            }
          }}
        >
          <Copy />
          <span aria-live="polite">
            {state ||
              (tab === "JSON"
                ? "Copy JSON"
                : tab === "Ghostty"
                  ? "Copy settings"
                  : "Copy code")}
          </span>
        </button>
      </div>
    </dialog>
  );
}
function Inspector({ c, edit }: { c: Part; edit: (d: Partial<Part>) => void }) {
  return (
    <aside>
      <h2>{labels[c.kind]} · Zsh</h2>
      <div className="fields">
        <label>
          Enabled
          <input
            type="checkbox"
            checked={c.enabled}
            onChange={() => edit({ enabled: !c.enabled })}
          />
        </label>
        <label>
          Bold
          <input
            type="checkbox"
            checked={c.bold}
            onChange={() => edit({ bold: !c.bold })}
          />
        </label>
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
        {(["symbol", "literal", "dirty"].includes(c.kind)
          ? (["text", "prefix", "suffix"] as const)
          : (["prefix", "suffix"] as const)
        ).map((k) => (
          <label key={k}>
            {k[0].toUpperCase() + k.slice(1)}
            <input
              type="text"
              value={c[k]}
              onChange={(e) => edit({ [k]: clean(e.target.value) })}
            />
          </label>
        ))}
        <Color label="Color" value={c.color} set={(color) => edit({ color })} />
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
          <Color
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
      </div>
    </aside>
  );
}
function load() {
  let raw: string | null = null;
  try {
    const current = localStorage.getItem(key);
    raw = current ?? localStorage.getItem("shellcoat");
    return {
      project: raw === null ? migrate(Glacier) : restore(current, raw),
      raw: null,
    };
  } catch {
    return { project: migrate(Glacier), raw };
  }
}
function SiteTheme() {
  const [mode, setMode] = useState(
    () => document.documentElement.style.colorScheme || "system",
  );
  const Icon = mode === "dark" ? Moon : mode === "light" ? Sun : Monitor;
  return (
    <Dropdown
      label="Website theme"
      icon={<Icon />}
      options={["System", "Light", "Dark"]}
      index={["system", "light", "dark"].indexOf(mode)}
      set={(i) => {
        const next = ["system", "light", "dark"][i];
        document.documentElement.style.colorScheme =
          next === "system" ? "" : next;
        setMode(next);
        try {
          localStorage.setItem("shellcoat.siteTheme", next);
        } catch {
          /* Current page only. */
        }
      }}
    />
  );
}
function App() {
  const [initial] = useState(load);
  const [raw, recover] = useState(initial.raw);
  const [t, set] = useState(initial.project);
  const [previous, remember] = useState<Project>();
  const [example, browse] = useState<Example>();
  const [id, select] = useState(t.components[0]?.id);
  const [scene, setScene] = useState<Scene>("Session");
  const [open, show] = useState(false);
  const [warn, message] = useState("");
  const [saved, save] = useState(true);
  useEffect(() => {
    if (raw !== null) return;
    try {
      localStorage.setItem(key, JSON.stringify(t));
      save(true);
    } catch {
      save(false);
    }
  }, [t, raw]);
  const view = example ? create(t, example) : t;
  const list = t.components;
  const c = list.find((x) => x.id === id) ?? list[0];
  function replace(p: Project) {
    remember(t);
    set(p);
    select(p.components[0]?.id);
    browse(undefined);
    message("");
  }
  function update(components: Part[]) {
    set({ ...t, components });
  }
  function insert(item: Part, index = list.length) {
    const next = list.slice();
    next.splice(index, 0, item);
    update(next);
    select(item.id);
  }
  function move(i: number, by: number) {
    const next = list.slice();
    next.splice(i, 1);
    next.splice(i + by, 0, list[i]);
    update(next);
  }
  return (
    <>
      <header>
        <nav>
          <strong className="brand">
            <link rel="icon" type="image/svg+xml" href={mark} />
            <img src={mark} alt="" width="38" height="38" />
            Shellcoat
          </strong>
          <div className="row">
            <SiteTheme />
            <label className="import">
              <Upload />
              Import JSON
              <input
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f)
                    try {
                      replace(parse(await f.text()));
                    } catch {
                      message(
                        "Unable to import. Choose a valid Shellcoat v2 JSON file. Your draft is unchanged.",
                      );
                    }
                }}
              />
            </label>
            <button
              className="primary"
              disabled={!!example}
              onClick={() => show(true)}
            >
              Export theme <ArrowUpRight />
            </button>
          </div>
        </nav>
      </header>
      <main>
        {raw !== null && (
          <aside role="alert">
            Unreadable draft. Saving is paused. Download the original before
            replacing it.
            <div className="row">
              <a
                download="shellcoat-recovery.txt"
                href={
                  "data:text/plain;charset=utf-8," +
                  encodeURIComponent(raw.replace(/[\ud800-\udfff]/gu, "�"))
                }
              >
                Download original
              </a>
              <button onClick={() => recover(null)}>
                Replace with current draft
              </button>
            </div>
          </aside>
        )}
        {!saved && (
          <p role="alert">
            Local saving unavailable. Export JSON to keep your edits.
          </p>
        )}
        {warn && <p role="alert">{warn}</p>}
        <div className="row">
          <h1>Prompt studio</h1>
          <div className="row">
            {previous && !example && (
              <button
                onClick={() => {
                  set(previous);
                  select(previous.components[0]?.id);
                  remember(undefined);
                }}
              >
                <RotateCcw />
                Undo replacement
              </button>
            )}
            <div className="tabs">
              {(Object.keys(examples) as Example[]).map((k) => (
                <button
                  key={k}
                  aria-pressed={example === k}
                  onClick={() => browse(k)}
                >
                  {examples[k]}
                </button>
              ))}
            </div>
          </div>
        </div>
        {example && (
          <aside className="row">
            <strong>Previewing {examples[example]}</strong>
            <span>Your draft is unchanged.</span>
            <button onClick={() => browse(undefined)}>Cancel</button>
            <button className="primary" onClick={() => replace(view)}>
              Apply to draft
            </button>
          </aside>
        )}
        <div className="grid">
          <aside>
            <h2>Prompt order</h2>
            {!view.components.length && (
              <p>No components yet. Add a symbol to begin.</p>
            )}
            <ol>
              {segments(view, scenes[scene]).map((item, i) => (
                <li
                  key={item.id}
                  className={!example && item.id === c?.id ? "chosen" : ""}
                >
                  <button
                    disabled={!!example}
                    aria-pressed={!example && item.id === c?.id}
                    onClick={() => select(item.id)}
                  >
                    <i style={{ background: item.color }} />
                    {labels[item.kind]}
                  </button>
                  {!example &&
                    [-1, 1].map((by) => (
                      <button
                        key={by}
                        aria-label={
                          "Move " +
                          labels[item.kind] +
                          " " +
                          (by < 0 ? "up" : "down")
                        }
                        disabled={!list[i + by]}
                        onClick={() => move(i, by)}
                      >
                        {by < 0 ? <ChevronUp /> : <ChevronDown />}
                      </button>
                    ))}
                  {item.hidden && <small>{item.hidden}</small>}
                </li>
              ))}
            </ol>
            {!example && (
              <>
                {c && (
                  <div className="row">
                    <button
                      onClick={() =>
                        insert(
                          { ...c, id: crypto.randomUUID() },
                          list.indexOf(c) + 1,
                        )
                      }
                    >
                      <Copy />
                      Duplicate
                    </button>
                    <button onClick={() => update(list.filter((x) => x !== c))}>
                      <Trash2 />
                      Remove
                    </button>
                  </div>
                )}
                <hr />
                <h2>Add component</h2>
                <div className="library">
                  {kinds.map((k) => (
                    <button key={k} onClick={() => insert(part(t, k))}>
                      <Plus />
                      {labels[k]}
                    </button>
                  ))}
                </div>
                <hr />
                <button
                  onClick={() =>
                    replace(migrate(presets.find((p) => p.name === t.name)!))
                  }
                >
                  <RotateCcw />
                  Reset to {t.name} defaults
                </button>
              </>
            )}
          </aside>
          <div className="workspace">
            <Preview
              t={view}
              scene={scene}
              set={setScene}
              select={example ? undefined : select}
            />
            {!example && c && (
              <Inspector
                key={c.id}
                c={c}
                edit={(delta) =>
                  update(list.map((x) => (x === c ? { ...x, ...delta } : x)))
                }
              />
            )}
          </div>
        </div>
        {!example && (
          <aside>
            <h2>
              <Palette />
              Appearance
            </h2>
            <p>
              Palettes update component colors and Ghostty colors. Failure
              overrides stay in place.
            </p>
            <div className="themes">
              {presets.map((p) => (
                <button
                  key={p.name}
                  aria-pressed={p.name === t.name}
                  onClick={() => set(paint(t, p))}
                >
                  <span
                    className="mini"
                    style={{ background: p.background, color: p.path }}
                  >
                    ~/dev <span style={{ color: p.muted }}>→</span>
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
            <h2>Ghostty</h2>
            <div className="fields">
              <Color
                label="Terminal text & cursor"
                value={t.foreground}
                set={(foreground) => set({ ...t, foreground })}
              />
              <Color
                label="Background"
                value={t.background}
                set={(background) => set({ ...t, background })}
              />
              <Dropdown
                label="Font size"
                options={Array.from({ length: 9 }, (_, i) => String(12 + i))}
                index={t.size - 12}
                set={(i) => set({ ...t, size: i + 12 })}
              />
              <span>Cursor shape · Bar only</span>
            </div>
          </aside>
        )}
      </main>
      {open && <Export t={t} close={() => show(false)} />}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
