import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
} from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import mark from "./assets/shellcoat.svg?inline";
import { StarNudge } from "./components/community/StarNudge.tsx";
import { AskAIDialog } from "./components/dialogs/AskAIDialog.tsx";
import { ChooserDialog } from "./components/dialogs/ChooserDialog.tsx";
import { ExportDialog } from "./components/dialogs/ExportDialog.tsx";
import { ShortcutsDialog } from "./components/dialogs/ShortcutsDialog.tsx";
import { Dock } from "./components/editor/Dock.tsx";
import { Inspector } from "./components/editor/Inspector.tsx";
import { LookWindow } from "./components/editor/LookWindow.tsx";
import { PromptWindow } from "./components/editor/PromptWindow.tsx";
import { Footer } from "./components/layout/Footer.tsx";
import { Hero, type Notice } from "./components/layout/Hero.tsx";
import { LinkProblem } from "./components/layout/LinkProblem.tsx";
import { MenuBar } from "./components/layout/MenuBar.tsx";
import { UnreadableDraft } from "./components/layout/UnreadableDraft.tsx";
import { Changes } from "./components/preview/Changes.tsx";
import { CompareSwitch } from "./components/preview/CompareSwitch.tsx";
import { TerminalPreview } from "./components/terminal/TerminalPreview.tsx";
import { Tour } from "./components/tour/Tour.tsx";
import { introSteps } from "./components/tour/introSteps.tsx";
import { tourSteps } from "./components/tour/tourSteps.tsx";
import { Popover } from "./components/ui/Popover.tsx";
import { TerminalTheme } from "./context/TerminalTheme.tsx";
import { useAutosave } from "./hooks/useAutosave.ts";
import { useDesignPreview } from "./hooks/useDesignPreview.ts";
import { useGuidedTour } from "./hooks/useGuidedTour.ts";
import { useProjectHistory } from "./hooks/useProjectHistory.ts";
import { useQuickStart } from "./hooks/useQuickStart.ts";
import { useRowDrag } from "./hooks/useRowDrag.ts";
import { useSegmentDrag } from "./hooks/useSegmentDrag.ts";
import { useStarNudge } from "./hooks/useStarNudge.ts";
import { useStars } from "./hooks/useStars.ts";
import { useTerminalSession } from "./hooks/useTerminalSession.ts";
import { useUndoKeys } from "./hooks/useUndoKeys.ts";
import { startCounting, track } from "./lib/analytics.ts";
import { compare, wording } from "./lib/changes.ts";
import { firstAnswers } from "./lib/choose.ts";
import { describe } from "./lib/describe.ts";
import { generate } from "./lib/generate.ts";
import { presetOf } from "./lib/presets.ts";
import {
  insertionIndex,
  kinds,
  labels,
  migrate,
  parse,
  part,
  structural,
  type Kind,
  type Part,
  type Project,
} from "./lib/project.ts";
import { loadDraft } from "./lib/storage.ts";

