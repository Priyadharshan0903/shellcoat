import { ArrowUpRight, Check, Compass, Copy, MessagesSquare } from "lucide-react";
import { Menu } from "../ui/Menu.tsx";
import { examples, type Example } from "../../lib/project.ts";

/** Examples shown as buttons. The rest are under More. */
const featured: Example[] = ["everyday", "minimal", "builds", "projects"];

/** The next step, shown under the headline. */
export type Notice = "" | "copied" | "used";

/** The headline, the main actions and the examples to start from. */
export function Hero({
  previewing,
  previewName,
  offered,
  owned,
  example,
  notice,
  copied,
  use,
  browse,
  copy,
  askAI,
  openExport,
  helpChoose,
}: {
  previewing: boolean;
  previewName: string;
  /** A design is waiting to be used or dismissed. */
  offered: boolean;
  /** The draft is the person's own work and not an untouched default. */
  owned: boolean;
  example?: Example;
  notice: Notice;
  copied: boolean;
  use: () => void;
  browse: (next?: Example) => void;
  copy: () => void;
  askAI: () => void;
  openExport: () => void;
  helpChoose: () => void;
}) {
  return (
    <header className="hero">
      <h1>
        Dress your shell.
        <span className="grad">Type it. Click it. Copy it.</span>
      </h1>
      {previewing ? (
        <p className="tip" role="status">
          Previewing{" "}
          <b>{previewName}</b>.{" "}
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
      {offered ? (
      <div className="cta">
        <button
          className="primary"
          onClick={use}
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
          onClick={copy}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy Zsh"}
        </button>
        <button onClick={askAI}>
          <MessagesSquare /> Edit with AI
        </button>
        <button
          onClick={openExport}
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
        <button className="help-choose" onClick={helpChoose}>
          <Compass /> Help me choose
        </button>
      </div>
    </header>
  );
}
