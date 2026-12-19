import mark from "./shellcoat.svg?inline";
import { AnsiPalette, Dropdown, Color, Menu } from "./controls.tsx";
import { Tour, type Step } from "./tour.tsx";
import {
  StarButton,
  StarNudge,
  useStars,
  startCounting,
  counting,
  track,
} from "./community.tsx";
import {
  Window,
  Popover,
  Dock,
  ProjectSwitcher,
  describe,
  PART,
} from "./desktop.tsx";
import {
  start,
  simulate as editSession,
  run,
  opening,
  outputStyle,
  suggestions,
  LIMIT,
  type Shell,
  type Line,
} from "./shell.ts";
import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useLayoutEffect,
  Fragment,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  Maximize2,
  Minimize2,
  RotateCcw,
  Copy,
  Download,
  X,
  SquareTerminal,
  Palette,
  GripVertical,
  Trash2,
  Upload,
  Compass,
  Check,
  Keyboard,
  MessagesSquare,
  ClipboardPaste,
  AlignRight,
  CornerDownLeft,
  Play,
  ListTree,
  Github,
  Undo2,
  Redo2,
} from "lucide-react";
const repo = "https://github.com/Priyadharshan0903/shellcoat";
const author = "https://github.com/Priyadharshan0903";
/** Examples shown as buttons. The rest are under More. */
const featured: Example[] = ["everyday", "minimal", "builds", "projects"];
import Glacier from "../themes/Glacier.json";
import Matcha from "../themes/Matcha.json";
import Ember from "../themes/Ember.json";
import { customCursor, generate, install } from "./generate.ts";
import { brief } from "./brief.ts";
import { home, readAnswer, readLink, site } from "./link.ts";
import { compare, wording } from "./changes.ts";
import { agents, chatLink, chats, invite, startCommand } from "./invite.ts";
import { firstAnswers } from "./choose.ts";
import { Chooser } from "./chooser.tsx";
import { Modal } from "./modal.tsx";
import { Tabs } from "./choices.tsx";
import { PromptSketch, PromptSymbol, Terminal, TerminalTheme } from "./theme.tsx";
import { Changes, CompareSwitch } from "./preview.tsx";
import { runtimeKinds, runtimes, isRuntime } from "./runtimes.ts";
import {
  key,
  clean,
  cursorShapes,
  hint,
  type Cursor,
  migrate,
  restore,
  parse,
  part,
  insertionIndex,
  create,
  layout,
  structural,
  looks,
  restyle,
  lookOf,
  lines,
  linesOf,
  accents,
  accent,
  type Look,
  kinds,
  labels,
  symbols,
  examples,
  changes,
  type Kind,
  type Example,
  type Project,
  type Part,
  type Context,
} from "./project.ts";
import "./style.css";
const presets = [Glacier, Matcha, Ember];
const formats = ["Zsh", "Ghostty", "JSON"] as const;
const thresholds = [0, 0.5, 1, 2, 3, 5, 10, 30, 60];
const seconds = (n: number) => (n ? n + " s" : "Always");
/** A numeric text field that keeps partial input like "4." while typing. */
function NumberField({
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
/** Browser-only values for the Custom scenario. */
function Simulation({
  active,
  ctx,
  edit,
}: {
  active: Kind[];
  ctx: Context;
  edit: (d: Partial<Context>) => void;
}) {
  return (
    <details className="terminal simulate">
      <summary>
        Set values directly <span className="tag">Browser only</span>
      </summary>
      <div className="fields">
        <label>
          Path
          <input
            type="text"
            value={ctx.path}
            onChange={(e) => edit({ path: clean(e.target.value) })}
          />
        </label>
        <label>
          Branch
          <input
            type="text"
            value={ctx.branch}
            placeholder="Outside Git"
            onChange={(e) => edit({ branch: clean(e.target.value) })}
          />
        </label>
        {changes.map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              type="checkbox"
              checked={!!ctx[k]}
              disabled={!ctx.branch}
              onChange={() => edit({ [k]: !ctx[k] })}
            />
          </label>
        ))}
        {(["ahead", "behind", "jobs"] as const).map((k) =>
          active.includes(k) && (k === "jobs" || ctx.branch) ? (
            <NumberField
              key={k}
              label={k === "jobs" ? "Background jobs" : "Commits " + k}
              value={ctx[k] ?? 0}
              max={999999}
              integer
              set={(n) => edit({ [k]: n ?? 0 })}
            />
          ) : null
        )}
        {active.includes("package") && (
          <label>
            Package version
            <input
              type="text"
              placeholder="No release"
              value={ctx.packageVersion ?? ""}
              onChange={(e) => edit({ packageVersion: clean(e.target.value) })}
            />
          </label>
        )}
        <NumberField
          label="Exit code"
          value={ctx.status}
          max={255}
          integer
          set={(status) => edit({ status: status ?? 0 })}
        />
        <NumberField
          label="Last command took (s)"
          value={ctx.duration}
          max={86400}
          placeholder="No command"
          set={(duration) => edit({ duration })}
        />
        <label>
          SSH session
          <input
            type="checkbox"
            checked={!!ctx.ssh}
            onChange={() => edit({ ssh: !ctx.ssh })}
          />
        </label>
        <label>
          User
          <input
            type="text"
            value={ctx.user ?? ""}
            disabled={!ctx.ssh}
            onChange={(e) => edit({ user: clean(e.target.value) })}
          />
        </label>
        <label>
          Host
          <input
            type="text"
            value={ctx.host ?? ""}
            disabled={!ctx.ssh}
            onChange={(e) => edit({ host: clean(e.target.value) })}
          />
        </label>
      </div>
    </details>
  );
}
type Entry = { ctx: Context; command: string; output: Line[] };
/** Replay the opening commands so the terminal starts mid-session. */
function boot() {
  let shell = start();
  const entries: Entry[] = [];
  for (const command of opening) {
    const r = run(shell, command);
    entries.push({ ctx: shell.ctx, command, output: r.output });
    shell = r.shell;
  }
  return { shell, entries };
}
function Preview({
  t,
  ctx,
  entries,
  exec,
  restart,
  edit,
  segDown,
  segKey,
  drop,
  add,
  dock,
}: {
  t: Project;
  ctx: Context;
  entries: Entry[];
  exec: (command: string) => void;
  restart: () => void;
  edit: (d: Partial<Context>) => void;
  /** Live prompt segments: pointer down starts a click or a drag. */
  segDown?: (e: ReactPointerEvent<HTMLElement>, id: string) => void;
  segKey?: (e: ReactKeyboardEvent<HTMLElement>, id: string) => void;
  /** A part dragged in from the dock. */
  drop?: (k: Kind) => void;
  add?: ReactNode;
  /** Parts to add, shown directly under the terminal. */
  dock?: ReactNode;
}) {
  const [over, setOver] = useState(false);
  const [input, setInput] = useState("");
  const [recall, setRecall] = useState(-1);
  const [caret, setCaret] = useState(0);
  const mark = useRef<HTMLElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const typed = entries.map((e) => e.command).filter(Boolean);
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight });
  }, [entries]);
  // Browsers cannot restyle the native caret, so draw one over the input.
  // Wide characters do not fit the ch grid and keep the native caret.
  const drawn = /^[\x20-\x7e]*$/.test(input);
  const place = () => {
    if (mark.current)
      mark.current.style.left = `calc(${caret}ch - ${field.current?.scrollLeft ?? 0}px)`;
  };
  useLayoutEffect(place);
  // One prompt line: left parts, then the command, with the right side
  // pinned to the far edge of the last line, as Zsh draws RPROMPT.
  function line(context: Context, command: ReactNode, live = false) {
    const parts = layout(t, context).filter((c) => !c.hidden);
    const editable = live && !!segDown;
    const span = (c: (typeof parts)[number]) => (
      <span
        key={c.id}
        className={editable ? "seg live" : "seg"}
        data-seg={editable ? c.id : undefined}
        style={{ fontWeight: c.bold ? 700 : 400, color: c.color }}
        title={editable ? labels[c.kind] + " · click to edit, drag to move" : labels[c.kind]}
        role={editable ? "button" : undefined}
        tabIndex={editable ? 0 : undefined}
        aria-label={
          editable
            ? "Edit " + labels[c.kind] + ". Alt and arrow keys move it."
            : undefined
        }
        onPointerDown={editable ? (e) => segDown!(e, c.id) : undefined}
        onKeyDown={editable ? (e) => segKey?.(e, c.id) : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Spaces around the text stay outside the outline. */}
        {c.value.match(/^\s*/)![0]}
        <span className="ink">{c.value.trim()}</span>
        {c.value.trim() && c.value.match(/\s*$/)![0]}
      </span>
    );
    const right = parts.filter((c) => c.side === "right");
    return (
      <div className="pline">
        <span className="pl">
          {parts.filter((c) => c.side === "left").map(span)}
          {command}
        </span>
        {right.length > 0 && <span className="pr">{right.map(span)}</span>}
      </div>
    );
  }
  function submit(command: string) {
    exec(command);
    setInput("");
    setCaret(0);
    setRecall(-1);
  }
  const last = entries.at(-1);
  const active = t.components.filter((c) => c.enabled).map((c) => c.kind);
  const projects = runtimeKinds.filter((k) =>
    active.includes(k) || (active.includes("package") && k !== "go")
  );
  return (
    <section className="preview">
      <div className="stage">
        <div
          className={over ? "screen over" : "screen"}
          onDragOver={(e) => {
            if (!drop || !e.dataTransfer.types.includes(PART)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            setOver(false);
            const k = e.dataTransfer.getData(PART) as Kind;
            if (drop && kinds.includes(k)) {
              e.preventDefault();
              drop(k);
            }
          }}
          style={{
            background: t.background,
            color: t.foreground,
            fontSize: t.size,
          }}
          onClick={() => field.current?.focus({ preventScroll: true })}
        >
          <div className="bar">
            <i />
            <span className="bar-title">
              {(ctx.ssh ? ctx.user + "@" + ctx.host + ": " : "") + ctx.path} —
              zsh
            </span>
            <span className="bar-actions" onClick={(e) => e.stopPropagation()}>
              {add}
              <button
                className="icon"
                title="Restart session"
                aria-label="Restart session"
                onClick={restart}
              >
                <RotateCcw />
              </button>
            </span>
          </div>
          <div className="term-body" ref={body}>
            {entries.map((e, i) => (
              <div className="entry" key={i}>
                {line(e.ctx, e.command)}
                {e.output.map((o, k) => (
                  <div key={k}>
                    {o.spans.map((span, j) => (
                      <span key={j} style={outputStyle(span, t.ansi)}>
                        {span.text}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
            <div className="entry term-live">
              {line(
                ctx,
                <span className="term-field"><input
                  ref={field}
                  className={drawn ? "term-input drawn" : "term-input"}
                  aria-label="Pretend terminal. Type a command such as help, then press Return."
                  value={input}
                  maxLength={LIMIT}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  style={{ width: input.length + 2 + "ch", color: t.foreground }}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setCaret(e.target.selectionStart ?? e.target.value.length);
                  }}
                  onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
                  onScroll={place}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      submit(input);
                    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                      if (!typed.length) return;
                      e.preventDefault();
                      const up = e.key === "ArrowUp";
                      const next =
                        recall < 0
                          ? up
                            ? typed.length - 1
                            : -1
                          : recall + (up ? -1 : 1);
                      if (next >= typed.length || next < 0) {
                        setRecall(-1);
                        setInput("");
                        setCaret(0);
                      } else {
                        setRecall(Math.max(0, next));
                        setInput(typed[Math.max(0, next)]);
                        setCaret(typed[Math.max(0, next)].length);
                      }
                    }
                  }}
                />
                {drawn && (
                  <i
                    // A new key restarts the blink, so it stays solid while typing.
                    key={input + caret}
                    ref={mark}
                    aria-hidden="true"
                    className={"caret caret-" + t.cursor.shape + (t.cursor.blink ? " blink" : "")}
                    style={{ background: t.cursor.color || t.foreground, color: t.background }}
                  >
                    {t.cursor.shape === "block" ? input[caret] : ""}
                  </i>
                )}</span>,
                true,
              )}
            </div>
          </div>
        </div>
      </div>
      {dock}
      <ProjectSwitcher projects={projects} path={ctx.path} submit={submit} />
      <div className="try" aria-label="Commands to try">
        <span className="eyebrow">Try</span>
        {[...suggestions(ctx.path, projects, active).slice(0, 5), "help"].map((command) => (
          <button key={command} onClick={() => submit(command)}>
            {command}
          </button>
        ))}
      </div>
      <div className="caption">
        <span>
          Pretend terminal · nothing runs on your computer
        </span>
      </div>
      <span className="sr-only" aria-live="polite">
        {last
          ? last.output.map((o) => o.text).join(". ") || "Done. "
          : ""}
      </span>
      <Simulation active={active} ctx={ctx} edit={edit} />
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
  const dirty = active.some((c) => c.kind === "dirty" || changes.some((k) => k === c.kind));
  const upstream = active.some((c) => c.kind === "ahead" || c.kind === "behind");
  const timed = active.some((c) => c.kind === "duration");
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
            <summary>Keep it in every terminal</summary>
            <p>Pasting changes only the terminal you paste into. To keep it:</p>
            <ol>
              <li>
                Click <b>Download Zsh</b>, then run this to move the file to
                your home folder: <code>{install[0]}</code>
              </li>
              <li>
                Run this once to load it at startup: <code>{install[1]}</code>
              </li>
              <li>Open a new terminal.</li>
            </ol>
            <p>
              For a new design, repeat step 1. To undo it, remove the{" "}
              <code>source</code> line from <code>~/.zshrc</code>.
            </p>
          </details>
          <details>
            <summary>What changes in this session?</summary>
            <p>
              The code replaces the left prompt before each command. It turns on
              PROMPT_PERCENT and turns off PROMPT_SUBST and PROMPT_BANG.
              Existing themes may rely on those settings.
            </p>
            {(upstream || dirty || active.some((c) => c.kind === "branch")) && (
              <p>
                Git must be installed for Git components to appear.
                {upstream && " Ahead and Behind compare your branch with its last known upstream. Run git fetch yourself to refresh it."}
                {dirty &&
                  " Checking for changes can slow down the prompt in large repositories."}
              </p>
            )}
            {active.some((c) => isRuntime(c.kind)) && (
              <p>
                Language parts read nearby files without starting a runtime.
                A label alone means a
                matching file was found without a supported version.
              </p>
            )}
            {active.some((c) => c.kind === "package") && (
              <p>
                Package uses Python 3 to read package.json and Python 3.11 or
                newer for pyproject.toml. Zsh caches the result until the file
                changes. Missing tools or versions leave this part hidden.
              </p>
            )}
            {timed && (
              <p>
                Duration loads zsh/datetime and adds a preexec hook that records
                when each command starts. Pressing Return on an empty line shows
                no duration.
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
              replacing matching settings. Keep one <code>palette</code> line
              for each index from 0 to 15. Leave higher indices unchanged.
            </li>
            <li>
              Save and reload Ghostty’s configuration. To undo, restore the
              backup and reload.
            </li>
          </ol>
          {customCursor(t) && (
            <p>
              Ghostty normally shows a bar at the prompt. The{" "}
              <code>no-cursor</code> line lets your cursor appear instead. If
              your file already sets <code>shell-integration-features</code>,
              add <code>no-cursor</code> to that line.
            </p>
          )}
          <p>
            The palette controls apps that use ANSI colors. Apps that choose
            their own RGB colors may look different. Prompt colors come from
            the Zsh export.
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
              Importing replaces your draft. Choose <b>Undo</b> (⌘Z) to
              bring it back.
            </li>
          </ol>
        </>
      )}
    </section>
  );
}
const askTabs = { unsure: "Not sure yet", ask: "I know what I want", reply: "Paste a reply" };
/** Start a chat that interviews the person, or copy a brief and preview the reply. */
function AskAI({
  t,
  chat,
  setChat,
  preview,
  choose,
  close,
}: {
  t: Project;
  chat: { request: string; reply: string };
  setChat: (chat: { request: string; reply: string }) => void;
  preview: (found: ReturnType<typeof readAnswer>) => void;
  choose: () => void;
  close: () => void;
}) {
  // Return to whatever was started before the window closed.
  const [tab, setTab] = useState<keyof typeof askTabs>(chat.reply ? "reply" : chat.request ? "ask" : "unsure");
  const [note, setNote] = useState({ at: "", text: "", manual: "" });
  const [problem, report] = useState("");
  const [blocked, setBlocked] = useState(false);
  const base = home(location);
  const text = brief(t, chat.request, base);
  async function copy(at: string, value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNote({ at, text: done, manual: "" });
    } catch {
      setNote({ at, text: "Copy is blocked. Select the text below and copy it yourself.", manual: value });
    }
  }
  const status = (at: string) => (
    <>
      <p className="hint note" role="status">{note.at === at && note.text}</p>
      {note.at === at && note.manual && <pre className="manual" tabIndex={0}>{note.manual}</pre>}
    </>
  );
  return (
    <Modal
      title="Design it with your AI"
      icon={<MessagesSquare />}
      className="ask"
      close={close}
      tools={
        <Tabs label="How to start" options={askTabs} value={tab} set={setTab} />
      }
      footer={
        <>
          <span>Rather not use an AI?</span>
          <button onClick={choose}>
            <Compass /> Help me choose
          </button>
        </>
      }
    >
      {tab === "unsure" && (
        <>
          <p className="lead">
            Your AI asks a few easy questions, then gives you designs to open here.
          </p>
          <div className="composer">
            <p>{invite(base)}</p>
            <div className="composer-bar">
              <button onClick={() => copy("start", invite(base), "Copied. Paste it into any AI chat.")}>
                <Copy /> Copy
              </button>
              {(Object.keys(chats) as (keyof typeof chats)[]).map((name) => (
                <a key={name} className="primary" href={chatLink(name, base)} target="_blank" rel="noopener noreferrer">
                  Open in {name}
                </a>
              ))}
            </div>
          </div>
          <p className="hint">
            This message is all it gets. Claude may ask you to check it, because
            it came from a link. ChatGPT may send it right away.
          </p>
          <h3>Or start from your terminal</h3>
          <Terminal className="commands">
            {(Object.keys(agents) as (keyof typeof agents)[]).map((name) => (
              <button
                key={name}
                aria-label={"Copy the " + name + " command"}
                onClick={() => copy(name, startCommand(name, base), "Copied. Paste it into your terminal to start " + name + ".")}
              >
                <PromptSymbol />
                <code>{startCommand(name, base)}</code>
                {note.at === name && !note.manual ? <Check /> : <Copy />}
              </button>
            ))}
          </Terminal>
          {["start", ...Object.keys(agents)].map((at) => (
            <Fragment key={at}>{status(at)}</Fragment>
          ))}
        </>
      )}
      {tab === "ask" && (
        <>
          <label htmlFor="ask-request">What should change?</label>
          <textarea
            id="ask-request"
            rows={4}
            maxLength={2000}
            placeholder="Two lines, show the Node version, warmer colors"
            value={chat.request}
            onChange={(e) => {
              setChat({ ...chat, request: e.target.value });
              setNote({ at: "", text: "", manual: "" });
            }}
          />
          <div className="modal-actions">
            <button className="primary" onClick={() => copy("brief", text, "Copied. Paste it into your AI chat.")}>
              <Copy /> Copy for AI
            </button>
            <p className="hint">
              Includes your current design and all the rules, so it works in any
              chat.
            </p>
          </div>
          {status("brief")}
          <details className="source">
            <summary>See what gets copied</summary>
            <pre tabIndex={0}>{text}</pre>
          </details>
        </>
      )}
      {tab === "reply" && (
        <>
          <label htmlFor="ask-reply">Paste the whole reply</label>
          <textarea
            id="ask-reply"
            className="reply"
            rows={8}
            spellCheck={false}
            placeholder="Shellcoat finds the link or design in it."
            value={chat.reply}
            onChange={(e) => {
              setChat({ ...chat, reply: e.target.value });
              setBlocked(false);
              report("");
            }}
          />
          {problem && (
            <div role="alert">
              <p>{problem}</p>
              <button
                onClick={() =>
                  copy(
                    "problem",
                    problem + "\n\nPlease send a corrected link or the complete corrected design.",
                    "Copied. Send it to your AI.",
                  )
                }
              >
                <Copy /> Copy problem for AI
              </button>
              {status("problem")}
            </div>
          )}
          <div className="modal-actions">
            <button
              className="primary"
              disabled={!chat.reply.trim()}
              onClick={() => {
                try {
                  preview(readAnswer(chat.reply, t));
                } catch (e) {
                  report(e instanceof Error ? e.message : "Unable to read this reply.");
                }
              }}
            >
              Preview design
            </button>
            <button
              onClick={async () => {
                report("");
                try {
                  setChat({ ...chat, reply: await navigator.clipboard.readText() });
                  setBlocked(false);
                } catch {
                  setBlocked(true);
                  document.getElementById("ask-reply")?.focus();
                }
              }}
            >
              <ClipboardPaste /> Paste
            </button>
            <p className="hint" role="status">
              {blocked && "Paste is blocked. Press ⌘V or Ctrl+V in the box."}
            </p>
          </div>
        </>
      )}
    </Modal>
  );
}
function Export({ t, close }: { t: Project; close: () => void }) {
  const pre = useRef<HTMLPreElement>(null);
  const [tab, set] = useState<(typeof formats)[number]>("Zsh");
  const [state, msg] = useState("");
  const code = generate(t)[tab];
  const words = describe(t);
  return (
    <Modal
      title="Export your design"
      icon={<Download />}
      className="export"
      close={close}
      tools={
        <Tabs
          label="Format"
          options={Object.fromEntries(formats.map((f) => [f, f])) as Record<(typeof formats)[number], string>}
          value={tab}
          set={(f) => {
            set(f);
            msg("");
          }}
        />
      }
      footer={
        <>
          <a
            href={"data:application/octet-stream;charset=utf-8," + encodeURIComponent(code)}
            className={tab === "JSON" ? "primary" : ""}
            download={"shellcoat." + tab.toLowerCase()}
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
                if (!pre.current) return;
                window.getSelection()?.selectAllChildren(pre.current);
                msg("Press ⌘C or Ctrl+C");
              }
            }}
          >
            {state === "Copied" ? <Check /> : <Copy />}
            <span aria-live="polite">
              {state ||
                (tab === "JSON"
                  ? "Copy JSON"
                  : tab === "Ghostty"
                    ? "Copy settings"
                    : "Copy code")}
            </span>
          </button>
        </>
      }
    >
      <div>
        {words.length > 0 && (
          <p className="words">
            Shows {words.join(", ").replace(", and on the right edge:,", " — and on the right edge:")}.
          </p>
        )}
        <ExportGuide key={tab} tab={tab} t={t} />
      </div>
      <pre ref={pre} key={"code" + tab} tabIndex={0} aria-label={tab + " to copy"}>{code}</pre>
    </Modal>
  );
}
function Inspector({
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
            <Color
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
          </>
        )}
      </div>
    </section>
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
      fresh: raw === null,
    };
  } catch {
    return { project: migrate(Glacier), raw, fresh: false };
  }
}
function App() {
  const [initial] = useState(load);
  const [raw, recover] = useState(initial.raw);
  const [t, setProject] = useState(initial.project);
  // Edit history for every change to the draft. Edits that share a key
  // (typing in one field, dragging one slider or row) merge into one step.
  const history = useRef({
    past: [] as Project[],
    future: [] as Project[],
    key: "",
    at: 0,
  });
  function set(next: Project, key = "") {
    // Choosing what is already chosen is not an edit.
    if (next === t || JSON.stringify(next) === JSON.stringify(t)) return;
    const h = history.current,
      now = Date.now();
    const merge =
      key !== "" &&
      key === h.key &&
      (key.startsWith("drag:") || now - h.at < 1000);
    if (!merge) {
      h.past.push(t);
      if (h.past.length > 100) h.past.shift();
    }
    h.key = key;
    h.at = now;
    h.future = [];
    if (!key.startsWith("remove:")) setRemoved(undefined);
    setProject(next);
  }
  const setCursor = (delta: Partial<Cursor>, key = "") =>
    set({ ...t, cursor: { ...t.cursor, ...delta } }, key);
  function travel(from: Project[], to: Project[], verb: string) {
    if (previewing) return;
    const target = from.pop();
    if (!target) return;
    to.push(t);
    history.current.key = "";
    setRemoved(undefined);
    setNotice("");
    setProject(target);
    announce(verb);
  }
  const undo = () =>
    travel(history.current.past, history.current.future, "Undone");
  const redo = () =>
    travel(history.current.future, history.current.past, "Redone");
  const undoRef = useRef({ undo, redo });
  undoRef.current = { undo, redo };
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      // Text fields keep the browser's own undo; dialogs and the tour too.
      const el = e.target as HTMLElement;
      if (el.closest?.("input, textarea, dialog, .tour")) return;
      e.preventDefault();
      if (k === "y" || e.shiftKey) undoRef.current.redo();
      else undoRef.current.undo();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  // Examples and AI replies are previewed. The draft changes only when one is used.
  const [example, setExample] = useState<Example>();
  const [proposal, setProposal] = useState<
    ReturnType<typeof readAnswer> & { from?: string }
  >();
  const [linkProblem, setLinkProblem] = useState("");
  const previewing = !!(example || proposal);
  // While previewing, the terminal can show the draft again to compare.
  const [mine, setMine] = useState(false);
  const browse = useCallback((next?: Example) => {
    setExample(next);
    setProposal(undefined);
    setLinkProblem("");
    setMine(false);
    setNotice("");
    // The link has been used, so a reload should open the draft.
    if (location.hash)
      window.history.replaceState(null, "", location.href.split("#")[0]);
  }, []);
  const [asking, setAsking] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [answers, setAnswers] = useState(firstAnswers);
  // The next step, shown under the headline.
  const [notice, setNotice] = useState<"" | "copied" | "used">("");
  // Kept while the page is open, so a rejected design can be revised.
  const [chat, setChat] = useState({ request: "", reply: "" });
  const [focusMode, setFocusMode] = useState(false);
  const [id, select] = useState(t.components[0]?.id);
  // Part settings open in a popover beside what was clicked.
  const [pop, setPop] = useState<{ id: string; anchor: string }>();
  const closePop = useCallback(() => setPop(undefined), []);
  function openPart(partId: string, anchor: string) {
    select(partId);
    setPop({ id: partId, anchor });
  }
  const [copied, setCopied] = useState(false);
  const stars = useStars();
  useEffect(() => startCounting(), []);
  // Ask for a star once, after the prompt has been copied.
  const [nudge, setNudge] = useState(false);
  function askForStar() {
    try {
      if (localStorage.getItem("shellcoat.starAsked") === "1") return;
    } catch {
      return;
    }
    setTimeout(() => {
      if (!document.querySelector(".tour:not(.passive)")) setNudge(true);
    }, 1400);
  }
  function closeNudge() {
    setNudge(false);
    try {
      localStorage.setItem("shellcoat.starAsked", "1");
    } catch {
      /* Asked again next visit. */
    }
  }
  const [keys, showKeys] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  // First visit: a three-step intro that follows along as people act.
  const [intro, setIntro] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem("shellcoat.introSeen") === "1") return;
    } catch {
      return;
    }
    // Someone opening a design came to see it. Quick start can wait.
    if (location.hash.includes("=")) return;
    const timer = setTimeout(() => setIntro(true), 900);
    return () => clearTimeout(timer);
  }, []);
  const endIntro = useCallback(() => {
    setIntro(false);
    try {
      localStorage.setItem("shellcoat.introSeen", "1");
    } catch {
      /* Shown again next visit. */
    }
  }, []);
  // The pretend terminal session. Browser-only; never saved or exported.
  const [term, setTerm] = useState(boot);
  const center = useRef<HTMLDivElement>(null);
  const exec = useCallback((command: string) => {
    setTerm((prev) => {
      const r = run(prev.shell, command);
      if (r.clear) return { shell: r.shell, entries: [] };
      const entry = {
        ctx: prev.shell.ctx,
        command: command.slice(0, LIMIT),
        output: r.output,
      };
      return { shell: r.shell, entries: [...prev.entries, entry].slice(-40) };
    });
  }, []);
  // Guided tour. It only changes browser-only view state (scenario, example
  // preview, open panels) and puts it back when it ends.
  const [touring, setTouring] = useState(false);
  const [toured, setToured] = useState(() => {
    try {
      return localStorage.getItem("shellcoat.tourSeen") === "1";
    } catch {
      return true;
    }
  });
  const before = useRef<{
    example?: Example;
    term: { shell: Shell; entries: Entry[] };
    sim: boolean;
  }>(
    undefined,
  );
  function startTour() {
    track("tour");
    before.current = {
      example,
      term,
      sim: !!document.querySelector<HTMLDetailsElement>(".simulate")?.open,
    };
    browse(undefined);
    setTouring(true);
  }
  const endTour = useCallback(() => {
    setTouring(false);
    setPop(undefined);
    const b = before.current;
    if (b) {
      browse(b.example);
      setTerm(b.term);
      const sim = document.querySelector<HTMLDetailsElement>(".simulate");
      if (sim) sim.open = b.sim;
    }
    setToured(true);
    try {
      localStorage.setItem("shellcoat.tourSeen", "1");
    } catch {
      /* Shown again next visit. */
    }
  }, []);
  const steps = useMemo<Step[]>(() => {
    const draft = () => browse(undefined);
    const panel = (open: boolean) => {
      const sim = document.querySelector<HTMLDetailsElement>(".simulate");
      if (sim) sim.open = open;
    };
    return [
      {
        target: "[data-tour=start]",
        title: "Start from an example",
        fresh: true,
        enter: draft,
        body: (
          <p>
            Pick an example to preview it. Your draft stays untouched until you
            choose <b>Use this design</b>, and <b>Undo</b> (⌘Z) brings it back.{" "}
            Try <b>Project versions</b> to switch between Node.js, Go and Python.
          </p>
        ),
      },
      {
        target: "[data-tour=order]",
        title: "Prompt order",
        enter: draft,
        body: (
          <p>
            Your prompt, left to right. Drag the ⠿ handle to reorder, or focus
            it and press ↑ ↓. Hover a row and press × to remove it, with Undo if
            you change your mind. Dimmed parts are hidden right now. Press ▷
            to run a command that shows them.
          </p>
        ),
      },
      {
        target: ".dock",
        title: "Add parts to your prompt",
        fresh: true,
        enter: draft,
        body: (
          <>
            <p>The common parts are here. <b>More</b> shows the rest:</p>
            <ul>
              <li>
                <b>Node.js, Go and Python</b> show versions from project files.
                Use the project buttons below the terminal to change folders.
              </li>
              <li>
                <b>Package</b> shows a project’s release. <b>Ahead</b> and{" "}
                <b>Behind</b> count commits to push and pull.
              </li>
              <li>
                <b>Jobs</b> counts background jobs. <b>Duration</b> shows how long the last command took.
              </li>
              <li>
                <b>Staged +</b>, <b>Unstaged !</b>, <b>Untracked ?</b>,{" "}
                <b>Conflicts =</b> — one Git status call feeds them all
              </li>
              <li>
                <b>User &amp; host</b> — only over SSH
              </li>
              <li>
                <b>New line</b> and <b>Right side</b> — drag them to make a
                two-line prompt or put status on the right
              </li>
            </ul>
            <p>
              Click a part or drag it onto the terminal. Git markers land after
              your branch; User &amp; host goes first.
            </p>
          </>
        ),
      },
      {
        target: ".screen",
        title: "Type into the terminal",
        fresh: true,
        enter: draft,
        body: (
          <p>
            A pretend terminal: try <code>touch notes.md</code>,{" "}
            <code>git add .</code>, <code>false</code> or <code>sleep 5</code>{" "}
            and watch the prompt react. <code>help</code> lists every command.
            Nothing runs on your computer. Click any part of the prompt to edit
            it.
          </p>
        ),
      },
      {
        target: ".preview",
        title: "Over SSH",
        fresh: true,
        enter: () => {
          panel(false);
          browse("remote");
          exec("ssh build-box");
        },
        body: (
          <p>
            The tour ran <code>ssh build-box</code> while previewing{" "}
            <b>Remote work</b>: user and host appear only in the remote
            session. <code>exit</code> brings you back. Your draft and your
            terminal are restored when the tour ends.
          </p>
        ),
      },
      {
        target: ".simulate",
        title: "Simulated values",
        fresh: true,
        enter: () => {
          draft();
          panel(true);
        },
        body: (
          <p>
            Prefer setting values directly? Change the path, branch, each kind
            of Git change, exit code, duration and SSH here. They stay in the
            browser and are never exported.
          </p>
        ),
      },
      {
        target: ".popover",
        title: "Settings open where you click",
        fresh: true,
        enter: () => {
          panel(false);
          draft();
          openFirst.current();
        },
        body: (
          <p>
            Click any part of the prompt, in the terminal or the Prompt window,
            and its settings open beside it. Drag a part sideways in the
            terminal, or press Alt+←/→ on it, to move it.
          </p>
        ),
      },
      {
        target: "[data-tour=appearance]",
        title: "Appearance",
        enter: draft,
        body: (
          <p>
            Choose <b>One line</b> or <b>Two lines</b>, a <b>Plain</b> (│ →)
            or <b>Words</b> (on … ❯) style, and an <b>accent</b> colour for
            your path. None of them change what the prompt does. Ghostty
            colors, cursor and font size sit under <b>Terminal settings</b>. Run{" "}
            <code>colors</code> to see all 16 ANSI colors.
          </p>
        ),
      },
      {
        target: ".cta",
        title: "Copy or export",
        enter: draft,
        body: (
          <p>
            Copy Zsh, Ghostty settings or a JSON backup, with steps to try it
            safely in <code>zsh -f</code>. <b>Edit with AI</b> lets your
            assistant ask what you like and send designs to preview. Change markers share one{" "}
            <code>git status</code> call. Ahead and Behind share a separate
            upstream comparison.
          </p>
        ),
      },
    ];
  }, [exec]);
  const ctx = term.shell.ctx;
  // Latest values for callbacks that outlive a render (tour, intro).
  const live = useRef({ last: "", pop: false, copied: false });
  live.current = {
    last: term.entries.at(-1)?.command ?? "",
    pop: !!pop,
    copied,
  };
  const openFirst = useRef(() => {});
  const introSteps = useMemo<Step[]>(
    () => [
      {
        target: ".term-input",
        title: "Type false, then press Return",
        body: (
          <p>
            This terminal is pretend, so nothing runs on your computer. Watch
            the prompt show the failure.
          </p>
        ),
        until: () => live.current.last === "false",
      },
      {
        target: ".term-live .seg.live",
        title: "Click any part of the prompt",
        body: (
          <p>
            Its settings open right there. Drag a part sideways to move it.
          </p>
        ),
        until: () => live.current.pop,
      },
      {
        target: ".cta .primary",
        title: "Copy your prompt",
        body: (
          <p>
            Paste it into <code>zsh -f</code> to try it safely.{" "}
            <b>Help ▸ Full tour</b> shows everything else.
          </p>
        ),
        until: () => live.current.copied,
      },
    ],
    [],
  );
  async function copyZsh() {
    try {
      await navigator.clipboard.writeText(generate(t).Zsh);
      setCopied(true);
      setNotice("copied");
      setTimeout(() => setCopied(false), 2000);
      track("copy-zsh");
      askForStar();
    } catch {
      show(true);
    }
  }
  // Drag a live prompt segment sideways to move it; a click opens settings.
  const segAnchor = (partId: string) =>
    `.term-live [data-seg="${CSS.escape(partId)}"]`;
  function reorderTo(partId: string, x: number, y: number, key: string) {
    const hit = Array.from(
      document.querySelectorAll<HTMLElement>(".term-live [data-seg]"),
    ).find((el) => {
      const r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top - 6 && y <= r.bottom + 6;
    });
    const target = hit?.dataset.seg;
    if (!target || target === partId) return;
    const from = list.findIndex((x) => x.id === partId);
    const to = list.findIndex((x) => x.id === target);
    if (from >= 0 && to >= 0) move(from, to, key);
  }
  const segHandlers = useRef({ reorderTo, openPart });
  segHandlers.current = { reorderTo, openPart };
  function segDown(e: ReactPointerEvent<HTMLElement>, partId: string) {
    if (e.button !== 0 || previewing) return;
    e.preventDefault();
    const x0 = e.clientX;
    let moved = false;
    session.current += 1;
    const key = "drag:" + session.current;
    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.abs(ev.clientX - x0) < 6) return;
      if (!moved) document.body.classList.add("grabbing");
      moved = true;
      segHandlers.current.reorderTo(partId, ev.clientX, ev.clientY, key);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.classList.remove("grabbing");
      if (!moved) segHandlers.current.openPart(partId, segAnchor(partId));
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }
  function segKey(e: ReactKeyboardEvent<HTMLElement>, partId: string) {
    if (previewing) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPart(partId, segAnchor(partId));
      return;
    }
    if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const from = list.findIndex((x) => x.id === partId);
    const to = from + (e.key === "ArrowLeft" ? -1 : 1);
    if (from < 0 || to < 0 || to >= list.length) return;
    move(from, to, "arrow:" + partId);
    announce(labels[list[from].kind] + " moved to position " + (to + 1));
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(segAnchor(partId))?.focus(),
    );
  }
  // Simulated values edit the live session directly.
  function simulate(delta: Partial<Context>) {
    setTerm((prev) => ({ ...prev, shell: editSession(prev.shell, delta) }));
  }
  const [open, show] = useState(false);
  const [warn, message] = useState("");
  const [saved, save] = useState(true);
  // Never save a default nobody has edited. Storage can look empty for a
  // moment after a quick reload, and saving would replace the real draft.
  const edited = useRef(!initial.fresh);
  useEffect(() => {
    if (t !== initial.project) edited.current = true;
    if (raw !== null || !edited.current) return;
    try {
      localStorage.setItem(key, JSON.stringify(t));
      save(true);
    } catch {
      save(false);
    }
  }, [t, raw]);
  // Open a design from the address bar, now and whenever the link changes.
  const openLink = useRef(() => {});
  openLink.current = () => {
    try {
      const found = readLink(location.hash, t);
      if (!found) return;
      setProposal({ ...found, from: "a design from a link" });
      setLinkProblem("");
      setMine(false);
    } catch (e) {
      setProposal(undefined);
      setLinkProblem(e instanceof Error ? e.message : "Unable to read this link.");
    }
    setExample(undefined);
    setAsking(false);
    setChoosing(false);
    show(false);
    setIntro(false);
  };
  useEffect(() => {
    const read = () => openLink.current();
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const offer = proposal?.project ?? (example ? create(t, example) : undefined);
  const view = offer && !mine ? offer : t;
  // A default nobody has edited is not worth comparing with.
  const owned = edited.current;
  const comparison = offer && owned ? compare(t, offer) : undefined;
  const list = t.components;
  const c = list.find((x) => x.id === id) ?? list[0];
  function replace(p: Project) {
    set(p);
    select(p.components[0]?.id);
    browse(undefined);
    message("");
  }
  function update(components: Part[], key = "") {
    set({ ...t, components }, key);
  }
  function insert(item: Part, index = list.length) {
    const next = list.slice();
    next.splice(index, 0, item);
    update(next);
    select(item.id);
  }
  function move(from: number, to: number, key = "") {
    if (to < 0 || to >= list.length || to === from) return;
    const next = list.slice();
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    update(next, key);
  }
  // Pointer dragging works for mouse, pen and touch. The grip also takes
  // ArrowUp and ArrowDown so reordering never depends on a pointer.
  const order = useRef<HTMLOListElement>(null);
  const [dragging, drag] = useState<string>();
  // The lifted row follows the pointer: `grab` is where in the row it was
  // picked up, `y` the latest pointer position. Layout positions use
  // offsetTop, which ignores transforms, so animation never skews the math.
  const lift = useRef({ grab: 0, y: 0 });
  const rows = () =>
    Array.from(
      order.current?.querySelectorAll<HTMLElement>(":scope > li[data-id]") ??
        [],
    );
  const dropSlot = useRef<HTMLLIElement>(null);
  function follow() {
    const ol = order.current;
    const li = ol?.querySelector<HTMLElement>(
      `[data-id="${CSS.escape(dragging ?? "")}"]`,
    );
    if (!ol || !li) return;
    const top = ol.getBoundingClientRect().top;
    const dy = lift.current.y - top - lift.current.grab - li.offsetTop;
    li.style.transform = `translateY(${dy}px) scale(1.02)`;
    // Outline the slot the row will drop into.
    if (dropSlot.current) {
      dropSlot.current.style.top = li.offsetTop + "px";
      dropSlot.current.style.height = li.offsetHeight + "px";
    }
  }
  function dragTo(y: number) {
    const ol = order.current;
    const from = list.findIndex((x) => x.id === dragging);
    if (!ol || from < 0) return;
    const top = ol.getBoundingClientRect().top;
    let to = rows().findIndex(
      (row) => y - top < row.offsetTop + row.offsetHeight / 2,
    );
    if (to < 0) to = list.length;
    if (to > from) to -= 1;
    move(from, to, "drag:" + session.current);
  }
  const session = useRef(0);
  function drop() {
    const li = order.current?.querySelector<HTMLElement>(
      `[data-id="${CSS.escape(dragging ?? "")}"]`,
    );
    if (li) {
      // Settle from wherever the pointer left it into the new slot.
      li.style.transition = "transform 0.18s ease";
      li.style.transform = "";
      li.addEventListener("transitionend", () => (li.style.transition = ""), {
        once: true,
      });
    }
    document.body.classList.remove("grabbing");
    drag(undefined);
  }
  // React moves row elements as the order changes, which would cancel
  // pointer capture, so a drag listens on the window instead.
  const handlers = useRef({ dragTo, follow, drop });
  handlers.current = { dragTo, follow, drop };
  function startDrag(e: ReactPointerEvent<HTMLElement>, id: string) {
    if (e.button !== 0) return;
    e.preventDefault();
    const li = e.currentTarget.closest("li")!;
    const top = order.current!.getBoundingClientRect().top;
    lift.current = { grab: e.clientY - top - li.offsetTop, y: e.clientY };
    document.body.classList.add("grabbing");
    session.current += 1;
    drag(id);
    select(id);
    const move = (ev: PointerEvent) => {
      lift.current.y = ev.clientY;
      handlers.current.follow();
      handlers.current.dragTo(ev.clientY);
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      handlers.current.drop();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }
  // FLIP: rows other than the lifted one glide to their new positions.
  const slots = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    for (const li of rows()) {
      const id = li.dataset.id!;
      next.set(id, li.offsetTop);
      const was = slots.current.get(id);
      if (id === dragging || was === undefined || was === li.offsetTop)
        continue;
      li.style.transition = "none";
      li.style.transform = `translateY(${was - li.offsetTop}px)`;
      requestAnimationFrame(() => {
        li.style.transition = "transform 0.16s ease";
        li.style.transform = "";
      });
    }
    slots.current = next;
    if (dragging) follow();
  });
  const [announcement, announce] = useState("");
  // The last removed component, so one click can bring it back.
  const [removed, setRemoved] = useState<{ part: Part; index: number }>();
  function remove(id: string) {
    const index = list.findIndex((x) => x.id === id);
    if (index < 0) return;
    const part = list[index];
    update(
      list.filter((x) => x.id !== id),
      "remove:" + id,
    );
    setRemoved({ part, index });
    announce(labels[part.kind] + " removed");
    // Keep keyboard focus in the list.
    const near = list[index + 1] ?? list[index - 1];
    if (near) {
      select(near.id);
      focusGrip(near.id);
    }
  }
  function restoreRemoved() {
    if (!removed) return;
    const { part } = removed;
    undo();
    select(part.id);
    announce(labels[part.kind] + " restored");
  }
  const [refocus, focusGrip] = useState<string>();
  useEffect(() => {
    if (!refocus) return;
    order.current
      ?.querySelector<HTMLButtonElement>(
        `[data-id="${CSS.escape(refocus)}"] .grip`,
      )
      ?.focus();
    focusGrip(undefined);
  }, [refocus, t]);
  const parts = kinds.filter(
    (k) => k !== "right" || !list.some((x) => x.kind === "right"),
  );
  const addPart = (k: Kind) => {
    const item = part(t, k);
    insert(item, insertionIndex(list, k));
    announce(labels[k] + " added");
  };
  openFirst.current = () => {
    const first = list.find((x) => !structural(x.kind));
    if (first) openPart(first.id, `[data-id="${CSS.escape(first.id)}"] .pick`);
  };
  const editing = pop && !previewing ? list.find((x) => x.id === pop.id) : undefined;
  const focused = focusMode && !previewing && !touring && !intro;
  const split = view.components.some(c => c.kind === "right" && c.enabled);
  const defaultAccent = presets.find(p => p.name === t.name)!.path;
  return (
    <TerminalTheme value={t}>
    <div className={focused ? "desk focused" : "desk"} style={{ "--glow": view.path } as CSSProperties}>
      <link rel="icon" type="image/svg+xml" href={mark} />
      <nav className="menubar" aria-label="Shellcoat">
        <strong className="brand">
          <img src={mark} alt="" width="22" height="22" />
          Shellcoat
        </strong>
        <Menu
          disabled={previewing}
          label="File"
          trigger="File"
          items={[
            { text: "Copy Zsh", run: copyZsh },
            {
              text: "Export…",
              run: () => {
                track("export");
                show(true);
              },
            },
            { text: "Import JSON…", run: () => fileInput.current?.click() },
            {
              text: "Reset to defaults",
              run: () =>
                replace(migrate(presets.find((p) => p.name === t.name)!)),
            },
          ]}
        />
        <Menu
          label="Help"
          trigger="Help"
          items={[
            { text: "Quick start", run: () => setIntro(true) },
            { text: "Full tour", run: startTour },
            { text: "Keyboard shortcuts", run: () => showKeys(true) },
            {
              text: "Shellcoat on GitHub",
              run: () => window.open(repo, "_blank", "noopener,noreferrer"),
            },
          ]}
        />
        <span className="spacer" />
        <button
          className="icon"
          aria-label="Undo"
          title="Undo (⌘Z)"
          disabled={previewing || !history.current.past.length}
          onClick={undo}
        >
          <Undo2 />
        </button>
        <button
          className="icon"
          aria-label="Redo"
          title="Redo (⇧⌘Z)"
          disabled={previewing || !history.current.future.length}
          onClick={redo}
        >
          <Redo2 />
        </button>
        <StarButton stars={stars} />
      </nav>
      <input
                ref={fileInput}
                hidden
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
        <header className="hero">
          <h1>
            Dress your shell.
            <span className="grad">Type it. Click it. Copy it.</span>
          </h1>
          {previewing ? (
            <p className="tip" role="status">
              Previewing{" "}
              <b>{example ? examples[example] : proposal?.from ?? "your AI’s design"}</b>.{" "}
              {owned
                ? "Your own design stays as it is until you use this one."
                : "Use it to change it and copy the code."}
            </p>
          ) : notice === "copied" ? (
            <p className="tip" role="status">
              Run <code>zsh -f</code>, then paste to try it safely. Close that
              shell to undo it.
            </p>
          ) : notice === "used" ? (
            <p className="tip" role="status">
              It’s yours. Copy Zsh to try it, or click any part to change it.
              Undo brings back your last design.
            </p>
          ) : (
            <p className="sub">
              See your Zsh prompt react before you install it. Run a command,
              click a part, copy the code.
            </p>
          )}
          {offer ? (
          <div className="cta">
            <button
              className="primary"
              onClick={() => {
                replace(offer);
                setNotice("used");
              }}
            >
              <Check /> Use this design
            </button>
            <button onClick={() => browse(undefined)}>
              {owned ? "Keep mine" : "Cancel"}
            </button>
          </div>
          ) : (
          <div className="cta">
            <button
              className="primary"
              onClick={copyZsh}
            >
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy Zsh"}
            </button>
            <button onClick={() => setAsking(true)}>
              <MessagesSquare /> Edit with AI
            </button>
            <button
              onClick={() => {
                track("export");
                show(true);
              }}
            >
              Export… <ArrowUpRight />
            </button>
          </div>
          )}
          <div className="row start" data-tour="start">
            <span className="eyebrow" id="start-from">
              Start from
            </span>
            <div className="tabs" role="group" aria-labelledby="start-from">
              {featured.map((k) => (
                <button
                  key={k}
                  aria-pressed={example === k}
                  onClick={() => browse(k)}
                >
                  {examples[k]}
                </button>
              ))}
              <Menu
                label="More examples"
                trigger={
                  example && !featured.includes(example)
                    ? examples[example]
                    : "More"
                }
                items={(Object.keys(examples) as Example[])
                  .filter((k) => !featured.includes(k))
                  .map((k) => ({ text: examples[k], run: () => browse(k) }))}
              />
            </div>
            <button className="help-choose" onClick={() => setChoosing(true)}>
              <Compass /> Help me choose
            </button>
          </div>
        </header>
        {linkProblem && (
          <aside role="alert" className="link-problem">
            {linkProblem}
            <div className="row">
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(
                      linkProblem + "\n\nRead " + site + "llms.txt and send a corrected link.",
                    )
                    .then(() => announce("Problem copied"), () => {})
                }
              >
                <Copy /> Copy problem for AI
              </button>
              <button onClick={() => browse(undefined)}>Dismiss</button>
            </div>
          </aside>
        )}
        <div className="desktop">
          <div className="side">
            <Window
              title="Prompt"
              icon={<ListTree />}
              tour="order"
              className="w-parts"
            >
              {!view.components.length && (
                <p className="hint">
                  No parts yet. Add one from below the terminal.
                </p>
              )}
              {split && <p className="eyebrow side-label">Left prompt</p>}
              <ol ref={order}>
                {layout(view, ctx).map((item, i) => {
                  const { reason, commands } = hint(item.hidden);
                  return <li
                    key={item.id}
                    data-hidden={!!item.hidden || undefined}
                    data-id={item.id}
                    data-side={item.side}
                    data-divider={item.kind === "right" && item.enabled && item.side === "left" || undefined}
                    className={
                      (!previewing && item.id === c?.id ? "chosen" : "") +
                      (dragging === item.id ? " dragging" : "")
                    }
                  >
                    {!previewing && (
                      <button
                        className="grip"
                        aria-label={
                          "Reorder " +
                          labels[item.kind] +
                          ", position " +
                          (i + 1) +
                          " of " +
                          list.length +
                          ". Use arrow keys to move."
                        }
                        onPointerDown={(e) => startDrag(e, item.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Delete" || e.key === "Backspace") {
                            e.preventDefault();
                            remove(item.id);
                            return;
                          }
                          const by =
                            e.key === "ArrowUp"
                              ? -1
                              : e.key === "ArrowDown"
                                ? 1
                                : 0;
                          if (!by) return;
                          e.preventDefault();
                          const to = i + by;
                          if (to < 0 || to >= list.length) return;
                          move(i, to, "arrow:" + item.id);
                          focusGrip(item.id);
                          announce(
                            labels[item.kind] +
                              " moved to position " +
                              (to + 1) +
                              " of " +
                              list.length,
                          );
                        }}
                      >
                        <GripVertical />
                      </button>
                    )}
                    <button
                      className="pick"
                      disabled={previewing}
                      aria-pressed={!previewing && item.id === c?.id}
                      onClick={() =>
                        openPart(
                          item.id,
                          `[data-id="${CSS.escape(item.id)}"] .pick`,
                        )
                      }
                    >
                      {item.kind === "newline" ? <CornerDownLeft /> :
                        item.kind === "right" ? <AlignRight /> :
                          <i style={{ background: item.color }} />}
                      {item.kind === "right" && item.enabled && item.side === "left" ? "Right prompt" : labels[item.kind]}
                      {!mine && comparison?.added.includes(item.id) && <em className="tag">New</em>}
                      {item.hidden && <span className="sr-only">, hidden</span>}
                    </button>
                    {commands.length > 0 && (
                      <button
                        className="reveal"
                        title={(reason ? reason + ". " : "") + "Run " + commands.join(", then ")}
                        aria-label={"Show " + labels[item.kind] + " in the terminal: run " + commands.join(", then ")}
                        onClick={(e) => {
                          // This button goes away once the part shows.
                          e.currentTarget.parentElement
                            ?.querySelector<HTMLElement>(".pick")?.focus({ preventScroll: true });
                          commands.forEach(exec);
                        }}
                      >
                        <Play /> <span>{commands.at(-1)}</span>
                      </button>
                    )}
                    {!previewing && (
                      <button
                        className="icon row-remove"
                        aria-label={"Remove " + labels[item.kind]}
                        title="Remove"
                        onClick={() => remove(item.id)}
                      >
                        <X />
                      </button>
                    )}
                    {item.hidden && !commands.length && <small>{item.hidden}</small>}
                  </li>;
                })}
                {dragging && (
                  <li ref={dropSlot} className="drop-slot" aria-hidden="true" />
                )}
              </ol>
              {removed && !previewing && (
                <p className="undo-row">
                  Removed {labels[removed.part.kind]}
                  <button onClick={restoreRemoved}>Undo</button>
                  <button
                    className="icon"
                    aria-label="Dismiss"
                    onClick={() => setRemoved(undefined)}
                  >
                    <X />
                  </button>
                </p>
              )}
              <span className="sr-only" aria-live="polite">
                {announcement}
              </span>
            </Window>
          </div>
          <div className="center" ref={center}>
            <Preview
              t={view}
              ctx={ctx}
              entries={term.entries}
              exec={exec}
              restart={() => setTerm(boot())}
              edit={simulate}
              segDown={previewing ? undefined : segDown}
              segKey={previewing ? undefined : segKey}
              drop={previewing ? undefined : addPart}
              add={
                offer ? owned && <CompareSwitch mine={mine} set={setMine} /> :
                !touring && !intro && (
                  <button
                    className="icon"
                    aria-label="Focus mode"
                    title={focused ? "Show desktop" : "Focus mode"}
                    aria-pressed={focused}
                    onClick={() => setFocusMode(!focused)}
                  >
                    {focused ? <Minimize2 /> : <Maximize2 />}
                  </button>
                )
              }
              dock={!previewing && <Dock kinds={parts} add={addPart} />}
            />
          </div>
          {offer && (
            <div className="side">
              <Changes
                comparison={comparison ?? { changes: undefined, colors: [], output: false }}
                before={t.ansi}
                after={offer.ansi}
                words={describe(offer)}
                ignored={proposal?.ignored ?? []}
                wording={proposal ? wording(t, offer) : []}
              />
            </div>
          )}
          {!previewing && (
            <div className="side">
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
                  <Color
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
                    <Color
                      label="Text"
                      value={t.foreground}
                      set={(foreground) =>
                        set({ ...t, foreground }, "foreground")
                      }
                    />
                    <Color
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
                      <Color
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
                    preview={() => {
                      exec("colors");
                      center.current?.querySelector(".screen")
                        ?.scrollIntoView({ block: "center" });
                    }}
                  />
                </details>
              </Window>
            </div>
          )}
        </div>
      </main>
      <footer>
        <span>
          Made by{" "}
          <a href={author} target="_blank" rel="noopener noreferrer">
            Priyadharshan
          </a>
        </span>
        {counting() && (
          <a
            className="quiet"
            href={repo + "#privacy"}
            target="_blank"
            rel="noopener noreferrer"
          >
            Anonymous visit count · no cookies
          </a>
        )}
        <a href={repo} target="_blank" rel="noopener noreferrer">
          <Github />
          Priyadharshan0903/shellcoat
        </a>
      </footer>
      {nudge && <StarNudge close={closeNudge} />}
      {editing && (
        <Popover
          anchor={pop!.anchor}
          label={"Settings for " + labels[editing.kind]}
          close={closePop}
        >
          <Inspector
            key={editing.id}
            c={editing}
            edit={(delta) =>
              update(
                list.map((x) => (x === editing ? { ...x, ...delta } : x)),
                editing.id + ":" + Object.keys(delta).join(","),
              )
            }
            duplicate={() =>
              insert(
                { ...editing, id: crypto.randomUUID() },
                list.indexOf(editing) + 1,
              )
            }
            remove={() => {
              remove(editing.id);
              closePop();
            }}
          />
        </Popover>
      )}
      {keys && <Shortcuts close={() => showKeys(false)} />}
      {asking && (
        <AskAI
          t={t}
          chat={chat}
          setChat={setChat}
          close={() => setAsking(false)}
          choose={() => {
            setAsking(false);
            setChoosing(true);
          }}
          preview={(found) => {
            setExample(undefined);
            setProposal(found);
            setMine(false);
            setAsking(false);
          }}
        />
      )}
      {choosing && (
        <Chooser
          t={t}
          answers={answers}
          set={setAnswers}
          close={() => setChoosing(false)}
          preview={(project, name) => {
            browse(undefined);
            setProposal({ project, ignored: [], from: "the " + name + " design" });
            setChoosing(false);
          }}
        />
      )}
      {open && <Export t={t} close={() => show(false)} />}
      {touring && <Tour steps={steps} close={endTour} />}
      {intro && !touring && (
        <Tour steps={introSteps} close={endIntro} passive />
      )}
    </div>
    </TerminalTheme>
  );
}
function Shortcuts({ close }: { close: () => void }) {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const groups: [string, [string[], string][]][] = [
    ["Anywhere", [
      [mac ? ["⌘", "Z"] : ["Ctrl", "Z"], "Undo a change"],
      [mac ? ["⇧", "⌘", "Z"] : ["Ctrl", "Y"], "Redo"],
      [["Esc"], "Close a window, menu or tour"],
    ]],
    ["In the terminal", [
      [["Return"], "Run a command"],
      [["↑", "↓"], "Recall earlier commands"],
    ]],
    ["On a prompt part", [
      [["Return"], "Open its settings"],
      [[mac ? "⌥" : "Alt", "←", "→"], "Move it"],
    ]],
    ["On a handle in the Prompt window", [
      [["↑", "↓"], "Move the row"],
      [["Delete"], "Remove the row"],
    ]],
  ];
  return (
    <Modal title="Keyboard shortcuts" icon={<Keyboard />} className="keys" close={close}>
      {groups.map(([name, rows]) => (
        <section key={name}>
          <h3>{name}</h3>
          <dl>
            {rows.map(([keys, does]) => (
              <div key={does}>
                <dt>{does}</dt>
                <dd>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </Modal>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