export default function App() {
  const [initial] = useState(loadDraft);
  const [raw, recover] = useState(initial.raw);
  const history = useProjectHistory(initial.project);
  const t = history.project;
  const list = t.components;

  const [notice, setNotice] = useState<Notice>("");
  const [announcement, announce] = useState("");
  const [warn, message] = useState("");
  const [copied, setCopied] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  // Open dialogs, and what was typed or picked in them. Kept while the page is
  // open, so a rejected design can be revised.
  const [exporting, setExporting] = useState(false);
  const [asking, setAsking] = useState(false);
  const [chat, setChat] = useState({ request: "", reply: "" });
  const [choosing, setChoosing] = useState(false);
  const [answers, setAnswers] = useState(firstAnswers);
  const [keys, showKeys] = useState(false);
  // The selected part. Its settings open in a popover beside what was clicked.
  const [id, select] = useState(list[0]?.id);
  const [pop, setPop] = useState<{ id: string; anchor: string }>();
  const closePop = useCallback(() => setPop(undefined), []);
  // The last removed component, so one click can bring it back.
  const [removed, setRemoved] = useState<{ part: Part; index: number }>();
  const fileInput = useRef<HTMLInputElement>(null);
  const center = useRef<HTMLDivElement>(null);
  const dragSession = useRef(0);

  useUndoKeys(undo, redo);
  const stars = useStars();
  useEffect(() => startCounting(), []);
  const { nudge, askForStar, closeNudge } = useStarNudge();
  const { intro, setIntro, endIntro } = useQuickStart();
  const { term, setTerm, exec, simulate, restart } = useTerminalSession();
  const { saved, edited } = useAutosave(t, initial, raw);
  const design = useDesignPreview({
    draft: t,
    clearNotice: () => setNotice(""),
    linkOpened: () => {
      setAsking(false);
      setChoosing(false);
      setExporting(false);
      setIntro(false);
    },
  });
  const { example, proposal, offer, view, previewing, mine, setMine, browse } = design;
  const { touring, startTour, endTour } = useGuidedTour({ example, browse, term, setTerm, closePop });

  function set(next: Project, key = "") {
    if (history.commit(next, key) && !key.startsWith("remove:")) setRemoved(undefined);
  }
  function travelled(verb: string) {
    setRemoved(undefined);
    setNotice("");
    announce(verb);
  }
  function undo() {
    if (!previewing && history.undo()) travelled("Undone");
  }
  function redo() {
    if (!previewing && history.redo()) travelled("Redone");
  }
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
  const rows = useRowDrag({ list, move, select, session: dragSession });
  function openPart(partId: string, anchor: string) {
    select(partId);
    setPop({ id: partId, anchor });
  }
  const { segDown, segKey } = useSegmentDrag({
    list, previewing, move, openPart, announce, session: dragSession,
  });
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
      rows.focusGrip(near.id);
    }
  }
  function restoreRemoved() {
    if (!removed) return;
    const { part } = removed;
    undo();
    select(part.id);
    announce(labels[part.kind] + " restored");
  }
  const addPart = (k: Kind) => {
    const item = part(t, k);
    insert(item, insertionIndex(list, k));
    announce(labels[k] + " added");
  };

  function openExport() {
    track("export");
    setExporting(true);
  }
  async function copyZsh() {
    try {
      await navigator.clipboard.writeText(generate(t).Zsh);
      setCopied(true);
      setNotice("copied");
      setTimeout(() => setCopied(false), 2000);
      track("copy-zsh");
      askForStar();
    } catch {
      setExporting(true);
    }
  }
  async function importFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      replace(parse(await f.text()));
    } catch {
      message(
        "Unable to import. Choose a valid Shellcoat v2 JSON file. Your draft is unchanged.",
      );
    }
  }

  // Latest values for callbacks that outlive a render (tour, intro).
  const live = useRef({ last: "", pop: false, copied: false });
  live.current = {
    last: term.entries.at(-1)?.command ?? "",
    pop: !!pop,
    copied,
  };
  const openFirst = useRef(() => {});
  openFirst.current = () => {
    const first = list.find((x) => !structural(x.kind));
    if (first) openPart(first.id, `[data-id="${CSS.escape(first.id)}"] .pick`);
  };
  const steps = useMemo(
    () => tourSteps({ browse, exec, openFirst: () => openFirst.current() }),
    [browse, exec],
  );
  const quickSteps = useMemo(() => introSteps(live), []);

  const ctx = term.shell.ctx;
  const selected = list.find((x) => x.id === id) ?? list[0];
  const editing = pop && !previewing ? list.find((x) => x.id === pop.id) : undefined;
  const focused = focusMode && !previewing && !touring && !intro;
  const addable = kinds.filter(
    (k) => k !== "right" || !list.some((x) => x.kind === "right"),
  );
  // A default nobody has edited is not worth comparing with.
  const owned = edited.current;
  const comparison = offer && owned ? compare(t, offer) : undefined;
  return (
    <TerminalTheme value={t}>
    <div className={focused ? "desk focused" : "desk"} style={{ "--glow": view.path } as CSSProperties}>
      <link rel="icon" type="image/svg+xml" href={mark} />
      <MenuBar
        previewing={previewing}
        copy={copyZsh}
        openExport={openExport}
        chooseFile={() => fileInput.current?.click()}
        reset={() => replace(migrate(presetOf(t.name)))}
        quickStart={() => setIntro(true)}
        fullTour={startTour}
        shortcuts={() => showKeys(true)}
        canUndo={!previewing && history.canUndo}
        canRedo={!previewing && history.canRedo}
        undo={undo}
        redo={redo}
        stars={stars}
      />
      <input
        ref={fileInput}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={importFile}
      />

      <main>
        {raw !== null && <UnreadableDraft raw={raw} replace={() => recover(null)} />}
        {!saved && (
          <p role="alert">
            Local saving unavailable. Export JSON to keep your edits.
          </p>
        )}
        {warn && <p role="alert">{warn}</p>}
        <Hero
          previewing={previewing}
          previewName={design.previewName}
          offered={!!offer}
          owned={owned}
          example={example}
          notice={notice}
          copied={copied}
          use={() => {
            if (!offer) return;
            replace(offer);
            setNotice("used");
          }}
          browse={browse}
          copy={copyZsh}
          askAI={() => setAsking(true)}
          openExport={openExport}
          helpChoose={() => setChoosing(true)}
        />
        {design.linkProblem && (
          <LinkProblem
            problem={design.linkProblem}
            announce={announce}
            dismiss={() => browse(undefined)}
          />
        )}
        <div className="desktop">
          <div className="side">
            <PromptWindow
              view={view}
              ctx={ctx}
              previewing={previewing}
              selected={selected?.id}
              added={mine ? undefined : comparison?.added}
              rows={rows}
              move={move}
              remove={remove}
              openPart={openPart}
              exec={exec}
              removed={removed}
              restoreRemoved={restoreRemoved}
              dismissRemoved={() => setRemoved(undefined)}
              announcement={announcement}
              announce={announce}
            />
          </div>
          <div className="center" ref={center}>
            <TerminalPreview
              t={view}
              ctx={ctx}
              entries={term.entries}
              exec={exec}
              restart={restart}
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
              dock={!previewing && <Dock kinds={addable} add={addPart} />}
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
              <LookWindow
                t={t}
                set={set}
                showColors={() => {
                  exec("colors");
                  center.current?.querySelector(".screen")
                    ?.scrollIntoView({ block: "center" });
                }}
              />
            </div>
          )}
        </div>
      </main>
      <Footer />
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
      {keys && <ShortcutsDialog close={() => showKeys(false)} />}
      {asking && (
        <AskAIDialog
          t={t}
          chat={chat}
          setChat={setChat}
          close={() => setAsking(false)}
          choose={() => {
            setAsking(false);
            setChoosing(true);
          }}
          preview={(found) => {
            design.propose(found);
            setAsking(false);
          }}
        />
      )}
      {choosing && (
        <ChooserDialog
          t={t}
          answers={answers}
          set={setAnswers}
          close={() => setChoosing(false)}
          preview={(project, name) => {
            browse(undefined);
            design.propose({ project, ignored: [], from: "the " + name + " design" });
            setChoosing(false);
          }}
        />
      )}
      {exporting && <ExportDialog t={t} close={() => setExporting(false)} />}
      {touring && <Tour steps={steps} close={endTour} />}
      {intro && !touring && (
        <Tour steps={quickSteps} close={endIntro} passive />
      )}
    </div>
    </TerminalTheme>
  );
}
