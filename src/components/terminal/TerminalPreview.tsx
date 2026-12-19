import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { RotateCcw } from "lucide-react";
import { ProjectSwitcher } from "./ProjectSwitcher.tsx";
import { Simulation } from "./Simulation.tsx";
import { PART } from "../../lib/dragType.ts";
import { kinds, labels, layout, type Context, type Kind, type Project } from "../../lib/project.ts";
import { runtimeKinds } from "../../lib/runtimes.ts";
import type { Entry } from "../../lib/session.ts";
import { LIMIT, outputStyle, suggestions } from "../../lib/shell.ts";

export function TerminalPreview({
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
