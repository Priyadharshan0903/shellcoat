import type { Step } from "./Tour.tsx";
import type { Example } from "../../lib/project.ts";

/** The full tour. It only changes what the browser shows, never the draft. */
export function tourSteps({
  browse,
  exec,
  openFirst,
}: {
  browse: (next?: Example) => void;
  exec: (command: string) => void;
  /** Open the settings of the first part. */
  openFirst: () => void;
}): Step[] {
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
        openFirst();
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
}
