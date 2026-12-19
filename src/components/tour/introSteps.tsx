import type { Step } from "./Tour.tsx";

/** What people have done so far, read while the quick start waits for them. */
export type Progress = { last: string; pop: boolean; copied: boolean };

/** The three-step quick start. Each step ends once its action is done. */
export function introSteps(live: { current: Progress }): Step[] {
  return [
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
  ];
}
