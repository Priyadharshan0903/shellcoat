import { formats } from "../../lib/formats.ts";
import { customCursor, install } from "../../lib/generate.ts";
import { changes, type Project } from "../../lib/project.ts";
import { isRuntime } from "../../lib/runtimes.ts";

export function ExportGuide({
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
